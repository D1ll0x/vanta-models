// Builds models/manifest.json from every models/<id>/model.json. Run by the GitHub Action on push.
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
const dir = 'models', out = [];
for (const id of readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort()) {
  const f = `${dir}/${id}/model.json`;
  if (!existsSync(f)) continue;
  const m = JSON.parse(readFileSync(f, 'utf8'));
  if (m.id !== id) throw new Error(`${f}: id must be "${id}"`);
  if (!['page', 'draw', 'pack'].includes(m.type)) throw new Error(`${f}: type must be page, draw or pack`);
  if (!existsSync(`${dir}/${id}/${m.entry}`)) throw new Error(`${f}: entry ${m.entry} missing`);
  out.push(m);
}
writeFileSync(`${dir}/manifest.json`, JSON.stringify({ generated: 'by tools/make-manifest.mjs (GitHub Action) - do not edit by hand', models: out }, null, 2) + '\n');
console.log(`${out.length} models`);
