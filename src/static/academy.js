// Darren Labs Academy: credential check and the Level 1 exam.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k != null)); return n; };
  const call = async (path, body) => {
    const r = await fetch(path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    if (!(r.headers.get('content-type') || '').includes('json')) throw new Error('offline');
    return [r.status, await r.json()];
  };
  const day = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const down = 'The Academy server is not answering right now. Nothing was lost. Please try again in a few minutes.';

  // Verify
  const vf = $('#verify-form');
  if (vf) {
    const out = $('#result'); const input = $('input', vf); const btn = $('button', vf);
    const box = (title, text, kind) => out.replaceChildren(el('div', { className: 'box rec' }, el('h2', { textContent: title, className: kind || '' }), el('p', { textContent: text })));
    const check = async (id) => {
      btn.disabled = true; out.replaceChildren(el('p', { className: 'msg', textContent: 'Checking the record...' }));
      try {
        const [status, d] = await call(`/api/verify?id=${encodeURIComponent(id)}`);
        if (status === 400) box('That is not a credential ID.', 'IDs look like DL-2026-0000. The ID is printed on the certificate.', 'bad');
        else if (!d.found) box('No credential has this ID.', 'Check the ID against the certificate. If it still does not match, treat the certificate as unverified.', 'bad');
        else {
          const c = d.credential; const word = { valid: 'Valid', expired: 'Expired', revoked: 'Revoked' }[c.status] || c.status;
          const row = (k, v, cls) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v, className: cls || '' }));
          const badge = document.getElementById(`badge-${c.level}`);
          out.replaceChildren(el('div', { className: 'box rec' },
            el('div', { className: 'rec-h' }, badge ? badge.content.cloneNode(true) : null, el('div', {}, el('p', { className: 'cap', textContent: c.issuer }), el('h2', { textContent: c.name }), el('p', { textContent: c.levelName }))),
            el('dl', { className: 'rows' }, row('Status', word, c.status === 'valid' ? 'ok' : 'bad'), row('Credential ID', c.id), row('Issued', day(c.issued)), row('Expires', day(c.expires))),
            el('p', { className: 'acts' }, el('a', { className: 'btn ghost', href: `/certificate?id=${c.id}`, textContent: 'View certificate' }))));
        }
      } catch { box('The record could not be checked.', down, 'bad'); }
      btn.disabled = false;
    };
    vf.addEventListener('submit', (e) => { e.preventDefault(); const id = input.value.trim().toUpperCase(); if (!id) { input.focus(); return; } input.value = id; history.replaceState(null, '', `?id=${encodeURIComponent(id)}`); check(id); });
    const given = new URLSearchParams(location.search).get('id');
    if (given) { input.value = given.toUpperCase(); check(input.value); }
  }

  // Exam
  const ef = $('#exam-form'); if (!ef) return;
  const course = $('#course'); const room = $('#exam'); const KEY = 'dl-exam-l1';
  const save = (s) => { try { s ? sessionStorage.setItem(KEY, JSON.stringify(s)) : sessionStorage.removeItem(KEY); } catch { /* private mode */ } };
  const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };
  let st = null; let qs = []; let clock = 0;
  const warn = (e) => { e.preventDefault(); };
  const swap = (inExam) => { course.hidden = inExam; room.hidden = !inExam; scrollTo({ top: 0, behavior: 'instant' }); };
  const leave = () => { clearInterval(clock); removeEventListener('beforeunload', warn); save(null); };

  const begin = async (state) => {
    const [code, d] = await call(`/api/exam/questions?attemptId=${encodeURIComponent(state.id)}`);
    if (code !== 200) { save(null); throw new Error(d.error); }
    st = state; qs = d.questions; st.end = Date.parse(d.expiresAt); save(st);
    addEventListener('beforeunload', warn); swap(true); paint(); clock = setInterval(time, 1000); time();
  };
  const time = () => {
    const left = Math.max(0, Math.round((st.end - Date.now()) / 1000)); const t = $('#clock');
    if (t) { t.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; t.className = left < 300 ? 'bad' : ''; }
    if (!left) { clearInterval(clock); finish(true); }
  };
  const paint = (focus) => {
    const i = st.at; const item = qs[i]; const done = Object.keys(st.a).length;
    const go = (n) => { st.at = n; save(st); paint(true); };
    const set = el('fieldset', {}, el('legend', { textContent: item.scenario, tabIndex: -1 }), el('p', { className: 'ask', textContent: item.question }),
      ...item.options.map((o, n) => { const r = el('input', { type: 'radio', name: 'o', checked: st.a[item.id] === n }); r.addEventListener('change', () => { st.a[item.id] = n; save(st); marks(); }); return el('label', { className: 'opt' }, r, el('span', { textContent: o })); }));
    const jump = el('div', { className: 'jump', role: 'group', ariaLabel: 'Go to question' }, ...qs.map((x, n) => { const b = el('button', { type: 'button', textContent: n + 1 }); b.setAttribute('aria-label', `Question ${n + 1}`); b.addEventListener('click', () => go(n)); return b; }));
    const back = el('button', { type: 'button', className: 'btn ghost', textContent: 'Back', disabled: i === 0 }); back.addEventListener('click', () => go(i - 1));
    const on = el('button', { type: 'button', className: 'btn', textContent: i === qs.length - 1 ? 'Finish exam' : 'Next' });
    on.addEventListener('click', () => (i === qs.length - 1 ? finish() : go(i + 1)));
    const bar = el('i');
    const marks = () => {
      const n = Object.keys(st.a).length; bar.style.width = `${100 * n / qs.length}%`; $('#done', room).textContent = `${n} of ${qs.length} answered`;
      [...jump.children].forEach((b, k) => { b.className = st.a[qs[k].id] != null ? 'did' : ''; k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); });
    };
    const end = el('button', { type: 'button', className: 'lk', textContent: 'Hand in now' }); end.addEventListener('click', () => finish());
    room.replaceChildren(el('div', { className: 'exam' },
      el('div', { className: 'ex-t' }, el('span', { textContent: `Question ${i + 1} of ${qs.length}` }), el('span', { id: 'done', className: 'mu', textContent: `${done}` }), el('b', { id: 'clock', role: 'timer' })),
      el('div', { className: 'prog' }, bar), set, el('div', { className: 'ex-n' }, back, on), el('p', { className: 'msg bad', id: 'ex-msg', role: 'alert' }), jump, el('p', { className: 'note', style: 'margin-top:16px' }, end)));
    marks(); time(); if (focus) { scrollTo({ top: 0 }); $('legend', room).focus({ preventScroll: true }); }
  };
  const finish = async (late) => {
    const open = qs.length - Object.keys(st.a).length;
    if (!late && !confirm(open ? `${open} question${open > 1 ? 's are' : ' is'} unanswered and will count as wrong. Hand in the exam?` : 'Hand in the exam? You cannot change answers afterwards.')) return;
    const msg = $('#ex-msg'); msg.textContent = '';
    try {
      const [code, d] = await call('/api/exam/submit', { attemptId: st.id, answers: st.a });
      if (code !== 200) throw new Error(d.error);
      leave(); result(d);
    } catch (e) {
      msg.textContent = e.message === 'offline' || /fetch/i.test(e.message) ? 'Your answers could not be sent. They are still saved here. Check your connection, then hand in again.' : e.message;
    }
  };
  const result = (d) => {
    const c = d.credential;
    room.replaceChildren(el('div', { className: 'exam' },
      el('p', { className: 'cap', textContent: 'Level 1 result' }), el('p', { className: 'score', textContent: d.scaledScore }),
      el('h1', { textContent: d.passed ? 'You passed.' : `Not yet. The pass mark is ${d.passMark}.`, tabIndex: -1 }),
      el('p', { className: 'say', style: 'margin:8px 0 28px', textContent: d.passed ? `${d.correct} of ${d.total} correct. Your credential ${c.id.replaceAll('-', '\u2011')} is on the public record.` : `${d.correct} of ${d.total} correct. The table shows where to study next, and a retake is free.` }),
      el('table', {}, el('tbody', {}, ...d.domains.map((x) => el('tr', {}, el('th', { scope: 'row', textContent: x.domain }), el('td', { textContent: `${x.correct} of ${x.total}, ${x.percent}%` }))))),
      el('p', { className: 'acts', style: 'margin-top:28px' }, ...(d.passed
        ? [el('a', { className: 'btn', href: d.certificateUrl, textContent: 'Open certificate' }), el('a', { className: 'btn ghost', href: d.verifyUrl, textContent: 'See the public record' })]
        : [el('a', { className: 'btn', href: 'academy-level1.html', textContent: 'Back to the course' })]))));
    scrollTo({ top: 0 }); $('h1', room).focus({ preventScroll: true });
  };

  ef.addEventListener('submit', async (e) => {
    e.preventDefault(); const msg = $('.msg', ef); const btn = $('button', ef);
    btn.disabled = true; btn.textContent = 'Starting...'; msg.textContent = '';
    try {
      const [code, d] = await call('/api/exam/start', { name: ef.name.value, email: ef.email.value, level: 1 });
      if (code !== 200) throw new Error(d.error);
      await begin({ id: d.attemptId, at: 0, a: {} });
    } catch (err) { msg.textContent = err.message === 'offline' || /fetch/i.test(err.message) ? down : err.message; }
    btn.disabled = false; btn.textContent = 'Start the exam';
  });
  const old = load(); if (old && old.id) begin(old).catch(() => {});
})();
