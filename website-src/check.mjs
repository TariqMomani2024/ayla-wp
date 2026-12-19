// Checks the built site: every internal link and asset exists, and nothing inline would break the CSP.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'website');
const files = [];
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') && files.push(p);
  }
})(root);

let problems = 0;
const fail = (m) => { problems++; console.log('PROBLEM', m); };

for (const file of files) {
  const html = readFileSync(file, 'utf8');
  const rel = file.slice(root.length);
  if (/\sstyle="/.test(html)) fail(`${rel}: inline style`);
  if (/<script(?![^>]*(src=|type="application\/ld\+json"))/.test(html)) fail(`${rel}: inline script`);
  if (/\son[a-z]+="/.test(html)) fail(`${rel}: inline event handler`);
  for (const m of html.matchAll(/(?:href|src)="(\/[^"#]*)(#[^"]*)?"/g)) {
    let p = m[1];
    if (p.startsWith('//')) continue;
    const target = join(root, p.endsWith('/') ? join(p, 'index.html') : p);
    if (!existsSync(target)) fail(`${rel}: missing ${p}`);
  }
  for (const m of html.matchAll(/href="#([^"]+)"/g)) {
    if (!html.includes(`id="${m[1]}"`)) fail(`${rel}: missing anchor #${m[1]}`);
  }
  if (!/<title>.+<\/title>/.test(html) || !/name="description"/.test(html)) fail(`${rel}: missing title/description`);
}
console.log(`${files.length} pages checked, ${problems} problems`);
process.exit(problems ? 1 : 0);
