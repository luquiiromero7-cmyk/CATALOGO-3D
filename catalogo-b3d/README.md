# Catálogo digital Casa B3D

Catálogo web *mobile-first* para que los clientes de Casa B3D busquen modelos 3D, abran su ficha y pidan una cotización por WhatsApp con todos los datos cargados.

- Sin carrito, pagos, registro ni panel de administración.
- Independiente de cualquier otro sistema de B3D. Vive entero en esta carpeta.
- Frontend estático (HTML, CSS y JavaScript sin framework ni build) más funciones *serverless* de Netlify.

---

## 1. Probarlo en tu computadora

Necesitás **Node.js 18 o superior**.

```bash
cd catalogo-b3d
npm install        # solo instala @netlify/blobs (caché en producción)
npm start          # → http://localhost:8888
```

Para verlo en el celular, conectalo a la misma red Wi‑Fi y abrí `http://IP-DE-TU-PC:8888`.

> También funciona abriendo `public/` con cualquier servidor estático. Si `/api/search` no responde, el buscador usa los datos de demostración incluidos en el frontend.

### Pruebas

```bash
npm test                         # pruebas unitarias: buscador, categorías, validación, mensaje de WhatsApp, funciones, adaptador
npm start &                      # en otra terminal
npm i --no-save playwright && npx playwright install chromium   # solo la primera vez
node tests/e2e.mjs               # prueba completa en un iPhone emulado
# Curaduría: B3D_DATA_DIR=/tmp/b3d CURATOR_KEY=clave-de-prueba-123 npm start  y luego  node tests/curate-e2e.mjs  y  node tests/bulk-e2e.mjs
```

La prueba e2e recorre: buscar, filtrar por categoría, abrir una ficha, validar el formulario, y comprobar que el enlace de WhatsApp lleva producto, cantidad, color, fecha y **el enlace exacto del modelo**.

---

## 2. Publicar en Netlify

**Opción más simple: botón "Deploy to Netlify"**

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/luquiiromero7-cmyk/-FactoryOS)

Iniciás sesión con GitHub, escribís la clave del equipo en la casilla `CURATOR_KEY` y tocás **Save & Deploy**. La configuración está en `netlify.toml`, en la raíz del repositorio. Toma la rama principal (`main`).

**Opción A: desde GitHub**
1. En Netlify: *Add new site → Import an existing project* y elegí este repositorio.
2. No hace falta tocar nada: el `netlify.toml` de la raíz ya indica la carpeta `catalogo-b3d`.
3. *Deploy*. Netlify te da una URL pública corta del tipo `https://casab3d-catalogo.netlify.app`. Podés cambiar el nombre en *Site configuration → Change site name*.

**Opción B: desde la terminal**
```bash
npm i -g netlify-cli
cd catalogo-b3d
netlify deploy --prod      # la primera vez te pide crear o vincular un sitio
```

Esto **no toca** ningún otro sitio de Netlify ni ninguna configuración de producción existente: es un sitio nuevo e independiente.

Funciones que se publican:

| Función | Ruta | Qué hace |
|---|---|---|
| `search` | `/api/search?q=&cat=` | Búsqueda. Caché de 24 h en el CDN y en Netlify Blobs. |
| `model` | `/api/model?id=` | Datos de un modelo. |
| `curated` | `/api/curated` | Lista de modelos reales elegidos por B3D. Publicar o quitar requiere `CURATOR_KEY`. |
| `sync-catalog` | programada `@daily` | Sincronización diaria (ver punto 5). |

---

## 3. Logotipo

El catálogo usa el **logo oficial sin redibujar** (`public/assets/brand/logo-b3d.png`, recortado del original). Los íconos de la pestaña y del celular son un recorte del "3" del logo. La interfaz usa los colores del logo: rojo `#E61A1D` y bordó `#630F0F`. Ver `public/assets/brand/README.md`.

---

## 4. MakerWorld: qué se investigó y cómo quedó

### Situación

| Alternativa | Resultado |
|---|---|
| **API oficial de MakerWorld** | **No existe** una API pública documentada. En el foro de Bambu Lab los usuarios la piden hace tiempo, sin anuncio oficial ([1](https://forum.bambulab.com/t/public-api-for-makerworld/52699), [2](https://forum.bambulab.com/t/feature-request-makerworld-api-or-rss-feed-for-user-data/205669), [3](https://forum.bambulab.com/t/scrape-website-data-api/113401)). |
| **Endpoints internos del sitio** | El sitio usa endpoints internos no documentados y protegidos contra bots. Usarlos sería *scraping frágil*: pueden cambiar o bloquearse sin aviso. **No se usan.** |
| **Servicios de terceros (Apify)** | Hay "actors" de Apify que leen datos públicos de MakerWorld ([ejemplo](https://apify.com/stealth_mode/makerworld-models-search-scraper)). Son de pago (desde ~USD 20/mes + uso), y la estabilidad depende del tercero. Es la opción más estable si se quiere búsqueda real dentro del catálogo. |
| **Enlaces a la búsqueda pública** | `https://makerworld.com/es/search/models?keyword=…` es una URL normal del sitio. **Ya funciona.** |
| **Licencias** | Cada modelo tiene su licencia (muchas Creative Commons *NonCommercial*). MakerWorld tiene además programas de licencia comercial. **No todos los modelos se pueden fabricar para vender**: hay que verificarlo modelo por modelo. |

> **Prueba real (14/12/2026):** con acceso de red a makerworld.com, las páginas de modelos y de búsqueda devuelven **403 con un desafío anti‑bots de Cloudflare** ("Just a moment…") a cualquier pedido automático. Lo mismo pasaría desde Netlify. Los *sitemaps* públicos (`/sitemaps/models.xml?p=N`) sí responden y listan URLs reales de modelos con su nombre en el enlace, pero **no incluyen imágenes, autores ni licencias**. Conclusión: las imágenes reales solo se pueden obtener con un servicio de terceros (Apify) o cargándolas a mano. No se intentó saltear la protección anti‑bots. apify.com no se pudo consultar desde este entorno.

### Imágenes reales, gratis y legal: curaduría de B3D (implementado)

MakerWorld no permite consultas automáticas, así que **una persona de B3D elige los modelos** navegando MakerWorld normalmente:

1. En Netlify, en *Site configuration → Environment variables*, crear `CURATOR_KEY` con una clave larga, por ejemplo una frase de 4 palabras. Es la contraseña del equipo para publicar.
2. Entrar a `https://TU-SITIO.netlify.app/#/curar`. Esta página no aparece en el menú.
3. **Una sola vez, en la computadora:** arrastrar el botón rojo **"＋ Agregar a B3D"** a la barra de favoritos del navegador.
4. **Carga rápida, muchos modelos a la vez:** en MakerWorld, buscá algo (por ejemplo "coaster" o "planter") o abrí una categoría o colección. Bajá un poco para que carguen las fotos y tocá el favorito **"＋ Agregar a B3D"**. Se abre una pantalla con **todos los modelos visibles**, cada uno con su foto real, nombre, autor y enlace. Elegís la categoría, destildás los que no quieras, aceptás el aviso de licencias y tocás **Publicar**. Así se cargan 20 a 40 modelos por clic. Quedan con licencia "a confirmar con el autor", y B3D la revisa al recibir la cotización.
   **Un modelo puntual:** abrí la página del modelo, revisá su licencia y tocá el mismo favorito. Así se carga solo ese, con más fotos y la licencia indicada.
5. Sin el favorito, por ejemplo desde el celular, también se puede pegar el enlace y la dirección de la imagen a mano.

Cómo queda:
- Las imágenes **no se copian ni se suben a otro lado**. Se guarda la dirección de la imagen original y el navegador de cada visitante la carga directo desde MakerWorld, como una vista previa de link. Siempre se muestran el autor, la licencia y el enlace original.
- Solo se aceptan direcciones de imagen de los servidores de MakerWorld.
- Si alguna imagen deja de cargar, se muestra un reemplazo neutro con el texto "Imagen en MakerWorld".
- **Cuando hay al menos un modelo real, los de demostración desaparecen solos.** Con `SHOW_DEMO=true` se pueden mantener.
- Los modelos se guardan en Netlify Blobs, incluido gratis en el plan de Netlify. En local quedan en `.data/curated.json`.
- Costo: $0. No se usan servicios pagos ni se esquiva ninguna protección del sitio.

> El reconocimiento de modelos en las páginas de MakerWorld se probó sobre una página simulada con la estructura típica (tarjeta con imagen, título y autor). Si MakerWorld cambia su diseño y el botón deja de reconocer algo, hay que ajustar `collectFromMakerworld` en `public/js/views/curate.js`.
>
> No pude comprobar desde el entorno de desarrollo que los servidores de imágenes de MakerWorld acepten mostrarlas en otro sitio, porque desde ahí responden 403 a todo pedido automático. Desde un navegador común debería funcionar, como con cualquier vista previa. Si alguna no carga, se ve el reemplazo.

### Otras alternativas evaluadas

| | A. Apify (automático, descartado: pago y saltea la protección del sitio) | B. Catálogo curado por B3D (elegido) |
|---|---|---|
| Cómo funciona | La función `search` consulta Apify y muestra imágenes, autor y enlace reales | B3D arma una planilla con enlace, imagen, título y categoría de cada modelo elegido |
| Alcance | Cualquier búsqueda | Solo los modelos cargados |
| Costo | Desde ~USD 20/mes + uso | Gratis, pero lleva tiempo cargarlo |
| Riesgo | Depende del tercero y de los términos de MakerWorld | Control total. Se eligen solo modelos con licencia apta |

### Lo que funciona hoy

1. **Buscador sobre 26 modelos de demostración.** Están marcados como **DEMO**, con imágenes ilustrativas (dibujos generados, no fotos de productos reales) y **sin enlaces inventados** a MakerWorld. Si se cotiza uno, el mensaje dice "Modelo de demostración … ref. demo-00X".
2. **"Ver en MakerWorld" + "Cotizar con un enlace".** El cliente busca en MakerWorld cualquier cosa, sin límite, copia el enlace del modelo y lo pega en `#/enlace`. El catálogo valida que sea un enlace de modelo de MakerWorld y lo manda **exacto** en el mensaje de WhatsApp. Es la forma de cubrir "explorar más allá de una lista limitada" sin depender de scraping.
3. **Arquitectura de proveedores lista** (`netlify/functions/lib/providers/`): `demo.mjs` (activo) y `apify.mjs` (preparado).

### Activar resultados reales vía Apify (cuando se decida)

1. Crear una cuenta en Apify y elegir un actor de MakerWorld. **Revisar sus términos y los de MakerWorld.**
2. Mirar en la página del actor cómo se llaman sus campos de entrada (palabra clave y límite).
3. En Netlify, en *Site configuration → Environment variables*, cargar:
   - `CATALOG_PROVIDER` = `apify`
   - `APIFY_TOKEN` = el token. **Queda solo en el servidor, nunca llega al navegador.**
   - `APIFY_ACTOR_ID` = `usuario/nombre-del-actor`
   - `APIFY_INPUT_TEMPLATE` = por ejemplo `{"keyword":"{{query}}","maxItems":{{limit}}}`, adaptado a los campos del actor.
4. Volver a publicar. El adaptador toma título, imagen, autor, licencia y URL de los nombres de campo más comunes. **Descarta cualquier resultado que no traiga su URL de MakerWorld**, para no mostrar productos sin enlace original. Si el servicio falla, se vuelve a la demo con un aviso.

⚠️ El formato exacto de salida de cada actor **no se pudo verificar**. Antes de activarlo, hacer una búsqueda de prueba y revisar que `normalizeItem` (en `apify.mjs`) lea bien los campos. Para otro proveedor (por ejemplo, un catálogo curado por B3D en una planilla), se agrega un archivo con `search()` y `getById()` en la misma carpeta.

---

## 5. Actualización automática y caché

- `sync-catalog` corre **una vez por día** (Netlify Scheduled Functions). Busca una lista de términos frecuentes (`SYNC_QUERIES`, separados por coma) y guarda resultados, destacados y fichas en **Netlify Blobs**.
- `search` responde primero desde esa caché (24 h). Además el CDN de Netlify guarda cada respuesta 24 h (`Netlify-CDN-Cache-Control`).
- Con el proveedor demo no hay nada que sincronizar: la función solo lo informa.
- En local se puede probar con `http://localhost:8888/api/sync`.

---

## 6. WhatsApp

- Número: `+54 9 341 545-7809` → `wa.me/5493415457809` (en `public/js/lib/whatsapp.js`).
- El mensaje sigue exactamente el formato pedido, codificado con `encodeURIComponent`.
- El catálogo **no dice que se envió**: muestra "Todavía no se envió, revisalo y tocá enviar en WhatsApp", con un botón para volver a abrirlo y la vista previa del mensaje.

---

## 7. Estructura

```
catalogo-b3d/
├── netlify.toml
├── package.json
├── public/                      ← sitio estático
│   ├── index.html
│   ├── css/styles.css           ← diseño mobile-first, paleta B3D
│   ├── assets/brand/            ← logo oficial (a agregar) y favicon
│   └── js/
│       ├── app.js               ← enrutador (#/, #/buscar, #/modelo/:id, #/enlace)
│       ├── data/                ← categorías, datos demo y buscador (compartidos con el servidor)
│       ├── lib/                 ← cliente de datos, WhatsApp, ilustraciones, utilidades
│       └── views/               ← inicio, resultados, ficha, formulario, enlace
├── netlify/functions/           ← search, model, sync-catalog + proveedores y caché
├── scripts/dev-server.mjs       ← servidor local sin dependencias
└── tests/                       ← unitarias (node --test) y e2e (Playwright)
```

Para cambiar categorías o búsquedas sugeridas: `public/js/data/categories.js`. Para editar los modelos demo: `public/js/data/demo-models.js`.
