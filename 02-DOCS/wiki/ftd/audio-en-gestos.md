---
author: srb-codex
branch: feat/tienda-fortnite-ios
status: done
---

# Audio en los vídeos de gestos

## Objetivo

Escuchar el audio original del gesto al reproducir su vídeo en la ficha.

## Alcance

El Play y la lupa solicitan reproducción con sonido en los vídeos de YouTube de gestos. La barra de controles de YouTube permanece oculta. Los clips alternativos reproducen la pista incluida en el archivo.

## Comprobaciones

- [x] Abrir un gesto de YouTube desde Play y desde la lupa sin solicitar silencio.
- [x] Pedir reproducción con audio para el clip alternativo y comprobar la pista de un ejemplo.
- [x] Mantener oculta la barra de controles de YouTube al reproducir cualquier artículo.

## Evidencia

Chromium comprobó que la barra de YouTube se mantiene oculta y que la lupa inicia los gestos sin solicitar silencio. Pasaron 18 pruebas y la compilación estática. El MP4 y el WebM alternativos del gesto 360 contienen pistas de audio. En el MP4 se midió un nivel medio de -24,9 dB. La prueba con sonido en Safari para iPhone queda pendiente.

GitHub Pages publicó el commit `5f467d0` en la ejecución `47644452548`. La versión pública carga la compilación esperada y el módulo de reproducción coincide con el código probado.

## Siguiente

Validar el inicio con sonido en un iPhone.
