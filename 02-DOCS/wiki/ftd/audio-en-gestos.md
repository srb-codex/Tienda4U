---
author: srb-codex
branch: feat/tienda-fortnite-ios
status: done
---

# Audio en los vídeos de gestos

## Objetivo

Escuchar el audio original del gesto al reproducir su vídeo en la ficha.

## Alcance

Play solicita la reproducción con sonido. Si la lupa abre el reproductor, el vídeo arranca silenciado para evitar que Safari bloquee la reproducción automática. Si el vídeo ya está abierto, la lupa solo cambia el encuadre y conserva el audio. La barra de controles de YouTube permanece oculta.

## Comprobaciones

- [x] Verificar la solicitud de inicio automático con la lupa y que ampliar después de Play conserve el reproductor y su estado de audio.
- [x] Pedir reproducción con audio para el clip alternativo y comprobar la pista de un ejemplo.
- [x] Mantener oculta la barra de controles de YouTube al reproducir cualquier artículo.

## Evidencia

Chromium comprobó que la barra de YouTube se mantiene oculta y que la lupa inicia los gestos sin solicitar silencio. Pasaron 18 pruebas y la compilación estática. El MP4 y el WebM alternativos del gesto 360 contienen pistas de audio. En el MP4 se midió un nivel medio de -24,9 dB. La prueba con sonido en Safari para iPhone queda pendiente.

GitHub Pages publicó el commit `5f467d0` en la ejecución `47644452548`. La versión pública carga la compilación esperada y el módulo de reproducción coincide con el código probado.

La prueba en el iPhone detectó que solicitar reproducción con sonido al abrir la lupa impedía el arranque automático. El ajuste recupera el inicio silenciado con la lupa.

Chromium comprobó el inicio con la lupa y que el zoom después de Play mantiene el mismo reproductor. Pasaron 18 pruebas. GitHub Pages publicó el commit `7f92fdf` en la ejecución `47646349922` y el módulo público coincide con el código probado.

## Siguiente

Confirmar en el iPhone tanto el inicio automático con la lupa como el audio al ampliar después de Play.
