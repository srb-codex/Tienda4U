---
author: srb-codex
branch: feat/tienda-fortnite-ios
status: in-progress
---

# Audio en los vídeos de gestos

## Objetivo

Escuchar el audio original del gesto al reproducir su vídeo en la ficha.

## Alcance

Los vídeos de YouTube de gestos permiten iniciar el audio desde el reproductor integrado. El Play y la lupa solicitan reproducción con sonido. Los clips alternativos reproducen la pista incluida en el archivo.

## Comprobaciones

- [x] Abrir un gesto de YouTube desde Play y desde la lupa sin solicitar silencio.
- [x] Pedir reproducción con audio para el clip alternativo y comprobar la pista de un ejemplo.
- [x] Mantener el reproductor compacto de los trajes.

## Evidencia

Chromium comprobó el Play, el modo con lupa, el aviso al iniciar con zoom y la recuperación de los controles al quitarlo. También comprobó que la reproducción nativa se solicita con el sonido habilitado. El MP4 y el WebM alternativos del gesto 360 contienen pistas de audio. En el MP4 se midió un nivel medio de -24,9 dB. Pasaron 18 pruebas y la compilación estática. La prueba con sonido en Safari para iPhone queda pendiente.

## Siguiente

Validar el inicio y los controles en un iPhone.
