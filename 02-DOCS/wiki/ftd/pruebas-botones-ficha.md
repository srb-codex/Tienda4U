# Pruebas de los botones de la ficha

## Resultado

El 6 de diciembre de 2026 pasaron 13 pruebas de navegador sobre Tienda4U en GitHub Pages, compilación `assets-bb84a83636bf3831`, commit `8286ae3`. También pasaron las 18 pruebas existentes. [Despliegue verificado](https://github.com/srb-codex/Tienda4U/actions/runs/47647648612)

La batería usa el HTML, CSS y JavaScript publicados en una ventana estrecha de Chromium. Un catálogo fijo evita que el resultado dependa de la rotación. Los casos básicos simulan los eventos de YouTube y la hoja de compartir. El modo con audio complementa esos casos con el vídeo real de «360», su clip alternativo de FN Api y mediciones de la salida de Chromium.

Con Chromium 158 y su política predeterminada pasaron 16 casos. Los tres recorridos reales arrancaron con un toque y emitieron audio. La lupa del gesto también amplió el vídeo después del arranque.

| Recorrido real | Nivel medio en la salida de Chromium |
| --- | ---: |
| YouTube con Play | −28,0 dBFS |
| YouTube con la lupa | −28,0 dBFS |
| Clip de FN Api con Play | −27,5 dBFS |

En `8286ae3`, el caso de recuperación se quedó pausado en 0 s con `user-gesture-required`. En la revisión publicada `0c4b525`, pasaron 18 casos con la política normal y un caso adicional con la política restrictiva. La prueba real verificó que el vídeo avanzaba ampliado y silenciado al bloquear el inicio con audio. Sigue pendiente confirmar la corrección en Safari para iPhone.

| Casos | Comprobación |
| --- | --- |
| Play, Parar y Cerrar | Play solicita reproducción con audio y barra de YouTube oculta. Parar restaura la imagen. Volver a pulsar Play crea un reproductor nuevo. Cerrar elimina el reproductor y los controles. |
| Lupa | Recorta a la mitad derecha. Al alternar el zoom conserva el mismo iframe. En gestos, solicita sonido y espera la señal de reproducción antes de ampliar. En trajes, la lupa inicia ampliado y en silencio. |
| Vídeo alternativo | Aparece al abrir el principal cuando hay búsqueda disponible. Si encuentra un clip, espera a Play. El clip nativo no ofrece lupa. Si no encuentra otro, el principal permanece abierto con su aviso. |
| Compartir | Prioriza el archivo de imagen. Con una imagen bloqueada comparte el enlace de YouTube o lo copia. Si el navegador no comparte archivos, ofrece descargar la imagen disponible. |
| Ficha sin vídeo | Muestra la imagen sin controles de reproducción. La fila se oculta cuando no hay ninguna acción. |
| Posición | La fila queda debajo del reproductor antes y durante el vídeo, con y sin zoom. Compartir queda al extremo derecho. |

## Ejecución

Desde la raíz del proyecto, con Node.js 22, Chromium y una versión compatible de ChromeDriver en el PATH.

```bash
node --test scripts/detail.browser.test.mjs
node --test server/*.test.mjs
```

Por defecto, usa GitHub Pages. Con `TIENDA4U_URL` se puede apuntar a otra compilación estática de Pages servida por HTTP o HTTPS. `CHROMEDRIVER` y `CHROMIUM` permiten indicar las rutas de los binarios. La ejecución en este entorno usó `TIENDA4U_CHROME_NO_SANDBOX=1` para arrancar Chromium.

### Reproducción y medición de audio

```bash
TIENDA4U_AUDIO=1 node --test scripts/detail.browser.test.mjs
```

Requiere `pactl`, un servidor PulseAudio o PipeWire con compatibilidad Pulse y FFmpeg. La batería crea una salida de audio virtual temporal para Chromium. Comprueba que el tiempo del vídeo avance tras un único toque y que la salida produzca una señal superior a −55 dBFS. Al terminar libera la salida virtual. Los casos que necesitan vídeos reales quedan omitidos si se ejecuta la batería sin `TIENDA4U_AUDIO=1`.

Para comprobar la recuperación ampliada en silencio cuando Chromium bloquea el audio:

```bash
TIENDA4U_AUDIO=1 TIENDA4U_CHROME_AUTOPLAY_POLICY=user-gesture-required \
  node --test --test-name-pattern='con bloqueo de audio' scripts/detail.browser.test.mjs
```

## Comprobaciones pendientes en iPhone

Ejecutar en Safari y desde el icono instalado. Registrar la versión de iOS, el artículo y si cada caso pasó.

1. Abrir un gesto con YouTube y pulsar Play. Confirmar que se oye. Activar y desactivar la lupa. El audio debe continuar y el vídeo no debe volver al principio.
2. Cerrar y volver a abrir el gesto. Pulsar la lupa directamente. Si Safari permite el sonido, el vídeo debe empezar con audio y ampliarse. Si bloquea el audio, debe empezar ampliado y silenciado. En ambos casos basta un toque.
3. Buscar un vídeo alternativo de un gesto. Pulsar Play y comprobar el audio si el clip tiene pista. Pulsar Parar y luego Cerrar. El audio debe detenerse.
4. Abrir una ficha con imagen adjuntable y otra con imagen bloqueada y vídeo. Verificar que la hoja de compartir recibe el archivo o el enlace, respectivamente. Confirmar la disponibilidad de WhatsApp o Discord si están instalados.
