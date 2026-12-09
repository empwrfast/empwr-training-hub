// EMPWR shared sign-in (email code). Load after supabase-js, before the page script.
//   <script src="auth.js" data-mode="staff"></script>   iPad, Coach Board, TV: signed in once with the EMPWR device email
//   <script src="auth.js" data-mode="member"></script>  member portal: the page calls EMPWR.start()
(function () {
  const URL = 'https://utljgnuieyjdqclfiwqz.supabase.co';
  const KEY = 'sb_publishable_2nvvJMGijP5Q2OKHZMphEg_fVhCMeW3';
  const mode = (document.currentScript && document.currentScript.dataset.mode) || 'staff';
  const sb = supabase.createClient(URL, KEY, { db: { schema: 'sgpt' }, auth: { persistSession: true, autoRefreshToken: true } });

  const css = `
  #ea{position:fixed;inset:0;z-index:9999;background:#12161F;color:#fff;display:flex;align-items:center;justify-content:center;padding:20px;font-family:Montserrat,sans-serif}
  #ea .bx{width:100%;max-width:420px;text-align:center}
  #ea img{height:56px;margin:0 auto 26px;display:block}
  #ea h1{font-family:'Bebas Neue';font-size:42px;letter-spacing:.04em;line-height:1;margin:0}
  #ea h2{font-family:'Mr Dafoe';font-weight:400;font-size:34px;margin:2px 0 18px;color:#EB5345}
  #ea p{font-size:14px;line-height:1.45;opacity:.8;margin:0 0 14px}
  #ea input{font:600 18px Montserrat,sans-serif;width:100%;padding:14px;border-radius:10px;border:1px solid #2C3446;background:#1C2230;color:#fff;text-align:center;box-sizing:border-box}
  #ea input.code{font-family:'Bebas Neue';font-size:40px;letter-spacing:.35em}
  #ea button{font-family:'Bebas Neue';font-size:24px;letter-spacing:.05em;width:100%;padding:13px;border:0;border-radius:10px;background:#EB5345;color:#fff;cursor:pointer;margin-top:12px}
  #ea button.ln{background:none;font:600 13px Montserrat,sans-serif;text-decoration:underline;opacity:.7;margin-top:14px}
  #ea .err{color:#FF8A80;font-size:13px;min-height:18px;margin-top:10px}
  #ea .hidden{display:none}`;

  function overlay(title, sub, note) {
    if (!document.getElementById('ea-css')) { const s = document.createElement('style'); s.id = 'ea-css'; s.textContent = css; document.head.appendChild(s); }
    let o = document.getElementById('ea'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'ea';
    o.innerHTML = `<div class="bx"><img src="empwr-logo-en-tag-white.svg" alt="EMPWR Fitness and Sports Training">
      <h1>${title}</h1><h2>${sub}</h2><p id="ea-note">${note}</p>
      <div id="ea-s1"><input id="ea-email" type="email" inputmode="email" autocomplete="email" placeholder="Your email">
        <button id="ea-send">Send My Code</button></div>
      <div id="ea-s2" class="hidden"><input id="ea-code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="······">
        <button id="ea-go">Sign In</button><button class="ln" id="ea-back">Use a different email</button></div>
      <div class="err" id="ea-err"></div></div>`;
    document.body.appendChild(o);
    return o;
  }
  const $ = id => document.getElementById(id);

  function signInFlow(title, sub, note) {
    return new Promise(resolve => {
      overlay(title, sub, note);
      let email = '';
      const err = t => $('ea-err').textContent = t || '';
      $('ea-send').onclick = async () => {
        email = $('ea-email').value.trim().toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(email)) return err('Enter your email.');
        $('ea-send').disabled = true; err('');
        const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
        $('ea-send').disabled = false;
        if (error) return err(/rate|seconds/i.test(error.message) ? 'Hang on a minute, then try again.' : 'Could not send the code. Try again.');
        $('ea-note').textContent = mode === 'member'
          ? `If you have portal access, a 6-digit code is on its way to ${email}. If not, your request just went to EMPWR and we'll let you know once you're in.`
          : `Check ${email} for a 6-digit code.`;
        $('ea-s1').classList.add('hidden'); $('ea-s2').classList.remove('hidden'); $('ea-code').focus();
      };
      $('ea-email').onkeydown = e => { if (e.key === 'Enter') $('ea-send').click(); };
      $('ea-back').onclick = () => { $('ea-s2').classList.add('hidden'); $('ea-s1').classList.remove('hidden'); $('ea-note').textContent = note; err(''); };
      $('ea-code').oninput = e => { e.target.value = e.target.value.replace(/\D/g, ''); if (e.target.value.length === 6) $('ea-go').click(); };
      $('ea-go').onclick = async () => {
        const token = $('ea-code').value.trim();
        if (token.length !== 6) return err('Enter the 6 digits.');
        $('ea-go').disabled = true; err('');
        const { error } = await sb.auth.verifyOtp({ email, token, type: 'email' });
        $('ea-go').disabled = false;
        if (error) return err('That code did not work. Check it or send a new one.');
        resolve();
      };
    });
  }

  // Coach sign-in (no email): type your first name, then your 4 to 6 digit code. First time, you pick the code.
  function coachFlow(note) {
    return new Promise(resolve => {
      overlay('EMPWR Coach Sign-In', 'One Time Per Device', note || 'Type your first name to sign this device in.');
      $('ea-s1').innerHTML = `<input id="ea-name" type="text" autocomplete="off" autocapitalize="words" placeholder="Your first name"><button id="ea-next">Next</button>`;
      $('ea-s2').innerHTML = `<p id="ea-ask" style="opacity:1;font-weight:600"></p><input id="ea-pin" class="code" type="password" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="····">
        <input id="ea-pin2" class="code hidden" type="password" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="Again" style="margin-top:10px">
        <button id="ea-in">Sign In</button><button class="ln" id="ea-notme">Not you?</button>`;
      const box = $('ea').querySelector('.bx'); box.insertAdjacentHTML('beforeend', '<button class="ln" id="ea-mail">Use an email code instead</button>');
      const err = t => $('ea-err').textContent = t || '';
      let coach = null, first = false;
      $('ea-mail').onclick = () => resolve('email');
      $('ea-name').onkeydown = e => { if (e.key === 'Enter') $('ea-next').click(); };
      $('ea-next').onclick = async () => {
        const v = $('ea-name').value.trim(); if (!v) return err('Type your first name.');
        $('ea-next').disabled = true; err('');
        const { data } = await sb.rpc('coach_find', { p_name: v });
        $('ea-next').disabled = false;
        coach = data && data[0]; if (!coach) return err("That name isn't on the coach list. Ask Rich to add you.");
        first = !coach.has_code;
        $('ea-ask').textContent = first ? `Hi ${coach.name}. Pick your code: 4 to 6 digits. You'll use it on every EMPWR device.` : `Hi ${coach.name}. Enter your code.`;
        $('ea-pin2').classList.toggle('hidden', !first); $('ea-in').textContent = first ? 'Save My Code' : 'Sign In';
        $('ea-s1').classList.add('hidden'); $('ea-s2').classList.remove('hidden'); $('ea-pin').value = ''; $('ea-pin2').value = ''; $('ea-pin').focus();
      };
      ['ea-pin', 'ea-pin2'].forEach(id => $(id).oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); });
      $('ea-pin').onkeydown = $('ea-pin2').onkeydown = e => { if (e.key === 'Enter') $('ea-in').click(); };
      $('ea-notme').onclick = () => { coach = null; $('ea-s2').classList.add('hidden'); $('ea-s1').classList.remove('hidden'); err(''); $('ea-name').focus(); };
      $('ea-in').onclick = async () => {
        const c = $('ea-pin').value;
        if (!/^\d{4,6}$/.test(c)) return err('4 to 6 digits.');
        $('ea-in').disabled = true; err('');
        if (first) {
          if ($('ea-pin2').value !== c) { $('ea-in').disabled = false; return err("Those two don't match. Try again."); }
          const { data: r } = await sb.rpc('coach_set_code', { p_email: coach.email, p_code: c });
          if (r === 'taken') { first = false; $('ea-pin2').classList.add('hidden'); $('ea-in').textContent = 'Sign In'; $('ea-in').disabled = false; return err('A code is already set for you. Enter it, or ask Rich to reset it.'); }
          if (r !== 'ok') { $('ea-in').disabled = false; return err('Could not save that code. Try again.'); }
        }
        const { error } = await sb.auth.signInWithPassword({ email: coach.email, password: 'empwr-' + c });
        $('ea-in').disabled = false;
        if (error) { $('ea-pin').value = ''; return err(/rate|many/i.test(error.message) ? 'Too many tries. Wait a few minutes.' : 'Wrong code. Try again.'); }
        resolve('ok');
      };
      setTimeout(() => $('ea-name').focus(), 50);
    });
  }

  async function whoami() {
    const { data, error } = await sb.rpc('whoami');
    if (error) return { staff: false, member: null, error };
    return data || { staff: false, member: null };
  }

  async function signOut() { await sb.auth.signOut(); location.reload(); }

  // Gym devices: show the page if this device is signed in as staff, otherwise ask once.
  // If the database login step has not been run yet, the page keeps working exactly as before.
  async function staffGate() {
    const w = await whoami();
    if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));
    // the gym iPads (log + station pages) tell the hub what the gym's internet connection is, so members inside EMPWR can sign in by name
    if (w.staff && /\/(log|station|ipad-log-lifts|ipad-resiliency)\.html/.test(location.pathname)) sb.rpc('gym_net_seen', { p_page: location.pathname.split('/').pop() }).then(() => {}, () => {});
    if (w.error || !w.gate) return;   // device sign-in switched off: page works as before
    if (w.staff) return;
    let note = 'Type your first name. This device stays signed in after this.';
    if (w.member) { await sb.auth.signOut(); note = 'This device needs a coach sign-in, not a member login.'; }
    for (;;) {
      if (await coachFlow(note) === 'email') await signInFlow('EMPWR Device Sign-In', 'One Time Only', note);
      const again = await whoami();
      if (again.staff) return location.reload();
      await sb.auth.signOut();
      note = 'That sign-in is not on the EMPWR coach list. Try again.';
    }
  }

  // Inside EMPWR (on the gym's connection): type your name, tap it, you're in. Resolves 'email' to use the email code instead.
  function nameFlow() {
    return new Promise(resolve => {
      overlay('My EMPWR', 'Your Progress', "You're at EMPWR. Type your name and tap it.");
      $('ea-s1').innerHTML = '<input id="ea-name" autocomplete="off" autocapitalize="words" placeholder="Your name"><div id="ea-list"></div><button class="ln" id="ea-mail">Use my email instead</button>';
      const err = t => $('ea-err').textContent = t || '';
      if (!document.getElementById('ea-css2')) { const st = document.createElement('style'); st.id = 'ea-css2';
        st.textContent = '#ea-list{display:grid;gap:8px;margin-top:10px}#ea-list button{margin:0;background:#1C2230;border:1px solid #2C3446}'; document.head.appendChild(st); }
      let t = null;
      $('ea-name').oninput = e => { clearTimeout(t); const q = e.target.value.trim(); err('');
        if (q.length < 2) { $('ea-list').innerHTML = ''; return; }
        t = setTimeout(async () => {
          const { data, error } = await sb.rpc('gym_member_find', { p_q: q });
          if (error) return err('Could not search right now. Try again.');
          $('ea-list').innerHTML = (data || []).map(r => `<button data-id="${r.id}">${r.label}</button>`).join('') || '<p>No current member by that name. Ask your coach.</p>';
        }, 250); };
      $('ea-list').onclick = async e => { const b = e.target.closest('button[data-id]'); if (!b) return;
        b.disabled = true; err('');
        const { data, error } = await sb.rpc('gym_member_login', { p_member: b.dataset.id });
        if (error || !data || data.error) { b.disabled = false; return err(data && data.error === 'away' ? 'Name sign-in only works inside EMPWR. Use your email.' : 'That did not work. Try again.'); }
        const r = await sb.auth.signInWithPassword({ email: data.email, password: data.pw });
        if (r.error) { b.disabled = false; return err('That did not work. Try again.'); }
        resolve('in'); };
      $('ea-mail').onclick = () => resolve('email');
      $('ea-name').focus();
    });
  }

  // Member portal: resolves with { member } or { staff } once signed in.
  async function memberStart() {
    for (;;) {
      const { data } = await sb.auth.getSession();
      let viaName = false;
      if (!data.session) { const g = await sb.rpc('at_gym'); if (g.data === true) viaName = (await nameFlow()) === 'in'; }
      if (!data.session && !viaName) await signInFlow('My EMPWR', 'Your Progress', 'Current members only. Enter the email you use with EMPWR and we\'ll send you a code.');
      const w = await whoami();
      if (w.member || w.staff) { const o = $('ea'); if (o) o.remove(); return w; }
      await sb.auth.signOut();
      await new Promise(res => {
        overlay('My EMPWR', 'Members Only', 'This email is not on a current EMPWR membership. If you think that\'s wrong, message us at 438-796-3233 and we\'ll sort it out.');
        $('ea-s1').innerHTML = '<button id="ea-retry">Try Another Email</button>';
        $('ea-retry').onclick = res;
      });
    }
  }

  window.EMPWR = { sb, whoami, signOut, start: memberStart };
  if (mode === 'staff') staffGate();
})();
