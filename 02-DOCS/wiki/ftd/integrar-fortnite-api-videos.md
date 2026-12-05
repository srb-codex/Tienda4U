---
author: srb-codex
branch: feat/tienda-fortnite-ios
status: in-progress
---
# Integrar fortnite-api.com como fuente principal de vídeos

## Intent

Sustituir los clips giratorios de `fn-api.cc` como primera opción en la aplicación principal por `showcaseVideo` de `fortnite-api.com` para todos los cosméticos BR (`Outfit`, `Emote`, `Pickaxe`, `Back Bling`, `Glider`, `Wrap`) y `Bundle` (vía componentes), conservando `fn-api.cc` y `verifiedMedia` como respaldo automático cuando falte vídeo en YouTube.

## Scope

- **Incluido:**
  - `app/offer-media.mjs`: búsqueda en `fortnite-api.com`, caché en memoria, prioridad de componentes en `Bundle`, respaldo a `fn-api.cc` para `Outfit` y `Emote`, y embeds de YouTube con controles.
  - `app/store.css`: relación de aspecto `16 / 9` para `.preview-video-embed`.
  - `server/offer-media.test.mjs`: pruebas unitarias de cobertura, prioridades, fallback, sanitización y caché.
- **Excluido:**
  - Cambios en `app/store.js`, `prototype/` o despliegue en GitHub Pages.

## Checklist

- [x] `app/offer-media.mjs` integra `fortnite-api.com` (`showcaseVideo`) para cosméticos BR y `Bundle`, con fallback a `fn-api.cc` para `Outfit` y `Emote` y sin cambios en la firma consumida por `app/store.js`.
- [x] `app/store.css` añade `.preview-video-embed` (`16 / 9`) manteniendo el tamaño cuadrado para `<video>` turntable.
- [x] `server/offer-media.test.mjs` cubre los 7 casos definidos y pasa con `node --test server/catalog.test.mjs server/offer-media.test.mjs`.
- [x] `node --check app/offer-media.mjs app/store.js server/index.mjs` termina con código `0`.
- [x] `node scripts/build-pages.mjs` genera la salida estática limpia sin incluir archivos `.test.mjs`.
- [x] Servidor local en `http://127.0.0.1:8780` sirve `GET /`, `GET /offer-media.mjs` y `GET /store.css` actualizados con HTTP `200`.

## Evidence

- `node --check app/offer-media.mjs app/store.js server/index.mjs`: salida `0` sin errores.
- `node --test server/catalog.test.mjs server/offer-media.test.mjs`: `11` pruebas pasadas, `0` fallos (`120.6 ms`).
- `node scripts/build-pages.mjs /tmp/tienda4u-pages-check`: salida estática creada con `catalog-contract.mjs`, `entry-dates.mjs`, `icons/`, `index.html`, `manifest.webmanifest`, `offer-media.mjs`, `store.css` y `store.js` (sin archivos `.test.mjs`).
- Comprobación HTTP sobre `http://127.0.0.1:8780`:
  - `GET /` -> `200`
  - `GET /offer-media.mjs` -> `200` (contiene `fortnite-api.com`)
  - `GET /store.css` -> `200` (contiene `preview-video-embed`)
- `rsc risk`: not executed (`rsc` CLI no disponible en `PATH`).

## Estado actual

La integración está publicada. Alpine Lexa conserva sus medios verificados. Los controles quedan debajo del reproductor y la ficha carece de enlaces externos a YouTube. [Estado de la versión publicada](../sdd/plans/tienda-fortnite-ios.md#comportamiento-publicado-y-verificación).
