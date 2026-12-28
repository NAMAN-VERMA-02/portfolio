import { people } from './lies.js';
import { projects } from './projects.js';
import { profile } from './profile.js';

// Title, description and link preview of every page. The app uses the titles; the build writes the rest into one HTML
// file per page (see vite.config.js), because LinkedIn, WhatsApp and most crawlers never run the JavaScript.
export const site = 'https://naman-verma-dev.vercel.app';
const page = (path, title, about, image, more) => ({ path, title, about, image, ...more });

export const pages = [
  page('/', 'Naman Verma: backend and AI tools, tested until they break', `Computer science student at KIET (2028). I build tools that check what AI agents write, with ${people} other developers, and fix bugs in projects like docling, typeshed and toqito.`, '/images/og.jpg'),
  page('/work', 'Work, Naman Verma', `${projects.length} projects, each with a demo, what held when I tested it, and what I haven’t tested yet.`, '/og/work.jpg'),
  page('/about', 'About, Naman Verma', 'Third-year computer science student at KIET, Ghaziabad, looking for a paid software or AI engineering internship.', '/images/og.jpg'),
  page('/codex', 'CodeX 3.0, Naman Verma', 'Three days at CodeX 3.0 in Panipat, building Abhed: it holds an AI agent’s risky action until a person approves it.', '/og/codex.jpg'),
  page('/film', 'Inside the glass, Naman Verma', 'A short film you scroll: an AI agent works, four things break, and four of my tools catch them.', '/images/og.jpg'),
  page('/contact', 'Contact, Naman Verma', 'An internship, a bug in one of my projects, or a system you’d like somebody to break.', '/og/contact.jpg'),
  ...projects.map((p) => page(`/work/${p.slug}`, `${p.title}, Naman Verma`, p.line, `/og/${p.slug}.jpg`, { project: p })),
];
export const titleOf = (path) => pages.find((p) => p.path === path)?.title || 'Not found, Naman Verma';

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function head(p) {
  const url = site + (p.path === '/' ? '/' : p.path), image = site + p.image;
  const person = { '@type': 'Person', name: profile.name, url: `${site}/`, email: `mailto:${profile.email}`, sameAs: [profile.github, profile.linkedin], affiliation: { '@type': 'CollegeOrUniversity', name: 'KIET Group of Institutions' } };
  const data = p.project
    ? { '@context': 'https://schema.org', '@type': p.project.repo ? 'SoftwareSourceCode' : 'CreativeWork', name: p.project.title, description: p.project.intro, codeRepository: p.project.repo, url, image, author: person }
    : { '@context': 'https://schema.org', ...person };
  return [
    `<title>${esc(p.title)}</title>`,
    `<meta name="description" content="${esc(p.about)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:title" content="${esc(p.title)}" />`,
    `<meta property="og:description" content="${esc(p.about)}" />`,
    `<meta property="og:image" content="${image}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:url" content="${url}" />`,
    '<meta property="og:type" content="website" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ');
}

// What a reader without JavaScript gets.
const link = (href, text) => `<a href="${href}">${esc(text)}</a>`;
const list = (title, items) => `<h2>${title}</h2><ul>${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
export function plain(p) {
  const w = p.project;
  const body = w
    ? `<p>${esc(w.intro)}</p>${list('The problem', [w.why])}${list('What I built', w.built)}${list('What held', w.held)}${list('Not tested or not there yet', w.open)}<p>${[w.repo && link(w.repo, 'Code on GitHub'), w.live && link(w.live, 'Open it live'), link('/', 'Naman Verma')].filter(Boolean).join(' · ')}</p>`
    : `<ul>${projects.map((q) => `<li>${link(`/work/${q.slug}`, q.title)}: ${esc(q.line)}</li>`).join('')}</ul><p>${link(`mailto:${profile.email}`, profile.email)} · ${link(profile.github, 'GitHub')} · ${link(profile.linkedin, 'LinkedIn')} · ${link(profile.cv, 'Résumé')}</p>`;
  return `<h1>${esc(w ? w.title : p.title)}</h1><p>${esc(p.about)}</p>${body}`;
}
