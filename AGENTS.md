# ORYNAX desde el 13-12-2026: HUMOR con Rocco el mapache, con el motor común (lee esto primero)

Decisión de Luis (13-12-2026): ORYNAX deja el terror y hace **Shorts de humor en 3D de dibujos** protagonizados por **Rocco**, un mapache
caótico (sudadera turquesa, pañuelo naranja, cola anillada) con la voz **Puck**. Es un canal distinto de Mayday Atlas (Earl): ideas,
historias y escenarios propios. El estándar de terror de más abajo queda ARCHIVADO: no lo apliques salvo que Luis lo pida.

## Tu papel (Codex) desde el 13-12-2026 (Luis): PROPONES, Claude PRODUCE
- **Claude produce ORYNAX** (igual que Mayday Atlas): elige la idea, escribe el episodio en `motor/episodes/`, construye los
  escenarios, renderiza, revisa el QA, publica y avisa a Luis. Luis aprueba.
- **Tú propones** ideas y guiones de humor con Rocco en el repo de la nave: `Astroman12454/nave` → `guiones/propuestos/orynax/`
  (formato en `mac/subjefe_prompt.md`, punto 2, y normas en `manuales/orynax.md`). Claude los lee y elige.
- Si necesitas algo nuevo del motor para una idea (escenario, objeto, pose, efecto), apúntalo en `peticiones_motor.md`.
- **No** escribas episodios en `motor/episodes/`, no edites nada de `motor/`, no crees ramas de producción (la rama
  `orynax/margo-…` queda parada), no lances renders ni flujos de publicación y no cambies `motor/channel.json`.
- La sección «Cómo se hace un vídeo» de abajo es la que sigue Claude; léela para que tus guiones encajen en el motor.

## Cómo se hace un vídeo (desde la carpeta `motor/`)
1. Idea: situación absurda y cotidiana en EE. UU. llevada al extremo (formato «What if…», temas de actualidad: Navidad, Super Bowl, Hacienda…).
   Un dato real con fuente al final («Real fact: …») que tenga que ver con la historia.
2. Escribe `episodes/<AAAA-MM-DD>-<slug>-01-en.json` y `episodes/releases/<mismo id>.json`. Formato y ejemplos: `cutaway/EPISODE_FORMAT.md`
   («Estilo del humor») y los episodios de referencia de `cutaway/tests/ref_episodes/` (p. ej. el de las luces de Navidad).
3. Valida: `python3 -c "import json;from cutaway.engine import validate;print(validate.validate(json.load(open('episodes/<id>.json'))))"` y
   `python -m cutaway.engine.release_rules episodes/releases/<id>.json`. Corrige hasta que no haya errores.
4. Vista previa: `python -m cutaway.engine.preview episodes/<id>.json` → mira `out/preview/<id>/sheet.jpg` fotograma a fotograma.
5. Hoja de planos: `python -m cutaway.engine.shotsheet episodes/<id>.json`, revísala y apruébala con `--approve`.
6. Commit y push a main, y lanza el render SOLO con `bash scripts/dev/launch_render.sh episodes/<id>.json` (tests + hoja aprobada + preflight;
   si algo falla, no lanza). No esperes al render con bucles: vuelve a mirar más tarde.
7. Cuando el render pase el QA (rama `renders`, `cutaway_out/<id>/`), apúntalo en `episodes/_produced.json`, vuelve a pasar `release_rules`
   (la alternancia de hashtags depende de ese registro) y publica con el flujo `motor-publish.yml` solo cuando Luis lo diga.

## Normas que el motor hace cumplir (si no las cumples, el render no se lanza)
- Empezar por el momento más loco (clímax en el fotograma 0) y luego volver al principio. De tú al espectador, un remate en cada frase,
  55–100 palabras, primera frase de ≤10 palabras, la última frase es la pregunta para comentarios (abierta, NUNCA de dos opciones).
- Todo en 3D de dibujos (escenarios `toon_*`), nada de fondos ni objetos 2D. Escenarios hechos para cada historia: no repitas ningún
  escenario de los 3 vídeos de humor anteriores. Pide los nuevos en `peticiones_motor.md`.
- Cámara dinámica por beat (`cam`: whip, orbit, spin, track, crane, dutch, vertigo; crash/push solo en planos de detalle con `insert`).
  Cambio de composición como mucho cada 2,2 s.
- Tamaños reales (persona 1,8 m, Rocco a 1/3 del alto), nada flota, nada atraviesa nada, nada delante del personaje.
- Voz natural: la pone el motor (Puck, pausas cortas y sin cortes). No metas pausas a mano.
- Cada error que señale Luis se arregla en el motor con un control automático: mira la tabla «Errores que NO se repiten» del CLAUDE.md
  de Mayday Atlas (https://github.com/disaster-shorts-lab/disaster-autopilot/blob/main/CLAUDE.md).

---

# Estándar permanente de producción de ORYNAX

Aplica estas instrucciones al guion, la dirección de fotografía, el diseño sonoro, el render, la revisión y la entrega de **todos los próximos vídeos de ORYNAX**. El formato editorial es YouTube Shorts vertical 9:16, de 20 a 40 segundos, con terror psicológico, creepypasta, analog horror o found footage. Busca inquietud desde el primer fotograma, escalada y un motivo para volver a ver el corto.

Desde diciembre de 2026, aplica las [normas ORYNAX v2](preproduction/normas-orynax-v2.md) y la guía del formato al preparar un episodio. Las reglas más recientes prevalecen donde haya diferencias. Consulta [La Norma](preproduction/la-norma.md), [Investigación 3D](preproduction/investigacion-3d.md) y [Medición editorial](preproduction/medicion-editorial.md).

## Historia y ritmo

- Parte de un lugar cotidiano o liminal reconocible, vacío y ligeramente alterado. Resume la premisa en una frase inquietante.
- De 0 a 2 s, abre con una anomalía desde el primer fotograma. Una silueta, un objeto fuera de lugar, una frase inquietante o un sonido incongruente pueden lanzar la pregunta. Evita un plano general neutro.
- De 2 a 10 s, introduce detalles anómalos que el espectador pueda descubrir antes que quien graba. De 10 a 20 s, escala la amenaza. Cada aparición debe acercarla, agrandarla, precisarla o darle una acción nueva.
- Aporta información visual o sonora nueva cada 2–3 s. Cada acción ocurre una sola vez. Si el montaje cambia de plano, continúa la acción y conserva espacio, tiempo, dirección y estado. En tomas continuas, consigue el ritmo con los acontecimientos y los cambios de atención de quien graba.
- Reserva 1–2 s de falsa calma en silencio y quietud antes de la revelación. Muestra una parte de la entidad durante un máximo de 1–2 s, haz que actúe, acompaña el susto con un golpe o una distorsión y corta seco a negro.
- Diseña el encuadre, el motivo o el sonido final para que el corte a negro dé paso al primer segundo con naturalidad al reproducir en bucle. Inserta un detalle discreto que recompense una segunda o tercera visualización y registra dónde y cuándo aparece.
- Escribe frases muy cortas, en presente, en primera persona y con tono de testimonio. La apertura debe plantear una situación, regla, confesión o advertencia concreta. Usa narración breve o texto blanco sencillo cuando la historia lo pida. Imagen y palabras aportan información complementaria. Evita locución continua, rótulos permanentes y subtítulos incrustados como formato por defecto.

## Fotografía y arte

- Mantén entre el 70 % y el 80 % del encuadre en sombra, con detalle apenas visible, y un máximo del 25 % bien iluminado. Conserva negros profundos, espacio negativo y zonas que inviten a mirar. Evita superficies grandes blancas, brillantes o uniformes en primer término.
- Usa una o dos fuentes débiles y motivadas por escena. Aprovecha su caída de luz, sus sombras y un parpadeo irregular cuando proceda. Los halos, el polvo y la niebla ligera siguen los haces de luz. Sitúa la amenaza cerca del límite de la luz, a contraluz o parcialmente oculta.
- Usa una paleta desaturada (30–50 %) y coherente, con verdes enfermizos, ámbar sucio, azul frío o rojo apagado. Representa materiales plausibles y envejecidos con tela raída, polvo, manchas, humedad u óxido. Si una superficie no se sostiene en primer plano, cambia el encuadre, la luz, el foco o la atmósfera.
- Evita el aspecto de juguete, plástico liso, low-poly, clay, Roblox y cartoon. Comprueba los materiales y la consistencia del color en el render final.
- Aplica en toda la toma o en todos los planos un acabado de cámara barata nocturna: grano fuerte, ruido digital en sombras, viñeteado pronunciado, aberración cromática en bordes, exposición baja, negros comprimidos y rango dinámico corto. Simula búsqueda de autofoco y pérdida de foco al aparecer algo. Usa ráfagas de 2–4 fotogramas de tracking, saltos, compresión, macrobloques o congelación en puntos de tensión. La interfaz de grabación es opcional si la historia la justifica.

## Entidad y cámara

- Diseña una entidad casi humana e incorrecta. Usa proporciones alargadas, rigidez o encorvamiento, piel o ropa gastada y una cara oculta o sutilmente deformada. Mantén sombras difusas y deformadas por la fuente de luz. Evita maniquíes lisos, poses relajadas y gore explícito.
- Insinúa la entidad al fondo antes de destacarla. Presérvala casi inmóvil y usa oclusión, oscuridad o cambios de mirada para que pueda acercarse fuera de vista. Oculta el cuerpo completo y limita la revelación a una parte durante 1–2 s. En el clímax debe actuar con un movimiento antinatural visible.
- Filma en primera persona y cámara en mano. Usa respiración, microtemblores, indecisión, paradas, pequeñas correcciones de encuadre y giros tras los que haya cambiado algo. Evita travellings perfectos, órbitas y movimientos de presentación. En el susto permite una sacudida, una caída de cámara, un giro brusco o el corte de la grabación. Si una historia usa una sola toma, mantén continuidad hasta el corte final.

## Sonido

- Planifica por plano o tramo la respiración, el ambiente, los pasos y los efectos visibles. Sincroniza golpes y contactos con el fotograma correspondiente y sitúa los sonidos dentro o fuera de cuadro de forma coherente.
- Usa ambiente propio del lugar, como ventilación, zumbido y respiración cercana, con un drone grave casi inaudible que gane presencia. Añade crujidos, pasos, voces distorsionadas o una respiración ajena cuando sirvan a la escena.
- Si hay música, compón o elige una banda específica para el relato y comprueba su presencia en el MP4 exportado. Evita música de terror genérica. La falsa calma requiere silencio total justo antes de la revelación. Termina con un golpe sonoro o una distorsión y corte seco.

## Revisión obligatoria antes de entregar

Revisa la imagen y la mezcla finales, incluido el primer segundo, los tiempos de la revelación y el empalme del bucle. Puntúa del 1 al 10 cada criterio y rehace los planos o tramos que queden por debajo de 8 antes de entregar. Las puntuaciones reflejan lo que se pudo comprobar.

| # | Criterio |
|---|---|
| 1 | El primer segundo engancha por sí solo. |
| 2 | Al menos el 70 % del encuadre queda en oscuridad. |
| 3 | Parece una grabación real. |
| 4 | La entidad resulta inquietante. |
| 5 | Hay escalada clara. |
| 6 | La revelación es breve, parcial y con acción. |
| 7 | Hay información nueva cada 2–3 segundos. |
| 8 | El final enlaza con el principio. |
| 9 | Hay un detalle que recompensa volver a ver el corto. |
| 10 | El corto inquieta visto de noche, a oscuras y en un móvil. |

## Entrega de cada vídeo

1. MP4 verificado y premisa en una frase.
2. Guion plano a plano o por tramos si es una toma continua. Para cada tramo, indica duración, encuadre, qué se ve y qué queda oculto, luces, movimiento de cámara, posición y acción de la entidad y cuánto se ha acercado, postprocesado y glitches, sonido y texto en pantalla.
3. Ubicación y segundo del detalle oculto.
4. Cómo enlazan el último y el primer momento.
5. Tabla de control de calidad con las diez puntuaciones.

## Vincular cada publicación con sus cifras (5-12-2026)

El colector de analítica solo veía los episodios publicados con la marca del Issue #1, así que ningún episodio de `produccion/` tenía cifras en el histórico. Al publicar un episodio, añade a su `publicacion.json` los ID de Buffer de cada red:

```json
"buffer_post_ids": {"youtube": "<id>", "tiktok": "<id>", "instagram": "<id>"}
```

Sin estos ID, el episodio no entra en `orynax_posts.csv` y no se puede saber qué familia de miedo, gancho o duración funciona. TikTok lleva una media de 4,57 s vistos: medir el primer segundo de cada episodio es la prioridad.

## Variedad y prueba del gancho fijo arriba (Claude, jefe del canal, 5-12-2026)

- **Nunca 3 episodios seguidos con el mismo formato ni con la misma familia de miedo** (La Norma, POV, investigación 3D…; lugar, amenaza). Cada episodio prueba algo distinto y lo registra en `publicacion.json` → `editorialTest.primaryVariable`.
- **Prueba A/B del gancho fijo arriba:** los episodios se alternan con y sin titular fijo arriba desde el fotograma 0 hasta el final. Con gancho: `python3 tools/gancho_fijo.py produccion/<slug>/subtitulos.ass "<blanco ≤24>" --hi "<rojo ≤24>" --end <duración H:MM:SS.cc>` después de generar los subtítulos y antes del render. Registra `"hookHeader": true` o `false` en `publicacion.json`. El texto dice la anomalía que se ve, sin preguntas. Esta prueba tiene prioridad sobre la norma de evitar rótulos permanentes hasta tener 6 episodios medidos (3 con y 3 sin).
