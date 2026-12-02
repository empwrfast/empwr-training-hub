// EMPWR ESD Program: "Snap The Screen" reader (Cloudflare Worker)
// The phone sends one photo of a cardio machine screen. This asks Claude to read
// the numbers and sends back JSON. Nothing is stored: the photo lives only in this request.
// Setup: paste into a Cloudflare Worker, then add a secret named ANTHROPIC_API_KEY.

const ALLOWED = ['https://empwrfast.github.io'];   // only the EMPWR site can use it
const MODEL = 'claude-sonnet-5-5';
const MAX_BYTES = 1_500_000;                         // photo cap after the phone shrinks it

const PROMPT = `This is a photo of a cardio machine console (Echo Bike, air bike, rower, ski erg, VersaClimber, treadmill or similar) at the end of a workout.
Read only numbers you can clearly see. Never guess. If a value is not shown or not readable, use null.
Return ONLY a JSON object, no other text, with these keys:
{"machine": string|null,
 "time_min": number|null,      // total workout time converted to minutes, e.g. 25:30 -> 25.5
 "distance": number|null, "distance_unit": "km"|"mi"|"m"|null,
 "speed": number|null, "speed_unit": "km/h"|"mph"|null,
 "calories": number|null,
 "avg_watts": number|null, "max_watts": number|null,
 "rpm": number|null,           // average cadence / RPM / strokes per minute
 "avg_hr": number|null,        // average heart rate in bpm
 "confidence": "high"|"medium"|"low",
 "note": string|null}          // short note if something was unclear (glare, cut off)`;

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': ALLOWED.includes(origin) ? origin : ALLOWED[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}
const json = (obj, status, origin) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...cors(origin) } });

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });
    if (req.method !== 'POST') return json({ error: 'POST only' }, 405, origin);
    if (!ALLOWED.includes(origin)) return json({ error: 'Not allowed' }, 403, origin);
    if (!env.ANTHROPIC_API_KEY) return json({ error: 'Key not set up yet' }, 500, origin);

    let body;
    try { body = await req.json(); } catch { return json({ error: 'Bad request' }, 400, origin); }
    const img = String(body.image || '');
    const type = ['image/jpeg', 'image/png', 'image/webp'].includes(body.type) ? body.type : 'image/jpeg';
    if (!img || img.length * 0.75 > MAX_BYTES) return json({ error: 'Photo missing or too big' }, 400, origin);

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 400,
        messages: [{ role: 'user', content: [
          { type: 'image', source: { type: 'base64', media_type: type, data: img } },
          { type: 'text', text: PROMPT },
        ] }],
      }),
    });
    if (!r.ok) return json({ error: 'Reader busy, try again', status: r.status }, 502, origin);
    const out = await r.json();
    const text = (out.content || []).map(c => c.text || '').join('');
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) return json({ error: 'Could not read the screen' }, 422, origin);
    try { return json(JSON.parse(m[0]), 200, origin); }
    catch { return json({ error: 'Could not read the screen' }, 422, origin); }
  },
};
