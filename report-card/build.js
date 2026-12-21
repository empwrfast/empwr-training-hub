// EMPWR report card builder. Turns logged lifts (old programming sheets + the hub) into report card data.
// No member data lives in this file. Used by review.html (staff only) and by the bulk import.
(function (root) {
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const mon = d => { const [y, m] = d.split('-'); return `${MON[+m - 1]} ${y}`; };
  const NOT_WEIGHT = /CHIN|PULL ?UP|PULLUP|HOLD|PLANK|CARRY|JUMP|SPRINT|BIKE|ROW(ER|ING)? MACHINE|ERG|VERSA|SLED|TREADMILL|WOODWAY|TRUEFORM|DIST|RUN\b|CRAWL|THROW|TOSS|SLAM|BAND\b/;
  const STOP = new Set(['W', 'WITH', 'ON', 'THE', 'A', 'AND', 'TO', 'OF', 'EACH', 'SIDE', 'E', 'IN', 'FROM', 'FOR', 'X']);
  const SYN = [[/DUMBBELLS?/g, 'DB'], [/KETTLEBELLS?/g, 'KB'], [/BABELL|BARBELL/g, 'BB'], [/REAR FOOT ELEVATED/g, 'RFE'], [/FRONT FOOT ELEVATED/g, 'FFE'],
    [/\bSS\b/g, 'SPLIT SQUAT'], [/ALTERNATING|ALTERNATE/g, 'ALT'], [/PULL ?DOWN|PULLDONW|PULLDWN/g, 'PULLDOWN'], [/DEA?D?L[IF]+T|DEALIFT|DEADLFIT/g, 'DEADLIFT'],
    [/SAFETY ?BAR|\bSSB\b/g, 'SSB'], [/LOWBOX/g, 'LOW BOX'], [/W\//g, ' '], [/HIP-?LIFT/g, 'HIP LIFT'], [/1 ?ARM|ONE ARM|SINGLE ARM/g, '1A'], [/1 ?LEG|SINGLE LEG/g, '1L']];
  function key(name) {
    let s = (name || '').toUpperCase().split('--')[0].replace(/\(.*?\)/g, ' ');
    for (const [a, b] of SYN) s = s.replace(a, b);
    return s.replace(/[^A-Z0-9 ]/g, ' ').split(/\s+/).filter(t => t && !STOP.has(t)).join(' ');
  }
  const SHORT = [[/REVERSE LUNGE/, 'Reverse Lunge'], [/SKATER SQUAT/, 'Skater Squat'], [/HIP THRUST/, 'Hip Thrust'], [/SPLIT SQUAT/, 'Split Squat'], [/ZERCHER/, 'Zercher Squat'],
    [/SSB.*SQUAT|SQUAT.*SSB/, 'Squat'], [/GOBLET/, 'Goblet Squat'], [/SQUAT/, 'Squat'], [/TRAP BAR|HEX/, 'Deadlift'], [/RDL|ROMANIAN/, 'RDL'], [/DEADLIFT/, 'Deadlift'],
    [/INCLINE.*BENCH|INCLINE.*PRESS/, 'Incline Press'], [/DB.*BENCH|BENCH.*DB/, 'DB Bench'], [/BENCH/, 'Bench Press'], [/LANDMINE/, 'Landmine Press'], [/SHOULDER PRESS|OVERHEAD|\bOH\b.*PRESS/, 'Shoulder Press'],
    [/PULLDOWN/, 'Lat Pulldown'], [/ROW/, 'Row'], [/LUNGE/, 'Lunge'], [/STEP ?UP/, 'Step-Up'], [/CURL/, 'Curl'], [/PRESS/, 'Press']];
  const short = (n, k) => { for (const [re, s] of SHORT) if (re.test(k)) return s; return n.split(' ').slice(0, 2).join(' '); };
  const LIFE = [[/LUNGE|SPLIT SQUAT|STEP ?UP/, 'Steady legs for stairs, hills and getting up off the floor.'], [/SQUAT/, 'Strong legs for sitting, standing and carrying anything.'],
    [/DEADLIFT|RDL/, 'Picking up kids, groceries and luggage feels easy.'], [/HIP THRUST|HIP LIFT|BRIDGE/, 'Strong hips for lifting, climbing and standing tall.'],
    [/BENCH|PUSH ?UP|FLOOR PRESS/, 'Pushing strength for heavy doors and carts.'], [/PRESS/, 'Strong shoulders for putting things up on high shelves.'],
    [/ROW|PULLDOWN/, 'A strong back for good posture and carrying bags.'], [/CURL/, 'Strong arms for carrying and lifting.']];
  const life = k => { for (const [re, s] of LIFE) if (re.test(k)) return s; return 'Strength you use every day.'; };
  const MAIN = /REVERSE LUNGE|SKATER SQUAT|HIP THRUST|BENCH|SQUAT|DEADLIFT|SPLIT SQUAT|PRESS|LUNGE/;
  const e5 = (w, r) => w * (30 + (r || 5)) / 35;
  const lb = w => `${Math.round(w * 10) / 10}`.replace(/\.0$/, '');
  const fmt = (w, r) => r ? `${lb(w)} lb x ${r}` : `${lb(w)} lb`;
  const fmtS = (w, r) => r ? `${lb(w)} x ${r}` : `${lb(w)}`;
  const rating = p => p >= 15 ? 'Strong' : p >= 5 ? 'Getting There' : 'Next Up';
  const days = (a, b) => (new Date(b) - new Date(a)) / 864e5;

  function lifts(entries) {
    const g = {};
    for (const e of entries) {
      if (!e.w || e.w <= 0) continue;
      const k = key(e.lift); if (!k || NOT_WEIGHT.test(k)) continue;
      const r = e.r && e.r <= 30 ? e.r : null;
      (g[k] = g[k] || { k, names: {}, es: [], hub: false, main: false }).es.push({ ...e, r, s: e5(e.w, r) });
      g[k].names[e.lift] = (g[k].names[e.lift] || 0) + (e.src === 'HUB' ? 100 : 1);
      if (e.src === 'HUB') g[k].hub = true;
      if (e.lab === 'A1' || e.src === 'HUB') g[k].main = g[k].main || MAIN.test(k);
    }
    const out = [];
    for (const x of Object.values(g)) {
      // drop numbers that don't fit the rest of this lift (typos, wrong row, reps typed as weight)
      const ws = x.es.map(e => e.w).sort((a, b) => a - b), med = ws[Math.floor(ws.length / 2)];
      const dropped = x.es.filter(e => e.w < med * 0.5 || e.w > med * 2);
      x.es = x.es.filter(e => e.w >= med * 0.5 && e.w <= med * 2);
      if (x.es.length < 3 && !x.hub) continue;
      x.es.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : b.s - a.s);
      const first = x.es[0]; const firstDay = x.es.filter(e => e.d === first.d).sort((a, b) => b.s - a.s)[0];
      const later = x.es.filter(e => days(first.d, e.d) >= 21);
      if (!later.length) continue;
      const best = later.reduce((a, b) => b.s > a.s ? b : a);
      const pct = Math.round((best.s - firstDay.s) / firstDay.s * 100);
      if (pct <= 0) continue;
      if (pct > 120 && !x.hub) continue;
      const withReps = x.es.filter(e => e.rw && e.r >= 10);
      const maxr = withReps.length ? withReps.reduce((a, b) => (b.r > a.r || (b.r === a.r && b.w > a.w)) ? b : a) : null;
      const name = Object.entries(x.names).sort((a, b) => b[1] - a[1])[0][0].split('--')[0].replace(/\s+-\s*$/, '').trim();
      const flags = [];
      if (dropped.length) flags.push(`ignored ${dropped.length} odd number${dropped.length > 1 ? 's' : ''} (${dropped.map(e => e.w).join(', ')})`);
      if (pct > 150) flags.push(`big jump +${pct}%`);
      if (!firstDay.rw && !best.rw) flags.push('reps taken from the program, not logged');
      if (x.es.some(e => e.conf === 'guess')) flags.push('sheet name was a guess');
      if (x.es.some(e => e.kg)) flags.push('converted from kg');
      out.push({ k: x.k, name, short: short(name, x.k), first: firstDay, best, pct, maxr, n: x.es.length, span: days(firstDay.d, best.d), main: x.main, hub: x.hub, flags });
    }
    return out;
  }

  function buildOne(m, entries, today) {
    const L = lifts(entries);
    const all = entries.map(e => e.d).sort();
    const firstSeen = [m.start_date, all[0]].filter(Boolean).sort()[0];
    const status = !L.length ? 'no lifts to compare' : (!all.length || days(all[0], today) < 90) ? 'under 3 months of logs' : L.length < 2 ? 'only 1 lift to compare' : 'ready';
    const score = x => (x.main ? 1000 : 0) + Math.min(x.pct, 120) + Math.min(x.n, 20);
    const sorted = [...L].sort((a, b) => score(b) - score(a));
    const used = new Set();
    const take = (arr, n) => { const o = []; for (const x of arr) { if (o.length >= n) break; if (used.has(x.short)) continue; used.add(x.short); o.push(x); } return o; };
    const strength = take(sorted, 3);
    const long = take([...L].sort((a, b) => b.span - a.span), 2);
    const rest = take([...L].sort((a, b) => b.pct - a.pct), 6);
    const cardOf = x => {
      const extra = {};
      if (x.maxr && !(x.maxr.w === x.best.w && x.maxr.r === x.best.r)) extra.max = `${fmtS(x.maxr.w, x.maxr.r)} (${mon(x.maxr.d)})`;
      return [x.name, fmt(x.best.w, x.best.r), `Day 1: ${fmt(x.first.w, x.first.r)}`, `+${x.pct}%`, life(x.k), rating(x.pct), extra];
    };
    const avg = a => a.length ? Math.round(a.reduce((s, x) => s + x.pct, 0) / a.length) : 0;
    const top = [...strength, ...long];
    const since = mon(firstSeen);
    const heav = [...top].sort((a, b) => b.best.w - a.best.w);
    const M = {
      first: m.first_name, full: `${m.first_name} ${m.last_name}`, since, chips: [`Member Since ${since}`], month: mon(today),
      pct: avg(top), strength_pct: avg(strength), rp: null, rs: null, rr: null,
      hero: [...strength].sort((a, b) => b.pct - a.pct).slice(0, 2).map(x => [fmt(x.best.w, x.best.r), x.short, `Was ${fmtS(x.first.w, x.first.r)}`]),
      strength: strength.map(cardOf), long: long.map(cardOf),
      tiles: top.slice(0, 4).map(x => [x.short, fmtS(x.first.w, x.first.r), fmtS(x.best.w, x.best.r), `+${x.pct}%`]),
      awesome: heav.slice(0, 3).map(x => `Your ${x.short.toLowerCase()}. ${lb(x.best.w)} lb${x.best.r ? ` for ${x.best.r}` : ''}.`),
      improving: [...top].sort((a, b) => b.pct - a.pct).slice(0, 3).map(x => `${x.short}: ${fmtS(x.first.w, x.first.r)} to ${fmtS(x.best.w, x.best.r)}.`),
      next: [strength[0] ? `Keep building on your new ${lb(strength[0].best.w)} lb ${strength[0].short.toLowerCase()}.` : 'Keep logging every lift.', 'Test your jump on the force plates to set your starting line.', 'Do the 2 minute bike test so your next card shows your engine.'],
      pend_section: 'Power, Speed And Resiliency', pend_stat: 'Up next', pend_title: 'Your Starting Line Is Next',
      pending: 'Your first jump test and bike test set your starting line. Your next report card shows how far you have come.',
      review: [...top].sort((a, b) => b.pct - a.pct).slice(0, 2).map(x => `My ${x.short.toLowerCase()} went from ${fmt(x.first.w, x.first.r)} to ${fmt(x.best.w, x.best.r)}.`),
      log: rest.map(x => [x.name, '', `${fmt(x.first.w, x.first.r)} (${mon(x.first.d)})`, `${fmt(x.best.w, x.best.r)} (${mon(x.best.d)})`, x.best.w > x.first.w ? `+${lb(x.best.w - x.first.w)} lb` : `+${x.pct}%`]),
      auto: true, built: today,
      check: { status, flags: [...top, ...rest].flatMap(x => x.flags.map(f => `${x.name}: ${f}`)), lifts: L.length }
    };
    return M;
  }
  root.RCBuild = { key, lifts, buildOne };
  if (typeof module !== 'undefined') module.exports = root.RCBuild;
})(typeof window !== 'undefined' ? window : globalThis);
