// /api/ref
//   POST  (cuerpo: la imagen ya achicada en el navegador) → { id, url }
//   GET   ?id=…                                          → la imagen
// Solo acepta JPG, PNG o WEBP de hasta 3 MB, comprobando el contenido real del archivo.
import { MAX_BYTES, sniffImage, saveRef, loadRef } from './lib/ref-store.mjs';

const SAFE = { 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox" };

export default async (req) => {
  const url = new URL(req.url);
  if (req.method === 'GET') {
    const ref = await loadRef(url.searchParams.get('id'));
    if (!ref) return new Response('No encontrada', { status: 404, headers: SAFE });
    return new Response(ref.bytes, { headers: { ...SAFE, 'Content-Type': ref.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Disposition': 'inline' } });
  }
  if (req.method !== 'POST') return Response.json({ error: 'Método no permitido' }, { status: 405 });
  const declared = Number(req.headers.get('content-length') || 0);
  if (declared > MAX_BYTES) return Response.json({ error: 'La imagen es demasiado pesada (máximo 3 MB).' }, { status: 413 });
  const bytes = await req.arrayBuffer();
  if (!bytes.byteLength) return Response.json({ error: 'No llegó ninguna imagen.' }, { status: 400 });
  if (bytes.byteLength > MAX_BYTES) return Response.json({ error: 'La imagen es demasiado pesada (máximo 3 MB).' }, { status: 413 });
  const type = sniffImage(bytes);
  if (!type) return Response.json({ error: 'El archivo no es una imagen JPG, PNG o WEBP.' }, { status: 415 });
  const id = await saveRef(bytes, type);
  return Response.json({ id, url: `${url.origin}/api/ref?id=${id}` }, { status: 201 });
};

export const config = { path: '/api/ref' };
