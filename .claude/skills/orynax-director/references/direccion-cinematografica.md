# Lemo-Opuscar destilado para ORYNAX (Shorts 9:16 true crime / misterio histórico)

Fuente: repo MIT Lemo-Opuscar (DIRECTOR.md, TECHNIQUE.md, AGENTS.md, styles/*/STYLE.md). Solo se extrae gramática;
no se copia código, diseños ni música. Estilos leídos: archive-lighttable, silent-film, satellite-briefing,
halftone-dossier (existen también dark-documentary, visual-investigation, newsreel, engraving, no leídos).

## 1. Principios de dirección

### 1.1 Orden de juicio y brief
- Una pieza se juzga en este orden: **sonido, ritmo, cámara, dirección** (actuación, puesta en escena, arco); un fotograma bonito es solo el punto de partida (DIRECTOR.md, intro).
- Duración por defecto **30–60 s**; si sobra tiempo, beats ajustados en vez de relleno (DIRECTOR.md §1).
- Loudness objetivo **−14 LUFS** (DIRECTOR.md §1); true peak ≤ −1 dBTP (satellite-briefing §7, halftone-dossier §7).
- Para vertical: maquetar desde ancho×alto reales (1080×1920), no reescalar un layout 16:9 (TECHNIQUE.md §2 "Draw for the frame you render").

### 1.2 Referencia antes que reglas
- Elegir 1–2 obras de referencia para el estilo **y el tema** de cada episodio; anotar "qué aprender" (composición, ritmo, gramática de cámara, lógica de color, estructura de la música) y "qué no tomar" (personajes, diseños, melodías, planos, logos, tipografías) (DIRECTOR.md §2). Aplicable como campo del plan del storyboard.

### 1.3 Estructura de historia
- **Un sujeto, un objetivo, un giro**; termina distinto de como empezó (DIRECTOR.md §3).
- **Gancho en los primeros 3 s**; nada de logo lento al inicio (DIRECTOR.md §3).
- **Final que hace eco**: cerrar en espejo con la apertura, revelar la escala, o repetir el gesto con otro sentido (DIRECTOR.md §3).
- **Un "movimiento nativo"** del medio (p. ej. la lupa que entra en el documento, la línea que se ilumina) colocado en el pico emocional (DIRECTOR.md §3).
- **Cortar extras**: un detalle legible a tamaño miniatura vale más que tres ilegibles; si un beat necesita explicación, se quita (DIRECTOR.md §3).
- Antes de producir, escribir **tres estructuras candidatas** (viaje único, antes/después, cuenta atrás, lista que gira) y justificar la elegida; la primera idea suele ser el cliché del estilo (DIRECTOR.md §4.1).

### 1.4 Tratamiento (equivale a nuestro storyboard/plan.json)
- Logline + setup → giro → final; lista de planos con encuadre (general/entero/medio/primer plano/inserto), ángulo, movimiento, duración y **por qué**; beat sheet segundo a segundo; cue map (tempo, compases, en qué beat cae cada corte, acción y subtítulo); tabla de diseño sonoro por sección (ambiente, foley, estado de la música); diseño de subtítulos (DIRECTOR.md §4).
- Una sola línea de tiempo (secciones, bpm, beats, hits) como fuente única para imagen, música, mezcla, subtítulos y checks; un script compara cada hit visual con su cue musical, objetivo **0 ms** (TECHNIQUE.md §3).

### 1.5 Sonido = medio vídeo
- **Toda acción visible tiene sonido**, acorde al material (papel, madera, metal, vidrio) (DIRECTOR.md §6).
- **Tres capas**: ambiente, foley ligado a acciones, música; ducking de la música bajo voz y foley clave (DIRECTOR.md §6).
- **Al menos dos silencios reales** (o casi) antes del giro o pico; el primer sonido tras el silencio debe ser de los más importantes (DIRECTOR.md §6). Variante: "suck-out" de **0,2–0,45 s** con música y foley **~−25 dB** antes del impacto más fuerte (satellite-briefing §7).
- **Sonido como transición al menos dos veces** (J-cut / L-cut) (DIRECTOR.md §6).
- Evitar "piano y cuerdas" genérico; instrumentación propia del estilo (DIRECTOR.md §6, TECHNIQUE.md §5).
- Voz TTS: **comprimir primero** (alto pico/promedio) y luego equilibrar por RMS: **voz ~10 dB sobre la música** (TECHNIQUE.md §4).
- Graves: medir energía por bandas tras mezclar; **20–120 Hz ≈ −3 dB** respecto al resto, sin notas de pad por debajo de MIDI 48, bajo con 2º y 3er armónico para móviles (TECHNIQUE.md §5). Más estricto: **20–60 Hz ~15 dB** bajo la banda completa, high-pass ~40 Hz, peso de impactos en 60–120 Hz (satellite-briefing §7).
- 2–3 impactos diseñados son lo más fuerte del mix, fuera del compresor de bus (satellite-briefing §7).
- Números: deletreados en el texto TTS, en cifras en subtítulos (TECHNIQUE.md §4). Verificar cada línea con ASR y regenerar hasta que coincida (TECHNIQUE.md §4).

### 1.6 Ritmo
- Cue map antes de animar; la imagen se ancla a la rejilla musical (DIRECTOR.md §7).
- **Variar el ritmo**: alternar rápido/lento, una aceleración o deceleración clara y **una respiración** (plano largo o pausa sostenida). Un vídeo a velocidad uniforme ha fallado (DIRECTOR.md §7).
- Una acción, un sonido, un corte, **pero no cortar en cada beat** (DIRECTOR.md §7).
- Tiempos de lectura (DIRECTOR.md §7):
  - subtítulo **≥ 1,8 s** y nunca menos que la frase hablada **+ 0,6 s**;
  - texto tras animarse: **(letras ÷ 15 + 1,5) s** en alfabeto latino (CJK: caracteres ÷ 4,5 + 1,5);
  - tarjeta de título **≥ 4 s**;
  - rapidez con menos palabras por pantalla, no cortando antes de que se lea.
- Nunca un fotograma congelado > 1 s: en los "holds" mantener un creep de **2–5 %** o rotación lenta (satellite-briefing §5).

### 1.7 Cámara
- **≥ 4 movimientos distintos** y cambios reales de encuadre; en 2D también hay cámara: push, pull, parallax, focus pull, marcos dentro del marco (DIRECTOR.md §8).
- **Un plano firma** memorable (plano secuencia, revelación de escala, transición hecha con el propio medio) (DIRECTOR.md §8).
- **Transiciones dentro del medio** con una gramática coherente; evitar fundidos y cortes por defecto (DIRECTOR.md §8).
- En momentos clave el sujeto ocupa **≥ 1/3 de la altura** del cuadro, silueta legible (DIRECTOR.md §8).
- Todo efecto que sigue a un sujeto (iris, zoom, foco) pasa por **una única función mundo→pantalla**; nunca coordenadas de pantalla a mano (TECHNIQUE.md §2, DIRECTOR.md §10).
- Animación "a doses" (12 fps) solo si el estilo lo pide, pero cámara y luz siempre suaves a cada frame: una cámara escalonada se lee como lag (TECHNIQUE.md §2).
- Determinismo: nada de `Math.random()` sin semilla ni estado entre frames (TECHNIQUE.md §2) — coincide con Remotion (`random(seed)`).

### 1.8 Actuación (personajes 2D)
- Anticipación, acción, follow-through; los personajes cambian de emoción, no solo se deslizan (DIRECTOR.md §9).
- Mezclar poses con keyframes y easing; **nunca cambiar de pose dentro de un `if`** (salvo pop cómico deliberado) (DIRECTOR.md §9).
- Objetos sostenidos **entre las palmas**; un objeto que rueda gira distancia ÷ radio (DIRECTOR.md §9).
- Revisar cejas a tamaño final: "preocupado" y "enfadado" están a un giro de distancia (DIRECTOR.md §9).
- Hombro: abducción y luego flexión; no contornear el brazo sobre el torso (costura de marioneta) (TECHNIQUE.md §10).

### 1.9 Fallos más frecuentes (checklist negativo, DIRECTOR.md §10)
Sujeto pequeño o pegado al borde; demasiado oscuro o color sobre color (rojo sobre rojo); subtítulos tapando al
sujeto; gag/hecho demasiado rápido; frames en blanco en transiciones; efecto que no sigue al sujeto tras mover cámara.

### 1.10 Autocomprobación antes de entregar (DIRECTOR.md §11, TECHNIQUE.md §8)
1. Hojas de contacto: un frame cada **1–2 s**, al menos **dos pasadas** completas (TECHNIQUE.md §8.1).
2. Tiras a **0,2 s** de cada acción clave, ampliadas (TECHNIQUE.md §8.2, DIRECTOR.md §9).
3. Sobre el archivo final: `ebur128` (≈ −14 LUFS), `blackdetect`, Whisper de nuevo sobre la mezcla (TECHNIQUE.md §8.3).
4. Un visionado completo a velocidad real con sonido (TECHNIQUE.md §8.4).
5. Cada fila de la tabla de sonido está realmente en la mezcla; sin frames negros ni NaN; subtítulos sincronizados y sin tapar acción clave (DIRECTOR.md §11).
6. **Una sola ronda de correcciones**; lo grande que quede, se reporta en una línea (DIRECTOR.md §11).
7. "No repetir la demo": comparar estructura, apertura, plano firma, recorrido de cámara, forma de la música y final con el episodio anterior; **al menos 4 de 6 deben diferir** (DIRECTOR.md §11). Útil contra la monotonía del canal.
8. Comprobar textos con un registro de textos visibles por tiempo (`window.TEXTS`) y un checker de legibilidad (TECHNIQUE.md §2, `readcheck`). Equivalente nuestro: exportar textos por escena desde el manifest.
9. Hechos: `FACTS.md` con cada afirmación, URL fuente y cita literal (TECHNIQUE.md §11) — encaja con claim_id + fuente.

## 2. Recetas de estilo aplicables

### 2.1 Archive Light Table (documentos reales bajo lupa) — el más cercano a nuestros paneles de evidencia
- **Idea**: objetos de archivo reales sobre mesa de luz fría; una lupa aterriza y dentro el objeto "cobra vida" (línea que se ilumina, número que se levanta). Moderno y sobrio, **sin filtro vintage** (archive-lighttable intro, §1).
- **Paleta** (demo): mesa `#F7F9FB`, tinta `#15171A`, señal `#FF5A1F`, placas `rgba(14,15,17,0.74)`. **Un solo color de señal** para marcas, lecturas y veredicto; nunca relleno ni decoración; no regradear el archivo (§3).
- **Textura**: viñeta ligera y grano fino móvil; sin daño de película, sin sepia, sin halftone (§2 Post, §9 "Vintage creep").
- **Tipografía**: mono para IDs/fechas/lecturas (IBM Plex Mono 17–34 px; lecturas 74–120 px), sans para etiquetas (Inter 21–36 px), serif solo títulos (60–76 px). Etiqueta = punto ancla + anillo + leader vertical + texto; lectura en placa oscura con etiqueta arriba y fuente (nº de catálogo / redacción original) abajo (§4).
- **Cámara**: glide por la mesa → frena → aterriza la lupa (ease-out **≈ 0,4 s**, escala ≈ 1,35× con sombra) → push; líneas dibujadas en **0,3–0,6 s**; texto entra barrido desde el lado del leader; números cuentan y aterrizan con la voz; curvas monótonas sin overshoot (§5, §6). Transiciones solo con lupa y glide, sin fundidos a negro (§6).
- **Movimientos nativos útiles**: "la línea se ilumina" (resto atenuado, subrayado, palabra a tarjeta), "dos registros lado a lado" (dos tarjetas con recorte de su fuente, sostenidas hasta leerse, una se tacha), "la mesa se vuelve índice" para el cierre (§8).
- **Por qué no parece IA**: los objetos son escaneos reales con su daño real; cifras del registro; cita literal mejor que paráfrasis (§1, §4).
- **Remotion**: cámara 2D = `{cx, cy, zoom, roll}` interpolado con `interpolate(..., {easing: Easing.bezier(...)})`, todo en un contenedor con `transform`; lupa = `<div>` circular con `overflow:hidden` que contiene el mismo documento escalado 2,5× (distorsión de barril opcional con SVG `feDisplacementMap`); "línea iluminada" = máscara/rect SVG con `opacity` del resto a 0,4 y `strokeDashoffset` para el subrayado; aterrizaje = `spring({damping:200})` (sin rebote). Grano en post con ffmpeg, no en la página.
- **Sonido**: zumbido de balasto 100 Hz, clack de lupa sobre vidrio, barridos de papel, ticks en contadores, trazo de pluma para el veredicto; piano de fieltro, pocas cuerdas, vidrio/metal frotado; voz calmada, música ~10 dB debajo (§7).
- **Trampas**: no sobreampliar escaneos débiles (≤ ~1,5 px de pantalla por px de escaneo); no barrer mesa vacía; etiquetas que se van de cuadro antes de leerse → fijar cámara o caption (§9). Subtítulos fuera de la franja inferior (§6).

### 2.2 1920s Silent Film (episodios de los años 20, misterios de época)
- **Color**: monocromo plata; sepia entre **~0,1 y ~0,36**, negro de copia ~0,055, blanco ~0,93, curva S; más frío y dañado cuando todo va mal, más cálido y limpio en lo tierno; o tintado por sección (ámbar día, azul noche); **un solo color** como máximo para lo que importa (silent-film §2, §3).
- **Textura**: halación en altas luces, flicker, gate weave con saltos ocasionales, rayas verticales rotas, quemado marrón en bordes, viñeta, grano de dos octavas, polvo y pelo en la ventanilla (§2).
- **Muestreo "a manivela"**: personajes y cámara a **16 fps** (18+ para acelerar), flicker/grano/rayas cambian cada frame de salida (24 fps): eso hace que parezca proyectado y no solo de bajo framerate (§5).
- **Cámara**: mayoría de planos fijos; iris in/out para atención, push-in lento motivado para revelación, máscara (cerradura, prismáticos) para punto de vista; sin whip pans modernos ni disolvencias dentro de escena (§6).
- **Tipografía**: intertítulos negros con borde deco (regla doble con esquinas escalonadas para narración); Playfair Display SC para títulos, Old Standard TT Italic para narración; **2,5–3,75 s** por tarjeta, 3–5 tarjetas, nunca explican lo que la imagen ya muestra (§4).
- **Remotion**: frame "a 16 fps" con `const f16 = Math.floor(frame * 16 / fps)` para posiciones, mientras el ruido usa `frame`; flicker = `opacity`/`brightness` con `random(\`fl-${frame}\`)`; weave = `translate` de 1–2 px semillado; sepia/contraste con CSS `filter: sepia(.25) contrast(1.15) brightness(...)`; rayas y polvo como SVG generado por semilla; iris = `clip-path: circle(r at x y)` animado con `interpolate` desde la función mundo→pantalla.
- **Trampa**: mucho contenido mata el cine mudo; una cadena legible con pausa en medio (§9). Iris debe seguir al objetivo tras zoom (§9).

### 2.3 Satellite Briefing (mapas, rutas, lugares)
- **Paleta**: suelo `#070B0E → #A1A7A9` (gris de analista, ~3–65 % de valor), marcas `#F2F5F6`, lectura `#FFBE55`, azul de mapa rgb(46,112,206) para la "afirmación" contrastada. **Blanco = medido**; color verdadero solo donde gira la historia; sin rampas de falso color (satellite-briefing §3).
- **Marcas**: hairlines **1,2–2,6 px** con halo oscuro, discontinuas para historia/afirmaciones, brackets, ticks, leaders; las líneas se dibujan, los contornos se imprimen detrás (§2).
- **Movimiento**: la cámara nunca se para; distancia interpolada en **escala logarítmica**; holds con creep 2–5 %; retícula que encaja con overshoot; contador que aterriza con un pequeño pop; cambios de tiempo = barrido tipo pasada de satélite, nunca disolvencia (§5).
- **Tipografía**: lectura en grotesca condensada ligera 96–130 px (Barlow Condensed), mono 20–34 px para instrumentos y fechas, sans 24–42 px etiquetas; nada < 20 px a 1080p; lectura en el tercio derecho con nota de fuente debajo; subtítulo como "tira de transcripción" abajo-izquierda con regla blanca de 2 px (§4).
- **Movimientos nativos**: "range line" (línea con ticks de A a B, contador que aterriza en la cifra, pull back), "dive and climb", "retícula que se convierte en marco" de la tarjeta final (§8).
- **Sonido**: pings FM de lock-on, ticks secos que se subdividen para acelerar, ratchet para la línea de rango, timbal/gran cassa; un timbre "húmedo" (vidrio/agua) solo en el giro (§7).
- **Remotion**: zoom log = `zoom = Math.exp(interpolate(frame,[a,b],[Math.log(z0),Math.log(z1)]))`; mapas como SVG (Natural Earth costas sin fronteras) con `strokeDasharray/strokeDashoffset` para rutas; desaturar con `filter: grayscale(.8) contrast(1.2)` y recuperar color con máscara solo en el sujeto; contador con `Math.round(interpolate(...))` + `spring` para el pop final.
- **Licencias** (§9): no usar Google Earth/Maps, Bing, Esri, Mapbox Satellite, Planet, Maxar ni imágenes IA; sí USGS Landsat, NAIP, NASA Blue Marble/MODIS/VIIRS (dominio público o con crédito) — crédito visible quemado.

### 2.4 Halftone Dossier (expediente impreso) — solo su gramática de expediente, en tono grave
- **Idea**: papel crema, puntos de semitono en pocas tintas planas, titulares pesados con sombra desregistrada, sellos, expediente leído "una prueba a la vez"; **una idea por tarjeta de 2–4 s** (halftone-dossier §1).
- **Paleta**: papel + una tinta oscura (navy/sepia-negro/verde) para contornos y texto + 4–5 tintas planas como máximo; p. ej. *manila / sepia-black / teal / mustard / vermilion*; rojo reservado para sellos y alarmas; sin degradados, el tono viene del tamaño del punto (§3, §9).
- **Textura**: papel con moteado, viñeta y pliegue central multiplicado sobre todo; semitono con paso **20–26 px**, radio = densidad × paso × k (k **0,6–0,72**); dos capas a ángulos distintos en multiply; paso < ~14 px provoca moiré tras codificar (§2, §9).
- **Tipografía**: titular serif black 100–230 px con sombra **+8/+8 px**; mono pesada (JetBrains Mono 800) para nº de caso, fechas; barra de caption en píldora oscura con palabra clave en tinta de realce (§4).
- **Movimiento**: push-in lento **1 → 1,05–1,08** para escrutinio; snap zoom a detalle de semitono; "pan por tablero"; flash ≤ 0,5 de opacidad (100 % parece frame caído); transición de puntos ~**0,44 s** cubriendo la diagonal (§5, §6, §9).
- **Remotion**: semitono como `<pattern>` SVG rotado (`patternTransform="rotate(15)"`) con radio dependiente de una máscara de densidad, o canvas por frame; `mix-blend-mode: multiply` para la sobreimpresión; sombra desregistrada con un segundo texto desplazado 8 px en multiply; redacción = rects negros cuya `scaleX` se anima.
- **Por qué no parece IA**: la textura impresa visible en cada frame (puntos, papel, sellos con borde irregular).

## 3. Qué NO adoptar

- **Personajes cómicos, "boing", mugshot gracioso y sellos tipo GUILTY/CULPABLE** (halftone-dossier §2, §8): choca con el tono grave y con no presentar veredictos no sustentados; usar como mucho sellos documentales neutros y reales.
- **"Redacción" o "documento desclasificado" inventado** (halftone-dossier §8, §11) y cualquier objeto de archivo dibujado o generado: viola "no fake documents". Archive-lighttable exige escaneos reales con licencia (§1); si no hay escaneo, no se simula (coherente con rechazar módulos v2 sin datos).
- **Medición sobre foto marcada como esquema** y "colour returns" si no hay dato real (archive §8, satellite §8): solo con cifra de fuente.
- **Cine mudo sin voz ni foley, mickey-mousing cómico, undercrank de persecución, Tramp/gags** (silent-film §1, §7, §8): nosotros narramos; tomar solo textura, iris, tintado y tarjetas breves.
- **Gate 4:3 con cortinas de teatro** (silent-film §2): desperdicia el 9:16; como mucho un marco redondeado.
- **Pipelines WebGL2 pesados** (redraw DoG, lupa con `textureGrad`, globo ray-sphere, plates georreferenciadas; silent-film §2, archive §2, satellite §2): costosos en CI; aproximar con CSS/SVG.
- **Grano dibujado en la página** (TECHNIQUE.md §2): hace cada frame incompresible; en su lugar grano en ffmpeg y `-tune grain` con CRF más alto si se hornea (TECHNIQUE.md §6).
- **Estilos ✦ con generador de imágenes** (AGENTS.md lista) y edge-tts con red (TECHNIQUE.md §4): servicios externos; nuestra regla es sin servicios de pago.
- **Sus herramientas `core/` (headless Chrome + mux.sh, sampler con descargas automáticas)**: no ejecutar ni copiar; Remotion ya cubre render determinista.
- **Reglas de mapas específicas de China y "LemoLab sign-off"** (DIRECTOR.md §11, §13): no aplican; sí conservar "sin fronteras salvo que la historia trate de ellas, vista regional, zonas disputadas fuera de cuadro" (§13).
- **Storyboard con espera de aprobación por defecto y "una sola pregunta"** (DIRECTOR.md §5, AGENTS.md Workflow): nuestro flujo es automático diario; las aprobaciones viven en `publisher/approvals/`.
- **Paletas exactas y tipografías de las demos como marca propia**: el repo pide no copiar diseños; usarlas solo como punto de partida y definir las de ORYNAX (DIRECTOR.md §12).
- **Imágenes satelitales de Google/Esri/Maxar/Planet o Sentinel EOX ≥ 2018 (NC)** (satellite-briefing §9).
