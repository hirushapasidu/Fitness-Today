// Usage:  npm run import-docx -- "C:\path\My Article.docx" --category "Stretching"
// Converts a Word/Google Docs .docx into a blog post (.md) + saves its images.
import mammoth from 'mammoth';
import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';
import { parseArgs } from 'node:util';
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { category: { type: 'string' }, title: { type: 'string' }, date: { type: 'string' }, slug: { type: 'string' }, description: { type: 'string' } },
});
const file = positionals[0];
if (!file || !existsSync(file)) {
  console.error('\nUsage: npm run import-docx -- "path\\to\\article.docx" --category "Stretching"\n');
  process.exit(1);
}

const slugify = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const blogDir = 'src/content/blog';

// Category: use --category, otherwise ask (and show the ones that already exist)
let category = values.category;
if (!category) {
  const existing = new Set();
  for (const f of readdirSync(blogDir)) {
    const m = readFileSync(join(blogDir, f), 'utf8').match(/^category:\s*"?([^"\n]+)"?/m);
    if (m) existing.add(m[1].trim());
  }
  console.log('\nExisting categories:\n - ' + [...existing].join('\n - '));
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  category = (await rl.question('\nCategory for this article: ')).trim() || 'Articles';
  rl.close();
}

// 1) Word -> HTML, saving every image to public/images/<slug>/
let slug = values.slug || '';
let tempImages = [];
const result = await mammoth.convertToHtml(
  { path: file },
  {
    styleMap: ["p[style-name='Title'] => h1:fresh"],
    convertImage: mammoth.images.imgElement(async (image) => {
      const buf = await image.readAsBuffer();
      const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' }[image.contentType] || 'png';
      const n = tempImages.length + 1;
      tempImages.push({ buf, name: `img-${n}.${ext}` });
      return { src: `__IMG__${n - 1}`, alt: image.altText || '' };
    }),
  }
);
let html = result.value;

// 2) Title: --title, else first heading/Title in the doc, else file name
let title = values.title;
const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
if (!title && h1) { title = h1[1].replace(/<[^>]+>/g, '').trim(); }
if (h1) html = html.replace(h1[0], '');
if (!title) title = basename(file, extname(file)).replace(/[-_]+/g, ' ').trim();
slug = slug || slugify(title).slice(0, 70).replace(/-$/, '');

const outFile = join(blogDir, `${slug}.md`);
if (existsSync(outFile)) { console.error(`\n${outFile} already exists. Use --slug another-name (or delete the old file).\n`); process.exit(1); }

// 3) Save images + point the HTML at them
const imgDir = join('public', 'images', slug);
if (tempImages.length) mkdirSync(imgDir, { recursive: true });
tempImages.forEach((im, i) => {
  writeFileSync(join(imgDir, im.name), im.buf);
  html = html.split(`__IMG__${i}`).join(`/images/${slug}/${im.name}`);
});
html = html.replace(/<img([^>]*?)alt=""/g, `<img$1alt="${title.replace(/"/g, '&quot;')}"`);

// 4) Tables: Google Docs tables have no header row, so make the first row the header
html = html.replace(/<table>\s*<tr>([\s\S]*?)<\/tr>/g, (_, row) => `<table><thead><tr>${row.replace(/<td/g, '<th').replace(/<\/td>/g, '</th>')}</tr></thead>`);
html = html.replace(/<table>[\s\S]*?<\/table>/g, (t) => t.replace(/<\/p>\s*<p>/g, '<br>').replace(/<\/?p>/g, '').replace(/\s*\n\s*/g, ' '));
html = html.replace(/<h1>/g, '<h2>').replace(/<\/h1>/g, '</h2>');

// 5) HTML -> Markdown
const td = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-', codeBlockStyle: 'fenced' });
td.use(gfm);
td.addRule('cellBreaks', { filter: 'br', replacement: () => ' ' });
let body = td.turndown(html).replace(/\n{3,}/g, '\n\n').trim();

// 6) Front matter
const date = values.date || new Date().toLocaleDateString('en-CA');
const intro = html.split(/<h[1-6]/)[0];
const textOf = (h) => h.replace(/<table[\s\S]*?<\/table>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const plain0 = html.replace(/<table[\s\S]*?<\/table>/g, ' ').replace(/<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const plain = textOf(intro).length > 60 ? textOf(intro) : plain0;
let description = values.description || (plain.length > 155 ? plain.slice(0, 155).replace(/\s\S*$/, '') : plain);
const q = (s) => JSON.stringify(s);
const fm = ['---', `title: ${q(title)}`, `description: ${q(description)}`, `date: ${date}`, `category: ${q(category)}`];
if (tempImages.length) fm.push(`image: ${q(`/images/${slug}/${tempImages[0].name}`)}`);
fm.push('---');
writeFileSync(outFile, fm.join('\n') + '\n\n' + body + '\n');

console.log(`\nDone!\n  Post:   ${outFile}\n  Images: ${tempImages.length ? imgDir + ' (' + tempImages.length + ')' : 'none'}\n  Thumbnail: ${tempImages.length ? 'first image (auto)' : 'none'}\n`);
console.log('Check the description line, then:  git add .  /  git commit -m "new post"  /  git push\n');
