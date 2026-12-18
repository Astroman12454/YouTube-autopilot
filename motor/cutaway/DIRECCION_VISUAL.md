# Dirección visual para Claude · humor en 3D

El acabado `clay_depth` es NORMA en todo el humor 3D desde el 18-12-2026 (Luis): el motor lo activa solo en YouTube y en pruebas, en los dos canales. No lo escribas en el episodio. Todo escenario, pieza o personaje nuevo se diseña y se comprueba con él (`check_sets.mjs` ya lo usa por defecto).

## Procedimiento para dirigir el próximo episodio

Con el motor instalado, ejecuta desde la raíz donde estén `cutaway/` y `episodes/` los comandos siguientes. En el canal que recibe la copia, esa raíz es `motor/`. La carpeta de trabajo, el intérprete Python y las dependencias de Node son los mismos que en la vista previa normal.

**Antes de pedir voz**, selecciona el episodio propio del canal. Cambia la ruta de Chrome si está instalado en otra ubicación.

```bash
export REMOTION_BROWSER_EXECUTABLE=/usr/bin/chromium
EP=episodes/2026-12-15-free-meatball-01-en.json
python -m cutaway.engine.preview "$EP" --direccion
```

El motor valida el guion original y activa `clay_depth` solo en una copia en memoria. Respeta las otras mejoras. Genera en `out/preview/<id>/direccion/` una hoja de control, `review.json`, `lectura.html`, `direccion.html` y una lista de tomas `direccion.json`. Si usas `--out CARPETA`, busca los archivos en `CARPETA/direccion/`. No se modifica la hoja normal. Si falla el control, corrige el problema indicado antes de usar cualquier comparación antigua.

Abre `direccion.html`. La primera pareja compara la portada, las dos siguientes el medio segundo y el final de la apertura. Después el motor incluye una vista de cada lugar distinto hasta un máximo de doce pares. Las dos columnas comparan la misma acción al mismo instante. Los ajustes del perfil pueden corregir el encuadre. Se reutilizan las capturas revisadas de esta ejecución. Revisa también la hoja completa, especialmente cuando un episodio tiene más lugares que el comparador.

**Si ya hay un montaje con voz**, usa su carpeta de salida original. No hace falta abrir el JSON, preparar otra pista, medir silencios ni unir archivos de vídeo.

```bash
python -m cutaway.engine.motion_book --take /ruta/al/montaje --perfiles --out out/revision/aperturas.html
```

La carpeta debe contener `props.json` y `final.mp4` de la misma toma del motor, con tiempos reales y `voiceLevel`. La vista previa muda carece de esos datos. El comando usa el audio final y los tiempos de la voz limpia. Busca un fin de frase o, si no hay puntuación útil, una separación entre palabras con al menos tres fotogramas de energía baja. Si no puede cortar entre uno y cuatro segundos sin meterse en otra palabra o terminar el episodio, se detiene. Comprueba al oído que la unidad de sentido sea completa. Si la toma es antigua y no incluye la energía de la voz, conserva el audio y trabaja con la comparación de imágenes.

| Botón | Cambio en la imagen | Comparación útil |
|---|---|---|
| A | Base del montaje sin los perfiles de luz y velocidad | Mirar el fondo y el gesto |
| B | Materiales, luz, rótulos, montaje y contacto con el suelo | A y B para decidir sobre el aspecto |
| C | B con 30 actualizaciones del mundo 3D durante el primer segundo | B y C a velocidad normal y luego a la mitad |
| D | B con 0,4 s de gesto fijo y flecha | B y D para decidir si se entiende mejor |

Las cuatro versiones se calculan localmente con el comando de fragmentos del motor. El resto de los ajustes se conserva. El visor usa un reproductor y una sola pista a la vez. Activa «Mismo instante» en pausa para observar el mismo encuadre. Para reducir el trabajo a dos versiones, omite `--perfiles` y usa `--upgrade clay_depth` o `--upgrade hook_30`. Los fragmentos son opcionales y solo deben generarse cuando se hayan autorizado muestras locales.

**Antes de aprobar** comprueba que la frase sea visible en la actuación. Si la voz dice que se esconde debajo de una mesa y aparece de pie, reescribe la frase para que el personaje reaccione al motivo del escondite o elige otra escena. El validador reconoce algunas expresiones literales en inglés. No deduce el significado de todos los guiones. Los dos visores son locales, sin red ni publicación.

## Montaje y lectura de cada chiste

**En la primera pasada, mira el teléfono sin sonido.** La imagen debe dejar claro qué intenta hacer el protagonista y qué le estorba. El titular orienta, la segunda línea cambia el sentido y la voz completa la broma. Si hay que leer tres veces, acorta el texto o cambia lo que se ve. No añadas un párrafo.

| Momento | Campo del guion | Ejemplo posible en inglés | Qué debe mostrar el mundo |
|---|---|---|---|
| Apertura | `head` y `hi` | `3:00 AM` y `ONE BOTTLE` | La mano señala una botella en la tienda. El gesto ya ha empezado |
| Complicación | `head` y `hi` | `STEP 2` y `ASK FOR HELP` | El empleado reacciona al problema del comprador |
| Remate | `head` y `hi` | `YOUR TOTAL` y `$400` | El protagonista mira la cuenta mientras la voz pronuncia «four hundred dollars» |

Son ejemplos de escritura. Cada guion debe tener sus propios lugares, gestos y cifras coherentes. El motor conserva la ortografía de los importes. No uses una cifra inventada como dato real.

**Escribe las marcas de tiempo con los campos que ya acepta el guion.** Usa `on` con las palabras exactas de la frase que provocan el cambio. Escoge `transition: "cut"` para el humor. Si un ángulo de refuerzo conserva el texto, no repitas el titular en otro beat. Al cambiar de lugar con un corte explícito el motor deja de mezclar los dos mundos 3D, también sin el perfil en prueba. El resto de cambios de aspecto que siguen pertenecen a `clay_depth`.

- El motor usa el mismo fotograma para el cambio de cámara y los subtítulos. Durante un latigazo de 0,24 s la cámara gira alrededor del reparto y se actualiza en cada fotograma de la salida a 30 FPS. La apertura sigue sin arrancar con un latigazo. El primer plano sigue reservado al carril autorizado.
- Horas, días y pasos breves pasan a una etiqueta. El texto usa las medidas de Anton local. Los apuntes secundarios van debajo del titular. Si el título queda pequeño, elimina información secundaria. Los nombres de los lugares siguen en inglés y los logotipos deben ser de parodia.
- Elige `head` para el contexto y `hi` para la cifra. La línea de tiempo busca un solo entero marcado con `$`, `%` o `#`, pronunciado una sola vez en el mismo beat y con la unidad correspondiente. Si se dice entre 0,17 y 0,70 s después de entrar y queda al menos medio segundo antes del siguiente plano, el dato aparece con la primera palabra de la cifra. La línea superior se queda en su sitio. La apertura, los primeros planos, los decimales y los casos ambiguos mantienen el texto desde el corte. No escribas `hiFrame` en episodios. El motor lo calcula a partir de los tiempos disponibles al construir el montaje.
- El karaoke separa las pausas, mantiene juntas las cantidades cortas y respeta los cambios de plano y la censura. El subrayado sigue el avance de la palabra. En paranoia conserva el modo de una palabra. Las placas del kit se adaptan al mobiliario y al hueco de pared. No repitas literalmente el texto de un letrero en el titular si ambos se leen a la vez.
- Usa un solo gráfico explicativo por plano. El cántico muestra un golpe de texto cada vez. La radiografía resume el órgano y su desplazamiento. Laberinto, misión y jefe final comparten una franja. Verifica que la explicación se entiende y que no compite con una cara o con otro cartel. No basta con pasar la comprobación física de los objetos.

### Revisión sin pedir otra voz

Después de `preview --direccion`, abre también `lectura.html` junto a la hoja. Indica el tiempo disponible por plano, las palabras previstas, los títulos que continúan y los avisos de repetición, anticipación de cifras o exceso de texto. Los umbrales de cuatro palabras o veinte caracteres por segundo son orientativos. Solo se estiman los tiempos cuando aún no hay voz. Los avisos de lectura son independientes de los errores y avisos de `review.json`.

Para inspeccionar las transiciones en una segunda pasada local, sustituye la carpeta por la del episodio revisado.

```bash
CARPETA="out/preview/$(basename "$EP" .json)/direccion"
python -m cutaway.engine.cuts "$CARPETA/props.json"
```

Abre `cortes.html`. La izquierda muestra la última imagen anterior al cambio. La derecha muestra la primera imagen nueva. La lupa sigue el mismo punto en ambas. El motor selecciona hasta seis pares y prioriza un ejemplo de cada tipo. Comprueba los ojos, las manos, el objeto del chiste y el instante en que aparece el importe. Son hasta doce imágenes adicionales. También puedes pasar el `props.json` de un montaje existente para revisar sus tiempos reales. Esta herramienta reproduce las opciones guardadas en ese archivo. Una toma antigua no contiene las nuevas señales de cifra.

En la muestra del almacén, la señal de «40% MARINARA» se ve en el fotograma 326 con los tiempos estimados. El contexto ya está en pantalla en el 325. El aviso de «DOCTORS ARE WORRIED» indica que solo hay 0,90 s de lectura. Para un guion nuevo se podría condensar en «DOCS PANIC» si coincide con la actuación. No cambies un episodio ya publicado.

## Materiales automáticos en escenarios nuevos

El motor estudia las piezas del kit al construir una habitación. Los nombres de los lugares y el canal son irrelevantes. Añade objetos porque la historia los necesita. No añadas un objeto solo para forzar un acabado.

| Mobiliario observado | Selección automática |
|---|---|
| Cámara de televisión, foco de estudio o pie de micrófono | `acoustic` con paneles y luz de color |
| Bola de discoteca, máquina tragaperras o recreativa | `deco` con molduras y patrón en las baldosas |
| Estanterías industriales, taller, muestras o equipo de almacén | `panel` con protección baja, juntas y anclajes |
| Sin indicios suficientes | Se respetan los colores y superficies originales |

En una sala compatible, `finish` explícito manda sobre las reglas. Por ejemplo, `"finish": "oak"` viste la sala con madera y `"finish": "plain"` mantiene el acabado original de pared y suelo. Las ventanas, pabellones, exteriores y suelos con textura propia quedan fuera de esta selección. Esta opción no cambia ninguna medida ni el lugar de los muebles. La luz y la perspectiva exterior se calculan aparte. Los focos de color personalizados se configuran en `ClayDepth.ts`, en metros, cuando el lugar justifica una fuente concreta.

## Empieza por lo que se debe entender

1. **Un gesto y una causa.** Al tapar los subtítulos y silenciar el teléfono tiene que quedar claro quién se ha metido en un lío y qué lo provoca. En un chiste de propinas, por ejemplo, abre con susto en la caja y deja el plano del importe para el siguiente corte.
2. **Tres distancias.** Reserva el frente para el protagonista. Pon el objeto que explica el chiste detrás y a un lado de su silueta. En el fondo muestra un rasgo del lugar, como una cafetera y ladrillo, una grada o un neón. Nada invade el espacio del personaje. La lente acompaña el gesto sin cruzar paredes.
3. **La mirada tiene un recorrido.** Titular corto arriba, ojos en el centro, palabra hablada abajo. Evita que dos carteles, una lámpara y el titular ocupen el mismo hueco. Si compiten, cambia la cámara, la posición o la frase. Evita encoger el texto para que quepa todo.
4. **Escala.** Mantén los objetos en metros, con suelo en y = 0 y persona de referencia de 1,8 m. El personaje ocupa como máximo un tercio de pantalla salvo el primer plano autorizado en pruebas. La cámara puede mostrar una cara en ese carril como máximo una vez de cada tres beats.
5. **Una decisión por prueba.** Compara primero el material y la luz en la misma imagen. Después compara arranques usando el mismo audio y el mismo encuadre. No atribuyas a la iluminación una diferencia entre dos historias distintas.

## Comparaciones manuales para investigar un plano

Desde la raíz del motor, con Chromium y las dependencias del proyecto disponibles, usa un episodio de humor de ese mismo canal. El ejemplo corresponde al repositorio común.

```bash
export REMOTION_BROWSER_EXECUTABLE=/usr/bin/chromium
EP=episodes/2026-12-14-brain-chip-01-en.json
python -m cutaway.engine.preview "$EP" --out out/revision/base
python -m cutaway.engine.lookbook out/revision/base/props.json --out out/revision/planos.html
python -m cutaway.engine.lookbook out/revision/base/props.json --frames 0,15,29,60 --upgrade clay_depth --out out/revision/entrada.html
python -m cutaway.engine.preview "$EP" --upgrade clay_depth --out out/revision/luz
node cutaway/render/tools/check_sets.mjs --upgrade clay_depth
```

Abre `planos.html` para revisar la portada y otros lugares del episodio en dos columnas. `entrada.html` compara los mismos instantes de la apertura. La opción `--frames` acepta hasta 12 índices de fotograma. El comparador conserva los demás ajustes del archivo y genera un HTML autónomo con las capturas. No edita los archivos de origen. La revisión de imagen es muda y aproxima la boca si el archivo carece de información de audio. Para comparar la voz usa una toma disponible y sus tiempos reales.

Para probar las variantes de entrada, usa `preview --upgrade clay_depth --upgrade hook_30` o sustituye la segunda opción por `hook_freeze`. Las fotos permiten comprobar el encuadre. Hace falta movimiento para decidir entre 15 y 30 imágenes distintas. Si ya hay un archivo de parámetros de una toma real y su audio de montaje alineado desde el segundo cero, el procedimiento de fragmentos es el siguiente.

```bash
python -m cutaway.engine.clip /ruta/params-con-voz.json /ruta/mezcla-alineada.wav out/revision/arranque.mp4 --frames 0-59
```

No uses la toma bruta sin alinear en ese comando. En el motor, `timeline.build` determina el margen inicial y `lips.envelope` lee la voz limpia tras las pausas. Los subtítulos, la boca y la mezcla deben compartir esa referencia. Si el primer segundo termina a mitad de frase, amplía el fragmento hasta el primer silencio natural. No envíes una prueba muda como ejemplo de actuación.

## Qué hace cada pieza

| Archivo de `cutaway/render/src` | Cómo ampliarlo |
|---|---|
| `ClayDepth.ts` | La pasada final reconstruye un punto en metros a partir de la profundidad y la cámara. Usa hasta dos focos de color por lugar. Cada fila contiene X, Y, Z, radio en metros y color hexadecimal. Empieza cerca de una lámpara o del letrero que justifica el color. Comprueba los negros y las letras claras. |
| `KitSurfaces.ts` y `kit_places.json` | La regla `roomFinish` usa las piezas del kit. El campo opcional `finish` selecciona un material. `acoustic` añade paneles y tiras de luz, `deco` molduras y baldosas, `oak` listones de madera. Se aplica a la superficie existente de una sala sin ventanas ni textura de suelo propia. Conserva los demás campos. No tapes un hueco de ventana. |
| `ClayDecor.ts` y `Toon3D.tsx` | La luz de la cafetería nace de lámparas suspendidas del techo. El expositor usa una bandeja con piezas modeladas. En el salón, estantes, libros y cuadro se distinguen en la vista frontal. Las piezas deben tocar su apoyo sin atravesarlo. |
| `ClaySky.ts` | Las nubes del kit diurno forman un anillo de geometría 3D instanciada. El color procede del cielo del lugar. Se respetan las paletas nocturnas. Comprueba las esquinas en giros de cámara. |
| `Toon3D.tsx` | El perfil aprovecha el contorno de luz del reparto, la proyección ya corregida y el posprocesado de suavizado existente. Una toma de detalle sin personaje no conserva su sombra. |

## Criterios para escoger el acabado

- Mira las imágenes cero, 15 y 29 y un cambio real de cámara. Comprueba que la sombra permanezca en los pies y que la iluminación quede anclada al escenario durante el giro.
- En el móvil, lee el titular en una mirada. Comprueba que ojos, manos, carteles y la última palabra no queden ocultos. Evita que un cartel accesorio cuente una historia diferente.
- Usa el resultado de `python -m pytest cutaway/tests -q`, TypeScript y `check_sets.mjs` en los dos modos. Revisa la hoja de contacto y todos los avisos. Un resultado verde no sustituye la decisión visual.
- Mide los mismos 60 fotogramas con la misma máquina, cámara, voces y resolución. Alterna el orden y repite antes de afirmar que se ha ganado velocidad. Un resultado local no garantiza los diez minutos en Actions.
- La aprobación de aspecto y la comprobación de coste son independientes. No habilites la opción automáticamente, no cambies el archivo de pausa, no ejecutes flujos y no publiques sin la orden correspondiente. Mantén el motor común en su repositorio. La copia del otro canal se actualiza mediante la sincronización normal.

## Dos aperturas con la misma voz

Usa `motion_book` para comparar una sola mejora con el audio del montaje. Se ejecuta en local y llama dos veces al comando de fragmentos. Necesita un `props.json` de 30 FPS con palabras y energía de voz limpia, además de la mezcla alineada con el segundo cero. Elige el último fotograma de una frase completa, entre 29 y 119 inclusive. El ejemplo recorta 69 imágenes, equivalentes a 2,30 s.

```bash
export REMOTION_BROWSER_EXECUTABLE=/usr/bin/chromium
python -m cutaway.engine.motion_book /ruta/params-con-voz.json /ruta/mezcla-alineada.wav \
    --last 68 --upgrade clay_depth --out out/revision/apertura.html
```

El HTML autónomo contiene los dos fragmentos con sonido. Se puede pausar, activar «Mismo instante» y alternar A y B para ver un detalle. Prueba después a media velocidad. Si necesitas revisar la fluidez, sustituye `clay_depth` por `hook_30`. Conserva las demás opciones de partida y evita mezclar dos perfiles de movimiento. Elige una pista que ya contenga la voz. El control de silencio detecta una pista vacía, pero no distingue una voz de la música.

Haz primero la comparación gratuita de fotogramas con `lookbook`. Genera los fragmentos locales solo para las propuestas finalistas. Mantén estos HTML fuera de los repositorios públicos porque incluyen las imágenes y el audio. En la tienda revisa el titular cerca de las lámparas y en los exteriores deja las pistas importantes lejos de los bordes que pueden recortarse en vertical.

## Cuando se cruzan dos textos

En el aeropuerto y la estación de tren, la opción local `clay_depth` protege la lectura del titular cuando detrás aparece otro letrero. La franja difumina las letras del decorado bajo el título. Respeta las tomas de detalle y los primeros planos. Antes de añadir un escenario a `signs` en `HeadlineBand.ts`, comprueba si puedes recolocar el letrero físico sin perder el sentido del lugar. Compara los mismos fotogramas y revisa el coste local.

Para repetir la prueba del aeropuerto con el episodio del 15 de diciembre, genera primero `props.json` con `preview`. Elige después `--frames 0,101,139,178` en `lookbook`. Asegúrate de que se distinguen los ojos y de que ninguna letra del panel amarillo se confunde con el coste de los zapatos o del cinturón.

## Medir sin montar un vídeo completo

Con Chrome disponible localmente, usa los parámetros que ha generado la revisión del episodio. Este comando toma únicamente las 60 primeras imágenes de una pieza de más de dos segundos. Se ejecuta en local y necesita el mismo permiso para vistas previas que los fragmentos. Cierra otros trabajos de vídeo y pruebas intensivas para comparar en las mismas condiciones.

```bash
python -m cutaway.engine.visual_cost "out/preview/$(basename "$EP" .json)/direccion/props.json"
```

La variable `EP` es la misma que se definió al principio. La salida JSON da el tiempo de cada pasada, el valor central por perfil y la huella de los parámetros. Cada variante usa Remotion, Chrome, WebGL por software, una pestaña, 1080 × 1920 y JPEG de calidad 92. El reloj incluye el arranque y se para antes de verificar los 60 JPEG. El motor comprueba tamaño, bandas y negros. Las imágenes se eliminan al terminar. Para probar fluidez en vez de luz, usa `--upgrade hook_30`. Para confirmar una tendencia usa `--pares 2` y se invierte el orden en la segunda pareja. No extrapoles el tiempo de inicio del navegador a cada segundo del vídeo.

## Comprobar el detalle en el próximo guion

El comparador de `preview --direccion` lleva una lupa sincronizada. Toca una imagen en el punto que quieras comprobar y las dos columnas amplían ese punto 2,6 veces. Toca de nuevo o pulsa Escape para recuperar el plano. Intro amplía el centro. No hace falta pedir otro fotograma ni cambiar la cámara del episodio.

1. Mira en tamaño pequeño si se distinguen la mano y el objeto del chiste antes de leer el subtítulo. Después amplía las caras. En el perfil local, la mirada acompaña el gesto y el parpadeo deja libres el primer segundo y el comienzo de cada reacción.
2. En un corte, mira el hombro y la muñeca. Al pasar de señalar a correr, el antebrazo debe dejar de señalar. Los dos modelos usan `ClayArms.ts`. Las manos conservan la posición de agarre local respecto al codo.
3. En una toma ya montada, comprueba los dientes en una vocal y el cierre en una P, B o M. `ClaySpeech.ts` usa la apertura que ya produce `Speech.ts` y da espacio a los labios delante de la barba. Una vista previa muda solo estima las sílabas. No deduzcas de ella la sincronía de voz.
4. Amplía la unión de cada mueble con el suelo. En `ClayInterior.ts`, la luz de estudio llega a los actores y a los objetos, aunque la habitación tenga techo. La cabina del avión conserva su iluminación. Usa el visor a velocidad normal para descartar saltos de las sombras.
5. Comprueba el fondo en el segundo corte. Si una etiqueta distrae más que la cara, cambia la orientación o el lugar del estante. El tamaño y la dirección de la mirada se juzgan finalmente con la imagen completa.

## Piezas reutilizables para fondos del kit

No hay que dibujar estas piezas a mano ni cargar imágenes externas. En `kit_places.json`, cada elemento de `props` sigue la forma `[tipo, x, z, giro, opciones]`. Las coordenadas usan metros y el giro usa radianes. El motor calcula el acabado en la construcción del escenario. Comprueba siempre los huecos y choques con los demás muebles.

| Pieza existente | Uso de dirección |
|---|---|
| `rack` | `w`, `h` y `levels` definen la carga disponible. El motor centra las cajas y limita su altura antes de aplicar la cinta y la etiqueta. |
| `store_shelf` | `colors` puede indicar una paleta del lugar. El perfil agrupa envases por familias, alterna cajas y botellas y usa un material por estante. |
| `figure` | Conserva los accesorios que justifican el papel del figurante. `phone` y `ketchup` usan una de las dos manos. No convierte a un figurante en un nuevo protagonista. |
| `meatball_tower` | `n` de 1 a 5 define la altura. Para una torre mayor habría que dimensionar otra bandeja y repetir la comprobación física. |
| `tp_stack` | `rows` y `cols` definen la pila. Cada fila suma 40 cm. La banda se imprime sobre la superficie de los rollos huecos. |

Los apoyos de cajas, envases y pilas se corrigen en ambos modos. Los materiales, los modelos detallados y la iluminación de esta sección se revisan con `clay_depth`. Las piezas repetidas de una torre o una pila se dibujan por instancias. La comprobación de huecos usa los mismos rayos de antes y se detiene al encontrar la primera superficie real en cada rayo. Ningún cambio permite saltarse el control de planos, de escala o de coste.
