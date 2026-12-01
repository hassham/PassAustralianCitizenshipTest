// Checks the built site. Run after "npm run build".
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const json = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const bank = json('../../assets/data/questions.json').questions;
const featured = json('../src/data/featured.json');
const featuredIds = new Set(Object.values(featured.topics).flat().map((id) => `question-${id}`));

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

const files = walk(dist);
const pages = files.filter((f) => f.endsWith('.html'));
const problems = [];
const warnings = [];
const titles = new Map();
const descriptions = new Map();

const decode = (text) =>
  text
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

const urlOf = (file) =>
  `/${relative(dist, file).split(sep).join('/')}`.replace(/index\.html$/, '');

const targetExists = (path) => {
  const local = join(dist, decodeURIComponent(path));
  if (path.endsWith('/')) return existsSync(join(local, 'index.html'));
  return existsSync(local) && statSync(local).isFile();
};

const indexingExpected =
  Boolean(process.env.SITE_URL) &&
  process.env.VERCEL_ENV === 'production' &&
  featured.verifiedAgainstBooklet !== null;

for (const file of pages) {
  const url = urlOf(file);
  const html = readFileSync(file, 'utf8');
  // Script bodies are not markup, so leave them out of tag counting.
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
  const fail = (message) => problems.push(`${url}: ${message}`);

  const title = decode(markup.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  const description = decode(markup.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');
  const robots = markup.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? '';

  if (!title) fail('missing title');
  if (!description) fail('missing description');
  if (titles.has(title)) fail(`title repeats ${titles.get(title)}`);
  if (descriptions.has(description)) fail(`description repeats ${descriptions.get(description)}`);
  titles.set(title, url);
  descriptions.set(description, url);
  if (title.length > 65) warnings.push(`${url}: title is ${title.length} characters`);
  if (description.length > 165) warnings.push(`${url}: description is ${description.length} characters`);

  const h1 = markup.match(/<h1[\s>]/g)?.length ?? 0;
  if (h1 !== 1) fail(`has ${h1} h1 elements`);
  if (!/<link rel="canonical" href="https?:\/\/[^"]+"/.test(markup)) fail('missing canonical');
  if (!/<html lang="en-AU"/.test(markup)) fail('missing language');

  const neverIndexed = url === '/get/' || url === '/404.html';
  if ((!indexingExpected || neverIndexed) && !robots.startsWith('noindex')) fail('should be noindex');
  if (indexingExpected && !neverIndexed && !robots.startsWith('index')) fail('should be indexable');

  for (const tag of markup.match(/<img\b[^>]*>/g) ?? []) {
    if (!/\salt(=|\s|>|\/)/.test(tag)) fail(`image without alt: ${tag.slice(0, 80)}`);
    if (!/\swidth=/.test(tag) || !/\sheight=/.test(tag)) fail(`image without size: ${tag.slice(0, 80)}`);
  }

  const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const repeated = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (repeated.length) fail(`repeated id ${repeated[0]}`);

  for (const [, value] of markup.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    if (value.startsWith('#')) {
      if (value.length > 1 && !ids.includes(value.slice(1))) fail(`broken anchor ${value}`);
    } else if (value.startsWith('/') && !value.startsWith('//')) {
      const path = value.split(/[?#]/)[0];
      if (!targetExists(path)) fail(`broken link ${value}`);
    }
  }
  for (const [, set] of markup.matchAll(/\ssrcset="([^"]*)"/g)) {
    for (const candidate of set.split(',')) {
      const path = candidate.trim().split(/\s+/)[0];
      if (path?.startsWith('/') && !targetExists(path)) fail(`broken image ${path}`);
    }
  }

  for (const [, body] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(body);
    } catch {
      fail('structured data does not parse');
    }
  }
}

// Nothing outside the web set may ship, and nor may the templated explanations.
const published = files
  .filter((f) => /\.(html|js|json|xml|txt)$/.test(f))
  .map((f) => decode(readFileSync(f, 'utf8')))
  .join('\n');
if (/does not match the cited section/.test(published)) {
  problems.push('A templated wrong-answer explanation is in the output.');
}
const leaked = bank.filter(
  (q) => !featuredIds.has(q.id) && (published.includes(`"${q.id}"`) || published.includes(`>${q.text}<`)),
);
if (leaked.length) problems.push(`${leaked.length} unfeatured questions are in the output, e.g. ${leaked[0].id}`);

const sitemap = files.find((f) => f.endsWith('sitemap-0.xml'));
if (!sitemap) problems.push('Sitemap is missing.');
else {
  const xml = readFileSync(sitemap, 'utf8');
  if (/\/get\/|404/.test(xml)) problems.push('Sitemap lists a page that is not meant to be indexed.');
  console.log(`Sitemap entries: ${xml.match(/<loc>/g)?.length ?? 0}`);
}
if (!targetExists('/og.png')) problems.push('Share image /og.png is missing.');

console.log(`Pages checked: ${pages.length}`);
console.log(`Indexing expected: ${indexingExpected}`);
for (const warning of warnings) console.log(`warning  ${warning}`);
for (const problem of problems) console.log(`PROBLEM  ${problem}`);
console.log(problems.length ? `${problems.length} problem(s).` : 'No problems found.');
process.exit(problems.length ? 1 : 0);
