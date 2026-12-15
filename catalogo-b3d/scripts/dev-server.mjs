// Servidor local sin dependencias: sirve /public y enruta /api/* a las
// funciones de netlify/functions (mismo código que en producción).
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const PORT = Number(process.env.PORT) || 8888;

const routes = {
  '/api/search': () => import('../netlify/functions/search.mjs'),
  '/api/model': () => import('../netlify/functions/model.mjs'),
  '/api/curated': () => import('../netlify/functions/curated.mjs'),
  '/api/ref': () => import('../netlify/functions/ref-image.mjs'),
  '/api/sync': () => import('../netlify/functions/sync-catalog.mjs'), // solo local, para probar la sincronización
};

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  try {
    if (routes[url.pathname]) {
      const mod = await routes[url.pathname]();
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks);
      const response = await mod.default(new Request(url.href, { method: req.method, headers: req.headers, body }));
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    let file = path.normalize(path.join(publicDir, decodeURIComponent(url.pathname)));
    if (!file.startsWith(publicDir)) throw Object.assign(new Error('forbidden'), { code: 'ENOENT' });
    if ((await stat(file).catch(() => null))?.isDirectory()) file = path.join(file, 'index.html');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch (err) {
    if (err.code === 'ENOENT') {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('No encontrado');
    } else {
      console.error(err);
      res.writeHead(500);
      res.end('Error');
    }
  }
});

server.listen(PORT, () => console.log(`Catálogo B3D en http://localhost:${PORT}`));
