# Formato de episodio — motor de corte transversal (Mayday Atlas)

Un episodio es un JSON en `episodes/AAAA-MM-DD-slug-NN-en.json`. Al subirlo a `main`, GitHub Actions lo valida,
genera la voz, renderiza y deja el MP4 en la rama `renders` (`cutaway_out/<id>/`).

```bash
python -m cutaway.engine.preview episodes/<id>.json          # 2 fotogramas por escena → out/preview/<id>/sheet.jpg (≈20 s)
python -m cutaway.engine.run episodes/<id>.json --voice kokoro # vídeo completo en local (≈6 s de render por segundo de vídeo)
python -m pytest cutaway/tests -q                             # valida todos los episodios del repo
```


> Campos nuevos del beat (26-12-2026, detalle en `NORMAS.md` §25): `photo`, `music: "stop"`, `hit`, `tag`; en la mascota, `mark: false`; en la escena, `pause_before`. Para ver el ritmo antes del render: `scripts/dev/animatica.py`.
>
> **Cámara puesta a mano** (26-12-2026, `NORMAS.md` §31): `"insert": "plano"` + `"nudge": false` con un sitio que lleva la pieza `plano`; `marks` (palabras en las que pasa algo dentro del plano, «m0», «m1+0.2» en el sitio) y, en el episodio, `end_hold` (segundos que se queda la última imagen).

## Reglas editoriales (las comprueba el validador)
- Inglés de EE. UU. 60–190 palabras en total (objetivo: 110–150 → 45–65 s). Escena: 3–40 palabras. Gancho (escena 1): ≤ 22 palabras.
- Cada escena que afirma un hecho lleva `claim_ids`; cada claim, `source_ids` de `sources` (https). Solo `"framing": true` puede ir sin claims
  (cierres tipo «Follow for part two»). Nada de citas, cifras ni transcripciones inventadas.
- Los números se escriben como se leen («twenty five», «2018» vale). Sin guiones sueltos «—» ni símbolos como palabra.
- Series: `part`/`parts`. La última escena de una parte termina en gancho hacia la siguiente.

## Estructura
```json
{
  "episode_id": "2026-11-25-tham-luang-cave-01-en", "title": "The Tham Luang Cave", "part": 1, "parts": 3,
  "pillar": "air|sea|land|survival|coldwar", "music": "dread|mystery|pursuit|tension_v2|cold_case|conspiracy",
  "captions": true, "title_card": true,
  "characters": [{"id": "boys", "label": "Wild Boars", "color": "#2f6bff", "style": "solid|neon"}],
  "sources": [{"id": "wiki", "title": "...", "url": "https://..."}],
  "claims": [{"id": "c1", "text": "...", "source_ids": ["wiki"]}],
  "scenes": [{"id": "s1", "narration": "...", "claim_ids": ["c1"], "visual": {...}}],
  "metadata": {"youtube_title": "...", "hashtags": ["#..."]}
}
```
`style`: **stick (por defecto desde el 25-11-2026, decisión de Luis: monigote simple del color del personaje)**, cartoon (cara, ropa, pantalón, zapatos: parecen todos la misma persona; no usar), neon, mannequin, bean, solid.
**Tamaño (Luis, 25-11-2026): personajes pequeños.** Junto a barcos, aviones o edificios, `scale` 0,25–0,5; una persona nunca ocupa más de una cuarta parte del alto de la pantalla con el zoom de la escena.
Distingue grupos con colores distintos (p. ej. dos `crowd` de pasajeros en blanco y azul claro), no con caras.
`skin`: light, medium, tan, dark (solo si el rasgo está documentado); `pants`: color del pantalón. Con `gear: mask` el personaje va en neopreno.
`age`: child (0,68), teen (0,82), adult (1) — tamaño del personaje; los túneles se ensanchan solos para que quepa de pie
quien camina por ellos (o arrastrándose, si gatea). `gear` (accesorio en la cabeza): none, helmet, hardhat, cap, hair, long_hair, mask, hood — distingue grupos de un vistazo
(p. ej. buzos `mask`, rescate `hardhat`, niños `hair`). En mapas, `zoom_in: false` desactiva el acercamiento inicial.
Colores de personajes recomendados: azul `#2f6bff` (protagonistas), amarillo `#ffcc1a` (líder), naranja `#ff7a1a` (rescate),
blanco neón `#e8f4ff` con `"style": "neon"` (buzos, figuras en la oscuridad), rojo `#ff3b30` (peligro).

## Coordenadas
Todo punto es `[x, y]` normalizado al **mundo** de la escena: x 0→1 de izquierda a derecha, y 0→1 de arriba abajo.
El mundo mide 1080 px de ancho y `aspect`×1080 de alto (por defecto 1,78 = una pantalla vertical). Un adulto mide ~0,1 de alto.
La cámara (`camera.from/to`: x, y, zoom 0,5–4) encuadra una parte del mundo; con zoom 2 se ve la mitad del ancho. No dejes
personajes a menos de 0,5/zoom del borde: la cámara no sale del mundo.

## visual.kind = "world" (corte transversal)
| campo | qué es |
|---|---|
| `sky` | day, dusk, night, storm, overcast, none (none = todo subterráneo) |
| `ground` | `{y, material, profile?}` superficie; con `profile` (puntos) se hace una ladera/colina. Todo lo de debajo es ese material |
| `tunnels` | `[{points, width (px, 90–420), material?}]` galerías talladas en el terreno (cuevas, minas, conductos) |
| `water` | `{y o [desde, hasta], inTunnelsOnly?, x?: [x0, x1], color?}` mar/lago (todo el ancho) o agua dentro de túneles; `x` limita a un sifón |
| `seabed` | `{y, material?}` fondo marino |
| `mountain` | `{points, snowline}` montaña con nieve por encima de `snowline` |
| `building` | `{x, y(base), w, floors 1–14, tilt?, damage?: [plantas en llamas], collapse?: [s0, s1]}` |
| `shapes` | polígonos libres `{material o #color, points}` (bocas de cueva, rocas, icebergs, escombros) |
| `supports` | `true` = entibado de madera en los túneles (minas) |
| `actors` | personajes (abajo) |
| `vehicles` | `{type, x, y (número o [desde, hasta]), tilt, scale, facing, smoke, fire, lights}` |
| `props` | `{type, at, scale, rotate, color, to (cuerda/tubo/viga), fall: [y0, y1]}` |
| `fx` | `{type, at?, intensity?, start?, end?}` |
| `callouts` | `{text ≤22, at, side up/down/left/right, color, start, end?, target?, offset?}` etiqueta compacta pegada a lo señalado, con un pico hacia ello (`side` = lado donde queda la etiqueta). **Sin líneas largas** (Luis, 26-11-2026). Dos etiquetas en el mismo sitio: la primera lleva `end`. **Si lo señalado se mueve o desaparece, usa `target`** (`"vehicle:N"`, `"actor:N"`, `"prop:N"`, `"fx:N"`, índice en su lista): la flecha lo sigue y se va con él (con `fx`, en su `end`; con un actor, cuando deja de verse). `offset` desplaza el ancla. `end` lo desvanece en ese segundo. Nunca dejes una flecha apuntando al vacío (Luis, 25-11-2026). |
| `hud` | `[{label, from, to, unit, decimals, pos tl/tr/bl/br}]` contador (profundidad, altitud, días…) |
| `camera` | `{from, to, follow?: id_personaje, ease}` |

**Personajes** (`actors`): `character`, `pose`, y una de estas posiciones:
- `on_tunnel: n` + `progress: [a, b]` → recorre el suelo del túnel n (0–1 de su longitud) durante la escena.
- `on_tunnel: n` + `at: [x, 0]` → quieto sobre el suelo del túnel en esa x.
- `path: [[x,y], …]` (+ `progress`) → recorrido libre; en exteriores sin túneles se pega solo al suelo/ladera.
- `at: [x, y]` → punto fijo; en exteriores se apoya solo en el suelo (`snap: false` para flotar donde digas).
- `in: n` (+ `seat`: desplazamiento respecto al centro, fracción del ancho) → va DENTRO del vehículo n (`lifeboat`, `boat`, `raft`): se mueve y cabecea con él y la borda le tapa la mitad de abajo. Úsalo siempre para gente en botes y balsas (con `pose: sit`); con `crowd` se reparten a lo largo del bote.
Extras: `facing` left/right/auto, `scale`, `label` (true o texto), `lamp` (linterna), `tank`, `bubbles`, `appear` (segundo de entrada).
Las poses en horizontal (crawl, swim, dive, struggle, lie) se inclinan con la pendiente del recorrido.

Poses: stand, walk, run, crawl, struggle, swim, dive, climb, sit, kneel, lie, float, fall, wave, point, carry, huddle, hang.
Vehículos: airliner, small_plane, jet, helicopter, ship, liner, boat, lifeboat, submarine, train, car, truck, rocket.
Objetos: rope, lamp, tank, crate, life_ring, flag, boulder, debris, tree, pine, beam, pipe, door, ladder, tent, rubble, barrel, pole, sign.
Efectos: rain, snow, dust, smoke, fire, bubbles, sparks, flash, shake, fog, lightning, spotlight, darkness, waves, explosion.
Materiales: rock, rock_tan, earth, sand, snow, ice, concrete, metal, wood, grass, seabed (o un color `#rrggbb`).

## visual.kind = "map"
`{bbox: [lon0, lat0, lon1, lat1] | center+zoom, highlight: ["Thailand"], points: [{lon, lat, label, pulse, color}],
route: {coords: [[lon, lat], …], vehicle?, dashed?}, title?}` — países con su nombre en inglés de Natural Earth.

## visual.kind = "card"
`style`: `stat` (value numérico que cuenta desde `from`, `unit`, `title`), `timeline`/`list` (≤5 items `{label ≤30, value}`),
`text` (frase grande en `value`), `compare` (2 items con `value`). `background`: material o color.

## Catálogo ampliado (25-11-2026)
Todo está en `cutaway/spec.json` (el validador rechaza cualquier nombre que no exista). Hoja visual: `cutaway/CATALOG.jpg`.

**Cielos nuevos:** `space` (negro con estrellas, sin nubes: Apolo 13, satélites), `dawn` (amanecer), `inferno` (cielo rojo de incendio o tras explosión).

**Materiales nuevos** (suelo, túneles, montaña, escombros de `debris`): `mud`, `coal` (minas), `asphalt` (carreteras, pistas), `brick` (casas, colegios),
`gravel`, `ash` (tras incendio o erupción), `jungle` (suelo de selva), `clay`.

**Vehículos nuevos** (mismos campos que el resto: x, y, scale, tilt, facing, fire, smoke, lights):
- Guerra en el mar (10-12-2026): `warship` (crucero de la 2.ª Guerra Mundial: torretas, puente, dos chimeneas; admite `flood`). Objetos `shark` (de perfil, cola que bate; muévelo con `anim.dx`) y `torpedo` (con estela de burbujas). En el mar todo es azul: para que cambie la composición, alterna con `keys` encuadres de cielo/superficie y bajo el agua.
- Aire: `jumbo` (747, joroba y 4 motores), `trijet` (DC-10 / TriStar), `tanker_plane` (KC-135 con pértiga), `bomber` (B-52).
- Mar: `steamer` (vapor de 1900–1930 con una chimenea del color `color` y dos mástiles: Californian, Carpathia; `ship` y `cargo_ship` llevan contenedores, solo para barcos modernos), `cargo_ship` (contenedores, El Faro), `ferry` (ro-ro; `open: 0–1` abre la visera de proa: Estonia, Herald), `cruise` (Costa Concordia), `tanker` (petrolero), `sailing_ship` (Endurance), `raft` (balsa), `oil_rig` (Deepwater Horizon; y = línea de flotación).
- Tierra: `freight_train` (cisternas negras, Lac-Mégantic), `high_speed_train` (ICE), `bus` (autobús escolar), `drill_rig` (perforadora de rescate).
- Espacio y Guerra Fría: `spacecraft` (Apolo con módulo lunar), `satellite`, `capsule` (Fénix, vertical), `missile` (horizontal; `tilt: -90` lo pone vertical en un silo).

**Estructuras y objetos nuevos** (`props`; (0,0) = apoyo inferior):
- Tramos de `at` a `to`: `bridge_truss` (puente de celosía: Silver Bridge, I-35W), `bridge_suspension`, `runway` (pista con luces), `walkway` (pasarela colgada: Hyatt), `cable`, `chain`, `hose`.
- Estructuras: `dam` (presa: Vajont), `reactor` (vasija con barras y brillo: Chernóbil, SL-1, K-19), `cooling_tower`, `control_tower`, `radar` (antena que gira),
  `silo` (hacia abajo desde el suelo: Titan II), `headframe` (castillete de mina), `house`, `school` (Aberfan), `factory`, `refinery_tower` (Texas City), `storage_tank`,
  `lighthouse`, `crane`, `iceberg` (con la parte sumergida: Titanic), `ice_floe`, `drill_pipe` (sonda hacia abajo; `to` marca la profundidad).
- Objetos: `bomb` (cae de punta: Goldsboro, Palomares, Thule), `parachute`, `console` (pantalla de radar; `label` parpadea, p. ej. "LAUNCH": Petrov), `stretcher`, `seat` (asiento de avión: Koepcke),
  `wheel`, `suitcase`, `campfire`, `cactus`, `palm`, `jungle_tree`, `fence`, `sandbags`, `buoy`, `anchor`, `life_jacket`, `radio`, `oxygen_mask` (mascarillas que caen),
  `hazard_sign` (trébol radiactivo), `gas_cylinder`, `cart` (vagoneta de mina), `dune`, `rock_pillar`.

**Añadidos el 3-12-2026 (Apolo 13):** vehículo `apollo` (la nave en corte: módulo de servicio con la bahía 4 y los tanques de O2 —`open: 0–1`
hace saltar el panel y reventar el tanque 2—, módulo de mando Odyssey con la cabina por dentro, túnel y módulo lunar Aquarius con su cabina; los
astronautas se ponen encima con `snap: false` y `pose: "float"`); objetos `moon`, `earth` (círculos de 400 px a escala 1, (0,0) = abajo) y `co2_box`
(«el buzón»: filtro cuadrado encajado con bolsas, cartón y cinta americana, con su manguera).

**Añadidos el 3-12-2026 (Koepcke):** vehículos `electra` (Lockheed L-188 Electra, turbohélice de 4 motores con hélices girando: LANSA 508) y
`canoe` (piragua de tronco; admite gente dentro con `in`); objetos `seat_row` (fila de 3 asientos de avión con una chica atada en el centro que
agita los brazos; `label: "empty"` sin ella; con `anim` cae girando), `candy_bag` (bolsa de caramelos), `jerrycan` (bidón de gasolina), `hut`
(cabaña de madera sobre pilotes con techo de paja: campamento de leñadores, estación en la selva).

**Sustancias y efectos nuevos** (`fx`; `at`, `radius`, `intensity`, `start`, `end`; algunos usan `color`, `dir` en grados (0 = derecha, 90 = abajo) o `to`):
- En el mundo: `oil_slick` (mancha de petróleo que se extiende; `at` en la superficie del agua), `gas_cloud` (nube tóxica que crece y deriva; `color`, p. ej. cloro amarillo-verde por defecto),
  `steam` (columna de vapor), `radiation` (brillo verde pulsante con partículas), `embers` (brasas que suben), `splash` (impacto en el agua), `leak` (chorro de gas o líquido; `dir`, `color`),
  `sonar` (anillos), `tsunami` (frente de ola entre `start` y `end`, después deja la zona cubierta; `dir: 180` viene de la derecha; `radius` = altura; con `color` propio —melaza, barro— la espuma es del mismo tono), `contrail` (estela), `crack` (grietas que se abren: presa, hielo, casco, parabrisas),
  `decompression` (objetos absorbidos hacia un boquete: Aloha 243, BA 5390), `mudflow` (lengua de barro pegada al terreno de `at` a `to`), `glow` (resplandor de color).
- En pantalla: `sandstorm`, `blizzard`, `ash` (ceniza cayendo), `alarm` (pantalla con destellos rojos), `heat` (calor del desierto), `underwater` (tono y rayos bajo el agua).
- Todos suenan solos: vapor y fugas → siseo, radiación → contador Geiger, alarma → pitidos, sonar → pings, tsunami y descompresión → rugido, grietas → crujidos, barro → retumbo,
  tormentas de arena y nieve → viento fuerte, salpicaduras → chapuzón.

**Poses nuevas:** `pilot` (sentado a los mandos), `pull` (tirar de una cuerda o de alguien), `push`, `dig` (cavar), `cover` (agachado protegiéndose la cabeza),
`jump`, `cheer` (brazos arriba: rescate), `look` (mano en la frente oteando), `tread` (mantenerse a flote en vertical).

**Equipo nuevo (gear):** `astronaut` (casco de burbuja; color del personaje blanco), `gas_mask` (Chernóbil, rescates con gas), `headset` (pilotos y controladores), `sailor`, `beanie`, `military`.

## Reglas de ritmo y guion (24-11-2026, del estudio de 19 Shorts virales del Ricks Clips Style Kit, MIT)
**El vídeo nunca se para** (lo hace el motor solo):
- Director de cámara automático en cada escena del mundo: composición nueva cada ~2 s sin cortar (entrada rápida 0,45 s + deriva y empuje lento),
  inclinación suave y cámara en mano; se acerca por turnos a personas, vehículos, efectos y rótulos. Tu `camera` es la base; `camera.auto: false` lo apaga,
  `camera.shot` cambia la duración del plano, `camera.keys` lo sustituye por tus movimientos.
- Mapas y tarjetas también derivan, empujan y cambian de composición cada ~2 s; el mapa tiene oleaje animado y las tarjetas motas de polvo.
- Vida automática (`visual.life: false` la quita): pájaros (solo cerca del suelo o del mar), motas flotando y un primer plano desenfocado con paralaje
  (nubes que cruzan delante del avión, cresta de ola, matas en el suelo, bordes de roca en cuevas). Nunca tapa los subtítulos.
- Voz: ritmo de ~3,0 palabras/s (punto medio elegido por Luis; los Shorts de referencia van a 3,6). Se acortan las pausas de más de 0,4 s sin cortar palabras y el tempo se ajusta entre ×0,9 y ×1,25 sin cambiar el tono para quedar cerca de 3,0. Voz comprimida.
- Subtítulos de 1–2 palabras, grandes, centrados en y≈1240.
- Mezcla: voz −16 LUFS, música −36 (20 dB por debajo), efectos −28; master −14 LUFS / −2 dBTP. Whoosh suave en uno de cada dos cambios de plano y campanilla en cada rótulo.
- **Control de movimiento** (`python -m cutaway.engine.preview episodes/<id>.json --motion`, ~2 min en local; el render de Actions lo repite y lo guarda en manifest.qa.motion):
  objetivos de los Shorts virales: movimiento ≥ 95% de fotogramas, muertos ≤ 4,5%, tramo quieto ≤ 0,7 s, cortes secos ≤ 2. "Pantalla en movimiento ≥ 30%" y
  "composición cada ≤ 2,2 s" están medidos en 3D y en 2D no se alcanzan del todo: úsalos como guía, no como bloqueo.

**Guion (lo que decide las visitas es la idea y el título, no la animación):**
- 130–180 palabras (45–60 s a 3,0 palabras/s). Frases cortas, presente, "you" cuando encaje, cifras concretas con fuente. Sin pausas dramáticas largas.
- Siempre una HISTORIA con personas, un detalle inesperado y un giro; nunca una explicación de clase ("How X works" fracasa).
- Gancho triple en la escena 1 (≤ 22 palabras): contexto inmediato + algo que intriga + giro que tira en otra dirección
  ("At 24,000 feet, the roof of this plane rips off. And a passenger saw the crack before takeoff.").
  El fotograma 0 muestra el gancho ya ocurriendo y antes de 2,5 s hay un segundo golpe visual (impacto, revelación).
- Esqueleto: gancho → contexto en una frase → escalada con marcas de tiempo → "So how…?" (la pregunta del espectador) → causa real con una imagen física → cierre.
- Cada frase se puede actuar: un verbo que un personaje hace o algo que la cámara enseña. Cada sustantivo importante tiene su imagen.
- 3–6 rótulos dentro de la escena (`callouts`, `label`, carteles) con un dato.
- El final es lo más espectacular o la imagen que cierra el gancho; nada de outro largo.
- Título de YouTube (datos 3-12-2026): nombrar el **suceso físico enorme y a las personas** («A Passenger Saw the Crack Before This Plane Lost Its Roof»,
  «For 17 Days, the World Thought These 33 Men Were Dead»). Nada de títulos sobre la causa técnica pequeña («One Half-Inch Plate», «Tiny Crack») ni vagos («One Idea Nobody Had Tried»).
- Título con patrón de misterio: "The [objeto/persona] That [hizo algo imposible]", "Why [algo obvio] Didn't [funcionar]", "A [persona] Saw [X] Before [catástrofe]".
- Tono: respeto por las víctimas (nada de chistes sobre muertes; una víctima con nombre se muestra con un rótulo, nunca su muerte de forma gráfica).
- Transiciones: como mucho 2 `cut`/`flash` por vídeo; el resto `fade`, `whip`, `zoom` o `slide`.

## Animaciones (25-11-2026)
**Vehículos** (además de `x`, `y`, `tilt` con [desde, hasta]):
- `when: [s, e]` hace la animación solo entre esos segundos; `ease`: linear, inOut, out, in (caída libre: `in`).
- `path: [[x,y], …]` recorrido curvo y el morro sigue la trayectoria (`orient: false` lo desactiva): planeo (Gimli, Air Transat), barrena (AF447), vuelta para amerizar (Hudson).
- `trail: true` estela blanca que sigue la trayectoria real (`"smoke"` = humo negro de un motor en llamas).
- `wobble: 0–3` turbulencia o mar gruesa · `bob: true` cabeceo suave en el agua · `appear: s`.
- `break: {at, start, angle, drift, drop, duration}` se parte en dos por `at` (−0,5…0,5 del largo): Titanic, Andes 571, I-35W. Con `sink: true` y agua, cada mitad se hunde bajo la superficie.
- `hole: {x, y, r, start, roof}` boquete dentado que se abre (con `roof: true` se arranca el techo entero en ese tramo, de arriba a un borde dentado en `y`: Aloha 243; `r` = medio ancho): Aloha 243, Qantas 32, casco del Kursk. Combínalo con `fx: decompression`.
- `open: 0–1` visera de proa del `ferry` (Estonia, Herald).
- `flood: {from, to, start, end, level: [de, a], bulkheads}` inundación en corte: el casco se abre entre `from` y `to` (−0,5…0,5 del largo, proa = +0,5) y se ve el agua subir DENTRO, recortada por la forma del casco y con mamparos; se inclina con el barco (`tilt`). Úsalo con el mar normal (`water.y`), no con `water.box` (que dibuja un rectángulo encima del casco y parece un segundo mar). Titanic, Estonia, Costa Concordia.
- Cámara que sigue a un vehículo: `camera.follow: "vehicle:0"`.

**Objetos** (`props`): `anim: {start, end, dx, dy, rotate, scale, opacity, ease}` (dx, dy en fracción del mundo) para volcar, hundir, desplazar o desvanecer
(puente que cae: `dy: 0.2, rotate: 9, ease: "in"`); `swing: grados` (péndulo: pasarelas, lámparas, cuerdas); `appear: s`.
`under: true` dibuja el objeto detrás del agua: un tramo de puente o unos restos que caen al río quedan sumergidos (se ven a través del agua) en vez de flotar encima (Luis, 27-11-2026). Los vehículos ya se dibujan detrás del agua: para hundirlos, su `y` final debe quedar por debajo de `water.y`.

**Personas:** `crowd: n` (≤ 40) repite al actor con `spread` (0,045 del ancho por defecto) y fase y tamaño algo distintos: los 13 de Tham Luang, los 33 mineros, pasajeros evacuando, tripulación. `stagger: s` hace que aparezcan uno tras otro.

**Cámara:** `keys: [{t, x, y, zoom}, …]` varios movimientos encadenados (t en segundos) · `roll: grados o [desde, hasta]` cámara inclinada (escora, vuelco) · `spin: grados/s` giro continuo (barrena, caída).

**Agua por compartimentos:** `water.box: [x0, y0, x1, y1]` el agua solo existe dentro de ese rectángulo (cubierta de coches, bodega, mamparo del Titanic, pozo de mina); con `y: [desde, hasta]` sube dentro.

**Marcadores en pantalla (`hud`):** `format: "clock"` muestra m:ss (los 208 s del Hudson, 35 min del Estonia); `when: [s, e]` cuándo corre; `alert: true` parpadea en rojo. Solo cifras con fuente.

**Efectos de pantalla nuevos:** `pulse` (viñeta que late; suena un latido), `flicker` (luces que fallan; zumbido eléctrico), `blackout` (fundido a negro de `start` a `end`).

**Transiciones** (`visual.transition`, cualquier tipo de escena): `fade` (por defecto), `cut`, `whip` (barrido lateral con desenfoque), `zoom`, `flash` (destello blanco + golpe), `slide`. Cada una con su sonido.

## Sonidos explícitos (`visual.sounds`)
Para lo que suena pero no se ve: `{"type": "stall_warning", "start": 1.2, "end": 4, "gain": 1, "pan": 0}` (end, gain y pan opcionales). Todos sintetizados: nunca voces ni audio real de cabina o torre.
Tipos: `alarm_bell`, `beeps`, `bell`, `breathing`, `bubbles`, `cave`, `clock_tick`, `cockpit_alarm`, `crack`, `drill`, `engine_out`, `engine_start`, `explosion`, `fire`, `flyby`, `footsteps`, `geiger`, `glass_break`, `heartbeat`, `helicopter`, `hiss`, `hit`, `ice_groan`, `impact`, `jet_engine`, `klaxon`, `master_caution`, `metal_creak`, `metal_tear`, `pin`, `radio_static`, `rain`, `roar`, `rubble`, `rumble`, `running`, `rushing_water`, `sea`, `ship_engine`, `ship_horn`, `siren`, `sonar`, `splash`, `sputter`, `stall_warning`, `thunder`, `train`, `train_horn`, `underwater`, `whoosh`, `wind`.
- Cabina: `stall_warning` (vibrador de palanca), `master_caution`, `cockpit_alarm`, `engine_out` (motor que se apaga), `engine_start`, `sputter` (motor de pistón que falla), `jet_engine`, `flyby`.
- Barcos y emergencias: `ship_horn`, `train_horn`, `bell`, `klaxon` (alarma de inmersión/evacuación), `siren`, `alarm_bell`, `radio_static`, `sonar`, `beeps`.
- Tensión: `heartbeat`, `clock_tick`, `breathing` (regulador de buzo o astronauta).
- Materiales: `metal_creak`, `metal_tear`, `glass_break`, `ice_groan`, `rushing_water`, `impact`, `crack`, `rubble`.
- Ambientes: `rain`, `wind`, `sea`, `fire`, `underwater`, `cave`, `bubbles`, `hiss`, `geiger`, `rumble`, `drill`, `helicopter`, `ship_engine`, `train`, `footsteps`, `running`.

**Sonidos automáticos por animación:** al partirse un vehículo (desgarro de metal + crujidos), boquete (desgarro + rugido), barco que escora o se hunde (crujidos del casco),
compartimento que se inunda (agua entrando), avión que cruza o sigue un `path` (pasada), consola de radar (pitidos), reloj en pantalla (tictac), `pulse` (latido),
`flicker` (zumbido), personas andando o corriendo con `path` (pasos; en nieve crujen, en metal resuenan) y cada transición.

## Física real: `fx: debris`
Rocas, escombros o restos simulados con Matter.js: caen con gravedad, rebotan, ruedan por la ladera y se amontonan
sobre el terreno, el fondo marino o el suelo de los túneles. Es determinista (siempre sale igual).
```json
{"type": "debris", "at": [0.85, 0.2], "start": 0.3, "count": 22, "radius": 0.1, "size": 1, "material": "rock"}
{"type": "debris", "at": [0.5, 0.62], "start": 0.25, "count": 24, "burst": true, "size": 0.7, "material": "metal"}
```
- `at` punto de aparición · `radius` dispersión (fracción del ancho) · `count` ≤ 40 · `size` escala de los trozos.
- `burst: true` los lanza hacia fuera (combínalo con `explosion` en el mismo punto). Sin `burst` se sueltan (desprendimiento, derrumbe en mina).
- Recetas: desprendimiento en ladera (`at` encima de la cumbre), hundimiento de galería (`at` en el techo del túnel + `shake` + `dust`), explosión con restos.
- Suena solo: golpes de rocas cayendo sincronizados con `start`.

## Sonido (automático)
En el humor (`"music": "comedy"`, `"tune": "patitas"`…) la música cambia con la escena, los gags llevan golpes de orquesta y cada sitio su ambiente, solos (NORMAS §21). A mano: `"tune": "duelo"` en el `visual` de una
escena, `"sting": "tada|fail|dun|arpa|amor|redoble|idea|intriga|sube|baja|ups|boton"` (o `false`) en un beat, `"ambience": false` en un beat o en el episodio, `"score": false` = una sola pieza.

El motor genera solo la pista de efectos (`cutaway/engine/sfx.py`) a partir de lo que se ve:
- `fx: rain` → lluvia · cielo `storm`, `snow` o `mountain` → viento · `fx: lightning` → truenos en el mismo instante de cada destello.
- buceadores (`dive`/`swim`) en agua → ambiente subacuático + burbujas · túneles sin buceo → cueva con goteo y eco · agua del sifón → chapoteo suave · mar abierto → oleaje (`waves` lo sube).
- `fx: fire` o vehículo con `fire` → fuego · vehículos → su motor (avión, helicóptero, barco, tren, coche, cohete).
- `explosion` → explosión · `shake` y edificios que se derrumban → retumbo · `flash` y tarjetas → golpe · mapa → zoom con "whoosh" y un golpe por cada pin al caer · cada corte → whoosh suave.
- Para desactivarlo en un episodio: `"sfx": false`.

## Recetas
- **Cueva / mina**: `sky` day/storm/none, `ground` con `profile` (montaña), un túnel largo con subidas y bajadas; agua con `x` en los sifones;
  `darkness` + `lamp` dentro; `supports` en minas. Personajes con `on_tunnel`.
- **Naufragio**: `water.y` ~0,5, `seabed`, `liner`/`ship` con `tilt` [5, 20] y `y` que baja; `lifeboat`, nadadores `swim`/`float`, `waves`.
- **Avión**: `sky` dusk/night/storm, `airliner` con x [0,2, 0,8], `smoke`/`fire`, `hud` de altitud; `map` con ruta para el contexto.
- **Montaña**: `mountain` + escaladores con `path` (se pegan a la ladera), `snow` + `fog`, `tent`.
- **Edificio / terremoto**: `ground` concrete, `building` con `damage`/`collapse`, `dust`, `shake`, gente `run`.
- Cierra con `card` `text` o `stat` y gancho a la siguiente parte.

## Mejoras de 25-11-2026 (repositorios externos)
- **Subtítulos con alineación forzada** (técnica de WhisperX, modelo wav2vec2-base-960h, Apache-2.0): como el guion ya se conoce, cada palabra
  se coloca en la voz letra a letra; Whisper queda de respaldo. `manifest.alignment` = `forced` y `alignment_match` ≈ 1,0.
  Prueba sin render: workflow «Prueba de alineación forzada» con un episodio ya renderizado. `CUTAWAY_ALIGN=whisper` vuelve al método antiguo.
- **Desenfoque de movimiento**: los vehículos que se mueven dejan un rastro tenue de sus posiciones de hace 1–3/60 s (`blur: false` lo quita,
  `blur: 2` lo alarga). Las transiciones `whip`, `slide` y `zoom` usan `CameraMotionBlur` de `@remotion/motion-blur` en sus 9 primeros
  fotogramas. `"motion_blur": false` en el episodio lo apaga todo.
- **Animaciones Lottie** (`@remotion/lottie`): `{"type": "lottie", "src": "pulse_ring.json", "at": [x, y], "size": 300, "loop": true, "speed": 1}`
  en `props`. Los JSON van en `cutaway/render/public/lottie/` y solo con licencia comercial (anotar en THIRD_PARTY_NOTICES.md).
  Incluida: `pulse_ring.json` (anillos de aviso que se expanden).
- **Sonidos ZzFX** (MIT): `power_down` (sistemas que se apagan), `warning_blip` (pitido doble), `shock` (descarga eléctrica), `thud` (golpe sordo),
  y `{"type": "zzfx", "params": [...]}` con los números copiados del editor https://killedbyapixel.github.io/ZzFX/.
- **Más vida en pantalla (25-11-2026, tarde)**: el director de cámara alterna general y primer plano centrado en el sujeto cada ~1,8 s
  (entrada 0,32 s) y nunca se congela en el tope de zoom; fondo lejano con paralaje (nubes y dos cordilleras tras el suelo); ondas que
  corren por toda el agua (también en sifones); fondo de las tarjetas que se desliza tras los datos; motas de cueva y rocas de primer plano
  más vivas; personas quietas que respiran, miran alrededor y mueven los brazos (`idle: false` en un actor lo quita; quien yace nunca se mueve).

## Segundo estilo: infografía (`"style": "infographic"`, 25-11-2026)
Pedido por Luis a partir de un Short de referencia (explicativo de mapas y datos): gráficos planos, titular cinético que cambia
cada 2–3 s y paleta fija (marino/pizarra, **amarillo** = clave, **rojo** = peligro, **azul hielo** = frío/agua). Convive con el corte
transversal: **cada caso elige su estilo según la historia** (ver «Qué estilo elegir»). Renderizador: `cutaway/render/src/InfoScene.tsx`.

**Episodio**: `"style": "infographic"` → al menos el 60 % de las escenas `kind: "info"` (se pueden mezclar `map`/`card`/`world`).
Sin tarjeta de título (el primer titular es el gancho; `"title_card": true` la recupera). Sin subtítulos karaoke en escenas info:
el titular ya cuenta la historia. `characters` puede ser `[]`.

**Escena** `visual.kind = "info"`: `{bg?, ground?, tag?, transition?, beats: [...]}` (máx. 8 beats).
- `bg`: `navy` (defecto), `slate` (cielo gris, para vehículos), `night` (estrellas), `dark`, `ice`, `dusk`. `ground: true` = suelo negro de arena.
- Cada **beat**: `{on, tag?, pre?, head, hi?, tone?, hi_tone?, sub?, note?, graphic?, bg?, ground?, flash?, shake?}`.
  - `on`: palabra(s) de la narración de esa escena que lo disparan (en orden; el primer beat empieza a 0). El motor pone `at`.
  - Texto: `pre` (línea pequeña encima) · `head` (grande, color `tone`, blanco por defecto) · `hi` (grande, color `hi_tone`, amarillo
    por defecto) · `sub`/`note` abajo. ≤28 caracteres por campo de titular, ≤32 en `sub`/`note`, `tag` (pastilla amarilla) ≤16.
  - Tonos: `white`, `yellow`, `red`, `ice`, `green`, `grey`.
  - **Ritmo**: como mucho 11 palabras de narración sin cambiar de titular (el validador lo exige).
  - `graphic` persiste hasta que otro beat lo cambia; `null` lo quita; puede ser una lista (capas).
- **Gráficos** (`graphic.type`):
  - `vehicle`: `{vehicle (cualquiera de spec.vehicles), motion: still|fly|land|crash|hover|drift|sink|wreck, x?, y?, scale?, flip?, damaged?}`.
    Silueta plana clara; `land`/`crash` levantan polvo y suenan al tocar suelo; `damaged`/`wreck` echan humo.
  - `map`: `{bbox (obligatorio), points: [{lon, lat, label, tone, side: right|left|up|down, size}], routes: [{coords, tone, dashed,
    draw (false = ya dibujada), seconds, icon: plane|dot|none}], labels: [{lon, lat, text}], highlight: [países], zoom?, focus?}`.
    Solo fronteras de países (no hay estados/provincias): para lugares dentro de un país, usar puntos y etiquetas. Rutas solo si
    están documentadas; si no, puntos.
  - `icons`: `{icon: person|plane|engine|ship|house|drop|square|train|car|can|spoon|glass|cookie, n (1–400), filled, lost, tone, label}` — fracciones
    («7/7 survived», «0/3 systems») y escalas (n grande = cuadrícula, p. ej. 296 personas). `lost` = últimos n en rojo con aspa.
  - `counter`: `{from, to, unit, decimals, tone, seconds}` — cifra que cuenta (velocidades, caudales, metros).
  - `versus`: `{a_label, a, b_label, b, b_tone, reveal}` — creencia/rumor frente a lo que pasó; con `reveal: true` aparece `b`
    y se tacha `a` (dos beats seguidos: primero sin reveal, luego con reveal).
  - `timeline`: `{items: [{date, label, tone}]}` (≤5) — repetir la lista añadiendo un item por beat: los ya vistos no se reaniman.
  - `section`: corte del terreno `{layers: [{material: ice|snow|rock|earth|sand|water|sea|magma|air|mud|coal, label, h}], ridge?,
    marker: {layer, to_layer, label}, pool: {layer, depth 0–1, label}}` — volcán bajo hielo, profundidad de una mina, etc.
  - `chapter`: `{n: "#2", of?: 4, tone}` — separador de capítulo en recopilatorios (número enorme con contorno).
  - `radar`: `{blips: [{x, y (−1…1 desde el centro), dx, dy (desplazamiento), seconds, label, tone}]}` (≤6) — barrido verde y ecos que
    se iluminan al pasar; para choques en niebla o contactos militares. Suena un «ping».
  - `bars`: `{items: [{label, value, text?, tone}], unit}` (2–4) — barras proporcionales a `value` (con fuente): 14 min frente a 2 h 40 min.
  - `clock`: `{minutes (≤60), unit?, start_min?, seconds?, tone}` — la aguja recorre los minutos y el sector se rellena («se hundió en 14 minutos»).
  - `calendar`: `{month, year, day?, tone}` — hoja de calendario que cae y se asienta.
  - `cards`: `{items: [{label, text}] (≤3), pick?, drop?: [índices], question?}` — tarjetas clavadas en un tablero: teorías, sospechas,
    pruebas. `pick` resalta la confirmada; `drop` tacha las descartadas.
  - `vehicle.hole`: `{x (−1…1 a lo largo del casco), y, start, label, inward}` — agujero con chorro de agua (vía de agua, impacto, torpedo).
- Fondo `fog`: gris con bancos de niebla que pasan delante y detrás. Fondo `paper`: blanco limpio (escenas «de pizarra» con un personaje
  y un objeto); en fondos claros (`paper`, `ice`) el titular pasa a texto oscuro solo.
- **Mapas, recursos de los explicativos de mapas virales (26-11-2026)** — dentro de `graphic.type = "map"`:
  - Relieve por defecto: océano azul verdoso, plataforma costera clara y terreno sombreado, y el mapa ocupa toda la pantalla
    (`"relief": false` vuelve al mapa plano). Dibujado por el motor: nada de imágenes satélite.
  - `fills: [{country, tone (yellow|red|purple|blue|green|orange|grey|white|ice|dark) o color}]` — países rellenos por bando. Entre
    beats el color cambia con fundido; los rellenos del beat anterior se mantienen (`"keep_fills": false` los quita).
  - `arrows: [{from: [lon, lat], to: [lon, lat], bend (−1…1, 0,35 por defecto), tone, dashed, width, seconds, delay}]` — flechas
    curvas con punta que se dibujan (ataques, rutas, avances). Solo trayectorias documentadas.
  - `blasts: [{lon, lat, big?, drop? (bomba que cae antes), delay?}]` — explosión con onda y rayos que deja un fuego pequeño.
  - `tokens: [{lon, lat, to?: [lon, lat], text (2–3 letras), tone, seconds}]` — fichas redondas (bando, barco, unidad) que se mueven.
  - `faces: [{country, mood: angry|worried|happy|neutral, scale?, at?}]` — el país con cara (ojos, cejas, boca).
  - Nombres de país como en Natural Earth (`United States of America`, `Russia`, `Japan`, `Ukraine`…).
- `chart`: `{points (2–12 números con fuente), labels?, title?, tone?, easel? (true), seconds?}` — gráfico de línea en un caballete;
  rojo si baja, verde si sube.
- Beat `pop`: `"?"`, `"!"` o `"?!"` — signo enorme que salta sobre la escena (misterio, alarma).
- **Subtítulos de una palabra**: `"captions_style": "word"` en el episodio (una palabra cada vez, amarilla y grande); por defecto `chunk`.
- **Bocadillos** en el corte transversal: actor `say: [{text ≤40, at (s de la escena), dur?}]`. Solo frases con fuente
  (transcripciones oficiales) o exclamaciones genéricas que no se atribuyen a nadie («Brace!», «Mayday!»); nunca citas inventadas.
- Demo (no se produce): `cutaway/tests/fixtures/info_demo_maps.json`.
- **Recursos del explicativo de la mina (26-11-2026)** — animación continua, un color, cada frase se ve:
  - `descent`: `{from, to, unit ("M"), object: cage|diver|sub, seconds, tone}` — baja por un pozo (o agua) con las capas pasando y
    el contador corriendo.
  - `scale_stack`: `{value, unit, label, ref: {label, value, icon: tower|building|person|bus}, direction: down|up}` — la medida
    frente a referencias apiladas («≈ 4,8 × Burj Khalifa»); value/ref ≤ 30.
  - `thermo`: `{from, to, unit ("°C"), min?, max?, waves?, seconds}` — termómetro que sube, de azul a rojo, con ondas de calor.
  - `burst`: `{label?, seconds (2,2)}` — la presión aprieta, se abren grietas y la roca revienta en trozos y polvo.
  - `flow`: `{pipes (1–3), tone, direction: down|up, fan (true), label}` — tuberías con flujo (agua helada, aire, gas) y ventilador.
  - `lens`: `{subject: worm|bacteria|crack|text, text?, label, tone}` — lupa que se abre y amplía algo diminuto.
  - Un gráfico heredado por los beats siguientes continúa su animación (no se reinicia al cambiar el titular). Al cambiar de gráfico,
    el viejo crece y se desvanece mientras el nuevo emerge.
- Transición de escena `morph`: la nueva se abre en iris sobre la anterior mientras se asienta (~0,5 s, sin corte). Para la sensación de
  «una sola animación continua», encadenar escenas con `morph` y el mismo `bg`.
- `"captions_position": "top"` (con `captions_style: word`): la palabra sale arriba, en blanco, como en ese vídeo.
- Demo (no se produce): `cutaway/tests/fixtures/info_demo_mine.json`.
- **Cabecera fija de serie** (episodio, cualquier estilo): `"header": {"text": "Every Way a Ship Can Sink Explained", "label": "Part 1"}` —
  caja blanca arriba durante todo el vídeo y etiqueta abajo (formato de los recopilatorios virales «Every Way…»). Texto ≤48, etiqueta ≤14.
- Demo de todos estos recursos (no se produce): `cutaway/tests/fixtures/info_demo.json`
  (`python -m cutaway.engine.preview cutaway/tests/fixtures/info_demo.json --out out/preview/info_demo`).
- Sonido automático: barrido suave en cada cambio de titular, golpe en beats `red`/`shake`/`flash`, impacto al aterrizar o estrellarse
  y «pin» al aparecer puntos del mapa. `visual.sounds` funciona igual que en las demás escenas.
- Ejemplo completo: `episodes/2026-11-26-united-232-01-en.json`.

### Normas comunes de objetos y tamaños (todos los estilos, 11-12-2026)
Ver `cutaway/engine/world_rules.py`: persona de 1,8 m y todo a escala real; persona ≤ 1/4 del alto de pantalla; lo que se apoya toca el suelo;
el personaje no se despega del suelo; nada delante del personaje. En escenarios 3D de dibujos (`bg: "toon_*"`) el `scale` y la `y` del personaje
se ignoran: los pone la cámara 3D (solo cuenta `x` o `move`).

### Estilo del humor (Luis, 11-12-2026: «la voz, el estilo de las historias y las transiciones como este vídeo»; referencia @elrizoloco)
`"format": "humor"` activa el perfil (y el validador `_humor_rules` lo exige):
- **Guion de tú al espectador**: la primera frase empieza la situación con «you» («If you're born in Ohio…»); cada frase es un paso o un dato
  con su **remate** (chiste de autocrítica o de EE. UU.); el final remata con un callback y la pregunta de comentarios («So, would you…?»).
  **Duración libre** (Luis, 19-12-2026: lo que necesite la historia para entenderse y rematar bien, sin relleno; 25–500 palabras, tope ≈ 170 s de un Short; la referencia dura 22,6 s con ~65 palabras). Tacos tapados con `^palabra`.
- **Voz**: masculina muy animada (`Puck`), rápida y casi sin pausas (medido en la referencia: 96 % del tiempo hablando, una sola pausa
  de 0,28 s); `run.HUMOR_STYLE`, 3,4 palabras/s y pausas recortadas a 0,12 s.
- **Transiciones** (Luis, 19-12-2026: «transiciones chulas que sigan el dinamismo, no un corte y ya está»): `transition: auto` (o nada) y el motor elige entre `whippan` (barrido en la dirección en que corre), `punch` (zoom de impacto: caídas, sustos), `spin` (saltos de tiempo), `swipe` (franjas: de dentro a fuera), `glitch` (fiesta, borrachera, zaza), `iris` (el remate final), `smash` (gag que irrumpe), `blink` (despertarse, desmayarse), `whipv` (saltar, volar, subir o caer) y `star` (ganar, fama, celebrar), sin repetir las dos anteriores; se puede escribir una a mano. El corte seco solo con `"hard_cut": true` en la escena. Titular nuevo arriba en cada paso.
- **Subtítulos karaoke** (`captions_style: "karaoke"`): 2–3 palabras bajo el personaje, la que suena en amarillo, sin cruzar frases.
- **Cuenta atrás** arriba a la derecha con los segundos que quedan (rojo los 2 últimos).
Los gráficos y escenarios NO siguen la referencia: escenarios 3D de dibujos y Earl 2D que habla (normas comunes de tamaño).

**Respiración de la voz (Luis, 11-12-2026: «va demasiado seguido, no hay espacio entre frases»):** la voz sigue rápida (3,4 palabras/s al hablar), pero `acting` añade silencio tras cada punto (+0,28 s → ~0,4 s), pregunta (+0,38 s) o exclamación (+0,34 s) y uno corto tras cada coma (+0,10 s). Cifras en `acting.GAPS_HUMOR`; test `test_humor_voice_breathes_between_sentences`.

### Experimentos del humor (14-12-2026)
Cada episodio de humor lleva `"exp"` con una opción de cada pieza de `cutaway/experiments.json` (pídela con `python -m cutaway.engine.experiments plan`).
El validador comprueba que el guion y la ficha cumplan cada opción (p. ej. `fact: none` → escenas con `framing: true` y sin «Real fact»;
`ending: loop` → `loop: true`; `title: what_if` → título «What If…?»; `length` → rango de palabras). Con `exp`, el dato real, la pregunta final,
`hook`, `protagonist`/`promise` y `yt_hook` pasan a ser opcionales en el humor. `question` en la ficha solo es obligatoria con `ending: question`
(si no, puede ir solo en el texto de las redes).

**Portada y mejoras del motor.** Desde el 15-12-2026 abre en un escenario `toon_*` con titular y el personaje del canal
en plena acción. Usa una mascota 3D con pose `panic`, `run`, `point`, `cheer`, `shrug`, `facepalm`, `wave`, `recoil` o `plead`.
Reserva `insert` para después. La primera imagen va sin `title_card` y se revisa en la hoja. En espiral o POV escribe cuatro
consecuencias distintas tras la entrada. Cambiar solo la fecha o la cifra no cuenta. No cierres con una disyuntiva.
La cámara subdivide las composiciones largas junto a la voz, sin duplicar la acción o el titular.

Activa una sola mejora por vídeo. Si `exp.upgrade` es `none`, deja `"upgrades": []`. Con `cartoon_face` usa
`"upgrades": ["cartoon_face"]` y elige una emoción legible. `hook_30` solo en pruebas. `smooth_30` solo en
`preview --upgrade smooth_30`. Para comparar en local se puede repetir `--upgrade` sin guardar cambios en el episodio.
Consulta [la guía del motor](../docs/guia-para-claudio.md) antes de proponer una mejora permanente.

**Espiral de giros, caricaturas y gags gráficos (Luis, 14-12-2026; referencia @elrizoloco «¿Y si te pierdes en Fabrik?», 22 s):**
situación cotidiana → 4–5 giros cada vez más absurdos, con saltos de tiempo, gente exagerada y un dato físico imposible → remate con un
sitio real cercano. Piezas para contarlo (todas en beats de escenarios `toon_*`):
- `"extras": ["tourist", "tourist"]` (1–2): caricaturas grandes a los lados de Earl (Earl pasa al centro). Tipos: tourist (gorro de
  pescador, sandalias con calcetines, cámara), texan (sombrero enorme, hebilla, bigote), frat (gorra al revés, vaso rojo), karen
  (melena asimétrica, móvil, señala), gymbro (torso enorme), fan (barriga pintada y mano de espuma), florida (quemado, mullet), influencer
  (palo de selfi). Color de camiseta opcional: `"fan:5a2a8a"`. Sátira de costumbres y estéticas; nunca razas, religiones ni víctimas.
  No con `cast: secondary` en el mismo beat. Si chocan con el escenario, no salen (prueba otro sitio).
- `"graphic": {"type": "maze", "label": "LOST SINCE", "day": "SATURDAY", "at": 0, "seed": 7}`: panel de laberinto con «YOU ARE HERE»;
  repite el beat cambiando `day` y `at` para que el punto salte (sábado → domingo → lunes).
- `"graphic": {"type": "xray", "organ": "LIVER", "from": "belly", "to": "shoulder"}`: radiografía con altavoz que vibra y el órgano que se
  va de sitio (belly, chest, heart, shoulder, head, hand, knee, foot, ear; `speaker: false` sin altavoz).
- `"graphic": {"type": "sfx_words", "words": ["UNTZ", "UNTZ", "UNTZ"]}`: onomatopeyas de colores que se amontonan (cánticos, ruido).
- Música: `club` (discoteca, festival, Vegas) o `stadium` (deporte, estadio, 4 de julio), además de las de siempre.

**Guion en ocho tiempos (C-83, 26-12-2026; solo en PRUEBAS: `exp.format: "eight_beats"`; estructura de `nocodehack/animation-engine`, Apache-2.0):**
cada escena dice qué tiempo cuenta con `"step"` (de 1 a 8 y en orden; una escena puede llevar dos seguidos: `[5, 6]`).

| Tiempo | Qué pasa | Qué lo enseña |
|---|---|---|
| 1 | Una locura que en el fondo es **lista** | la acción en el primer fotograma, con el objeto en la mano |
| 2 | Lo que está en juego: una cifra o un plazo | rótulo, reloj, factura |
| 3 | Alguien duda, en voz alta | otro personaje en plano (`says`), cara de «¿en serio?» |
| 4 | Un rival que parece más listo y va ganando | el rival en plano, con algo mejor |
| 5 | Escalada: la idea funciona, y luego más | dos planos cortos, cada uno más grande |
| 6 | Desastre, de golpe | caída, choque, cosas que se rompen |
| 7 | «Wait… what?» con una comparación de andar por casa | alguien se para; el objeto entero, de lejos |
| 8 | Vuelta al principio, con otro sentido | el mismo encuadre o el mismo objeto del arranque (hace bucle) |

Lo comprueba `story.eight_errors`: que estén los ocho y en orden, que quien duda (3) y el rival (4) salgan en plano, que el 7 pregunte y compare, y que el 8
recupere una palabra del arranque. Que tenga gracia no lo mide nadie: se decide viendo el vídeo.

**POV paranoia, primeros planos, marco REC, rótulos de videojuego y subtítulos de una palabra (Luis, 15-12-2026: «esto es para los
vídeos de prueba; todas estas cosas hay que ir probándolas»; referencia de 300.000 likes «vas a la tienda a por agua»).** Solo salen en
las pruebas (opciones `test_only` del banco):
- `"cam": "face"`: primer plano de la cara de Earl con gran angular (beats de reacción; 2+ beats y como mucho 1 de cada 3).
- `"frame": "rec"` en el episodio: punto REC, esquinas y contador todo el vídeo.
- `"graphic": {"type": "mission", "text": "MISSION: WATER"}` (se escribe letra a letra) · `{"type": "scan", "text": "SUSPECT", "x": 0.3,
  "y": 0.5, "w": 300, "h": 500, "color": "red"}` (recuadro sobre alguien; verde = «SCANNING…») · `{"type": "boss", "name": "FINAL BOSS",
  "sub": "CASHIER", "hp": 1, "drain": 0.6}` (cartel con barra de vida que baja).
- `"captions_style": "word"`: una palabra cada vez, grande.

### Personaje secundario (pieza «cast: secondary», 14-12-2026)
- Cada canal declara el suyo en `channel.json → humor.secondary` (`character`, `voice`, `style`). What If Earl: **Gary**, el vecino perfecto
  que denuncia a Earl (polo salmón por dentro, caquis, gafas, raya al lado, carpeta de denuncias; voz **Iapetus**). Diseño aprobado por Luis.
  Canal sin secundario (ORYNAX hasta que Luis apruebe el suyo): `experiments plan` no propone `cast: secondary`.
- Escena que dice él: `"speaker": "secondary"` (las demás las dice el personaje del canal). La voz se hace por tramos, cada uno con la suya,
  y se pegan con 0,18 s de cambio de turno; solo se le mueve la boca a quien habla.
- **Conversaciones con voces distintas** (Luis, 21-12-2026: «si el policía le dice algo, que responda el policía con su voz»): dentro
  de una escena, la frase de otro personaje en estilo DIRECTO y `"says": [{"who": "cop", "text": "License and registration."}]`. `text`
  es un trozo EXACTO de `narration` en palabras enteras (con su puntuación); lo dice ese personaje con su voz (`humor.family.<who>.voice`
  o el secundario) y el resto, el narrador. Vale `secondary` y todo el reparto con voz (familia, cop, boss, doctor, cashier, grandma,
  mocker; nunca mascotas), que tiene que salir en esa escena (mascota `who`). Ejemplo: `"narration": "Officer Doug leans in: License and
  registration. I hand him a taco."`. Su boca se mueve solo en su frase y Earl no gesticula esa parte. **Desde el 22-12 se rechaza** el
  diálogo contado de alguien que está en plano («the cashier asks how I am»): se escribe su frase y va en `says`. «Your wallet says» y
  los demás bandos no son personajes: siguen con el narrador.
  Con `says` la cámara hace sola plano y contraplano: plano medio del que dice su frase y, cuando Earl contesta, el suyo.
- Que salga: en los beats, `"graphic": [{"type": "mascot", "who": "earl", "x": 0.3, …}, {"type": "mascot", "who": "secondary", "x": 0.72,
  "pose", "mood", "prop": clipboard (por defecto) | phone | tape | whistle | none}]`. Solo en escenarios 3D `toon_` y nunca en `NO_PAIR`
  (`toon_highway`). Se colocan con la cámara de cada plano, a ≥ 1 m, enteros en pantalla; con los dos en plano `orbit`/`spin` pasan a `track`.
- El validador exige: que hable al menos una escena, que no lo diga todo él, que salga en las escenas que dice y x separadas ≥ 0,3.

### Qué ideas elige Luis para el humor (entrenamiento por tandas, 11-12-2026; 5.ª tanda: 7 de 10 aciertos)
**Sí:** un gesto cotidiano muy americano y reconocible (propinas, Costco, darse de baja del gimnasio, «no ice», «Bless you», Apple Watch,
Tesla, gender reveal); la tecnología o un objeto de casa que se rebela contra Earl; una reacción desproporcionada de la gente o de las
instituciones (FBI, cura, secta, funeral); la consecuencia se ve y crece en cada frase hasta un final absurdo y físico (caja del tamaño de
Kansas, dragón, su propio funeral). Cada vídeo con una mecánica de chiste distinta.
**No:** que alguien «se mude a su casa» (compañero, jefe); médicos y sanidad; meterse con un estado o un sitio; «la comida o la cosa se hace gigante» (gastado); juicios, podcasts, historia de EE. UU.; animales
influencers; transformaciones sin sentido (pirámide, girar); segundas partes de ideas; lo amargo (facturas médicas).
**Elegidas:** gender reveal → dos estados en llamas · propina <20 % → el camarero le persigue · «no ice» → el FBI · baja del gimnasio → un cura ·
nevera inteligente → dieta · Tesla → solo va a Ohio · «Bless you» → secta · Apple Watch → su funeral · sushi de gasolinera → viaja en el tiempo ·
Amazon → caja del tamaño de Kansas · timbre Ring que no deja entrar ni a Earl · «Accept All Cookies» → las cookies le aceptan a él · GPS → por un lago hasta Canadá · «expert» en LinkedIn → le llama la NASA · Alexa literal → le trae un caballo · alarma del coche → banda de vecinos de gira · un punto menos de crédito → el banco se lleva al perro y a la abuela · camioneta → pide el divorcio · Carolina Reaper → dragón · Costco → canoa, 400 perritos y esposa ·
ensalada frita (comida «sana» en EE. UU.) · su casa le denuncia (en caricatura, sin violencia).

**Ideas locas que Luis quiere probar (14-12-2026: «ese tipo de ideas locas es lo que estoy buscando para que la gente se quede»):** vídeos con
un personaje secundario (el vecino que le molesta), relaciones imposibles («What if his boyfriend was from another planet?»), vidas alternativas
en otra época con ascenso épico («nace siervo en 1442 y acaba de rey»). En el banco: `topic` alt_life / sci_fi / rivalry / romance,
`format` life_story y la pieza `cast` (solo, crowd, secondary). La esclavitud no se usa como chiste (Luis: «nunca humor sobre víctimas reales»):
el arco «de abajo del todo a rey» se cuenta con un campesino o un siervo medieval.

### Humor con Mayday Mike (Luis, 10-12-2026)
Guías de supervivencia en broma al estilo de los Shorts de humor de personaje plano, en inglés y con chistes de EE. UU., pero con
**personaje propio** (nunca copiar el de otro canal): Mayday Mike, socorrista torpe con casco amarillo, chaleco naranja y bigote
(`cutaway/render/src/Comedy.tsx`). Se hace con escenas `info` (estilo infografía): `tag` = «STEP 1…», un titular por chiste.
- Gráficos: `mascot` `{pose: stand|panic|run|point|flex|dead|swim|punch|think|shrug|sit|wave, mood: happy|scared|smug|dead|angry|shock,
  state: drunk|stoned|hungover|sober (sale solo de la narración, NORMAS §41), x, y, scale, flip, prop: fish|phone|drink|hotdog}` · `shark` `{motion: swim|bite|circle|flee, x, y, scale, flip}` · `cross` (aspa roja
  «¡NO!») · `gull` `{hotdog?}` (gaviota que cruza).
- Fondos: `pink_burst`, `yellow_burst` (rayos que giran), `red`, `green`, `purple`, `sea` (cielo + mar con olas), `beach`.
- **Caídas** (28-12-2026; NORMAS §42): `"pose": "fall"` es la que cuente la frase (resbala, tropieza, se desmaya, sale despedido, cae de lo alto, rueda, se desliza…). A mano: slip, trip, faceplant, faint, knocked, splat, tumble, slide (con `path` cruza el plano), almost_fall.
  Si la frase nombra con qué (plátano, jabón, charco, hielo, juguete, piedra, aspersor), sale en el suelo; a mano `"thing": "soap"`, o `""` para que no.
- **Poses de los personajes 3D** (la lista que manda es `POSES_3D` en `engine/validate.py`): stand, talk, point, think, shrug, jump, fall, dance, panic,
  cheer, facepalm, cross_arms, wave, recoil, plead, look, walk, run, ready, sit, stand_up, drink, eat, open_door, kneel, flex, scream, salute, stretch,
  hang, hide, bow, sneak, spin, lie, shiver, phone, cover, clap, write, thumbs_up, throw, laugh, clench.
  **A dos** (el otro personaje en el beat, o una pieza del sitio con cara a su lado): hug, kiss, punch, give, grab, pull, shove, high_five,
  handshake, whisper, pat, shake (le sacude por los hombros). Van hacia el otro, lo tocan y suenan solos; el otro reacciona sin pedirlo (24-12-2026).
  Si en el beat no hay nadie más pero el sitio lleva a alguien (un `actor`, `santa_couch`, un objeto con cara), se lo hace a él: el plano empieza con el
  protagonista ya a su lado.
- **Earl** (Luis, 10-12-2026: personaje fijo del humor «What if…»): `mascot` con `"who": "earl"` — paleto estadounidense PROPIO del canal
  (mullet, gorra de camionero «USA», camisa de cuadros sin mangas, barriga, botas, le falta un diente). Props: `beer`, `flag`, `hotdog`, `phone`.
  Más gráficos: `fire_river` (río en llamas) y `rocket` (cohete «BYE OHIO» con Earl en la ventanilla; `delay`).
- **Tacos con pitido:** en la narración, `^palabra` (p. ej. `^damn`) la dice la voz y se tapa con un pitido de 1 kHz; el subtítulo pone `#$%!`
  (`cutaway/engine/bleep.py`, `tests/test_bleep.py`). Nunca tacos audibles.
- Los chistes son inventados, **los consejos y las cifras no**: cada dato con su claim y fuente. Nunca humor sobre víctimas reales.

### Qué estilo elegir (norma de Luis, 25-11-2026: alternar según la historia)
- **Infografía** cuando la historia se cuenta mejor con **datos, mapas y causas**: rutas y desvíos, cifras que impresionan
  (velocidades, caudales, víctimas/supervivientes), cadenas de fallos técnicos, rumor frente a causa real, «qué queda hoy»,
  ingeniería (puentes, presas, motores). Típico de AIRE (fallo técnico), TIERRA y GUERRA FRÍA.
- **Corte transversal** cuando la historia es de **personas dentro de un espacio**: cuevas, minas, barcos que se hunden con gente
  dentro, atrapados, rescates, supervivencia en montaña/selva/desierto. Típico de SUPERVIVENCIA y MAR.
- Si encaja con los dos, alternar con el vídeo anterior (`style` en `_produced.json`) para que el canal no repita formato dos veces seguidas.


**Escenarios dibujados y Earl articulado (10-12-2026, tras «animaciones y fondos malísimos»).** `bg: "set_river" | "set_suburb" | "set_corn" | "set_airport" | "set_whitehouse" | "set_launch" | "set_nursery" | "set_living" | "set_highway" | "set_forest"` (`ComedySets.tsx`): capas con bruma, paralaje de cámara (lo lejano deriva y se acerca, el suelo queda quieto), sol con halo, sombras de contacto, matas en primer plano y vida propia (pájaros, coches, avión que despega, humo, molino, hojas). Earl va con `y ≈ 1500` (suelo del escenario); en reposo cambia el peso de pie, `cheer` salta, `walk`/`run` con `move: [x0, x1]` cruzan el plano; `seat: "crate"` le pone una caja de cerveza debajo cuando está sentado sin mueble. Antes de añadir un escenario: que no tape la franja del titular (y ≈ 380–650).

## Ganchos, bucles, portada, sonido y aprendizaje (26-11-2026)
### Ganchos de los 3 primeros segundos (`"hook"`, obligatorio desde los episodios del 27-11-2026)
`"hook": {"type": ...}` y el validador comprueba la escena 1 (≤22 palabras; primera frase ≤14 palabras, se oye en ~3 s):
- `ending_first` — el desenlace primero: «Seven of seven survived. Their plane is still on this beach.» (la escena 1 comparte un claim con
  las últimas escenas).
- `question` — pregunta imposible: «How do you land a jet with no controls?» (la primera frase termina en «?»).
- `number` — cifra que impacta: «Two hundred twenty-eight people. One frozen sensor.» (cifra en la primera frase).
- `contradiction` — dos hechos que chocan: «A passenger saw the crack. She told no one.» (but / yet / never / nobody…).
- `stakes` — lo que está en juego y el reloj: «Twelve boys. Water rising. Nine days left.» (cifra en la primera frase).
En infografía el primer beat tiene que moverse ya en el fotograma 0 (`graphic`, `pop` o `flash`). Elegir el tipo que mejor
encaje con el caso y variarlo entre vídeos (queda registrado para `learn`).

### Finales en bucle (`"loop": true`)
Los últimos ~0,5 s se funden con el primer fotograma: al repetirse no hay salto y mucha gente lo ve dos veces. Escribir la última frase para
que empalme con la primera («…and that is why this plane» → «…is still on a black beach in Iceland.»).

### Portada
El render guarda `cover.jpg`: en infografía, el primer titular completo con su gráfico; en el resto, 1,4 s. `manifest.cover_s` dice el segundo.

### Control de movimiento por estilo
`qa` y `preview --motion` usan umbrales propios para `infographic` (medidos en los virales de ese estilo: movimiento ≥45 %, muertos ≤55 %,
tramo quieto ≤3 s, composición ≤4,5 s). Los iconos respiran, los puntos de la línea de tiempo laten, las tarjetas se balancean y el titular
se mueve un poco: ningún plano queda quieto.

### Sonido por estilo
- Infografía: música `pursuit` por defecto (con pulso) y acentos en cada cambio de titular; `music` la sustituye.
- Cada gráfico suena como lo que es: `clock` → tictac, `thermo` → siseo, `burst` → retumbo + grieta + escombros, `descent` → retumbo y metal,
  `flow` → agua, `cockpit` → master caution / stall warning, `map.blasts` → explosión, `map.arrows` → barrido, `map.storms` → viento,
  fondo `storm` → lluvia y trueno.

### Más recursos
- `cockpit`: `{view: sky|night|storm|sea|ground, bank (°), pitch (°), alarms (≤3, textos reales del avión), throttles [0–1…], stall?, shake?}` —
  cabina por dentro: horizonte que se inclina, horizonte artificial, alarmas que parpadean y palancas de gases.
- Fondo `storm`: lluvia en diagonal y relámpagos. Mapa `storms: [{lon, lat, size, label, to?, seconds}]`: ciclón visto desde arriba que gira
  (y se desplaza si lleva `to`).
- Actores del corte transversal: `emote: [{type: alarm|question|fear|cold|hot|idea|sad|relief, at, dur}]` — reacción sobre la cabeza
  (!, ?, sudor, tiritona, calor, idea, lágrima, alivio).
- Demo (no se produce): `cutaway/tests/fixtures/info_demo_cockpit.json`.

### Aprender de nuestros vídeos
`episodes/_performance.json` guarda las cifras de cada vídeo publicado por red (views, views_48h, avg_view_pct, likes, comments, shares,
measured_at). `python -m cutaway.engine.learn` las cruza con estilo, gancho, pilar, duración, bucle y subtítulos y dice qué funciona mejor.
Fuente preferente: YouTube Studio vía vidIQ conectado con la cuenta de Mayday Atlas; si no, lo que Luis pase de cada red.


## Revisión, zoom desde el espacio, voz que actúa, fotos reales y aniversarios (26-11-2026)
- **Revisión visual automática** (`preview` la hace siempre): `sheet.jpg` = un fotograma por titular (infografía) o cada ~2,5 s, con la
  frase que suena debajo; `review.json` = errores (fotograma que no se renderiza) y avisos: cifra del titular que no se oye ni está en los
  claims de la escena (se ignoran modelos tipo DC-10), texto pegado al borde, fotograma casi vacío, titular repetido.
- **`globe`**: `{lon, lat, label, zoom (9), seconds (3,2), from?: [lon, lat], highlight?: [países], tone?}` — el globo gira hasta el
  lugar y baja en picado. Encadenar con un beat `map` del mismo sitio o con una escena `transition: "morph"`.
- **Voz que actúa** (se aplica a la voz real ya alineada; los tiempos de subtítulos y titulares se recalculan):
  escena `pause_before` (0–0,8 s), `pace: fast|slow` (×1,12 / ×0,9), `reveal: true` (= pausa 0,45 s + slow); beat `pause` (0–0,8 s) antes
  de su palabra `on`. Además el estilo de voz pide apoyar la cifra o el nombre clave de cada frase y sonar sorprendido en el giro.
- **`photo`**: `{url (https), license (Public domain | CC0 | CC BY… | CC BY-SA…), credit, caption?}` — foto real del lugar o de los restos
  hoy, con zoom lento y el crédito siempre visible. Solo Wikimedia Commons o agencias públicas de EE. UU. (NASA, NOAA, NTSB, LOC, DVIDS,
  .mil/.gov); comprobar la licencia en la página de la foto. El render de Actions la descarga; si no puede, el render falla antes de
  empezar (nunca sale el marco de muestra). En la vista previa local sale un marco «REAL PHOTO».
- **Aniversarios**: `date` (AAAA-MM-DD del suceso) en `_backlog.json`; `python -m cutaway.engine.anniversary [días]` lista los próximos
  (★ = hoy o en ≤2 días: va primero).
- Demo (no se produce): `cutaway/tests/fixtures/info_demo_globe.json`.


## Pregunta para comentarios, caras con expresión y render más rápido (26-11-2026)
- **Pregunta para comentarios**: en la ficha `episodes/releases/<id>.json`, `"question": "Would you have jumped?"` (≤120 caracteres,
  termina en «?»). Al publicar se añade «👇 <pregunta>» en YouTube, TikTok e Instagram, justo antes de los hashtags. Una pregunta de
  opinión o de dilema sobre el caso (¿qué habrías hecho?, ¿quién tuvo la culpa?), nunca sobre las víctimas de forma morbosa.
  Si el vídeo acaba en pregunta (gancho `question` o final abierto), que sea la misma.

### Variedad y experimentos (Luis, 5-12-2026; obligatorio desde el 6-12-2026)
Nunca 3 vídeos seguidos del mismo pilar ni del mismo estilo (el validador mira los 2 vídeos anteriores en `episodes/`; las partes de un caso
cuentan como uno). Cada episodio lleva `"experiment": "…"` (8–140 caracteres) con lo que prueba frente a los anteriores; `learn` agrupa por él.

### Gancho fijo arriba (5-12-2026; obligatorio desde los episodios del 6-12-2026 en el corte transversal)
El primer fotograma de nuestros vídeos no decía qué desastre era (Boston: una casa y un monigote diminuto; TikTok: mediana ~4 s vistos).
Los Shorts virales de referencia llevan el titular fijo arriba. Ahora: `"hook": {"type": …, "header": "A WAVE OF MOLASSES", "header_hi": "HITS BOSTON"}`
→ titular blanco + línea roja arriba (y = 236, por debajo de la barra de TikTok/Reels), visible desde el fotograma 0 con un golpe de escala
y durante todo el vídeo (quien llega a mitad también sabe de qué va). ≤24 caracteres por campo; el suceso físico que se VE, no la causa;
nunca una pregunta; cada cifra tiene que estar en una claim (el validador lo exige). Las escenas `inv`/`info` ya tienen titular por beat:
allí no sale salvo `"header_always": true`. Una cabecera de serie (`header`) tiene prioridad.

### Normas de viralidad (análisis de 19 vídeos, 3-12-2026; obligatorias desde el 3-12-2026 — validador y publicador las exigen)
- **Primera frase = el desastre ocurriendo**, ≤10 palabras, nunca una pregunta (TikTok decide en 1–2 s; todos se abandonaban a los 4–8 s).
  El gancho `question` ya no vale; usar `ending_first`, `contradiction` o `stakes`.
- **El vídeo acaba con la pregunta dicha en voz alta** (última frase de la última escena, ≤16 palabras) y la ficha lleva esa misma
  pregunta en `question` (9 comentarios en 19 vídeos: hay que pedirlos).
- **Narración ≤175 palabras** (≈60 s).
- **Título de YouTube** = suceso físico enorme + personas, ≤70 caracteres, sin la causa diminuta («tiny», «half-inch»…). La ficha lleva
  `"yt_hook": {"event": "Lost Its Roof", "people": "A Passenger"}` y las dos piezas tienen que estar tal cual en el título.
- **Hashtags A/B**: `"hashtag_set": "A"` o `"B"` (conjuntos fijos en `channel.json` → `hashtag_sets`), alternando con la ficha
  anterior (las partes de un mismo caso llevan el mismo). Cada texto lleva los fijos de su conjunto + 1–3 del caso, y ninguno del otro.
  Así, a las pocas semanas se puede comparar qué conjunto trae más vistas.
- Comprobar una ficha: `python -m cutaway.engine.release_rules episodes/releases/<id>.json`.
- **Caras con expresión** (personajes `style: "cartoon"`): actor `mood: neutral|fear|shock|pain|relief|determined`. Si no se indica,
  sale sola de su reacción (`emote`: alarm/question → shock, fear → fear, cold/hot/sad → pain, relief/idea → relief) o de su postura
  (struggle/hang/fall/tread/huddle → fear, cheer → relief, pull/push/dig/climb/carry → determined). Demo: `cutaway/tests/fixtures/demo_moods.json`.
- **Render más rápido**: los mapas calculan los trazados una vez por encuadre, solo dibujan los países cercanos y usan una textura de relieve
  precalculada y una costa simplificada para el halo (de ~1,6 s a ~0,5 s por fotograma); el globo lejano usa geometría ligera; el QA mide
  el volumen sin decodificar el vídeo y detecta negros y congelados a baja resolución.


## Sonido y emotes (Luis, 26-11-2026)
- Nada suena sin una causa visible: los rótulos no suenan, el ambiente de cueva no gotea y el motor de un vehículo suena solo durante su `when`.
- El emote `sad` son tres puntos sobre la cabeza (antes era una gota que caía y parecía agua salida de la nada).
- Raciones, repartos o cantidades pequeñas (comida, agua, oxígeno) en una historia de corte transversal: escena `kind: "info"` con iconos (`can`, `spoon`, `glass` medio lleno, `cookie` media) en vez de rótulos encima de los personajes; cambia la toma y varía el estilo (Luis, 26-11-2026).

## Tripulaciones vivas (Luis, 27-11-2026)
- Personaje `"glasses": true` → gafas de sol, además del gorro (`gear`). En el monigote (`stick`) los gorros y cascos ahora se dibujan, más grandes que el anillo de la cabeza.
- Grupos de trabajadores: nada de `crowd` caminando al unísono. Varios personajes (mismo color de mono, distinto `gear`: hardhat, beanie, cap, helmet; algunos con gafas) y cada uno con su pose y sitio: uno tirando en la torre (`pull`), otro cargando (`carry` con `path`), otro de rodillas (`kneel`), otro sentado en un borde (`sit`), otro mirando (`look`).
- Sobre una cubierta (plataforma, barco), `at` con `snap: false` y la `y` exacta de la cubierta (en `oil_rig` con y 0,42 y scale 0,9, la cubierta está en 0,384 y el techo de la caseta en 0,355). Comprobar con un fotograma cercano que los pies tocan el suelo.

## Acabado de tinta y silencio antes de la revelación (30-11-2026, ideas de cth9191/animate, MIT)
- **`"look": "ink"`** (episodio, cualquier estilo; por defecto `clean`): el vídeo parece dibujado a tinta y lápiz sobre papel. La línea
  «hierve» cada 2 fotogramas aunque el plano esté quieto, trama cruzada (trazo oscuro y trazo claro, se ve también en escenas oscuras),
  paleta cálida algo apagada y borde de papel quemado. Se aplica con ffmpeg sobre el render (`cutaway/engine/ink.py`, ~3 min por vídeo
  de 60 s); dentro de Remotion costaba ×3–×20 de tiempo sin GPU. La franja de subtítulos no tiembla ni lleva trama.
  La vista previa (`preview`) no lo muestra: para verlo, `python -m cutaway.engine.ink entrada.mp4 salida.mp4`.
  Encaja con historias antiguas o «de expediente» (Guerra Fría, Titanic, supervivencia histórica); en casos recientes, mejor `clean`.
- **Silencio antes de la revelación** (automático en escenas `reveal: true`; `"payoff_silence": false` lo quita): la música cae casi
  a cero ~0,6 s antes de la escena (a la vez que la pausa de la voz) y vuelve de golpe con un impacto grave en el primer fotograma
  (`cutaway/engine/payoff.py`). Lo más fuerte del vídeo cae en la revelación, no antes.

## Tercer estilo: investigación 3D (`"style": "investigation"`, 1-12-2026)

> **Andes 571 (4-12-2026):** 12 sitios nuevos en `scen_land.py` (`hit571`, `slide571`, `wreck571`, `inside571`, `radio571`, `sister571`,
> `avalanche571`, `climb571`, `ridge571`, `river571`, `note571`, `rescue571`) y piezas `horse` (`walk` mueve las patas), `radio` y
> `snowslide` (alud que baja). Los primeros planos de cara se calculan con `face(persona)` (cámara a ~2,8 m: más cerca, el empuje de la
> cámara atraviesa al personaje). Ojo: la pose `lie` en exterior queda bajo el suelo; para un herido en la nieve usar `slump`.
Pedido por Luis a partir de un explicativo viral de un caso real en 3D low-poly: decorados 3D con cámara lenta, titular arriba con la
palabra fuerte en **rojo**, tarjeta dorada de hora/fecha y **pantallas de prueba** (transcripción, informe, ficha, periódico) que entran
sobre el decorado desenfocado. Subtítulos normales abajo (sí se muestran, a diferencia de la infografía). Sin tarjeta de título.
Renderizador: `cutaway/render/src/InvScene.tsx` (capas 2D) + `Inv3D.tsx` (Three.js). Demo (no se produce): `cutaway/tests/fixtures/inv_demo_mh370.json`.

**Episodio**: `"style": "investigation"` → al menos el 50 % de las escenas `kind: "inv"` (el resto puede ser `info` con mapas, `card`…).

**Escena** `visual.kind = "inv"`: `{set, sky?, cam?, alert?, lost?, transition?, beats: [...]}` (máx. 6 beats, ≤12 palabras entre beats).
- `set` (decorado 3D): `atc` (torre de control de noche con radar), `desk` (investigador ante el portátil y tablero de corcho con hilos),
  `cockpit` (dos pilotos de espaldas, panel, parabrisas), `ocean` (mar con oleaje, restos flotando y barco con foco), `hangar`
  (fuselaje reconstruido y restos etiquetados en una cuadrícula), `freighter` (carguero de los Grandes Lagos cabeceando en el oleaje,
  con rociones; con `sky: storm` lluvia y relámpagos), `bridge` (puente de mando: capitán con el micrófono de la radio, timón, radar
  y ventanas al mar; la cámara se balancea), `seabed` (el pecio partido en dos en el fondo, haces de luz y foco de ROV), `mine` (galería de mina con mineros con casco sobre un
  montículo, de cara a cámara; `level: [inicio, fin]` 0–1 = el agua sube, `breach: true` = chorro de agua al fondo, `air: true` = tubería
  de aire comprimido con burbujas), `drillsite` (perforación de rescate de noche: torre, camión, focos, rescatadores; `capsule: true` = la
  cápsula sube por el pozo con flashes de prensa), `ditching` (avión de pasajeros en un río con skyline de ciudad; `landing: true` = baja
  planeando y se posa con espuma, `rescue: true` = pasajeros en las alas y ferris llegando).
- `sky`: `night` (defecto), `dusk`, `day`, `storm` (en cabina: relámpagos). `cam` (matiz de la deriva dentro de cada plano): `push` (defecto), `orbit`, `drift`, `still`.
- **Planos (2-12-2026):** el motor corta la cámara en cada beat y como mucho cada 2 s (`cutaway/engine/shots.py` → `visual.shots`);
  cada decorado tiene ~9 encuadres (general, detalles propios, primer plano, contrapicado, laterales, picado) y nunca repite el mismo
  seguido. Cada plano entra rápido (0,45 s) y deriva despacio. No hace falta escribir nada en el episodio. Vista previa, render y QA
  rechazan cualquier plano de más de 2,2 s.
- `alert: true` = luz roja intermitente (en cabina, aviso WARN). `lost: s` (solo `atc`) = la estela del radar se apaga en ese segundo.
- Cada **beat**: `{on, head?, hi?, tone?, hi_tone?, date?, screen?, flash?}`.
  - `head` (blanco) + `hi` (rojo por defecto), ≤22 caracteres cada uno. Tonos: white, red, yellow, ice, grey.
  - `date`: `{big ≤10 («01:21», «JUL 2015»), small? ≤24 («March 8, 2014»)}` — tarjeta dorada bajo el titular.
  - `screen` (persiste en los beats siguientes; `null` la quita y vuelve el decorado nítido):
    - `transcript`: `{title?, lines: [{time?, who, text}] (≤5), after? («No further contact»)}` — la última línea se escribe a máquina.
      **Cada `text` debe aparecer tal cual en una claim de la escena** (el validador lo comprueba): nada de diálogos inventados.
    - `report`: `{agency, title, lines (≤5), hl?: [índices]}` — página de informe oficial con líneas subrayadas en amarillo.
      **Cada línea debe aparecer tal cual en una claim de la escena.**
    - `file`: `{title, fields: [{k, v}] (1–4), stamp? ≤12 («Confirmed», «Missing»), icon: plane|ship|train|person}` — ficha con sello.
    - `news`: `{paper? (cabecera inventada genérica, nunca un periódico real), date?, headline ≤48, body? ≤260}`.
  - Una escena `framing` (sin claims) no puede mostrar pantallas.
- Sonido automático: ambiente por decorado (radio en la torre, motores en cabina, mar, hangar, reloj en el despacho), barrido en
  cada titular, golpe en `hi` rojo, `flash` y al entrar cada pantalla, tecleo en transcripciones, alarma con `alert`.
- **Render**: WebGL por software (`--gl=swangle`, lo añade el motor solo si hay escenas `inv`). Desde el 1-12-2026 el 3D se dibuja a media
  resolución interna (`Q = 0.5` en Inv3D.tsx, escalado por CSS; textos en HTML a resolución completa): ~35 % menos tiempo en local. Antes era mucho más lento: ≈14 s de render por
  segundo de vídeo en local y ≈49 s en el runner de Actions (Edmund Fitzgerald, 50 s → 41 min de Remotion) frente a ≈6 s del corte
  transversal. Pendiente de optimizar (menos sombras, render 3D a menor resolución) antes de usarlo a diario.
- Vista previa: `REMOTION_BROWSER_EXECUTABLE=/usr/bin/google-chrome python -m cutaway.engine.preview cutaway/tests/fixtures/inv_demo_mh370.json`.

### Cuándo usar investigación
Misterios y casos con **pistas**: desapariciones (MH370, vuelo 19, barcos fantasma), causas que se descubrieron con pruebas
(caja negra, restos, informe oficial), últimas palabras documentadas, investigaciones que duraron años. Estructura recomendada:
gancho con la hora exacta → la última prueba → giro («But…») → la pista que lo cambia todo → estado de hoy + pregunta.

## Tres reglas de historia (Luis, 1-12-2026) — obligatorias desde los episodios del 2-12-2026
Sacadas de un análisis de dos vídeos de la misma cuenta y la misma voz: 39 mil vistas frente a 3 millones. El validador las comprueba.
1. **Primeros 5 s: algo está pasando y hay riesgo.** No un plano quieto con una pregunta. La escena 1 necesita acción visible
   (`world`: `fx` o un actor con `action`/`emote`; `inv`: `alert`, `sky: storm`, `lost` o un beat con `flash`; `info`: `graphic` en el primer beat).
2. **A quién le pasa: un protagonista.** Campo `"protagonist": {"name": "Captain Ernest McSorley", "goal": "llevar el barco y a sus 28 hombres a puerto"}`.
   Persona o grupo con nombre (no «29 men» ni «the ship»), con algo que quiere o arriesga. Se nombra en la narración de las 2 primeras
   escenas y vuelve en las 2 últimas (cómo acaba para él). Mejor alguien a quien apoyar: el que no se rinde, el que nadie creyó, el que salva a otros.
3. **La respuesta, al final.** Campo `"promise": {"line": "<frase de las 2 primeras escenas>", "payoff": "<id de escena>"}`.
   La promesa («One detail explains everything», «Only one thing kept them alive», «Investigators found it 30 years later») se oye en los
   primeros ~10 s; la escena `payoff` está entre las 2 últimas, lleva `reveal: true` y trae un dato nuevo (un claim que no salió antes).
   Entre medias, nada que adelante esa respuesta. Compatible con `ending_first`: se puede contar el desenlace (qué pasó) y guardar el porqué o el cómo.


## Escenarios del 3D: catálogo y fondos que cambian (2-12-2026)
Norma de Luis: «en los vídeos de avión siempre es la misma mesa, la misma pantalla… en los cambios de plano también debería cambiar el fondo».
- **Catálogo**: `cutaway/engine/locations.py` (BASES). ≥50 SITIOS distintos por formato (las variantes de luz/color no cuentan). Los nuevos se escriben en `cutaway/render/tools/scen_<familia>.py` (piezas de `InvProps.ts`) y se vuelcan con `python tools/scen_<familia>.py`: AIRE, MAR, TIERRA, CIUDAD (más los comunes `desk`, `press`, `crisis`).
  Cada escenario base tiene variantes `base-n` (paleta, luz, clima, ángulo de cámara y distribución `lay`). Hoja de contacto:
  `python -m cutaway.engine.locsheet air|sea|land|city|<base>… --out out/locsheet` (render local, sin Actions).
- **`visual.set`** puede ser cualquier escenario base de `spec.json → inv_sets` (p. ej. `cabin`, `inflight`, `runway`, `terminal`, `crashsite`, `tracon`,
  `engineroom`, `corridor`, `liferaft`, `helo`, `port`, `radioroom`, `roadbridge`, `rail`, `dam`, `plant`, `refinery`, `mountain`, `cave`, `forest`,
  `street`, `rubble`, `atrium`, `highrise`, `subway`, `hospital`, `citymap`, `courtroom`, `newsroom`, `press`, `crisis`).
- **Automático**: `timeline.dress()` alterna en cada escena el escenario principal (planos pares) con escenarios relacionados con la historia
  (planos impares; `related` en BASES), con fundido de 0,3 s al cambiar. Cada episodio usa su propia variante de cada escenario
  (dos vídeos seguidos nunca repiten variante). El cielo de la escena (`sky`) manda sobre el de la variante.
- **Control**: `run` y `review` bloquean si el vídeo tiene menos de 10 sitios distintos o un escenario sin `loc` (`tests/test_locations.py`).
- Opcional por escena: `"inserts": ["inflight", "cabin"]` fija qué escenarios se intercalan; `"inserts": []` no intercala ninguno.
- Episodio: `"world": "air"|"sea"|"land"|"city"` fuerza el formato si no se deduce bien de los escenarios.


### Lo que se narra se ve: `stage` (19-12-2026)
Si la frase cuenta una acción (casarse, que te detengan, un juicio, un funeral, un parto, una graduación, un despido, pagar en caja, una
cita, un premio, salir en las noticias, un mitin, un concierto, una fiesta, el médico, una barbacoa, un ejército), el beat de esa frase
lleva `"stage": "wedding"` (catálogo y pasos en `render/src/stages.json`). Un beat por paso (`"wedding:vows"`, `"wedding:rings"`,
`"wedding:kiss"`) = un cambio de plano: general, el objeto de cerca, la pareja. El protagonista no anda en ese beat. `"stage_partner"`:
pieza del kit como pareja. `"shows": "<acción>"` solo si el escenario hecho a mano ya la enseña entera. El validador rechaza la escena
que narra una acción del catálogo sin montarla.

### Cámara dinámica en el humor 3D (12-12-2026)
Papel que se lee (24-12-2026): pieza `["paper", 0, 1, 0, {"of": "note|receipt|letter|fine|list", "text": ["WE NEED", "*TO TALK", "- MOM"], "title": …, "stamp": …}]` en el sitio y `"insert": "paper"` en el beat; lo sostiene el protagonista. Con `"on": "fridge|door|wall"` queda pegado ahí.

Cada beat sobre un `toon_*` puede llevar `"cam"`: `whip`, `orbit`, `spin`, `track`, `crane`, `dutch`, `vertigo`; con `"insert"` también `crash` (zoom de choque) y `push`. Variar el movimiento en cada beat; el validador rechaza nombres desconocidos y acercamientos sin `insert` (Earl nunca pasa de 1/3).
