---
author: srb-codex
branch: feat/tienda-fortnite-ios
status: done
---

# Audio en los vídeos de gestos

## Objetivo

Escuchar el audio original del gesto al reproducir su vídeo en la ficha.

## Alcance

Play y la lupa solicitan reproducción con sonido en los gestos. Cuando la lupa abre el reproductor, la ficha espera a que YouTube confirme el inicio antes de recortar la imagen. Si el vídeo ya está abierto, la lupa solo cambia el encuadre. La barra de controles de YouTube permanece oculta.

## Comprobaciones

- [x] Ampliar después de Play sin recrear el reproductor ni cambiar su estado de audio.
- [x] Pedir reproducción con audio para el clip alternativo y comprobar la pista de un ejemplo.
- [x] Mantener oculta la barra de controles de YouTube al reproducir cualquier artículo.
- [x] Solicitar audio al abrir un gesto con la lupa y aplicar el zoom cuando el vídeo empiece a reproducirse.

## Evidencia

Chromium comprobó que la barra de YouTube se mantiene oculta y que la lupa inicia los gestos sin solicitar silencio. Pasaron 18 pruebas y la compilación estática. El MP4 y el WebM alternativos del gesto 360 contienen pistas de audio. En el MP4 se midió un nivel medio de -24,9 dB. La prueba con sonido en Safari para iPhone queda pendiente.

GitHub Pages publicó el commit `5f467d0` en la ejecución `47644452548`. La versión pública carga la compilación esperada y el módulo de reproducción coincide con el código probado.

La prueba en el iPhone detectó que solicitar reproducción con sonido al abrir la lupa impedía el arranque automático. El ajuste recupera el inicio silenciado con la lupa.

Chromium comprobó el inicio con la lupa y que el zoom después de Play mantiene el mismo reproductor. Pasaron 18 pruebas. GitHub Pages publicó el commit `7f92fdf` en la ejecución `47646349922` y el módulo público coincide con el código probado.

La versión publicada abre los gestos sin silenciarlos y espera la señal de reproducción de YouTube antes de ampliar. Chromium verificó con la API simulada el reproductor completo durante el arranque, el zoom con el vídeo en reproducción, la conservación de la barra oculta y la limpieza al cerrar. Pasaron las 18 pruebas y la compilación estática. GitHub Pages publicó el commit `8286ae3` en la ejecución `47647648612`. Los módulos públicos coinciden con la compilación verificada.

## Siguiente

Confirmar en Safari para iPhone si el gesto arranca con sonido desde la lupa o necesita un toque en el Play del vídeo.
