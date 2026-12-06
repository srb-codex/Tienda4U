---
author: srb-codex
branch: feat/tienda-fortnite-ios
status: done
---

# Compartir la imagen de un artículo

## Objetivo

Enviar la imagen de un artículo desde su ficha mediante la hoja de compartir del dispositivo.

## Alcance

Incluye el archivo de imagen de la ficha y una alternativa para los navegadores sin envío de archivos.

## Comprobaciones

- [x] Entregar el archivo del artículo abierto a la hoja de compartir.
- [x] Evitar que una ficha reciba la imagen de la que se acaba de cerrar.
- [x] Descargar la imagen cuando el navegador carece de envío de archivos.
- [x] Colocar el icono de compartir al extremo derecho de la fila de reproducción y búsqueda.
- [x] Compartir el vídeo de YouTube de la ficha si no se puede adjuntar la imagen. Si el navegador no tiene hoja de compartir, copiar su enlace.

## Evidencia

Chromium verificó con respuestas simuladas el envío del archivo correcto, el descarte de una respuesta obsoleta al cambiar de ficha, la descarga y el enlace alternativo ante un bloqueo CORS. Pasaron 18 pruebas existentes y se generó la versión estática. `rsc risk` informó nivel 1.

Las imágenes accesibles desde el origen de la PWA se comparten como archivo. Las muestras de cdn.fn-api.cc y cdn.source.gs no permiten leer el archivo desde Pages. Para ellas se ofrece abrir la imagen original.

La revisión comprobó la compatibilidad con Safari y el alcance del bloqueo de los CDN. La preparación usa un temporizador con `AbortController` para funcionar también en versiones compatibles con la hoja de compartir que carecen de `AbortSignal.any()`. La ficha conserva como origen la imagen del artículo para evitar enviar la de un lote por error.

Chromium comprobó en una ficha de ancho móvil que el icono queda a la derecha y debajo de la vista previa durante la reproducción principal y alternativa. Verificó también los tres iconos según la acción disponible. Pasaron las 18 pruebas y la compilación estática.

GitHub Pages publicó el commit `395e2f3` en la ejecución `47642644602`. El HTML público contiene el botón en la fila de reproducción y los módulos publicados coinciden con la compilación local.

La versión que sustituye la apertura de la imagen original por el enlace de YouTube se publicó en GitHub Pages con el commit `09638e5` y la ejecución `47643378339`. Chromium comprobó la prioridad del archivo, la cancelación, la llegada asíncrona del vídeo, el envío o copia del enlace y el descarte de una imagen obsoleta. Pasaron las 18 pruebas y se verificaron los módulos públicos.

## Siguiente

Probar en iPhone una ficha con imagen adjuntable y otra con enlace de YouTube.
