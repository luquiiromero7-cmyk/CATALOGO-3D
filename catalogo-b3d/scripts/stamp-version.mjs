// Pone un número de versión en las direcciones de los archivos JS y CSS (reemplaza "?v=__V__").
// Así, en cada publicación el navegador descarga los archivos nuevos y nunca mezcla versiones.
// Se ejecuta solo en Netlify (o con --force), porque modifica los archivos de public/.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.env.NETLIFY !== 'true' && !process.argv.includes('--force')) {
  console.log('stamp-version: no es una publicación de Netlify, no se cambia nada.');
  process.exit(0);
}
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const version = (process.env.COMMIT_REF || Date.now().toString(36)).slice(0, 10);

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.(html|js|css)$/.test(e.name)) yield p;
  }
}
let n = 0;
for await (const file of walk(root)) {
  const text = await readFile(file, 'utf8');
  if (!text.includes('?v=__V__')) continue;
  await writeFile(file, text.replaceAll('?v=__V__', `?v=${version}`));
  n += 1;
}
console.log(`stamp-version: versión ${version} aplicada en ${n} archivos.`);
