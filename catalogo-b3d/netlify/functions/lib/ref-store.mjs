// Imágenes de referencia que adjunta un cliente al pedir un diseño personalizado.
// Se guardan en Netlify Blobs (o en .data/refs en local) con un nombre al azar
// imposible de adivinar; el mensaje de WhatsApp lleva el enlace a cada una.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const MAX_BYTES = 3 * 1024 * 1024;
const localDir = () => path.join(process.env.B3D_DATA_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../.data'), 'refs');
let storePromise;
async function blobStore() {
  if (!storePromise) {
    storePromise = (async () => {
      try {
        const { getStore } = await import('@netlify/blobs');
        const store = getStore('b3d-referencias');
        await store.get('__ping__');
        return store;
      } catch {
        return null;
      }
    })();
  }
  return storePromise;
}

/** Tipo real de la imagen según sus primeros bytes (no se confía en lo que dice el navegador). */
export function sniffImage(buf) {
  const b = new Uint8Array(buf.slice ? buf.slice(0, 12) : buf);
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  return '';
}

export const isRefId = (id) => /^[a-f0-9]{32}$/.test(String(id || ''));

export async function saveRef(bytes, type) {
  const id = randomBytes(16).toString('hex');
  const store = await blobStore();
  if (store) {
    await store.set(id, bytes, { metadata: { type, at: new Date().toISOString() } });
  } else {
    await mkdir(localDir(), { recursive: true });
    await writeFile(path.join(localDir(), id), Buffer.from(bytes));
    await writeFile(path.join(localDir(), `${id}.type`), type);
  }
  return id;
}

export async function loadRef(id) {
  if (!isRefId(id)) return null;
  const store = await blobStore();
  if (store) {
    const r = await store.getWithMetadata(id, { type: 'arrayBuffer' });
    return r ? { bytes: r.data, type: r.metadata?.type || 'image/jpeg' } : null;
  }
  try {
    return { bytes: await readFile(path.join(localDir(), id)), type: await readFile(path.join(localDir(), `${id}.type`), 'utf8') };
  } catch {
    return null;
  }
}
