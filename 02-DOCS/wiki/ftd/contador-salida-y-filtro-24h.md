---
author: srb-codex
branch: feat/tienda-fortnite-ios
status: in-progress
---
# Contador de salida en fichas y filtro menor de 24 h en Tienda

## Intent

Sustituir en la ficha del artículo la fecha de salida prevista por un contador del tiempo restante (días y horas o minutos) y añadir un filtro checkbox en la pestaña **Tienda** para mostrar únicamente las ofertas que salen en menos de 24 horas.

## Scope

- **Incluido:**
  - `app/entry-dates.mjs`: funciones puras `isLeavingWithin24h` y `formatExitCountdown`.
  - `app/index.html`: contenedor `.store-filters` con `#leaving-today-filter` y etiqueta `Tiempo restante` en `#offer-detail`.
  - `app/store.css`: estilos táctiles de `.store-filters` y `.filter-check`.
  - `app/store.js`: filtro combinado tipo + `< 24 h`, estado vacío diferenciado y refresco periódico del contador en la ficha abierta.
  - `server/entry-dates.test.mjs`: pruebas unitarias de cálculo y formato.
- **Excluido:**
  - Commits en git o despliegue en GitHub Pages.

## Checklist

- [x] `app/entry-dates.mjs` exporta `isLeavingWithin24h` y `formatExitCountdown` coherentes con el umbral estricto `< 24 h`.
- [x] `app/index.html` y `app/store.css` añaden `#leaving-today-filter` (`Se va hoy (< 24 h)`) en **Tienda** y cambian `Salida prevista` por `Tiempo restante` en la ficha.
- [x] `app/store.js` combina el filtro de tipo y el check `< 24 h` en `renderSections`, actualiza `#offer-exit` al abrir y cada 60 s con el `title` de fecha exacta.
- [x] `server/entry-dates.test.mjs` cubre los casos de `formatExitCountdown`, `isLeavingWithin24h`, `recentEntryDates` y `offersEnteredOn`, y todas las pruebas pasan junto con `catalog.test.mjs` y `offer-media.test.mjs`.
- [x] `node --check`, `scripts/build-pages.mjs` y `http://127.0.0.1:8780/` verificados sin errores ni archivos `.test.mjs` en la salida estática.

## Evidence

- `node --check app/entry-dates.mjs app/store.js app/offer-media.mjs server/index.mjs`: salida `0` sin errores.
- `node --test server/catalog.test.mjs server/offer-media.test.mjs server/entry-dates.test.mjs`: `14` pruebas pasadas, `0` fallos (`127.3 ms`).
- `node scripts/build-pages.mjs /tmp/tienda4u-pages-check`: salida estática generada limpia (`catalog-contract.mjs`, `entry-dates.mjs`, `icons/`, `index.html`, `manifest.webmanifest`, `offer-media.mjs`, `store.css`, `store.js`; sin archivos `.test.mjs`).
- Comprobación HTTP local sobre `http://127.0.0.1:8780`:
  - `GET /` -> `200` (contiene `leaving-today-filter` y `Tiempo restante`)
  - `GET /entry-dates.mjs` -> `200` (contiene `formatExitCountdown` e `isLeavingWithin24h`)
  - `GET /store.js` -> `200` (contiene `leaving-today-filter`)
- Rediseño visual en `app/store.css`: `select` y `.filter-check` unificados con `Barlow Condensed`, degradado azul, sombra sólida `0 3px 0 #071a53` y estado activo `#ffea64`; `GET /store.css` -> `200` (`appearance: none` y `.filter-check span::before` verificados) y `14` pruebas pasadas (`126.9 ms`) tras el cambio.
- Compactación de la ficha modal (`#offer-detail`): `.detail-head` en fila (título + precio), alturas reducidas de `.preview-image` (`clamp(10.5rem, 32dvh, 21rem)`) y `.preview-outfit` (`clamp(12.5rem, 37dvh, 23rem)`), `#offer-exit` en `--accent`, y `Vía Fortnite-API` en `app/offer-media.mjs`; `node --check`, 14 pruebas unitarias y `scripts/build-pages.mjs` pasados después del ajuste.
- `rsc risk`: not executed (`rsc` CLI no disponible en `PATH`).

## Estado actual

El filtro y el contador están publicados. El contador cambia a «Finalizada» al vencer la oferta. La suite de Pages incluye las pruebas de fechas. [Estado de la versión publicada](../sdd/plans/tienda-fortnite-ios.md#comportamiento-publicado-y-verificación).
