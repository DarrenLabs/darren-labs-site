// Builds the whole site into dist/: pages, static files and the Academy worker.
// No dependencies. Run: node build.mjs
import { readFileSync as read, writeFileSync as write, readdirSync as ls, rmSync, cpSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
cpSync('src/static', 'dist', { recursive: true });

const svg = (d, s = 16, extra = '') => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;
const icons = {
  down: svg('<path d="M4 6.5 8 10.5 12 6.5"/>', 12),
  right: svg('<path d="M3 8h9.5M9 4.5 12.5 8 9 11.5"/>', 14),
  left: svg('<path d="M13 8H3.5M7 4.5 3.5 8 7 11.5"/>', 14),
  ext: svg('<path d="M4.5 11.5l7-7M6 4.5h5.5V10"/>', 12),
  search: svg('<circle cx="7" cy="7" r="4.6"/><path d="m10.5 10.5 3.3 3.3"/>'),
  menu: svg('<path d="M2.5 5h11M2.5 8h11M2.5 11h6.5"/>'),
  x: svg('<path d="m3.5 3.5 9 9M12.5 3.5l-9 9"/>'),
  pause: svg('<path d="M5.5 4v8M10.5 4v8" stroke-width="2"/>'),
  play: svg('<path d="M5 3.5v9l7.5-4.5z" fill="currentColor"/>'),
  mark: '<svg class="mark" viewBox="56 36 146 168" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M62 41h55c49 0 78 34.5 78 79s-29 79-78 79H62Zm29 25v108h61v-28h-35V66Z"/><circle cx="167" cy="120" r="9" fill="#FFB224"/></svg>',
};
const levels = { 1: ['ASSOCIATE', 'AI Power User', '#E8D9B5', '#1A1712', '#1A1712'], 2: ['PROFESSIONAL', 'AI Workflow Builder', '#D9B96A', '#1A1712', '#1A1712'], 3: ['ARCHITECT', 'AI Systems Architect', '#C9962E', '#1A1712', '#1A1712'], 4: ['PRINCIPAL', 'AI Principal', '#14110C', '#FFB224', '#FAF6EE'] };
const badge = (n) => {
  const [rank, name, fill, rim, ink] = levels[n];
  return `<svg class="badge" viewBox="0 0 300 300" role="img" aria-label="Level ${n} ${name} badge"><path d="M137 13q13-5 26 0l75 31q12 5 18 18l31 75q5 13 0 26l-31 75q-6 12-18 18l-75 31q-13 5-26 0l-75-31q-12-6-18-18l-31-75q-5-13 0-26l31-75q6-13 18-18Z" fill="${fill}" stroke="#C9962E" stroke-width="1.5"/><defs><path id="t${n}" d="M45 150a105 105 0 0 1 210 0"/><path id="b${n}" d="M44 158a106 106 0 0 0 212 0"/></defs><g font-family="Hanken Grotesk,sans-serif" font-weight="600" fill="${rim}" letter-spacing="5" text-anchor="middle"><text font-size="17"><textPath href="#t${n}" startOffset="50%">${rank}</textPath></text><text font-size="15"><textPath href="#b${n}" startOffset="50%">LEVEL ${n}</textPath></text></g><path transform="translate(114 84) scale(.3)" fill="${ink}" fill-rule="evenodd" d="M62 41h55c49 0 78 34.5 78 79s-29 79-78 79H62Zm29 25v108h61v-28h-35V66Z"/><text x="150" y="196" text-anchor="middle" font-family="Source Serif 4,Georgia,serif" font-size="24" fill="${ink}">${name}</text></svg>`;
};
const groups = [
  ['Work', [['All projects', 'projects.html'], ['Products', 'products.html'], ['VoltWorks Power', 'https://voltworks-power.pages.dev/'], ['MEP Suits', 'https://mep-suits.pages.dev/'], ['DarrenCode', 'https://darrencode.pages.dev/'], ['Omni Eyes View', 'https://omnieyes.pages.dev/']]],
  ['Academy', [['Overview', 'academy.html'], ['Level 1 course and exam', 'academy-level1.html'], ['Verify a credential', 'verify.html']]],
  ['Models', [['DarrenLabs-7B and 32B', 'models.html'], ['How to run them', 'models.html#run'], ['Limits', 'models.html#limits']]],
  ['Lab', [['Overview', 'lab.html'], ['Verified Bench', 'lab.html#bench'], ['Lab Note No. 1', 'note-001.html']]],
  ['Company', [['About', 'company.html'], ['How we work', 'company.html#method'], ['Contact', 'company.html#contact'], ['News', 'news.html']]],
  ['Policies', [['DarrenCode privacy policy', 'darrencode-privacy.html'], ['What an Academy credential is', 'academy.html#limits']]],
];
const groupHtml = groups.map(([name, links]) => `<details><summary>${name}${icons.down}</summary><ul>${links.map(([t, h]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul></details>`).join('\n');

// The ink lines of the home page room: a back wall bw by bh percent of the picture,
// with cols by rows tiles on its edges and deep tiles going back. s is how small the back wall looks.
const room = (cls, bw, bh, cols, rows, deep, s) => {
  const d = []; const P = (x, y) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  const rail = (ux, uy) => { const x = ux * bw / 2, y = uy * bh / 2; d.push(`M${P(50 + x, 50 + y)}L${P(50 + x / s, 50 + y / s)}`); };
  for (let i = 0; i <= cols; i++) { rail(i / cols * 2 - 1, -1); rail(i / cols * 2 - 1, 1); }
  for (let i = 1; i < rows; i++) { rail(-1, i / rows * 2 - 1); rail(1, i / rows * 2 - 1); }
  for (let j = 1; j <= deep; j++) { const z = 1 / (1 + (1 / s - 1) * j / deep) / s, x = bw / 2 * z, y = bh / 2 * z; d.push(`M${P(50 - x, 50 - y)}H${(50 + x).toFixed(2)}V${(50 + y).toFixed(2)}H${(50 - x).toFixed(2)}Z`); }
  return `<svg class="lines ${cls}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d.join('')}" fill="none" stroke="#141410" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg>`;
};
const rooms = room('wide', 56, 56, 8, 5, 4, .5) + room('tall', 74, 60, 4, 7, 4, .6);

const part = (n) => read(`src/partials/${n}.html`, 'utf8');
const shell = { head: part('head'), header: part('header'), footer: part('footer') };

for (const file of ls('src/pages').filter((f) => f.endsWith('.html'))) {
  const raw = read(`src/pages/${file}`, 'utf8');
  const cut = raw.indexOf('\n');
  const meta = JSON.parse(raw.slice(0, cut).replace(/^<!--|-->$/g, ''));
  let html = shell.head + shell.header + `<main id="main">\n${raw.slice(cut + 1).trim()}\n</main>\n` + shell.footer;
  html = html
    .replaceAll('{{groups}}', groupHtml)
    .replaceAll('{{title}}', meta.title).replaceAll('{{desc}}', meta.desc)
    .replaceAll('{{room}}', rooms)
    .replaceAll('{{class}}', meta.class || '')
    .replaceAll('{{extra}}', meta.js ? `\n<script src="${meta.js}" defer></script>` : '')
    .replace(/\{\{on:(\w+)\}\}/g, (_, k) => (k === meta.nav ? ' data-on' : ''))
    .replace(/\{\{badge:(\d)\}\}/g, (_, n) => badge(n))
    .replace(/\{\{i:(\w+)\}\}/g, (_, k) => { if (!icons[k]) throw new Error(`No icon ${k} in ${file}`); return icons[k]; });
  if (file === '404.html') html = html.replace(/(href|src)="(?!https?:|#|\/|mailto)/g, '$1="/'); // served at any depth
  const left = html.match(/\{\{[^}]*\}\}/);
  if (left) throw new Error(`Unfilled ${left[0]} in ${file}`);
  write(`dist/${file}`, html);
  console.log(file, html.length);
}

// The worker is one file: the QR library, then the Academy code with the badges filled in.
const files = ls('dist', { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name !== '_headers')
  .map((f) => `/${f.parentPath.split(/[\\/]/).slice(1).concat(f.name).join('/')}`);
const urls = files.flatMap((f) => (f === '/index.html' ? ['/', '/index', f] : f.endsWith('.html') ? [f, f.slice(0, -5)] : [f])).sort();
const worker = read('src/worker/academy.mjs', 'utf8')
  .replace('/*FILES*/', () => urls.map((u) => JSON.stringify(u)).join(', '))
  .replace('/*BADGES*/', () => [1, 2, 3, 4].map((n) => `${n}: ${JSON.stringify(badge(n))}`).join(', '))
  .replace('/*MARK*/', () => icons.mark);
write('dist/_worker.js', `${read('src/worker/qrcode.js', 'utf8')}\n${worker}`);
