import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const output = process.argv[2];
if (!output) throw new Error('Uso: node scripts/build-pages.mjs <directorio nuevo>');

const destination = resolve(output);
const source = new URL('../app/', import.meta.url);

const index = await readFile(new URL('index.html', source), 'utf8');
const marker = 'data-catalog-source="server"';
if (!index.includes(marker)) throw new Error('Falta el selector de catálogo en index.html');

// Keep relative module imports together under a URL that changes with their contents.
const assetNames = (await readdir(source, { withFileTypes: true }))
  .filter(entry => entry.isFile() && /\.(?:m?js|css)$/.test(entry.name))
  .map(entry => entry.name)
  .sort();
const hash = createHash('sha256');
for (const name of assetNames) {
  const contents = await readFile(new URL(name, source));
  hash.update(JSON.stringify([name, contents.length])).update(contents);
}
const version = `assets-${hash.digest('hex').slice(0, 16)}`;

await mkdir(destination);
await cp(source, destination, { recursive: true, force: false });
const assetDirectory = join(destination, version);
await mkdir(assetDirectory);
await Promise.all(assetNames.map(name => cp(new URL(name, source), join(assetDirectory, name))));

const publicIndex = index.replace(marker, 'data-catalog-source="public"')
  .replace('href="./store.css"', `href="./${version}/store.css"`)
  .replace('src="./store.js"', `src="./${version}/store.js"`);
await writeFile(join(destination, 'index.html'), publicIndex);
console.log(`Versión estática preparada en ${destination}`);
