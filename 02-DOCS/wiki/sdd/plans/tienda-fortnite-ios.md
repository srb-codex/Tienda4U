# Plan técnico de la PWA de Fortnite

[Especificación funcional](../specs/tienda-fortnite-ios.md)

Versión de referencia publicada desde `main` en el commit `33970d2`. [Despliegue verificado](https://github.com/srb-codex/Tienda4U/actions/runs/47575264715).

## 0. Restricciones globales

- Distribución por HTTPS e instalación desde Safari en iPhone. El desarrollo y la distribución deben poder realizarse desde Linux, sin Xcode ni App Store.
- Tienda y Nuevo consultan la misma rotación actual. Nuevo ofrece Hoy y los seis días naturales anteriores según la zona horaria del iPhone.
- La ficha muestra el artículo entero en 3D cuando hay modelo. Puede mostrar un vídeo cuando falta. Si un gesto carece de animación, puede reproducir un vídeo oficial.

## 1. Contexto y restricciones

Los criterios 1 a 8 definen la navegación, los filtros y la ficha. Los criterios 9 a 11 definen los medios y la instalación. El catálogo consultado aporta datos e imágenes. La cobertura de modelos y vídeos para la rotación sigue abierta. El repositorio carece de una constitución y de código de aplicación, así que este plan propone la estructura inicial.

## 2. Arquitectura

```mermaid
flowchart LR
    Catalogo["API pública del catálogo"] --> Adaptador["Adaptador y caché breve"]
    Adaptador --> PWA["PWA en Safari y pantalla de inicio"]
    Medios["Referencias verificadas a vídeos y modelos"] --> PWA
```

- **PWA**. Presenta Tienda, Nuevo y la ficha. Mantiene una instantánea del catálogo en memoria para las dos pestañas.
- **Adaptador**. Sirve un contrato de catálogo normalizado desde el mismo origen web. Encapsula los campos del proveedor y reutiliza respuestas recientes para limitar peticiones. Puede desplegarse junto a los archivos web. No necesita base de datos.
- **Medios**. Asocia cada cosmético a un modelo o vídeo verificado cuando exista. Se carga al abrir la ficha y puede evolucionar sin cambiar el proveedor del catálogo.

La decisión principal es usar una sola instantánea activa. Así las dos pestañas cambian juntas cuando se actualiza la tienda. Empezar con peticiones directas desde el navegador reduciría infraestructura, pero el adaptador evita acoplar la interfaz al formato y a las reglas de acceso de cada API.

## 3. Interfaces y contratos

- **Catálogo actual**. Devuelve instante de actualización, secciones ordenadas y ofertas vigentes. Cada oferta conserva su identidad, tipo, nombre, miniatura, importe en paVos y fechas de entrada y salida prevista cuando existan. Conserva el identificador de cada cosmético asociado para enlazar sus medios. Distingue indisponibilidad de una respuesta válida vacía.
- **Selector de Nuevo**. Recibe catálogo, fecha elegida y zona horaria del dispositivo. Devuelve ofertas activas con esa fecha local de entrada. Las fechas ausentes no coinciden con ningún día.
- **Medios de ficha**. Devuelve referencias explícitas al modelo, su animación y el vídeo, con su fuente. Prefiere el 3D disponible. Si falta, permite un vídeo apto para la ficha. Un gesto sin animación puede usar un vídeo oficial. Si faltan el modelo y el vídeo, la ficha muestra la imagen disponible.
- **Instalación**. Manifiesto web con iconos, URL de arranque y modo independiente. Las consultas de la tienda necesitan la red. Una publicación fallida puede revertirse a la versión anterior del sitio.

## 4. Datos y flujo

1. Al abrir la app o volver a primer plano, solicitar el catálogo actual. El adaptador consulta al proveedor cuando su caché caduca. Evaluar primero itemshop.gg por los campos observados y validar su atribución visible.
2. Actualizar ambas pestañas a partir de la nueva instantánea. Tienda agrupa por secciones y aplica el filtro de tipo. Nuevo calcula el día local de cada entrada y filtra por la fecha seleccionada.
3. Al tocar una oferta, mostrar sus datos y cargar el medio correspondiente. No descargar modelos ni vídeos mientras se hojean miniaturas.
4. Si falla una actualización, mostrar el estado de error. Si aún hay datos en memoria, identificarlos como la última consulta disponible.

## 5. Estrategia de pruebas

| Criterios | Prueba y evidencia |
| --- | --- |
| 1–3 | Contrato del adaptador con una muestra real y prueba de navegador para orden de las categorías, expansión y filtro. |
| 4–5, 7–8 | Pruebas del filtro con varias zonas horarias, medianoche, entradas ausentes y cambio de rotación. Prueba de navegador para selector y estado vacío. |
| 6 | Prueba de navegador desde ambas pestañas con precio conocido y fecha ausente. |
| 9–10 | Probar en iPhone con un modelo que podamos usar y un vídeo oficial disponible. Guardar evidencia del encuadre, rotación, zoom, animación y reproducción. Antes de validar la ficha de Fortnite, repetir con recursos verificados de un traje, un accesorio y un gesto. |
| 11 | Servir una versión HTTPS. Añadir a inicio desde Safari, abrir desde el icono y recorrer ambas pestañas y una ficha en iPhone. Registrar versión de iOS y resultado. |

## 6. Secuencia

1. Validar el contrato del proveedor con una respuesta real y ejemplos de precios, secciones y fechas ausentes.
2. Probar en paralelo conceptual el visor y el vídeo con recursos autorizados. Confirmar carga y controles en iPhone antes de invertir en la integración completa de medios.
3. Construir el adaptador, las dos pestañas y la ficha con actualización compartida.
4. Integrar medios verificados, preparar instalación HTTPS y comprobar el flujo completo desde la pantalla de inicio.

## 7. Riesgos y decisiones pendientes

| Riesgo | Cuándo importa | Acción |
| --- | --- | --- |
| Cobertura de medios | Una oferta carece de modelo y vídeo apto | Medir cobertura de una rotación y acordar qué verá el usuario en esas fichas antes de cerrar esta parte de la implementación. |
| Diferencias del catálogo | Secciones incompletas, lotes o campos ausentes | Probar muestras reales y conservar diferencias verificables. Definir el tratamiento de lotes y secciones ausentes durante la prueba del contrato. |
| Rendimiento o reproducción en Safari | Un modelo tarda en abrir o un vídeo oficial restringe la reproducción | Cargar medios al abrir la ficha y comprobar los casos en un iPhone real. |
| Cambio de fecha | La fecha UTC difiere del día local | Convertir con la zona del dispositivo y probar los límites del día. |

El alojamiento publicado es GitHub Pages. El servidor Node queda disponible para desarrollo local.

## 8. Tareas

Las tareas se ejecutan en orden de dependencia. El nivel de riesgo de cada una queda por calcular con `rsc risk` cuando el comando esté disponible. La prueba de cada fila aporta evidencia para los criterios indicados.

| ID | [P] | Tarea | Comprobación | Depende de | Criterios | Riesgo |
| --- | --- | --- | --- | --- | --- | --- |
| T001 | | Validar el contrato del proveedor | Guardar una muestra del catálogo que permita comprobar categorías, lote, miniatura, tipo, precio y fechas. Comparar la muestra con el contrato y documentar cómo se representan los campos ausentes y las ofertas de un lote. | — | 1, 3, 5, 6 | Pendiente |
| T002 | | Probar el visor y el vídeo en una ficha | Abrir una ficha de prueba por HTTPS en Safari de iPhone. Capturar el modelo completo, girarlo, hacer zoom, repetir una animación y reproducir un vídeo cuando falte el modelo. Usar recursos autorizados y registrar la versión de iOS. | — | 9, 10 | Pendiente |
| T003 | | Implementar el adaptador de catálogo | Con la muestra de T001, ejecutar una prueba de contrato y verificar que se conservan orden, tipos, importes y fechas. Simular error del proveedor y una respuesta válida vacía y comprobar que el resultado distingue ambos casos. | T001 | 1, 3–6 | Pendiente |
| T004 | | Construir Tienda | En navegador, abrir Tienda, desplegar y colapsar una sección y aplicar el filtro Gesto. Comprobar que solo aparecen las secciones con coincidencias y que Todos recupera la lista completa. | T003 | 1–3 | Pendiente |
| T005 | | Construir Nuevo | Comprobar Hoy por defecto, el límite de seis días anteriores, un día sin coincidencias y una entrada cerca de medianoche en dos zonas horarias. Actualizar con una muestra que retira una oferta y verificar su ausencia en las dos pestañas. | T003, T004 | 4, 5, 7, 8 | Pendiente |
| T006 | | Integrar la ficha y sus medios | Abrir desde ambas pestañas y verificar nombre, tipo, paVos y fechas. Comprobar fecha ausente, modelo 3D y vídeo oficial para un gesto. Registrar la cobertura de modelos y vídeos de una rotación y acordar qué mostrar cuando falten ambos. | T002, T004, T005 | 6, 9, 10 | Pendiente |
| T007 | | Preparar la instalación de la PWA | Servir la versión de prueba por HTTPS. En un iPhone, añadir a inicio desde Safari, abrir por el icono y navegar por Tienda, Nuevo y una ficha. | T004, T005, T006 | 11 | Pendiente |
| T008 | | Verificar la primera versión | Repetir las comprobaciones anteriores en la versión candidata y registrar evidencia por criterio, junto con cualquier prueba pendiente. | T001–T007 | 1–11 | Pendiente |

### Evidencia inicial de T001 y T002

- La captura pública de itemshop.gg del 5 de diciembre de 2026 contiene 29 secciones activas y 417 ofertas con identificador único, tipo, miniatura, importe en paVos y fechas de entrada y salida. Las 417 ventanas de disponibilidad están en orden. Los nombres de tipo de 130 pistas incorporan el artista. El filtro debe agruparlas como un solo tipo y conservar el artista como dato aparte.
- La oferta Alpine Lexa contiene el traje y el accesorio Icepick Snow Pack. El accesorio también aparece por separado con sus propios 200 paVos. El precio y las fechas pertenecen a la oferta. Para enlazar medios, los componentes de la oferta usan su propio identificador de cosmético.
- La captura de 9NTY tiene 283 ofertas, 33 sin sección. Esto respalda usar itemshop.gg como primera opción para el contrato de categorías. El adaptador aún debe tolerar campos ausentes porque una captura no garantiza su presencia en rotaciones futuras.
- La [ficha de prueba](../../../../prototype/index.html) separa RobotExpressive (CC0) del vídeo oficial de There She Goes. Chromium confirmó la carga del modelo, el avance de la animación y el cambio entre el visor y el reproductor. La reproducción alojada por YouTube y el comportamiento en Safari de iPhone siguen pendientes. Falta servir el prototipo por HTTPS para completar T002 en el iPhone.

### Evidencia de T003

- El adaptador de Node expone `GET /api/catalog` con los datos normalizados, una caché de hasta dos minutos que se corta al vencer la rotación y una sola consulta al proveedor cuando coinciden varias peticiones. Se ejecuta localmente con `node server/start.mjs`.
- `node server/catalog.test.mjs` pasó cuatro comprobaciones de contrato, caché y recuperación. La normalización de la captura real conservó 29 secciones y 417 ofertas, incluidos los dos componentes de Alpine Lexa. Agrupó 130 pistas con artista bajo el tipo Jam Track y mantuvo el artista por separado.
- La prueba HTTP local devolvió 200 con las 417 ofertas, 405 para POST y 503 ante un fallo simulado. La tienda vacía válida se distingue de una caída del proveedor.
- El usuario validó el prototipo en el PC y decidió seguir con el catálogo. La comprobación de T002 por HTTPS en Safari de iPhone sigue pendiente.

### Evidencia de T004

- Tienda se sirve junto al adaptador con `node server/start.mjs`, en `http://127.0.0.1:8780/`. Arranca con las categorías plegadas. Al desplegar una categoría muestra nombre, tipo y miniatura. La ficha básica muestra precio y fechas con los datos del catálogo. La integración de vídeo y 3D queda en T006.
- Chromium probó el catálogo real de 29 secciones. El filtro Gesto mostró las 15 secciones que contenían gestos y Todos restauró las 29. También se verificaron el plegado, la apertura y el cierre de la ficha y el ancho de 390 px.

### Evidencia de T005

- Nuevo y Tienda usan la misma respuesta vigente de `GET /api/catalog`. El selector presenta Hoy y seis días naturales anteriores. Nuevo agrupa las apariciones de una misma oferta por identificador y excluye las que carecen de fecha de entrada.
- Se comprobaron fechas a ambos lados de medianoche en Europe/Madrid y America/Los_Angeles, incluido el cambio de hora de marzo en Madrid.
- En Chromium se verificaron las siete fechas, Hoy por defecto, el cambio de fecha, la apertura de la ficha y el estado vacío. Una rotación simulada posterior retiró una oferta de ambas pestañas. El catálogo real mostró 56 entradas para Hoy en el PC de prueba. Se verificaron la carga de miniaturas y el ancho de 390 px.

### Evidencia de T006

- La ficha compartida abre desde Tienda y Nuevo. Resuelve medios por identificador estable, usa la imagen de presentación del catálogo y carga el visor 3D solo si tiene un modelo asociado. Si existe animación, permite repetirla. Si existe vídeo oficial, lo carga al pulsar el botón y lo desmonta al cerrar la ficha.
- Se registró el vídeo oficial de There She Goes. Chromium confirmó que la ficha abre, que el reproductor oficial se inicializa dentro de ella y que se retira al cerrarla. La ficha actual integra el vídeo sin enlaces externos a YouTube. El usuario confirmó la reproducción del vídeo en la ficha desde su iPhone después de la publicación.
- El visor integrado cargó RobotExpressive (CC0) y avanzó su animación en Chromium como prueba controlada. Sigue pendiente verificar una fuente de modelos de Fortnite para incluirlos en el catálogo real.
- Para los artículos sin modelo ni vídeo verificado, se muestra la imagen de presentación o la miniatura disponible sin un aviso de ausencia de medios.

### Evidencia de T007

- El servidor entrega el manifiesto con inicio en Tienda, modo independiente e iconos de 192 y 512 px. Safari recibe un icono de inicio de 180 px mediante `apple-touch-icon`.
- Chromium leyó el manifiesto y no devolvió errores de instalabilidad en localhost. Se verificaron los tres PNG, el arranque en Tienda y la navegación a Nuevo.
- Para la prueba en iPhone, servir el frontend y `/api/catalog` en el mismo origen HTTPS con certificado confiable. El servidor de Node puede quedar detrás del proxy HTTPS del alojamiento. Abrir la URL en Safari y seleccionar «Añadir a pantalla de inicio» y «Abrir como app web». La variante publicada en GitHub Pages permitió completar la prueba en el dispositivo.

### Variante para GitHub Pages

- GitHub Pages sirve la versión estática bajo `/Tienda4U/`. La compilación cambia el origen del catálogo a la API pública de itemshop.gg y reutiliza el mismo contrato que el servidor Node local. La API respondió 200 con CORS abierto para el origen de GitHub Pages.
- El manifiesto y los archivos de la interfaz usan rutas relativas al sitio. Chromium verificó el catálogo real de 29 secciones, Nuevo, la apertura de la ficha, los iconos y la instalabilidad en una copia estática local bajo `/Tienda4U/` y en la versión Node en la raíz.
- `node scripts/build-pages.mjs <directorio nuevo>` prepara solo los archivos de la PWA. El flujo manual en `.github/workflows/pages.yml` ejecuta `node --test server/*.test.mjs`, empaqueta la versión estática y permite publicar el artefacto con GitHub Actions. Se publicó el commit `50cbf0a` desde `main` en la [ejecución 47545695663](https://github.com/srb-codex/Tienda4U/actions/runs/47545695663). El usuario confirmó que la [PWA publicada](https://srb-codex.github.io/Tienda4U/) abre Tienda desde el icono del iPhone, permite entrar en Nuevo y reproduce el vídeo oficial dentro de la ficha.

### Cobertura de vídeos para la rotación del 5 de diciembre

La [API de cosméticos de FN Api](https://fn-api.cc/docs) se consulta al abrir la ficha de un traje o gesto. La imagen individual de Alpine Lexa mide 1024 × 1024 y muestra el traje de cuerpo entero. El cruce por identificador localizó vídeo individual para 74 de 77 trajes y los 34 gestos. Los tres trajes Double Agent comparten un vídeo del lote, identificado explícitamente como tal. Se verificó en Chromium la reproducción del vídeo de Alpine Lexa y del gesto There She Goes. Es una medición de aquella rotación. La selección de medios publicada se describe a continuación.


### Comportamiento publicado y verificación

- **Catálogo.** GitHub Pages consulta itemshop.gg desde el navegador. Node sirve el mismo contrato mediante `/api/catalog` en local. Tienda combina tipo y salida en menos de 24 horas. Nuevo filtra la rotación activa por fecha de entrada local. El temporizador de la ficha programa una actualización al vencer la oferta.
- **Vídeo.** Fortnite-API proporciona la primera opción para los tipos compatibles. En los lotes se muestra el vídeo de un componente identificado. FN Api aporta respaldo nativo para trajes y gestos cuando falta el vídeo principal o cuando se elige buscar otro. Alpine Lexa conserva la imagen individual y la demostración verificadas. Los controles quedan debajo del vídeo, con y sin zoom. La ficha carece de enlaces externos a YouTube.
- **Despliegue.** La compilación de Pages publica CSS y JavaScript, incluidas sus dependencias, en una ruta que cambia con su contenido. Se verificó que el HTML público referencia esa ruta y que el módulo servido coloca los controles debajo del vídeo principal.
- **Pruebas.** Pasaron 18 pruebas de catálogo, fechas y selección de medios. El usuario confirmó en iPhone la instalación desde Safari, la imagen y el vídeo de Alpine Lexa y la posición de los controles del vídeo principal. El visor 3D se probó con un modelo de demostración en Chromium. La cobertura de modelos 3D reales sigue pendiente.
