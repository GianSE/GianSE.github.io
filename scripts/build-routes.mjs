/**
 * Roda depois do build: cria um HTML por rota (com título, descrição e imagem
 * próprios) e o sitemap. O GitHub Pages serve /curriculo a partir de
 * curriculo.html com status 200; sem isso a rota caía no 404.html, o Google
 * não indexava e WhatsApp/LinkedIn mostravam a prévia da home.
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { llmsText } from './llms.mjs';

const SITE = 'https://gianse.github.io';
const data = JSON.parse(await readFile('public/cv-data.json', 'utf8'));
const template = await readFile('dist/index.html', 'utf8');
const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const routes = [
  {
    path: '/curriculo',
    title: `Currículo · ${data.person.name}`,
    description: data.summary.pt,
  },
  ...data.projects.map((p) => ({
    path: `/projetos/${p.id}`,
    title: `${p.title.pt} · ${data.person.name}`,
    description: p.description.pt,
    image: existsSync(`public/og/${p.id}.jpg`) ? `${SITE}/og/${p.id}.jpg` : undefined,
  })),
];

/** Troca o atributo content/href da tag; falha o build se a tag sumir do index.html. */
function set(html, selector, attr, value) {
  const re = new RegExp(`(<(?:meta|link)\\s[^>]*?${selector}[^>]*?\\s${attr}=")[^"]*(")`, 's');
  if (!re.test(html)) throw new Error(`build-routes: não achei ${selector} no index.html`);
  return html.replace(re, (_, a, b) => `${a}${escape(value)}${b}`);
}

for (const route of routes) {
  const url = `${SITE}${route.path}`;
  let html = template.replace(/<title>[^<]*<\/title>/, () => `<title>${escape(route.title)}</title>`);
  html = set(html, 'name="description"', 'content', route.description);
  html = set(html, 'rel="canonical"', 'href', url);
  html = set(html, 'property="og:url"', 'content', url);
  html = set(html, 'property="og:title"', 'content', route.title);
  html = set(html, 'property="og:description"', 'content', route.description);
  html = set(html, 'name="twitter:title"', 'content', route.title);
  html = set(html, 'name="twitter:description"', 'content', route.description);
  if (route.image) {
    html = set(html, 'property="og:image"', 'content', route.image);
    html = set(html, 'property="og:image:alt"', 'content', route.title);
    html = set(html, 'name="twitter:image"', 'content', route.image);
  }
  const file = `dist${route.path}.html`;
  await mkdir(file.slice(0, file.lastIndexOf('/')), { recursive: true });
  await writeFile(file, html, 'utf8');
}

const urls = ['/', ...routes.map((r) => r.path)];
await writeFile(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${SITE}${u}</loc></url>`)
    .join('\n')}\n</urlset>\n`,
  'utf8',
);
await writeFile('dist/llms.txt', llmsText(data, 'pt'), 'utf8');
await writeFile('dist/llms-en.txt', llmsText(data, 'en'), 'utf8');
console.log('✓ llms.txt e llms-en.txt');
console.log(`✓ ${routes.length} páginas estáticas e sitemap.xml`);
