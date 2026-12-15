// Efectos al desplazarse por la página:
//   • [data-reveal]      → el elemento aparece (sube y se aclara) al entrar en pantalla.
//                           Variantes: data-reveal="left" | "right" | "zoom". Retraso: style="--d:120ms".
//   • .grid > .card      → las tarjetas aparecen escalonadas a medida que se ven.
//   • [data-parallax=n]  → se desplaza a otro ritmo que la página, según cuánto se bajó (n positivo: más lento).
//   • [data-scrub]       → recibe --p (0 a 1) según cuánto recorrió la pantalla; el CSS decide qué hacer.
//   • #scroll-progress   → barra fina con el avance de la página.
// Si la persona pidió menos movimiento en su dispositivo, todo aparece quieto.
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let observer = null;
let ticking = false;
let parallax = [];
let scrubs = [];

function reveal(el) {
  el.classList.add('is-in');
  observer?.unobserve(el);
}

function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const vh = window.innerHeight;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - vh;
    document.documentElement.style.setProperty('--scroll-p', max > 0 ? (y / max).toFixed(4) : '0');
    document.documentElement.style.setProperty('--scroll-y', `${Math.round(y)}`);
    for (const el of parallax) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const k = Number(el.dataset.parallax) || 0.2;
      el.style.setProperty('--py', `${(y * k).toFixed(1)}px`); // k > 0: se queda atrás respecto de la página
    }
    // La cinta de palabras se adelanta al bajar (además de su movimiento propio).
    for (const el of document.querySelectorAll('[data-scroll-shift]')) {
      const copy = el.scrollWidth / 3 || 1; // la cinta tiene 3 copias del texto
      el.style.setProperty('--shift', `${(-(y * 0.6) % copy).toFixed(1)}px`);
    }
    for (const el of scrubs) {
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh - r.top) / (r.height * 0.9))); // 1 cuando ya se ve casi entero
      el.style.setProperty('--p', p.toFixed(3));
    }
  });
}

/** Prepara los efectos para lo que hay en la página (se llama después de dibujar cada vista). */
export function setupScrollFx() {
  const root = document;
  observer?.disconnect();
  const items = [...root.querySelectorAll('[data-reveal], .grid > .card, .rail > .card')];
  // Las tarjetas de una misma fila aparecen una tras otra.
  root.querySelectorAll('.grid, .rail').forEach((g) => {
    [...g.children].forEach((c, i) => { if (!c.style.getPropertyValue('--d')) c.style.setProperty('--d', `${(i % 6) * 70}ms`); });
  });
  if (reduce() || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
  } else {
    document.documentElement.classList.add('fx');
    observer = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) reveal(e.target);
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach((el) => {
      if (el.classList.contains('is-in')) return;
      // Lo que ya está a la vista al cargar aparece enseguida.
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92 && r.bottom > 0) requestAnimationFrame(() => el.classList.add('is-in'));
      else observer.observe(el);
    });
  }
  parallax = reduce() ? [] : [...document.querySelectorAll('[data-parallax]')];
  scrubs = [...document.querySelectorAll('[data-scrub]')];
  onScroll();
}

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll, { passive: true });
