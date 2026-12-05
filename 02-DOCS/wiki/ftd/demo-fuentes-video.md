---
author: srb-codex
branch: feat/tienda-fortnite-ios
status: in-progress
---
# Demo comparativa de fuentes de vídeo

## Intent

Crear una demo comparativa aislada para el traje Chilly (`Character_SnowyPeas`) que muestre cómo se vería la ficha de Tienda4U usando las fuentes 1 (`fortnite-api.com`), 2 (`9ntyapi.com`) y 5 (salto externo a `Fortnite.GG` y `fortnite.com`), además de un conmutador opcional con la referencia actual (`fn-api.cc` turntable), sin alterar la PWA de producción en `app/`.

## Scope

- **Incluido:**
  - Documento FTD en `02-DOCS/wiki/ftd/demo-fuentes-video.md`.
  - Archivos de demo en `prototype/video-demo.html`, `prototype/video-demo.css` y `prototype/video-demo.js`.
  - Rutas locales de servicio para la demo en `server/index.mjs` (`/demo/videos`, `/demo/videos/`, `/demo/video-demo.css`, `/demo/video-demo.js`).
- **Excluido:**
  - Cambios en `app/` o en `scripts/build-pages.mjs`.
  - Despliegue en GitHub Pages o commits automáticos.

## Checklist

- [x] `prototype/video-demo.html`, `prototype/video-demo.css` y `prototype/video-demo.js` actualizados con selector de artículo (`Traje: Chilly` / `Gesto: There She Goes`, arrancando en el gesto por defecto) — comprobación: verificación HTTP sobre `/demo/videos` y `/demo/video-demo.js`.
- [x] `server/index.mjs` sirve la demo y redirige `/demo/videos/` a `/demo/videos` manteniendo intactas las rutas de `app/` — comprobación: `curl` / `fetch` local con códigos `200` y `302`.
- [x] Validación de sintaxis JS con `node --check server/index.mjs prototype/video-demo.js` — comprobación: salida con código `0`.
- [x] Pruebas unitarias existentes con `node --test server/catalog.test.mjs` — comprobación: las 4 pruebas pasan.
- [x] Servidor local arrancado y accesible en `http://127.0.0.1:8780/demo/videos` — comprobación: `fetch` verifica `/` (`200`), `/demo/videos` (`200`), `/demo/videos/` (`302`), `/demo/video-demo.css` (`200`) y `/demo/video-demo.js` (`200`).

## Evidence

- `node --check server/index.mjs prototype/video-demo.js`: salida `0` sin errores tras añadir el selector de gesto.
- `node --test server/catalog.test.mjs`: `4` pruebas pasadas, `0` fallos (`118.3 ms`).
- Comprobación HTTP local sobre `http://127.0.0.1:8780` tras actualizar la demo:
  - `GET /demo/videos` -> `200` (contiene `EID_DailyDose` y `item-switcher`)
  - `GET /demo/video-demo.js` -> `200` (contiene `EID_DailyDose` y `Character_SnowyPeas`)
  - Rutas previas verificadas en la misma sesión (`/` -> `200`, `/demo/videos/` -> `302`, `/demo/video-demo.css` -> `200`).
- Sonda en vivo de gestos sobre la rotación actual (muestra de 6 de 34 gestos):
  - `EID_DailyDose` (*There She Goes*): `fortnite-api.com` y `9ntyapi.com` devuelven `showcaseVideo: iQmgLGxFv5o` (YouTube, canal *Gnejs Gaming*, con audio y baile completo); `fn-api.cc` devuelve turntable `1280x1280` WebM/MP4 con `audio: null`.
  - Cobertura de `showcaseVideo` en la muestra de 6 gestos (`EID_DailyDose`, `EID_NewMoon`, `EID_PeonyPizza`, `EID_Tangle`, `EID_Shades`, `EID_ShoeShine`): 6 de 6 tienen vídeo en ambas APIs.
- `rsc risk`: not executed (`rsc` CLI no disponible en `PATH`).

## Next

Demo temporal retirada (`prototype/video-demo.*` eliminados y rutas `/demo/videos*` revertidas en `server/index.mjs`) tras integrar `fortnite-api.com` en `app/offer-media.mjs` (seguimiento en `02-DOCS/wiki/ftd/integrar-fortnite-api-videos.md`).
