// Darren Labs Academy: exam, credential records and certificates.
// Runs on Cloudflare Pages as _worker.js. Needs one KV binding, ACADEMY_KV.
//
// The questions and answers are NOT in this file or in this repository. They live in KV
// under "bank:l1" as { "questions": [{ id, domain, scenario, question, options, correct }] }.
// Question requests never return the answers, and the score is worked out here.

const PASS_MARK = 720;
const MINUTE = 60 * 1000;
const DURATION = 60 * MINUTE;
const GRACE = 5 * MINUTE;
const STARTS_PER_DAY = 5;
const DAY = 86400;
const LIVE_HOST = 'darrenlabs.pages.dev';
const FILES = new Set([/*FILES*/]);
const ID = /^DL-\d{4}-\d{4}$/;

const FOUNDER = {
  id: 'DL-2026-0000', name: 'Tri Adi Setiawan', level: 4, title: 'AI Principal', levelName: 'Level 4: AI Principal',
  issued: '2026-12-13', expires: '2027-12-13', status: 'valid', issuer: 'Darren Labs Academy',
};
const LEVELS = {
  1: { title: 'AI Power User', body: 'has passed the Level 1 scenario examination in prompting, evaluating output, and everyday workflows, demonstrating the judgement to brief AI systems clearly, check what they produce, and use them safely in real work.' },
  4: { title: 'AI Principal', body: 'has demonstrated principal-level mastery across agentic architecture, tool design and MCP integration, coding-agent workflows, prompt engineering and structured output, and context management and reliability, evidenced by a portfolio of shipped systems defended before the Academy.' },
};
const BADGES = {/*BADGES*/};
const MARK = '/*MARK*/';

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (error, status) => json({ error }, status);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const body = (request) => request.json().catch(() => null);
const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// Any address other than the live site keeps its own records, so a test never creates a real credential.
function records(env, host) {
  const pre = host === LIVE_HOST ? '' : 'preview:';
  return {
    get: (key, type) => env.ACADEMY_KV.get(pre + key, type),
    put: (key, value, ttl) => env.ACADEMY_KV.put(pre + key, typeof value === 'string' ? value : JSON.stringify(value), ttl ? { expirationTtl: ttl } : undefined),
    credential: async (id) => (await env.ACADEMY_KV.get(`${pre}cred:${id}`, 'json')) || (id === FOUNDER.id ? FOUNDER : null),
    questions: async () => (await env.ACADEMY_KV.get('bank:l1', { type: 'json', cacheTtl: 300 }))?.questions || null,
  };
}

// What anyone may see. The email, score and attempt stay private.
function publicRecord({ id, name, level, title, levelName, issued, expires, status = 'valid', issuer = FOUNDER.issuer }) {
  const late = status === 'valid' && expires && Date.parse(`${expires}T23:59:59Z`) < Date.now();
  return { id, name, level, title, levelName, issued, expires, status: late ? 'expired' : status, issuer };
}

async function start(request, db) {
  const b = await body(request);
  if (!b) return fail('Invalid request.', 400);
  const name = String(b.name || '').trim().replace(/\s+/g, ' ');
  const email = String(b.email || '').trim().toLowerCase();
  if (Number(b.level || 1) !== 1) return fail('Only Level 1 is open for examination right now.', 400);
  if (name.length < 3 || name.length > 80 || !/^\p{L}[\p{L}\p{M} .'’-]*$/u.test(name)) return fail('Enter your full name exactly as it should appear on the certificate.', 400);
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail('Enter a valid email address. Your credential is recorded against it.', 400);
  const questions = await db.questions();
  if (!questions) return fail('The exam is closed at the moment. Please try again later.', 503);
  const held = await db.get(`email-cred:1:${email}`);
  const record = held && (await db.credential(held));
  if (record && publicRecord(record).status === 'valid') return fail('This email already holds a valid Level 1 credential. One credential per person per level.', 409);
  const today = `starts:${email}:${new Date().toISOString().slice(0, 10)}`;
  const starts = Number((await db.get(today)) || 0);
  if (starts >= STARTS_PER_DAY) return fail('Too many exam starts today for this email. Try again tomorrow.', 429);
  await db.put(today, String(starts + 1), DAY + 3600);
  const now = Date.now();
  const attempt = { id: crypto.randomUUID(), name, email, level: 1, order: shuffle(questions.map((q) => q.id)), startedAt: now, expiresAt: now + DURATION, status: 'in_progress' };
  await db.put(`attempt:${attempt.id}`, attempt, DAY);
  return json({ attemptId: attempt.id, questionCount: attempt.order.length, expiresAt: new Date(attempt.expiresAt).toISOString(), passMark: PASS_MARK });
}

async function openAttempt(id, db) {
  const attempt = await db.get(`attempt:${id || ''}`, 'json');
  if (!attempt) return [null, fail('Attempt not found. Start the exam again.', 404)];
  if (attempt.status !== 'in_progress') return [null, fail('This attempt has already been handed in.', 409)];
  if (Date.now() > attempt.expiresAt + GRACE) return [null, fail('Time is up and this attempt is closed. You may start a new one.', 410)];
  return [attempt, null];
}

async function questionsFor(url, db) {
  const [attempt, error] = await openAttempt(url.searchParams.get('attemptId'), db);
  if (error) return error;
  const byId = new Map((await db.questions() || []).map((q) => [q.id, q]));
  const questions = attempt.order.map((id) => byId.get(id)).filter(Boolean)
    .map(({ id, domain, scenario, question, options }) => ({ id, domain, scenario, question, options }));
  if (!questions.length) return fail('The exam is closed at the moment. Please try again later.', 503);
  return json({ attemptId: attempt.id, expiresAt: new Date(attempt.expiresAt).toISOString(), questions });
}

async function submit(request, db) {
  const b = await body(request);
  if (!b) return fail('Invalid request.', 400);
  const [attempt, error] = await openAttempt(String(b.attemptId || ''), db);
  if (error) return error;
  const answers = b.answers && typeof b.answers === 'object' ? b.answers : {};
  const bank = (await db.questions() || []).filter((q) => attempt.order.includes(q.id));
  if (!bank.length) return fail('The exam is closed at the moment. Please try again later.', 503);
  const domains = {};
  for (const q of bank) {
    const d = (domains[q.domain] ||= { correct: 0, total: 0 });
    d.total++;
    if (answers[q.id] === q.correct) d.correct++;
  }
  const correct = Object.values(domains).reduce((n, d) => n + d.correct, 0);
  const scaled = Math.round(100 + (900 * correct) / bank.length);
  const passed = scaled >= PASS_MARK;
  const credential = passed ? await issue(attempt, scaled, db) : null;
  await db.put(`attempt:${attempt.id}`, { ...attempt, status: 'submitted', submittedAt: new Date().toISOString(), correct, scaled, passed, domains, credentialId: credential?.id }, DAY * 365);
  return json({
    passed, scaledScore: scaled, passMark: PASS_MARK, correct, total: bank.length,
    domains: Object.entries(domains).map(([domain, d]) => ({ domain, ...d, percent: Math.round((100 * d.correct) / d.total) })),
    credential: credential && publicRecord(credential),
    certificateUrl: credential && `/certificate?id=${credential.id}`,
    verifyUrl: credential && `/verify?id=${credential.id}`,
  });
}

async function issue(attempt, score, db) {
  const held = await db.get(`email-cred:1:${attempt.email}`);
  const before = held && (await db.credential(held));
  if (before && publicRecord(before).status === 'valid') return before;
  const now = new Date();
  const year = now.getUTCFullYear();
  const expires = new Date(now); expires.setUTCFullYear(year + 1);
  // KV has no lock, so step past any number that is already taken.
  let n = Number((await db.get(`counter:${year}`)) || 0) + 1;
  const idOf = (k) => `DL-${year}-${String(k).padStart(4, '0')}`;
  while (await db.credential(idOf(n))) n++;
  const credential = {
    id: idOf(n), name: attempt.name, email: attempt.email, level: 1, title: LEVELS[1].title, levelName: `Level 1: ${LEVELS[1].title}`,
    issued: now.toISOString().slice(0, 10), expires: expires.toISOString().slice(0, 10), status: 'valid', issuer: FOUNDER.issuer, score, attemptId: attempt.id,
  };
  await db.put(`cred:${credential.id}`, credential);
  await db.put(`counter:${year}`, String(n));
  await db.put(`email-cred:1:${attempt.email}`, credential.id);
  return credential;
}

const long = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function certificate(rec, origin) {
  const level = LEVELS[rec.level] || LEVELS[1];
  const qr = qrcode(0, 'M');
  qr.addData(`${origin}/verify?id=${rec.id}`);
  qr.make();
  const preview = new URL(origin).hostname === LIVE_HOST ? '' : '<p class="test">Preview copy. Not a real credential.</p>';
  const state = rec.status === 'valid' ? '' : `<p class="test">This credential is ${esc(rec.status)}.</p>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(level.title)} certificate: ${esc(rec.name)}</title>
<link rel="icon" href="/brand/favicon-64.png" type="image/png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400..800&family=IBM+Plex+Mono&family=Source+Serif+4:opsz,wght@8..60,400..600&display=swap">
<link rel="stylesheet" href="/certificate.css"></head><body>
${preview}${state}<main class="cert">
<header><span class="brand">${MARK}Darren Labs Academy</span><span class="no">${esc(rec.id)}</span></header>
<section><p class="lead">This certifies that</p><h1>${esc(rec.name)}</h1><p class="txt">${esc(level.body)}</p></section>
<div class="seal">${BADGES[rec.level] || BADGES[1]}</div>
<footer><dl><div><dt>Issued</dt><dd>${long(rec.issued)}</dd></div><div><dt>Expires</dt><dd>${long(rec.expires)}</dd></div><div><dt>Founder, Darren Labs</dt><dd class="sig">Darren Lieu</dd></div></dl>
<figure>${qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}<figcaption>Scan to check the record</figcaption></figure></footer>
</main>
<nav><button type="button" id="print">Print or save as PDF</button><a href="/verify?id=${esc(rec.id)}">Check this credential</a><a href="/academy">Darren Labs Academy</a></nav>
<script>document.getElementById('print').addEventListener('click',function(){print()})</script>
</body></html>`;
}

async function notFound(request, env) {
  const page = await env.ASSETS.fetch(new Request(new URL('/404', request.url)));
  return new Response(page.body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (!path.startsWith('/api/') && path !== '/certificate') {
      // Cloudflare's cache can keep a file from an earlier version of the site for a week,
      // so only ask for files this version has.
      return FILES.has(path) ? env.ASSETS.fetch(request) : notFound(request, env);
    }
    const route = `${request.method} ${path}`;
    try {
      const db = records(env, url.hostname);
      if (route === 'GET /api/health') return json({ ok: true, records: Boolean(env.ACADEMY_KV), exam: Boolean(await db.questions()) });
      if (route === 'POST /api/exam/start') return await start(request, db);
      if (route === 'GET /api/exam/questions') return await questionsFor(url, db);
      if (route === 'POST /api/exam/submit') return await submit(request, db);
      const id = (url.searchParams.get('id') || '').trim().toUpperCase();
      if (route === 'GET /api/verify') {
        if (!ID.test(id)) return json({ found: false, error: 'Enter a credential ID in the form DL-2026-0000.' }, 400);
        const rec = await db.credential(id);
        return rec ? json({ found: true, credential: publicRecord(rec) }) : json({ found: false }, 404);
      }
      if (route === 'GET /certificate') {
        const rec = ID.test(id) ? await db.credential(id) : null;
        if (!rec) return await notFound(request, env);
        return new Response(certificate(publicRecord(rec), url.origin), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
      }
      return fail('Not found.', 404);
    } catch (err) {
      console.error(err);
      return fail('Server error. Please try again.', 500);
    }
  },
};
