---
type: spec
title: Visualizador de la tienda de Fortnite para iOS
description: App web instalable en iPhone para consultar la rotación actual y filtrar ofertas activas por fecha de entrada.
tags: [sdd, spec]
timestamp: 2026-12-05
topic: sdd
slug: tienda-fortnite-ios
status: draft
---

# Visualizador de la tienda de Fortnite para iOS

Comportamiento actualizado con la [versión publicada en GitHub Pages](https://srb-codex.github.io/Tienda4U/) del commit `33970d2`.

## Problema y motivo

Quien consulta la tienda de Fortnite en un iPhone quiere saber qué hay disponible, cuándo entró cada artículo y cuándo está previsto que salga. También quiere ver cuáles de los artículos disponibles llegaron en un día concreto.

## Coste de no construirlo

Se puede seguir consultando la tienda actual en la web de Fortnite. Para identificar qué ofertas activas entraron en un día concreto, tendría que revisar sus fechas una a una.

## La alternativa más barata

Consultar la [tienda oficial](https://www.fortnite.com/item-shop) y revisar las fichas individualmente. La app permite filtrar las ofertas activas por su fecha de entrada.

## Objetivos

- Abrir la app desde Safari en el iPhone y añadirla a la pantalla de inicio.
- Recorrer la rotación actual por categorías y filtrar por tipo de artículo.
- Encontrar las ofertas activas que entraron hoy o en uno de los seis días naturales anteriores.
- Ver el precio y las fechas de disponibilidad en la ficha del artículo.
- Ver el artículo completo con detalle y apreciar el movimiento de los gestos. Usar un modelo 3D cuando esté disponible y un vídeo cuando falte.

## Fuera de alcance

El historial de rotaciones, la consulta de artículos retirados, las compras, los favoritos y los avisos de regreso quedan fuera de esta primera versión.

## Usuarios y contexto

Personas que quieren consultar la tienda de Fortnite desde el iPhone.

## Qué puede hacer el usuario

Abrir la app desde su enlace en Safari y añadirla a la pantalla de inicio del iPhone. Abrir y cerrar categorías en **Tienda**, filtrar por tipo y por salida en menos de 24 horas, seleccionar una fecha en **Nuevo** y abrir la ficha desde cualquiera de las dos pestañas. En la ficha se puede girar y acercar el modelo 3D disponible, o ver un vídeo del artículo si falta el modelo. Los gestos se muestran en movimiento mediante una animación 3D o un vídeo oficial.

## Qué resultado obtiene

| Vista | Contenido |
| --- | --- |
| Tienda | Es la primera pestaña. Muestra las categorías activas de la tienda. Las categorías empiezan plegadas. Cada categoría desplegada muestra las miniaturas de sus artículos. |
| Nuevo | Lista de miniaturas de las ofertas activas en Tienda cuya fecha de entrada coincide con el día seleccionado. |
| Ficha | Vista del artículo completo mediante un modelo 3D o, si falta, un vídeo. Movimiento para los gestos mediante animación 3D o vídeo oficial. Presenta nombre, tipo y precio con el icono de paVos. Al pie muestra «Entró» a la izquierda y «Tiempo restante» con la fecha de salida prevista a la derecha. |

## Qué debe respetar

La primera versión se distribuye como app web instalable (PWA) mediante un enlace HTTPS. Su desarrollo y distribución deben poder realizarse desde Linux, sin Xcode ni publicación en la App Store.

Las categorías corresponden a secciones de la tienda, como «Gestos emblemáticos» u «One Piece». El tipo describe el artículo, como Gesto, Traje o Accesorio mochilero. Las fechas se muestran en la hora local del iPhone. «Fecha de entrada» se refiere al inicio de la disponibilidad actual de la oferta.

## Cómo se demuestra

En un iPhone, abrir el enlace HTTPS en Safari, añadir la app a la pantalla de inicio y abrirla desde el icono. Comprobar los escenarios de aceptación tanto en Safari como desde el icono con una rotación conocida que incluya ofertas activas con distintas fechas de entrada. Simular una actualización que retire una oferta y comprobar que desaparece de ambas pestañas. Guardar capturas de ambas pestañas y de la ficha. Verificar el visor en iPhone con un traje, un accesorio mochilero y un gesto. Guardar una captura del encuadre inicial y una grabación de la rotación, el zoom y el gesto completo. Comprobar la reproducción de un vídeo de un traje o accesorio sin modelo y de un vídeo oficial de un gesto sin animación 3D.

## Comportamiento

- En **Tienda**, el filtro se aplica por tipo de artículo. Las secciones con coincidencias conservan su agrupación. «Todos» quita el filtro de tipo. El filtro «Se va hoy (< 24 h)» se combina con él y muestra ofertas con salida futura en menos de 24 horas.
- **Nuevo** permite elegir entre hoy y los seis días naturales anteriores, según el calendario local del iPhone. Hoy es la selección por defecto. El filtro usa la misma rotación actual que Tienda y compara la fecha de entrada de cada oferta en la zona horaria del iPhone. Si no hay coincidencias, muestra «No hay artículos disponibles que entraran ese día». Las ofertas con fecha de entrada desconocida siguen visibles en Tienda.
- Si falta una fecha, la ficha muestra «Fecha no disponible». El contador pasa a «Finalizada» al llegar la salida prevista.
- Cuando hay modelo 3D, el visor encuadra el artículo entero al abrir. Girar permite verlo desde distintos ángulos y acercar permite inspeccionar sus detalles. El visor conserva la geometría, los materiales y las texturas de la versión de mayor calidad disponible para la app.
- Si falta el modelo, la ficha puede reproducir un vídeo que muestre el artículo completo y con detalle. Para un gesto, si falta el modelo o su animación, la ficha puede reproducir un vídeo oficial que muestre el movimiento. Cuando existe animación 3D, se ve al personaje de cuerpo entero y el gesto se puede repetir.

- Los vídeos se reproducen dentro de la ficha. Los controles de vídeo con iconos quedan debajo del reproductor activo, también al usar la lupa. La opción de vídeo alternativo, cuando procede, aparece tras abrir el reproductor. Si faltan tanto el modelo como el vídeo, se muestra la imagen disponible sin un aviso de ausencia de medios.

## Criterios de aceptación

1. Al abrir la app, aparece **Tienda** con las categorías de la rotación actual.
2. Al desplegar una categoría aparecen sus miniaturas. Al colapsarla se ocultan.
3. Al filtrar por Gesto, aparecen los gestos en sus secciones y se ocultan las secciones sin coincidencias.
4. Al abrir **Nuevo** por primera vez, aparece seleccionada la fecha local de hoy y aparecen solo las ofertas activas que entraron ese día.
5. Al seleccionar un día pasado, aparecen las ofertas activas que entraron ese día. Si una actualización de Tienda retira una de esas ofertas, su miniatura desaparece también de Nuevo.
6. Al tocar una miniatura desde cualquiera de las dos pestañas, la ficha muestra el tipo, el precio con el icono de paVos y, al pie, ambas fechas y el contador de salida. Si falta una fecha, la ficha muestra «Fecha no disponible».
7. El selector de **Nuevo** permite elegir hoy y los seis días anteriores. Los días futuros y los anteriores a ese rango quedan fuera del selector.
8. Si ninguna oferta activa coincide con el día seleccionado, Nuevo muestra «No hay artículos disponibles que entraran ese día».
9. Si el artículo tiene modelo 3D, este aparece entero y se puede girar y acercar. Si falta el modelo y hay un vídeo disponible, la ficha permite reproducirlo y ver el artículo completo con detalle.
10. Si el gesto tiene animación 3D, se ve al personaje de cuerpo entero durante la animación completa y se puede repetir. Si falta el modelo o la animación y hay vídeo oficial, la ficha permite reproducirlo para ver el movimiento.
11. En un iPhone, el enlace HTTPS abre la app en Safari. Al añadirla a la pantalla de inicio y tocar el icono, se abre **Tienda** y se puede navegar a **Nuevo** y a la ficha.

12. El filtro «Se va hoy (< 24 h)» se combina con el tipo, excluye ofertas ya finalizadas o sin fecha de salida y actualiza la lista cuando una oferta cruza el límite.
13. Si se alcanza la salida prevista con la ficha abierta, el contador cambia a «Finalizada».
14. Al abrir un vídeo, los iconos quedan debajo del reproductor, con y sin zoom. La ficha carece de enlaces externos a YouTube. Al cerrar el vídeo, vuelve a mostrarse la imagen.

## Validación de datos

El 5 de diciembre de 2026, la consulta pública de [itemshop.gg](https://itemshop.gg/fortnite/api) devolvió 29 secciones activas y 417 ofertas. Las 417 tenían tipo, importe, miniatura y fechas de entrada y salida. Al convertir la entrada a la zona Europe/Madrid, 56 ofertas activas correspondían al 5 de diciembre. Ese recuento cubre las ofertas aún visibles en la captura.

La consulta pública de [9NTY](https://9ntyapi.com/developers) devolvió HTTP 200 sin credenciales. Devolvió 283 ofertas con precio, imagen y fechas de entrada y salida. En 33 ofertas faltaba la sección.

Las respuestas de catálogo verificadas aportan miniaturas e imágenes. La [documentación de itemshop.gg](https://itemshop.gg/developers) describe recursos de imagen para las fichas. Queda por validar una fuente de geometría, texturas y animaciones que permita su uso en la app, y su cobertura por tipo de artículo.

### Comprobación de tres artículos de la rotación

| Artículo | Resultado |
| --- | --- |
| [Alpine Lexa](https://www.fortnite.com/item-shop/outfits/alpine-lexa-0dedd5f9), traje | La respuesta pública de itemshop.gg ofrece miniatura y una imagen de presentación. No se verificó un modelo reutilizable. |
| [Icepick Snow Pack](https://www.fortnite.com/item-shop/offers/alpine-lexa-7e7ee00a), accesorio mochilero | Figura en la oferta oficial de Alpine Lexa y en el catálogo con dos imágenes. La ficha directa consultada por el navegador de búsqueda redirigió a la tienda. No se verificó un modelo reutilizable. |
| [There She Goes](https://www.fortnite.com/item-shop/emotes/there-she-goes-d24de914), gesto | 9NTY enlaza un vídeo de demostración y [Fortnite publicó una muestra](https://www.youtube.com/watch?v=-_kVDqap08I). No se verificó un modelo animado reutilizable. |

Las tres solicitudes directas de las fichas de Epic devolvieron HTTP 403. La comprobación de la web oficial se limitó al contenido accesible desde el navegador de búsqueda. El usuario acepta un vídeo oficial para mostrar el movimiento cuando el modelo 3D está disponible y falta su animación. Queda pendiente verificar las condiciones de uso de los recursos en la app.

### Disponibilidad de modelos de Epic

- La [ficha oficial de Alpine Lexa](https://www.fortnite.com/item-shop/outfits/alpine-lexa-0dedd5f9) remite a la tienda dentro del juego para la inspección completa. La [oferta oficial](https://www.fortnite.com/item-shop/offers/alpine-lexa-7e7ee00a) identifica Icepick Snow Pack entre los artículos incluidos. En estas páginas no se localizó una descarga pública de los modelos ni documentación para integrar el visor en una app externa.
- La [Cosmetic API de Epic](https://dev.epicgames.com/documentation/fortnite/outfits-with-the-cosmetic-api-in-fortnite) trabaja con atuendos dentro de UEFN y Verse. En la búsqueda en [Fab](https://www.fab.com/) no se localizó una publicación oficial de los dos modelos. La [política de contenido de fans](https://legal.epicgames.com/epicgames/fan-art-policy) establece condiciones para las apps de fans, pero no identifica un canal de acceso a estos archivos.
- La búsqueda posterior en fuentes de terceros encontró una variante Fall Guys de Alpine Lexa. No se verificó un modelo del traje exacto ni del accesorio con permiso de uso en iOS.

### Alternativas de terceros

| Fuente | Capacidad y límite |
| --- | --- |
| [Fortnite Porting](https://github.com/h4lfheart/FortnitePorting) | Aplicación de escritorio para exportar recursos de Fortnite a Blender, Unreal Engine o una carpeta local. Sus versiones incluyen un visor de animaciones. La licencia del código no concede derechos sobre los recursos exportados. No se verificó la exportación de los tres artículos de la muestra. |
| [FortniteRenders](https://www.fortniterenders.com/) | Ofrece modelos de trajes en Blender y renders 4K. Sus [condiciones](https://www.fortniterenders.com/ja/terms) restringen la redistribución de archivos. No se verificó que cubra el accesorio de la muestra ni que autorice distribuir modelos en la app. |
| [API de catálogo](https://fortnite-api.com/) y [vídeos de Fortnite](https://www.youtube.com/@fortnite) | El catálogo permite alimentar Tienda y Nuevo. Los vídeos oficiales disponibles pueden cubrir el movimiento de algunos gestos. Los vídeos que muestren el artículo completo pueden cubrir también fichas sin modelo interactivo. |

La búsqueda no identificó una API pública de modelos que cubra la rotación diaria con permiso de distribución en iOS. Un prototipo del visor con recursos propios o licenciados permitiría verificar encuadre, rotación, zoom y animación antes de cerrar la fuente de modelos de Fortnite.

## Puntos por aclarar

- **Decisión confirmada** — Nuevo filtra la tienda actual por fecha de entrada. Las dos pestañas funcionan con la rotación actual desde la primera consulta.
- **Suposición tomada** — Los días se calculan según el calendario local del iPhone. Se propuso al definir el filtro Hoy. Si se usa el día de la rotación, pueden cambiar los resultados cerca de medianoche.
- **Pregunta abierta** — Qué cobertura de modelos y animaciones 3D de Fortnite se puede conseguir para el catálogo real.
- **Decisión confirmada** — Las categorías abren plegadas. Cuando faltan los medios de reproducción se muestra la imagen disponible.
