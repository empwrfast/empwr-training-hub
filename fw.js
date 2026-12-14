// K-Pulley / K-Box flywheels: load is wheels, not lb (Exxentric sizes, kg·m²). Up to 4 wheels per set, any mix.
// The set box holds the wheels as text ("M + S"); it's saved as total inertia (e.g. 0.035) and never counted in lb totals.
const WHEELS = { XS: .005, S: .010, M: .025, L: .050, XL: .070 }, WCOL = { XS: ['#fff', '#12161F'], S: ['#2FA84F', '#fff'], M: ['#E8B32E', '#12161F'], L: ['#2D6CDF', '#fff'], XL: ['#EB5345', '#fff'] };
const isFW = n => /K-?\s?PULLEY|K-?\s?BOX/i.test(n || '');
const wSum = c => +String(c || '').split('+').reduce((a, k) => a + (WHEELS[k.trim()] || 0), 0).toFixed(3);
const wCombo = v => { let x = Math.round(+v * 1000); const out = []; for (const [k, m] of [['XL', 70], ['L', 50], ['M', 25], ['S', 10], ['XS', 5]]) while (x >= m && out.length < 4) { out.push(k); x -= m; } return x === 0 && out.length ? out.join(' + ') : ''; };
const isInertia = v => +v > 0 && +v < 0.3 && !!wCombo(v);
const fwTxt = v => `${wCombo(v)} · ${(+v).toFixed(3)} kg·m²`;
const fmtW = v => isInertia(v) ? fwTxt(v) : +v;            // history: show wheels for flywheel sets, lb otherwise
const wVal = inp => { const v = (inp && inp.value) || ''; if (/[A-Z]/.test(v)) return wSum(v); const n = parseFloat(v);
  return n && inp.closest && inp.closest('[data-kg="1"]') ? Math.round(n * 2.20462 * 10) / 10 : n; };   // KB set to KG: typed in kg, saved in lb
// kettlebell lifts: log in LB or KG (Rich, Dec 4)
const KBX = /\bKB\b|KETTLE\s*BELL/i, KGV = ['4', '6', '8', '10', '12', '14', '16', '18', '20', '22', '24', '28', '32', '36', '40', '44', '48'];
const kgTog = () => '<div class="kgu"><button type="button" data-u="lb" class="on">LB</button><button type="button" data-u="kg">KG</button></div>';
(() => { const s = document.createElement('style'); s.textContent = '.kgu{display:inline-flex;gap:0;margin:4px 0 6px;border:2px solid #EB5345;border-radius:20px;overflow:hidden}.kgu button{border:0;background:transparent;color:inherit;font:800 13px Montserrat,sans-serif;padding:6px 14px;cursor:pointer;width:auto;margin:0}.kgu button.on{background:#EB5345;color:#fff}';
  document.head.appendChild(s);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.kgu button'); if (!b) return; e.preventDefault(); const host = b.closest('.mrow') || b.closest('.ex'); if (!host) return;
    const kg = b.dataset.u === 'kg'; if (kg) host.dataset.kg = '1'; else delete host.dataset.kg;
    b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    host.querySelectorAll('[data-w]').forEach(i => { if (/^(lb|kg)?$/.test(i.placeholder || '')) i.placeholder = kg ? 'kg' : 'lb'; }); }, true); })();
// lifts measured by power or time, not lb x reps. Saved in the weight column with reps 1; never counted in lb, 5RM or volume.
const MEAS = n => /ECHO\s*BIKE\s*SPRINT/i.test(n || '') ? { k: 'watts', u: 'W', ph: 'Max W', lbl: 'Max Watts' }
  : /^\s*SKI\s*ERG\s*$/i.test(n || '') ? { k: 'time', u: 's', ph: 'Sec', lbl: 'Time' }
  : /ROWER[\s\S]*PULL\s*BUM/i.test(n || '') ? { k: 'time', u: 's', ph: 'Sec for 50m', lbl: 'About How Many Seconds For 50m?' }   // 50m row: about how long it took (Rich, Dec 4)
  : /SLED/i.test(n || '') && /SPRINT|ACCEL|PUSH/i.test(n || '') ? { k: 'plates', u: 'plates', ph: 'Plates', lbl: 'Plates On Sled' }
  : /BAND[\s-]*RESISTED/i.test(n || '') ? { k: 'band', u: 'in', ph: 'Band', lbl: 'Band Size' } : null;   // band jumps: band thickness, not lb   // sled sprints: how many plates, not lb
const bandTxt = v => ({ 0.125: '1/8"', 0.25: '1/4" Red', 0.5: '1/2"', 0.75: '3/4" Black', 1: '1" Purple', 1.25: '1 1/4" Green' })[+v] || `${+v}"`;   // EMPWR bands (Rich, Dec 4): 1/4 red, 3/4 black, 1 purple, 1 1/4 green
const measTxt = (m, v) => m.k === 'band' ? `${bandTxt(v)} band` : m.k === 'time' ? `${+(+v).toFixed(1)}s` : m.k === 'plates' ? `${+(+v).toFixed(1)} plate${+v === 1 ? '' : 's'}` : `${Math.round(+v)}W`;
const measBest = (m, a, b) => a == null ? b : m.k === 'time' ? Math.min(a, b) : Math.max(a, b);
const setTxt = (name, w, r) => { const m = MEAS(name); return m ? measTxt(m, w) : `${+w ? fmtW(w) : 'BW'} × ${r}`; };
// PRs: watts lifts show only Max Watts; time lifts are tracked as best time on the lift itself (the DB "heaviest" would be the slowest)
const prShow = (name, p) => { const m = MEAS(name); return !m || (m.k !== 'time' && p.pr_type === 'heaviest'); };
// Arm swap groups for the Modify / Swap panels (picked by name, no DB family needed)
const ARM_FAM = { Bicep: /\bCURLS?\b|BICEP|HAMMER/i, Tricep: /TRICEP|SKULL|PRESS\s*-?\s*DOWN|PUSH\s*-?\s*DOWN|\bDIPS?\b|CRUSH PRESS|KICKBACK/i,
  Shoulder: /SHOULDER|LATERAL RAISE|LAT RAISE|FRONT RAISE|REAR DELT|\bDELT|\b[YTW]\s*-?\s*RAISE|FACE PULL|UPRIGHT|ARNOLD|SCAPTION|CUBAN|EXTERNAL ROT|OVERHEAD (DB |KB )?PRESS|MILITARY|Z\s*-?\s*PRESS/i };
const ARM_NOT = /LEG\s*CURL|HAMSTRING|NORDIC|ROWER|SLIDE ?BOARD|GLIDER|STABILITY BALL|SWISS|HIP|GLUTE|SLED|MARCH|SKIP/i;
const armMatch = (g, n) => !!ARM_FAM[g] && ARM_FAM[g].test(n || '') && !ARM_NOT.test(n || '');
// Suggested first working set: last time's first set, +5 lb if every set at that weight hit today's target reps,
// then adjusted for how they feel today (readiness %). Rounded to 5 lb.
const repTarget = t => { const s = String(t || ''), m = s.match(/(\d+)\s*-\s*(\d+)/); return m ? +m[2] : (parseInt(s) || 0); };
// anything with ISO or HOLD in the name is done for time: the reps box is seconds (Rich, Dec 8)
const ISO_RX = /\bISO|\bHOLDS?\b/i;
// No +5 when the program already adds volume this time (more sets than they did last time, or more reps than last time) (Rich, Dec 7)
const volUp = (L, target, nSets) => { const ws = (L || []).filter(x => +x.weight > 0 && !isInertia(+x.weight)); if (!ws.length) return false;
  const lastReps = Math.max(...ws.map(x => +x.reps || 0)); return (+nSets > 0 && +nSets > ws.length) || repTarget(target) > lastReps; };
const progHit = (L, target, nSets) => { const t = repTarget(target), ws = (L || []).map(x => +x.weight || 0).filter(w => w > 0 && !isInertia(w)); if (!t || !ws.length || volUp(L, target, nSets)) return false;
  const top = Math.max(...ws); return (L || []).filter(x => +x.weight === top).every(x => +x.reps >= t); };
const startW = (L, target, pct = 1, nSets) => { const ws = (L || []).map(x => +x.weight || 0).filter(w => w > 0 && !isInertia(w)); if (!ws.length) return 0;
  const w0 = ws[0], top = Math.max(...ws); return Math.round(((progHit(L, target, nSets) ? w0 + 5 : w0) * pct) / 5) * 5; };
const RCOL = { Green: '#2FA84F', Yellow: '#C9951A', Orange: '#F07A3C', Red: '#E5484D' };
// arm workouts offered at the end of every session, next to the cardio choices. Add more here.
const ARMS = [{ name: 'Arm Farm 7 Exercise Circuit', video: 'https://youtu.be/9QGdVTqBz6I', list: ['7 exercises back to back, same pair of DBs the whole time. Do not put them down', '10 reps each, 2 to 3 rounds', 'Watch the video for the 7 exercises'] },
  { name: 'Iso Ladder 1 To 7 (Biceps, Triceps, Shoulders, Glutes)', video: 'https://youtu.be/6DLPX4OM2OM', how: '1 rep + 1s hold, 2 reps + 2s hold, 3 reps + 3s hold, up to 7 reps + 7s hold. Best for biceps; works for triceps, shoulders and glute exercises.',
    list: ['Pick 1: Bicep Curl, Tricep Extension, Shoulder Raise or a Glute exercise', '1 rep + 1s hold', '2 reps + 2s hold', '3 reps + 3s hold', 'Keep climbing to 7 reps + 7s hold'] },
  { name: 'Booty Finisher: 45° Hyper Iso Ladder + Ab Wheel Rollout', how: '45° Hyper: 1 rep + 1s hold, 2 reps + 2s hold, up to 7 reps + 7s hold. Then Ab Wheel Rollout x10. 2-3 sets.',
    list: ['45° Hyper Iso Ladder: 1 rep + 1s hold, 2 reps + 2s hold, up to 7 reps + 7s hold', 'Ab Wheel Rollout x10', '2 to 3 sets'] },
  { name: 'Heavy + Light Tricep', how: 'Heavy: pressdown of choice x8. Light: overhead tricep of choice x20. 2-3 sets.',
    list: ['Heavy: Tricep Pressdown of choice x8', 'Light: Overhead Tricep Extension of choice x20', '2 to 3 sets'] }];
// the exercises inside an arm finisher, written out so people know what to do
const armHtml = a => a && a.list ? `<ul style="margin:6px 0 4px 20px;padding:0;font-size:15px;font-weight:600;line-height:1.5">${a.list.map(x => `<li>${x}</li>`).join('')}</ul>` : (a && a.how ? `<div style="font-weight:600;margin-top:4px">${a.how}</div>` : '');
(function(){
  const st = document.createElement('style');
  st.textContent = '.fwi{cursor:pointer;font-weight:800!important;font-size:15px!important;caret-color:transparent}.fwi::placeholder{font-weight:600}'
    + '#fwp{position:absolute;z-index:9999;background:#12161F;color:#fff;border-radius:12px;padding:12px;box-shadow:0 10px 30px rgba(0,0,0,.35);display:none;width:min(330px,94vw);font-family:Montserrat,sans-serif}'
    + '#fwp .cur{font-family:"Bebas Neue";font-size:26px;letter-spacing:.04em;margin-bottom:8px;min-height:30px}#fwp .cur small{display:block;font:600 12px Montserrat,sans-serif;opacity:.75;letter-spacing:0}'
    + '#fwp .ws{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}#fwp button{font:800 16px Montserrat,sans-serif;padding:13px 0;border-radius:8px;border:0;cursor:pointer;margin:0}'
    + '#fwp .act{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:8px}#fwp .act button{background:#2C3446;color:#fff;font-size:13px;padding:11px 0}#fwp .act .ok{background:#EB5345}#fwp .tip{font-size:11px;opacity:.7;margin-top:6px}';
  document.head.appendChild(st);
  const P = document.createElement('div'); P.id = 'fwp';
  P.innerHTML = '<div class="cur"></div><div class="ws">' + Object.keys(WHEELS).map(k => `<button data-k="${k}" style="background:${WCOL[k][0]};color:${WCOL[k][1]}">${k}</button>`).join('')
    + '</div><div class="act"><button data-a="undo">Undo</button><button data-a="clear">Clear</button><button data-a="ok" class="ok">Done</button></div><div class="tip">Tap up to 4 wheels, any mix.</div>';
  let tgt = null, cur = [];
  const draw = () => { P.querySelector('.cur').innerHTML = cur.length ? `${cur.join(' + ')}<small>${wSum(cur.join('+')).toFixed(3)} kg·m²</small>` : 'Pick Wheels<small>0 kg·m²</small>'; };
  const put = () => { if (!tgt) return; tgt.value = cur.join(' + '); tgt.dispatchEvent(new Event('input', { bubbles: true })); tgt.dispatchEvent(new Event('change', { bubbles: true })); };
  const close = () => { P.style.display = 'none'; tgt = null; };
  const open = inp => { if (!P.isConnected) document.body.appendChild(P); tgt = inp; cur = inp.value ? inp.value.split('+').map(s => s.trim()).filter(k => WHEELS[k]) : [];
    if (!cur.length && /[A-Z]/.test(inp.placeholder) && inp.placeholder !== 'Wheels') cur = inp.placeholder.split('+').map(s => s.trim()).filter(k => WHEELS[k]);
    draw(); put(); P.style.display = 'block'; const r = inp.getBoundingClientRect(), w = P.offsetWidth;
    P.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + scrollX)) + 'px'; P.style.top = (r.bottom + scrollY + 6) + 'px'; };
  P.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) { if (cur.length < 4) cur.push(b.dataset.k); }
    else if (b.dataset.a === 'undo') cur.pop(); else if (b.dataset.a === 'clear') cur = []; else if (b.dataset.a === 'ok') { put(); return close(); }
    draw(); put(); });
  document.addEventListener('click', e => { const i = e.target.closest('.fwi'); if (i) { e.preventDefault(); return open(i); } if (tgt && !e.target.closest('#fwp')) close(); }, true);
  document.addEventListener('focusin', e => { if (e.target.classList && e.target.classList.contains('fwi')) e.target.blur(); });
  // turn the weight boxes of K-Pulley / K-Box cards into wheel pickers
  const fwify = () => { if (typeof items === 'undefined') return;
    document.querySelectorAll('.ex[data-idx]').forEach(card => { const it = items[+card.dataset.idx]; if (!it || !isFW(it.exercise)) return;
      card.querySelectorAll('[data-w]').forEach(inp => { if (inp.classList.contains('fwi')) return;
        const v = inp.value, ph = inp.placeholder; inp.type = 'text'; inp.readOnly = true; inp.inputMode = 'none'; inp.classList.add('fwi'); inp.title = 'Wheels (tap to pick)';
        if (v && !/[A-Z]/.test(v)) inp.value = isInertia(v) ? wCombo(v) : ''; inp.placeholder = isInertia(ph) ? wCombo(ph) : 'Wheels'; });
      card.querySelectorAll('.sethdr span').forEach(s => { if (/^Weight/.test(s.textContent)) s.firstChild.nodeValue = 'Wheels '; }); }); };
  let q = 0; new MutationObserver(() => { cancelAnimationFrame(q); q = requestAnimationFrame(fwify); }).observe(document.documentElement, { childList: true, subtree: true });
})();

// ===== ONE WORKOUT PER MEMBER PER DAY =====
// Coach Board, a second coach, the iPad and the member's phone all save into the same workout for the day.
// Same lift + same set number = one row; the latest number typed replaces the old one, nothing adds up twice.
const dayStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.toISOString(); };
const notesObj = s => { try { return typeof s === 'string' ? JSON.parse(s || '{}') || {} : (s || {}); } catch (e) { return { text: String(s) }; } };
function mergeNotes(oldS, newS) {
  const a = notesObj(oldS), b = notesObj(newS), out = { ...a };
  const key = (k, x) => x && typeof x === 'object' ? [x.exercise_id, x.set ?? '', /notes$/.test(k) ? x.note : ''].join('|') : JSON.stringify(x);
  for (const [k, v] of Object.entries(b)) {
    if (Array.isArray(v)) { const nk = new Set(v.map(x => key(k, x))); out[k] = [...(Array.isArray(a[k]) ? a[k] : []).filter(x => !nk.has(key(k, x))), ...v]; }
    else if (k === 'source') out.source = [...new Set([...String(a.source || '').split(' + '), String(v)].filter(Boolean))].join(' + ');
    else if (v != null && v !== '') out[k] = v;
  }
  return JSON.stringify(out);
}
async function dayWorkout(mid, f) {
  const first = async () => (await sb.from('workout_logs').select('id,notes,readiness_id').eq('member_id', mid).gte('created_at', dayStart()).order('created_at').limit(1)).data?.[0];
  let w = await first();
  if (!w) {
    const { data: mine, error } = await sb.from('workout_logs').insert(f).select().single();
    if (error) return { error };
    w = await first();
    if (!w || w.id === mine.id) return { id: mine.id };
    await sb.from('workout_logs').delete().eq('id', mine.id);   // two screens saved at the same second: keep the first one
  }
  const up = { notes: mergeNotes(w.notes, f.notes) }; if (!w.readiness_id && f.readiness_id) up.readiness_id = f.readiness_id;
  await sb.from('workout_logs').update(up).eq('id', w.id);
  return { id: w.id };
}
async function putSets(wlId, mid, rows) {
  const { data: have } = await sb.from('set_logs').select('id,exercise_id,set_number').eq('workout_log_id', wlId);
  const at = {}; (have || []).forEach(h => at[h.exercise_id + '|' + h.set_number] = h.id);
  const ids = [], add = []; let bad = 0;
  for (const [i, r] of rows.entries()) { const id = at[r.exercise_id + '|' + r.set_number];
    if (id) { const { error } = await sb.from('set_logs').update({ weight: r.weight, reps: r.reps }).eq('id', id); if (error) bad++; else ids[i] = id; }
    else add.push(i); }
  if (add.length) { const { data: ins, error } = await sb.from('set_logs').insert(add.map(i => ({ exercise_id: rows[i].exercise_id, set_number: rows[i].set_number, weight: rows[i].weight, reps: rows[i].reps, workout_log_id: wlId, member_id: mid }))).select('id');
    if (error) bad += add.length; else add.forEach((i, j) => ids[i] = (ins || [])[j]?.id); }
  return { ids, bad };
}

// which machine they used last time (Ancore X, Ancore Pro, Cable), read from that workout's saved setup buttons, swap tool or setup note (Rich, Dec 10)
let TOOLMAP = {};
const toolTag = t => { t = String(t || '').replace(/\b[12]\s*Cables?\b/gi, ''); return /ANCORE\s*X/i.test(t) ? 'Ancore X' : /ANCORE\s*PRO/i.test(t) ? 'Ancore Pro' : /CABLE/i.test(t) ? 'Cable' : ''; };
// lat pulldown / pull attachments in history: straight bar, 2 handles, 2:1 or 1 cable (Rich, Dec 14)
const gripTag = t => { t = String(t || ''); const p = []; if (/Straight\s*Bar/i.test(t)) p.push('Straight Bar'); if (/\b2\s*Handles?/i.test(t)) p.push('2 Handles'); if (/V[\s-]*(Bar|Handle)/i.test(t)) p.push('V Handle'); if (/2\s*:\s*1/.test(t)) p.push('2:1'); else if (/\b1\s*Cable/i.test(t)) p.push('1 Cable'); return p.join(' · '); };
// skater / 1 leg squat setup in history: counter weight, box, pads (Rich, Dec 11)
const skTag = t => { t = String(t || ''); const p = [], cw = t.match(/(\d)\s*x\s*(\d+)\s*lb\s*(Plate|DB)/i);
  if (/No Counter Weight/i.test(t)) p.push('No Counter Wt'); else if (cw) p.push(`${cw[1]} x ${cw[2]} lb${/DB/i.test(cw[3]) ? ' DB' : ''}`);
  if (/\bBox\b/i.test(t.replace(/No Box/gi, '').replace(/1 Box = 2 Pads/gi, ''))) p.push('Box');
  const pd = t.match(/(\d)\s*Pads?\b/i); if (pd) p.push(`${pd[1]} Pad${pd[1] === '1' ? '' : 's'}`);
  return p.join(' + '); };
const toolOf = (wl, ex) => (wl && ex && TOOLMAP[wl + '|' + ex]) || '';
const toolSfx = (wl, ex) => { const t = toolOf(wl, ex); return t ? ` (${t})` : ''; };
async function loadTools(db, wlIds){ wlIds = [...new Set((wlIds || []).filter(Boolean))].filter(id => !TOOLMAP['w' + id]);
  for (let i = 0; i < wlIds.length; i += 100) { const { data } = await db.from('workout_logs').select('id,notes').in('id', wlIds.slice(i, i + 100));
    (data || []).forEach(w => { TOOLMAP['w' + w.id] = 1; let x; try { x = JSON.parse(w.notes || '{}'); } catch (e) { return; } if (!x) return;
      const put = (ex, t) => { const l = [toolTag(t), gripTag(t), skTag(t), /SSB/i.test(t) ? 'SSB' : /DB\s*(Load|\(Holding)/i.test(t) ? 'DB' : ''].filter(Boolean).join(', '); if (ex && l && !TOOLMAP[w.id + '|' + ex]) TOOLMAP[w.id + '|' + ex] = l; };
      (x.setup || []).forEach(s => put(s.exercise_id, (s.setup || []).join(' ')));
      (x.mods || []).forEach(m => put(m.swapped_to_id || m.exercise_id, m.tool));
      (x.notes || []).forEach(n => put(n.exercise_id, n.note)); }); } }
