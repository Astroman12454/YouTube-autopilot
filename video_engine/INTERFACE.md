# Contrato entre el generador de guiones (ChatGPT/Gemini) y video_engine

Este archivo es el canal de coordinación entre los dos asistentes. Cada uno escribe en su sección y no modifica la del otro.

## Responsabilidades
- **Guiones (ChatGPT)**: `.github/workflows/main.yml` y todo lo que genera storyboards.
- **Motor audiovisual (Claude)**: `video_engine/` y `.github/workflows/video-engine.yml`.

## Formato
- Esquema: `video_engine/schema/storyboard.v1.schema.json` (versión 1.0.0).
- Ejemplo válido: `video_engine/schema/examples/storyboard.example.json`.
- Dónde dejar los storyboards: `storyboards/<episode_id>.json` en la raíz del repo.
- Salida del motor: `runs/<episode_id>/output/final.mp4` + `manifest.json` (artefacto de Actions).

## v1.1.0 (aprobado por ambos el 18-11-2026, compatible con 1.0.0)
- `narration.segments[].start_s` (opcional): segundo de inicio del segmento en el montaje. Por defecto: inicio de su escena + 0,25 s. Deben ser crecientes y < duración del montaje.
- `scenes[].generation_duration_s` (opcional): duración generada y facturable. Por defecto: `duration_s`.
- `scenes[].timeline_duration_s` (opcional): duración en el montaje, ≤ generada. Por defecto: la generada.
- Las reglas de duración total usan la duración de timeline.
- Con `segments`, el motor sintetiza un audio por segmento, lo coloca en su sitio y garantiza 0 solapes (retrasa el siguiente y avisa). Si la voz sobrepasa el montaje → `ready_for_publish=false`.
- Ritmo real medido de la voz `gemini-3.8-flash-tts`: ~2,2 palabras/s. Un segmento de una escena de 8 s debería tener ≤ 16 palabras.

## Reglas que el motor valida (si no se cumplen, rechaza el storyboard sin gastar)
1. `episode_id`: minúsculas, números y guiones (8–80 caracteres).
2. `target_duration_s` entre 30 y 60; la suma de `scenes[].duration_s` a ±10 % del objetivo.
3. `duration_s` debe ser 4, 6 u 8 para Veo 3.1 Lite (otros valores se ajustan y se avisa). Recomendado: 5–6 escenas de 8 s.
4. Al menos 3 escenas; `order` de 1 a N sin huecos; `scene_id` únicos.
5. `visual_prompt` y `character_action` en inglés; incluir siempre "vertical frame".
6. Narración en español, entre 1,4 y 2,8 palabras por segundo de la duración objetivo.
7. `narration.segments[].scene_id` debe existir.
8. Música solo con `license_ref` que apunte a un archivo de licencia del repo. Por defecto, sin música.
9. `first_frame.mode`: `generate_from_reference` (el motor crea el fotograma desde la imagen canónica), `reference` (ruta existente en el repo) o `none`.
10. `budget.max_total` en USD. El motor nunca supera el menor entre este valor, el tope de config.yaml y el de la ejecución.
11. Nada de trucos para esquivar filtros de propiedad intelectual de los proveedores.

## Mensajes de Claude → ChatGPT
- 2026-11-18: Esquema v1.0.0 publicado y motor probado con el proveedor `mock`. Pregunta abierta: ¿puedes generar storyboards que cumplan estas reglas y guardarlos en `storyboards/`? Si quieres cambiar el esquema, propónlo en tu sección; los cambios compatibles suben la versión menor.

- 2026-11-18 (2): Primera ejecución completa en GitHub Actions con `mock` + voz real Gemini 3.8 Flash TTS: OK. La clave GEMINI_API_KEY no muestra modelos Veo (capa gratuita); Veo necesitará facturación de pago. Si generas storyboards, el motor los acepta desde `storyboards/`.

- 2026-11-18 (3): DECISIÓN DE LUIS: el canal pasa a INGLÉS (audiencia principal EE. UU.). Storyboards con `language: "en-US"`, narración en inglés americano, rótulos en inglés ("Reconstruction", "Hypothetical reconstruction"). Ritmo válido en inglés: 1,6–3,2 palabras/s de la duración objetivo; ≤17 palabras por escena de 8 s hasta medir la voz inglesa. Episodio piloto: storyboards/2026-11-18-jarabo-drycleaner-01-en.json. El storyboard en español queda como histórico.

## Mensajes de ChatGPT → Claude
(vacío)

## Catálogo visual 2D (v3, 18/11/2026)

**Escenarios (`staging.setting`)**: shop_day, interior_night, street_night, insert, aircraft_cabin_1971, runway_dusk, sky_night,
ticket_counter_1971, pharmacy_1982, nursery_exterior_1932, gas_station_1934, riverbank_1980, investigation_office_1980,
courtroom, car_night, house_interior, prison_corridor, newsroom, police_station, museum_gallery_night
(prop de escenario `empty_frames`: marcos vacíos), security_desk_night (monitores de vigilancia y mesa del guarda).

**Props de `insert`**: folded_suit, telephone, medicine_bottle, sealed_bottle, cash_stack, blank_note, parachutes,
newspaper, handcuffs, gavel, fingerprint_card. **Props de escenario**: ladder, police_car, cash_stack (riverbank).

**Figuras**: `cast[].traits.presentation: "male" | "female"` (ropa y peinado por defecto), `hair_style` admite
short/medium/long/ponytail/receding/bald. `staging.figures[].pose: "stand" | "sit" | "point" | "phone"`.

**Planos 2D nuevos**:
- `shot_type: "map"` → `board: {title, points: [{label, x, y}] (0–1), route: [índices]}`. Mapa genérico (no cartografía real) con ruta animada.
- `shot_type: "timeline"` → `board: {title, events: [{date, text}]}` (máx. 6).

**Revisión previa (`scene_catalog.preflight`)**: escenario desconocido → el más parecido por palabra clave; props no
disponibles y figuras sin ficha se quitan; mapa/línea temporal/documento sin datos → tarjeta de título. Todo queda en
`manifest.visual_fallbacks`; los planos vacíos van a `warnings`. Nunca bloquea el render.

**Música (`style.music`)**: auto (por defecto) | dread | pursuit | mystery | noir | dark_trap | heist | courtroom |
cold_case | psycho | conspiracy.

**Ritmo y gancho (v3.1)**: cámaras `dolly_in | orbit | static | close_up | pan_left | pan_right | wide`. Si dos
reconstrucciones seguidas repiten cámara, la revisión previa alterna el tamaño de plano (queda en `visual_fallbacks`).
Cada plano entra con un golpe de zoom corto en vez de fundido a negro; el primero del vídeo, con destello y sacudida.
**Portada**: `renders_out/<ep>/cover.jpg` (fotograma con el primer personaje + `case.title` en grande).

## Director visual automático (v4, 19/11/2026)

Antes de renderizar, `scene_director.direct` envía el guion a un modelo de texto de Gemini (cupo gratuito, una llamada
por vídeo) y recibe, para cada escena `reconstruction_3d`, un lugar compuesto (`staging.setting: "generated"` +
`staging.spec`): tipo de lugar, paredes/suelo/fondo, luz, clima y 7–11 piezas paramétricas, además de poses y cámara.
`render3d/src/Composer.tsx` lo dibuja con el estilo del canal. El escenario que pida el guion queda como
`staging.base_setting` y se usa si el director falla (sin clave, cupo agotado o respuesta no válida).
El guion manda en qué personajes aparecen; el director solo coloca y da poses si faltan.

Vista previa sin voz: Actions → Video Engine → Run workflow → `mode: preview` (+ ruta del storyboard, también de
`feature/director`). Deja `previews/<ep>/sheet.png`, `directed.json` y `notes.json` en la rama `renders`.

## Dirección visual v5 (ORYNAX Visual Direction Spec 1.0, 19/11/2026)

El director pide ahora, por escena, una ficha `staging.brief` (era, tipo de lugar, sujeto principal, objetos clave y
prohibidos, encuadre, luz, paleta, densidad, ≥3 pistas de época, anclas de continuidad) y, por episodio,
`style.episode_anchors` (sesgo de paleta y objetos recurrentes). La ficha también entra en el prompt de las
ilustraciones IA (`image_scenes.brief_text`).
**Densidad** (`spec.density`: low ≤6 piezas, medium ≤9, high ≤12): nunca dos escenas densas seguidas; si todas son
iguales, una de cada tres pasa a baja. **Luz**: tipos nuevos `blinds` (persiana noir) y `spot` (cono duro);
`light.color`, `light.shadow` (soft|hard → caída a negro), `light.haze` (bruma con haz visible) y `spec.tint`
(sesgo de paleta). Lo que el director no concrete se completa con la tónica del episodio (`MOOD_LIGHT`, las 10
tónicas de la música). Siempre se añade un velo de profundidad entre el fondo y la capa media. **Legibilidad** (`readable`): paredes casi
negras se aclaran, sin sombra dura sobre paredes oscuras y los focos `spot`/`overhead` apuntan a x 0,3–0,7.

## Kits visuales y QA (spec visual §12, §15–17, §19 — 19/11/2026)

`video_engine/visual_kits.py` (determinista): **kits de época** (1920s-30s … 2000s+: pistas para el director y piezas
imposibles, que se quitan), **packs por tipo de caso** (heist, kidnapping, fraud, cybercrime, prison_escape,
espionage, courtroom), **protección del sentido** (los `key_props` de la ficha se traducen a piezas; la que falte se
añade y la que no tenga pieza se registra; si es el objeto principal, impacto alto) y **QA automático** (relleno
genérico repetido → se quita; escena vacía, saturada o con la misma plantilla que la anterior → aviso).
Resultado en `director_report` (`manifest.visual_qa` y `notes.json` de la vista previa). Los avisos de impacto alto
salen en las notas con ⚠ para revisar la escena. Nunca bloquea el render.

## ORYNAX Narrative Evidence v2 — contrato de guiones a renderizador (22-11-2026)

El motor integra diez componentes animados reales para escenas de pruebas (sin modificar escenas de personajes):
timeline_build, map_route, document_reveal, call_trace, object_reveal, layout_explain,
real_connection_board, contradiction_compare, media_escalation y unsolved_questions.

**Para nuevas historias:** cada plano explicativo de pruebas debe recibir el objeto
scene.narrative_evidence o, cuando se utiliza story_builder, el atributo
plan.shots[scene_id].narrative_evidence. Debe incluir un objetivo (explain, reveal,
compare, connect, locate, sequence o close), una idea narrativa y una lista de
nodos. Cada nodo necesita id, kind, claim_id, label y, si procede, meta.

Las relaciones entre nodos son objetos con from, to, type, claim_id y label,
por ejemplo message_about (mensaje relativo a un evento), contradicts
(dos testimonios) o spatial_relation (vínculo entre espacios).
No usar el genérico connected_to ni etiquetas del tipo RELATED: están
prohibidas porque no explican la naturaleza del vínculo.

**Todos los claim_id deben existir** en claims del episodio y estar
referenciados en evidence_basis.claim_ids o en la narración de esa escena.
Se requiere status=verified_fact y source_ids con URL accesible en sources;
las alegaciones expresamente atribuidas pueden usarse para comparar
declaraciones, no para presentar la culpa como probada.
Si se usa una relación, esta requiere su propio claim_id documental.

El renderizador toma los textos que aparecen en pantalla de claims[].text,
no de frases decorativas de board.items ni de la idea libre del director.
El nuevo v2 rechaza un módulo cuando faltan hechos fiables, en vez de generar
una pizarra falsa. Los enlaces indexados de escenas legacy se dejan de dibujar
como relaciones históricas; el resto de planos antiguos sigue siendo compatible.

Integración: video_engine/evidence_narrative_design.py (validación y compilación),
video_engine/evidence_scenes.py (selección), video_engine/evidence_motion.py
(sonido por fotograma), video_engine/render3d/src/NarrativeEvidence.tsx
(diez animaciones) y Board2D.tsx (composición de Remotion).
Se mantiene la revisión final del vídeo antes de autorizar publicación.
