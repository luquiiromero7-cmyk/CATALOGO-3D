export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const ICONS = {
  search: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 3a7.5 7.5 0 0 1 5.9 12.1l4.8 4.8-1.4 1.4-4.8-4.8A7.5 7.5 0 1 1 10.5 3Zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Z"/></svg>',
  back: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15.4 4.6 8 12l7.4 7.4-1.4 1.4L5.2 12 14 3.2z"/></svg>',
  ext: '<svg class="ico" style="width:14px;height:14px;vertical-align:-2px" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3h7v7h-2V6.4l-9.3 9.3-1.4-1.4L17.6 5H14V3ZM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/></svg>',
  link: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.6 13.4a1 1 0 0 1 0-1.4l3.5-3.5a1 1 0 1 1 1.4 1.4L12 13.4a1 1 0 0 1-1.4 0ZM8.5 18.4a3 3 0 0 1-4.2-4.2l3.2-3.2 1.4 1.4-3.2 3.2a1 1 0 0 0 1.4 1.4l3.2-3.2 1.4 1.4-3.2 3.2Zm7.9-5.4-1.4-1.4 3.2-3.2a1 1 0 0 0-1.4-1.4l-3.2 3.2-1.4-1.4 3.2-3.2a3 3 0 0 1 4.2 4.2L16.4 13Z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.2-.2-.5-.3Z"/></svg>',
};

// Imagen de reemplazo si una imagen externa no carga.
export const FALLBACK_IMG = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#F2F2F2"/><g fill="none" stroke="#B9BCC2" stroke-width="10" stroke-linejoin="round"><path d="M200 120 285 165v95l-85 45-85-45v-95z"/><path d="M115 165l85 45 85-45M200 210v95"/></g><text x="200" y="350" font-family="Arial, sans-serif" font-size="20" fill="#8A8E96" text-anchor="middle">Imagen en MakerWorld</text></svg>');

/**
 * MakerWorld sirve sus fotos desde un servidor de imágenes que las achica según
 * la dirección (…?x-oss-process=image/resize,w_400…). Las listas guardan la
 * versión chica, así que acá pedimos la misma foto a mayor tamaño. Si la
 * versión grande no cargara, se vuelve a la original (atributo data-orig).
 */
export function hiRes(src, w = 800) {
  const s = String(src || '');
  if (!/^https:\/\/[^/?#]*bblmw\.com\//i.test(s)) return s;
  if (!/[?&]x-oss-process=/.test(s)) return s;
  if (/resize,[^/&#]*/.test(s)) return s.replace(/resize,[^/&#]*/, `resize,w_${w}`);
  return s;
}

/** Atributos src + data-orig de una imagen de MakerWorld en alta resolución. */
export function imgSrc(src, w = 800) {
  const big = hiRes(src, w);
  return big === src ? `src="${esc(src)}"` : `src="${esc(big)}" data-orig="${esc(src)}"`;
}
