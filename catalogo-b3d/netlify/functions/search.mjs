import { searchCatalog } from './lib/catalog.mjs';

export default async (req) => {
  const url = new URL(req.url);
  const q = (url.searchParams.get('q') || '').slice(0, 120);
  const category = (url.searchParams.get('cat') || '').slice(0, 40);
  const page = Math.max(1, Math.min(500, Number(url.searchParams.get('page')) || 1));
  try {
    const result = await searchCatalog({ q, category, page, pageSize: 48 });
    return Response.json(result, {
      headers: {
        'Cache-Control': 'public, max-age=60',
        // Caché en el CDN de Netlify: 10 min (los modelos nuevos de B3D aparecen enseguida).
        'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=600, stale-while-revalidate=86400',
      },
    });
  } catch (err) {
    console.error(err);
    return Response.json({ error: 'No se pudo completar la búsqueda.' }, { status: 500 });
  }
};

export const config = { path: '/api/search' };
