import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const output = process.argv[2];
if (!output) throw new Error('Uso: node scripts/build-pages.mjs <directorio nuevo>');

const destination = resolve(output);
const source = new URL('../app/', import.meta.url);

const index = await readFile(new URL('index.html', source), 'utf8');
const marker = 'data-catalog-source="server"';
if (!index.includes(marker)) throw new Error('Falta el selector de catálogo en index.html');

await mkdir(destination);
await cp(source, destination, { recursive: true, force: false });
await writeFile(join(destination, 'index.html'), index.replace(marker, 'data-catalog-source="public"'));
console.log(`Versión estática preparada en ${destination}`);
