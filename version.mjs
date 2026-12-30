// Gives every script and the stylesheet an address that changes with the code, so a browser never mixes files from two versions.
// Run "npm run stamp" after changing anything in src/ or style.css. A test fails if it was forgotten.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = new URL('.', import.meta.url), text = (f) => readFileSync(new URL(f, root), 'utf8').replace(/\r/g, '');
export function stamped() {
  const files = readdirSync(new URL('src/', root), { recursive: true }).map((f) => 'src/' + String(f).replace(/\\/g, '/')).filter((f) => f.endsWith('.js')).sort();
  const hash = createHash('sha256'); for (const f of [...files, 'style.css']) hash.update(f + '\n' + text(f));
  const v = hash.digest('hex').slice(0, 8), map = { three: './vendor/three.module.js', ...Object.fromEntries(files.map((f) => ['./' + f, `./${f}?v=${v}`])) };
  return text('index.html')
    .replace(/<script type="importmap">.*?<\/script>/s, () => `<script type="importmap">${JSON.stringify({ imports: map })}</script>`)
    .replace(/href="style\.css[^"]*"/, `href="style.css?v=${v}"`).replace(/src="src\/main\.js[^"]*"/, `src="src/main.js?v=${v}"`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(new URL('index.html', root), stamped());
