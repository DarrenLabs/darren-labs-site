// Darren Labs site behaviour: menus, search, carousel, hero drawing, contact form.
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

  // Carousel controls on phones
  $$('.rail').forEach((rail) => {
    const box = rail.nextElementSibling; if (!box || !box.matches('.rail-c')) return;
    const [prev, next] = $$('button', box); const count = $('span', box); const n = rail.children.length;
    const two = (x) => String(x).padStart(2, '0');
    const at = () => {
      if (rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4) return n - 1;
      const step = rail.children[1].offsetLeft - rail.children[0].offsetLeft;
      return Math.min(n - 1, Math.round(rail.scrollLeft / step));
    };
    const sync = () => { const i = at(); count.textContent = `${two(i + 1)} / ${two(n)}`; prev.disabled = i === 0; next.disabled = i === n - 1; };
    const go = (d) => { const step = rail.children[1].offsetLeft - rail.children[0].offsetLeft; rail.scrollTo({ left: (at() + d) * step, behavior: calm.matches ? 'auto' : 'smooth' }); };
    prev.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
    rail.addEventListener('scroll', sync, { passive: true }); sync();
  });

  // News filter
  const seg = $('.seg');
  if (seg) seg.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', seg).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('.list li').forEach((li) => { li.hidden = b.dataset.k !== 'all' && li.dataset.k !== b.dataset.k; });
  });

  // Hero: a fan impeller seen through its inlet, drawn as a wireframe
  const cv = $('#fan');
  if (cv) {
    const g = cv.getContext('2d'); const btn = $('#fan-toggle');
    let W = 0, H = 0, R = 0, hub = 0, t = 0.2, run = !calm.matches, seen = true, last = 0, mx = 0, my = 0, tx = 0, ty = 0;
    const size = () => {
      const k = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * k; cv.height = H * k; g.setTransform(k, 0, 0, k, 0, 0);
      hub = W > H ? Math.min(H * 0.47, W * 0.3) : W * 0.47; R = hub * (W > H ? 1.95 : 1.8); draw();
    };
    const pt = (r, a, z) => {
      const x = r * Math.cos(a), y = r * Math.sin(a);
      const X = x + z * (0.10 + mx * 0.12), Y = y * 0.985 + z * (0.16 + my * 0.12), p = 1 / (1 + z / (R * 3.2));
      return [W / 2 + X * p, H / 2 + Y * p];
    };
    const ring = (r, z, c, w) => { g.beginPath(); for (let i = 0; i <= 120; i++) { const q = pt(r, i / 120 * 6.2832, z); i ? g.lineTo(...q) : g.moveTo(...q); } g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
    const D = () => R * 0.42, N = 14;
    function draw() {
      g.fillStyle = '#141410'; g.fillRect(0, 0, W, H);
      const deep = D();
      for (let j = 0; j <= 5; j++) ring(R, deep * j / 5, `rgba(240,236,222,${0.30 - j * 0.045})`, j ? 0.6 : 1.3);
      for (let b = 0; b < N; b++) {
        const a0 = t + b / N * 6.2832;
        for (let j = 9; j >= 0; j--) {
          const z = deep * j / 9; g.beginPath();
          for (let i = 0; i <= 18; i++) { const u = i / 18; const q = pt(hub + (R - hub) * u, a0 - 0.62 * Math.pow(u, 1.25), z); i ? g.lineTo(...q) : g.moveTo(...q); }
          const light = 0.5 + 0.5 * Math.cos(a0 - 0.9);
          g.strokeStyle = b === 0 ? `rgba(255,178,36,${0.95 - j * 0.085})` : `rgba(240,236,222,${(0.20 + 0.5 * light) * (1 - j / 11)})`;
          g.lineWidth = j ? 0.8 : 1.5; g.stroke();
        }
      }
      ring(hub, deep, 'rgba(240,236,222,.16)', 0.8); ring(hub, 0, 'rgba(240,236,222,.85)', 1.4); ring(hub * 0.975, 0, 'rgba(240,236,222,.35)', 0.7);
      if (W > 760) {
        g.font = '12px "IBM Plex Mono",monospace'; g.fillStyle = 'rgba(240,236,222,.72)'; g.textAlign = 'left';
        g.fillText('DL-001  CENTRIFUGAL FAN, IMPELLER', 18, H - 38); g.fillText('SCALE NTS  ILLUSTRATION', 18, H - 20);
      }
    }
    const tick = (now) => {
      if (!run || !seen) { last = 0; return; }
      if (last) t += Math.min(now - last, 50) * 0.00016;
      last = now; mx += (tx - mx) * 0.05; my += (ty - my) * 0.05; draw(); requestAnimationFrame(tick);
    };
    const label = () => { btn.setAttribute('aria-label', run ? 'Pause animation' : 'Play animation'); btn.innerHTML = run ? btn.dataset.pause : '<svg class="i" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7.5-4.5z" fill="currentColor"/></svg>'; };
    btn.dataset.pause = btn.innerHTML; label();
    btn.addEventListener('click', () => { run = !run; label(); if (run) requestAnimationFrame(tick); });
    cv.parentElement.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1; });
    const fit = () => { if (cv.clientWidth !== W || cv.clientHeight !== H) size(); };
    addEventListener('resize', fit); addEventListener('scroll', fit, { passive: true });
    new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was && run) requestAnimationFrame(tick); }).observe(cv);
    size(); requestAnimationFrame(tick);
  }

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
