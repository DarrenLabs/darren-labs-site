// Darren Labs site behaviour: menus, search, news filter, contact form.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // Header dropdowns
  const pills = $$('.dd > button');
  const shut = (except) => pills.forEach((b) => {
    if (b === except) return;
    b.setAttribute('aria-expanded', 'false');
    b.nextElementSibling.hidden = true;
  });
  pills.forEach((b) => b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    shut(b);
    b.setAttribute('aria-expanded', String(open));
    b.nextElementSibling.hidden = !open;
  }));
  document.addEventListener('click', (e) => { if (!e.target.closest('.dd')) shut(); });
  document.addEventListener('focusin', (e) => { if (!e.target.closest('.dd')) shut(); });
  document.addEventListener('keydown', (e) => {
    const open = pills.find((b) => b.getAttribute('aria-expanded') === 'true');
    if (e.key === 'Escape' && open) { shut(); open.focus(); }
    if (e.key === '/' && !e.target.closest('input,textarea,dialog')) { e.preventDefault(); show('search'); }
  });

  // Full menu and search
  const show = (id) => { const d = document.getElementById(id); if (d && !d.open) { shut(); d.showModal(); if (id === 'search') find(''); } };
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => show(b.dataset.open)));
  $$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close],a')) d.close(); }));
  const here = location.pathname.split('/').pop().replace('.html', '') || 'index';
  $$('.big a').forEach((a) => { if (a.getAttribute('href').replace('.html', '') === here) a.setAttribute('aria-current', 'page'); });

  const pages = [
    ['Academy', 'academy.html', 'Four levels, exam blueprint, and what the credential is', 'certificate certification course learn badge'],
    ['Level 1: AI Power User', 'academy-level1.html', 'Seven modules and the timed exam', 'course exam prompting module free test'],
    ['Verify a credential', 'verify.html', 'Check a certificate by its ID', 'certificate check DL-2026'],
    ['AI models', 'models.html', 'DarrenLabs-7B and 32B, with both timings', 'ollama qwen speed tokens gpu cpu vram llm'],
    ['All projects', 'projects.html', 'Everything live and in development', 'work apps styx router room harness selara library saku qris cad flutterkit inventor powertools patterns'],
    ['Products', 'products.html', 'Free tools and paid templates', 'flutterkit buy price free'],
    ['VoltWorks Power', 'https://voltworks-power.pages.dev/', 'Substation in 3D and system sizing', 'electrical single line diagram cable transformer'],
    ['MEP Suits', 'https://mep-suits.pages.dev/', 'Building-services calculators', 'duct hvac pipe psychrometrics cooling fan'],
    ['DarrenCode', 'https://darrencode.pages.dev/', 'Code editor with agents for Android and Windows', 'ide vscode phone styx'],
    ['Omni Eyes View', 'https://omnieyes.pages.dev/', 'Live globe of aircraft, vessels and satellites', 'map earth cctv'],
    ['The Lab', 'lab.html', 'Lab notes and the Verified Bench', 'benchmark gates test research'],
    ['Lab Note No. 1', 'note-001.html', 'The watcher that could not trust its own notes', 'incident agent comment baseline article'],
    ['Company', 'company.html', 'Who runs Darren Labs and how we work', 'about darren lieu tri adi founder method'],
    ['Start a project', 'company.html#contact', 'Send a project query', 'contact email hire form message'],
    ['News', 'news.html', 'Announcements and lab notes', 'latest'],
    ['DarrenCode privacy policy', 'darrencode-privacy.html', 'What the app accesses', 'policy google drive data'],
  ];
  const q = $('#q'); const hits = $('#hits');
  const find = (text) => {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    const got = pages.filter((p) => words.every((w) => p.join(' ').toLowerCase().includes(w)));
    hits.replaceChildren(...(got.length ? got : [[`No page matches “${text}”`, 'projects.html', 'Browse all projects instead']]).map(([t, h, d]) => {
      const li = document.createElement('li'); const a = document.createElement('a');
      const b = document.createElement('b'); const s = document.createElement('span');
      a.href = h; b.textContent = t; s.textContent = d; a.append(b, s); li.append(a); return li;
    }));
  };
  if (q) {
    q.addEventListener('input', () => find(q.value.trim()));
    q.form.addEventListener('submit', (e) => { e.preventDefault(); const a = $('a', hits); if (a) a.click(); });
  }

  // Header: short mark after scrolling, light on dark over the footer
  const foot = $('#foot');
  const onScroll = () => {
    root.classList.toggle('scrolled', scrollY > 80);
    if (foot) root.classList.toggle('on-night', foot.getBoundingClientRect().top < 44);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Home: stop or start the clouds
  const sky = $('.sky > button');
  if (sky) {
    const set = (off) => { sky.parentElement.classList.toggle('off', off); sky.setAttribute('aria-label', off ? 'Play the clouds' : 'Pause the clouds'); };
    set(calm.matches); sky.addEventListener('click', () => set(!sky.parentElement.classList.contains('off')));
  }

  // News filter
  const seg = $('.seg');
  if (seg) seg.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', seg).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('.list li').forEach((li) => { li.hidden = b.dataset.k !== 'all' && li.dataset.k !== b.dataset.k; });
  });

  // Contact form, sent through Web3Forms
  const form = $('#contact-form');
  if (form) {
    const msg = $('.msg', form); const send = $('button', form);
    const say = (text, kind) => { msg.textContent = text; msg.className = `msg ${kind || ''}`; };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      if (data.botcheck) { say('Query sent. Thank you, we will take a look.', 'ok'); return; }
      send.disabled = true; send.textContent = 'Sending...'; say('');
      try {
        const r = await (await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })).json();
        if (!r.success) throw new Error(r.message);
        form.reset(); say('Query sent. Thank you, we will take a look.', 'ok');
      } catch (err) {
        say(`Your query was not sent. ${err.message && !/fetch|network/i.test(err.message) ? err.message : 'Check your connection and try again.'}`, 'bad');
      }
      send.disabled = false; send.textContent = 'Send query';
    });
  }
})();
