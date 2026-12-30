// EMPWR training hub guard: run `node checks/guard.js` before every deploy.
// It fails if any page has a script error, or if any feature Rich asked for has gone missing.
// When a new feature ships, add a line here so nothing quietly disappears later.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const F = {
  tv: 'tv-workout.html', ipadres: 'ipad-resiliency.html', phoneres: 'phone-resiliency.html', coach: 'coach-session-log.html', builder: 'client-builder.html', member: 'ipad-log-lifts.html', prog: 'my-progress.html', fw: 'fw.js'
};
// [file, text that must be in it, what it is]
const MUST = [
  ['member', '<button class="fill" data-c="w">Apply To All ↓</button></span></div>${Array.from({length:nS}', 'Member: sled / measure rows have Apply To All'],
  ['member', "bsh.style.marginBottom = '24vh'", 'Member: band picker sits higher'],
  ['coach', "bsh.style.marginBottom = '24vh'", 'Coach: band picker sits higher'],
  ['fw', 'tvRepsOnyx', 'TV: reps onyx and bigger (style lives in fw.js)'],
  ['member', "insertAdjacentHTML('afterbegin', '<button id=\"mqgT\"", 'Member: Quick Grid toggle sits in the sticky tab bar'],
  ['tv', 'choose boxes: options side by side, tall', 'TV: Choose boxes lay clips side by side'],
  ['tv', 'clips stay vertical and whole', 'TV: video wall clips vertical, not cropped'],
  ['coach', 'qw.length ? hit(e) :', 'Coach: Modify search ignores the pills'],
  ['member', 'qw.length ? hit(e) :', 'Member: swap search ignores the pills'],
  ['coach', "['DB', 'SSB', 'Goblet']", 'Coach: Reverse Lunge load has Goblet'],
  ['member', "['DB', 'SSB', 'Goblet']", 'Member: Reverse Lunge load has Goblet'],
  ['tv', 'take the reps from the last normal week', 'TV: repeat week MAX base reps from the last normal week'],
  ['tv', 'Beat Last Week</span>', 'TV: repeat weeks (5+) show Beat Last Week on Resistance / Reinforce / skull'],
  ['tv', 'w2 = B > 4 ? B - 1 : 2', 'TV: repeat weeks use last week numbers'],
  ['coach', 'w2i = wk > 4 ? wk - 2 : 1', 'Coach: repeat weeks pre-fill last week weights'],
  ['member', 'w2i = wk > 4 ? wk - 2 : 1', 'Member: repeat weeks pre-fill last week weights'],
  ['tv', 'what about the other screens', 'TV: video wall on every page with clips except Release, Resiliency, Reactive'],
  ['tv', 'RESISTANCE VIDEO WALL (Rich, Dec 23)', 'TV: Resistance pages show the list + video wall, one column per path'],
  ['tv', 'everyone on one screen (Rich, Dec 23)', 'TV: PR celebrations show everyone on one screen'],
  ['coach', 'whichever side of set 1 was filled fills both sides', 'Coach: Apply To All fills L & R'],
  ['member', 'one side filled fills both sides, same reps', 'Member: Apply To All fills L & R'],
  ['coach', "nm && ISO_RX.test(nm) ? 's' : ''", 'Coach: holds show seconds in last time'],
  ['tv', "${b.reps}${ISO_RX.test(l.exercise) ? 's' : ''}", 'TV: holds show seconds'],
  ['coach', 'saveCore(true, i)', 'Coach: Next Section saves that section (PR celebration per section)'],
  ['coach', 'data-g="lload"', 'Coach: lunge load DB / SSB on the card'],
  // TV
  ['tv', "document.body.classList.toggle('fewpage'", 'TV: 1-2 exercise pages fill the screen'],
  ['tv', 'Med Ball Slam stays a choice in the Coach Log', 'TV: Mon/Tue A4 shows Ski Erg only'],
  ['tv', 'each row shrinks its text until nothing overlaps', 'TV: A section never overlaps'],
  ['tv', 'body.jpage #lifts > .lift, body.jpage #lifts > .choose{flex:1 1 0', 'TV: Reactive drills fill the screen'],
  ['tv', "Any \"more\" is a PR", 'TV: PR on any more (weight, reps, volume, total reps, sets)'],
  ['tv', "sb.channel('prx-sets')", 'TV: PR check the moment sets save'],
  ['tv', 'const PRESET_W = 728, PRESETS', 'TV: Rich layout for Mon/Tue A section'],
  ['tv', 'the demo clips are the full height of their lift', 'TV: clips full height, intensity word fills the box'],
  ['tv', 'w4Txt(m.id, l)', 'TV: week 4 numbers next to initials'],
  ['member', 'wk3Max', 'member app: week 4 wk 3 top wt + wk 2 wt'],
  ['tv', 'Reps<br>1 Set x Minimum ${lo} Reps, Maximum ${hi}', 'TV: week 4 scheme'],
  ['fw', 'KB defaults to KG', 'kettlebell cards start on KG'],
  ['member', 'msc = el.closest', 'member app: rower / ski pad in seconds'],
  ['tv', 'prCelebrate', 'PR celebration: confetti + name + one of Rich lines on the TV'],
  ['fw', 'METRONOME', 'tap-to-play 60 BPM metronome where a tempo says Metronome'],
  ['member', 'mqgDraw', 'member app: Quick Grid (every lift in the section on one screen)'],
  ['member', "['Ancore X', 'Cable Machine (Atlantis)', 'Ancore Pro']", 'member app: cable machine pick'],
  ['member', 'data-g="pbox"', 'member app: elevated pushup box height'],
  ['fw', 'boxTag', 'box height shows in history'],
  ['tv', 'fr1', '1-on-1 TV foam roll = just the titled clips'],
  ['tv', "sec(1, 'Warm-Up', rest1)", '1-on-1 TV shows the whole warm-up'],
  ['tv', 'if (is1on1(p)) return clientRows(p);', '1-on-1 casts to the Coach Board TV (their own program)'],
  ['tv', 'empwr1on1Mids', '1-on-1 TV shows only the client numbers'],
  ['tv', 'pickSlot', 'TV never switches session on its own; a pick holds all day'],
  ['tv', 'slotOf[x.session_id]', '7AM people never show on the 8AM board (matched by session slot)'],
  ['tv', 'let ids = [...new Set([...(ro || []), ...lg]', 'board people = session list + logs under this session only'],
  ['tv', 'only people logged into THIS session show', 'board shows only people logged into this session (no regulars, no other sessions)'],
  ['tv', 'comboId', 'history for split names (chin-up / lat pulldown)'],
  ['tv', 'bestFor', 'pulldown vs chin-up history pick'],
  ['tv', 'relOf', 'history from the same lift under another name (old combo names)'],
  ['tv', '#lifts .rlog{display:none!important}', 'no CTA / QR banner on the Resiliency screen'],
  ['tv', 'modFor', 'last time\'s modification shown small under the initials (e.g. cable press · Ancore X)'],
  ['tv', 'fitNames', 'lift names as big as they fit'],
  ['tv', 'trimNames', 'names never cut off'],
  ['tv', 'TEMPO_RX', 'red tempo badge'],
  ['tv', 'if (sc) sc.style.fontSize = f+', 'reps as big as the lift name'],
  ['tv', '.lift .scheme .sn2.tmp{display:block', 'tempo badge right under the reps'],
  ['tv', "#lifts[data-vn='1'] .lift .lv", 'clip size by how many lifts are on the page'],
  ['tv', 'stc', 'Heavy / Fast cue column'],
  ['tv', '#lifts .pairbox .lift.hasvid:not(.stk)', 'path cards keep names big next to clips'],
  ['tv', 'lift stk${gap?\' gap\':\'\'}${vidOf(r)', 'clips on A / B choice lifts (hyper / DB deadlift)'],
  ['tv', "addEventListener('loadedmetadata'", 'names refit after clips load'],
  ['tv', 'lvd', 'two labelled clips side by side (SSB | DB)'],
  ['tv', 'aside,#lifts .qrrow{display:none', 'no side panel: no QR, Logged Today, PRs'],
  ['tv', '#lifts .lift .lv{height:22vh', 'bigger demo clips'],
  // Coach Log
  ['coach', 'Did Last Time:', 'choice lifts: which option they did last time'],
  ['coach', 'isMax2', 'week 4: 3 sets at wk 3 top wt + max reps at wk 2 wt, both shown'],
  ['coach', 'LOAD GOES IN ✎ MODIFY', 'reverse lunge: setting on card, load in Modify'],
  ['coach', "sec ? 'Seconds'", 'rower / ski pad in seconds, not lb'],
  ['builder', 'bestMatches', '1-on-1 builder: any name, matched to the closest library exercise or added new'],
  ['coach', "['Ancore X', 'Cable Machine (Atlantis)', 'Ancore Pro']", 'every cable row: Ancore X, Cable Machine (Atlantis), Ancore Pro'],
  ['coach', 'data-g="pbox"', 'elevated pushup box height (24 18 12 6 3, stackable)'],
  ['coach', 'modbar', '1-on-1: Progress Or Modify bar under every exercise'],
  ['coach', 'wuCard', '1-on-1 Coach Log shows the whole workout (rolling, warm-up tick cards)'],
  ['coach', 'mids: picked.map(p => p.id)', '1-on-1 sends its section and client to the TV'],
  ['coach', 'if (picked && picked.length) syncRoster();', 'board people always sync to the TV list (also after Pick Up)'],
  ['coach', 'Apply To All', 'Apply To All fills empty boxes from the latest set'],
  ['coach', 'CP.html', '0-3 chin-up progression tick'],
  ['coach', 'CP.collect', 'chin-up progression saves'],
  ['coach', 'PM.html', 'last modification + Use Again'],
  ['coach', 'tmpbar', 'red tempo bar under the lift name'],
  ['coach', 'tempo: tmpOf(it)', 'tempo saved with modifications'],
  ['coach', 'mtitle', 'swapped lift becomes the title, programmed lift underneath'],
  ['coach', 'SSB (Holding Rack)', 'glider reverse lunge load picker'],
  ['coach', 'WALLSIT', '1 leg wall sit for time'],
  ['coach', 'max_30', 'final week max-in-30s rule'],
  ['coach', 'swapped_to_id', 'modification record'],
  // Member app
  ['member', 'Next ▸', 'number pad Next goes to the next set, same field'],
  ['member', 'copyRow', 'Apply To All in the number pad'],
  ['member', 'Last Time You Used', 'machine picker remembers last machine'],
  ['member', 'CP.html', '0-3 chin-up progression tick'],
  ['member', 'PM.html', 'last modification + Use Again'],
  ['member', 'tmpb', 'tempo badge'],
  ['member', 'tempo: ((String(it.reps', 'tempo saved with modifications'],
  ['member', 'Instead Of', 'swapped lift becomes the title'],
  ['member', "g('lset'", 'glider reverse lunge setting (load in Modify)'],
  ['member', 'exvids', 'two labelled clips'],
  ['member', '<details class="vdet"><summary>▶ Watch Demo</summary>', 'demo clips start closed, tap to open'],
  ['member', 'height:260px', 'bigger demo clip'],
  // My Progress
  ['prog', 'isTmp', 'tempo weeks left out of est. 5RM and heaviest'],
  ['prog', 'Tempo Week', 'tempo week label'],
  ['prog', "eq('session_id', s.id)", 'My Progress: Program loads one session at a time (lifts never cut off at 1,000 rows)'],
  ['prog', "the phase we're in now", 'My Progress: Program opens on the current phase, day and week'],
  ['prog', '(archive|1-on-1)', 'My Progress: archive and 1-on-1 blocks hidden from members'],
  ['prog', "P.blocks.map(x =>", 'My Progress: phases listed oldest to newest'],
  ['prog', 'one workout per day, no class times', 'My Progress: no session times on the Program tab'],
  ['prog', 'data-go="start"', 'My Progress: Start At The Beginning / Where I Left Off'],
  ['prog', "'%RESISTANCE%'", 'My Progress: warm-up-only days stay hidden'],
  // Cardio tracker (iPad + phone)
  ['ipadres', "f('pace', 'Avg Pace /500m'", 'Concept 2 rower / ski: avg watts, pace, stroke rate'],
  ['ipadres', "f('top_speed', 'Top Speed (mph)'", 'Woodway: top speed instead of cals'],
  ['ipadres', 'Did A Different Protocol? Tap Here', 'different protocol button right under the last-time line'],
  ['ipadres', "d: 'Short Bursts, About 30s'", 'Battery / Fire / Power with a short description'],
  ['ipadres', '<th>Sets</th>', 'history shows how many sets got that output'],
  ['ipadres', 'To Beat Your Best: Hit', 'per-set target to pace 30/30 off the console'],
  ['phoneres', "f('pace', 'Avg Pace /500m'", 'phone: Concept 2 numbers'],
  ['phoneres', "f('top_speed', 'Top Speed (mph)'", 'phone: Woodway top speed'],
  // shared
  ['fw', 'const CP', 'chin-up progression module'],
  ['fw', 'const PM', 'previous modification module'],
  ['fw', 'gripTag', 'attachment tags in history'],
];
let bad = 0; const say = (ok, m) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + m); };
const src = {}; for (const [k, f] of Object.entries(F)) src[k] = fs.readFileSync(path.join(root, f), 'utf8');
// 1. every script parses
for (const [k, f] of Object.entries(F)) {
  const blocks = f.endsWith('.js') ? [src[k]] : [...src[k].matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  blocks.forEach((b, i) => { try { new vm.Script(b, { filename: `${f}#${i}` }); } catch (e) { say(false, `${f} script ${i}: ${e.message}`); } });
}
say(true, 'scripts parse');
// 2. every feature still there
for (const [k, t, why] of MUST) say(src[k].includes(t), `${F[k]}: ${why}`);
// 3. all pages load the same fw.js version
const v = [...new Set(['tv', 'coach', 'member', 'prog'].map(k => (src[k].match(/fw\.js\?v=([\w-]+)/) || [])[1]))];
say(v.length === 1 && v[0], `fw.js version matches on every page (${v.join(', ')})`);
console.log(bad ? `\n${bad} problem(s). Do not deploy.` : '\nAll good.'); process.exit(bad ? 1 : 0);
