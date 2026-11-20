# Escenas vivas (motor v2): auditoría, arquitectura, uso y límites

Fecha: 20/11/2026 · Rama: `feature/video-engine` · Encargo: «ORYNAX — evolución completa del motor audiovisual».

## 1. Auditoría del motor actual (fase 0)

| Pieza | Dónde | Estado comprobado |
|---|---|---|
| Orquestación | `generator.py: run()` | Storyboard → director visual → imágenes IA (opcional) → `audio_led_timing` → render por escena → efectos/música → mezcla → QA → manifest. |
| Guion primero | `generator.audio_led_timing`, `narration._single_call_segments` | Una llamada TTS, cortes por frase con Whisper; cada plano dura su frase (`SEGMENT_LEAD_S` 0,12 s). Antes no se guardaban las marcas por palabra fuera de los subtítulos. |
| Lugares | `scene_director.py` (Gemini texto), `Composer.tsx`, `visual_kits.py` | Compone cada lugar con piezas paramétricas; kits por época y categoría. |
| Render | `providers/render3d.py: build_props`, `render3d/src/Scene2D.tsx`, `Still2D.tsx`, `Board2D.tsx` | Remotion por escena, secuencial. |
| Movimiento (antes) | `Scene2D` (cámara de un solo movimiento + golpe de entrada + cámara en mano), `Grade.tsx` (grano, polvo, parpadeo), figuras con `walk_to` | **No había acciones en el tiempo**: nada «ocurría» dentro del plano salvo el movimiento de cámara y alguna figura caminando. |
| Sonido (antes) | `sfx.py` | Efectos por tipo de plano (máquina de escribir, sello…), barrido en cortes y golpe inicial; sin relación con lo que se narra en reconstrucciones. |
| Mezcla | `editor.final_mix`, `music_gain_db` | Música medida (−10 LU), ducking; los efectos no se apartaban bajo la voz. |
| QA | `quality_check.py`, `visual_gate.py` | Puerta visual con fotogramas reales (negro, vacío, bordes). Sin métrica de evolución por plano ni de pico verdadero. |
| Pruebas | `tests/test_engine.py` | 37 rápidas antes de este trabajo. |

**Línea base medida** (Alcatraz `-03`, versión aprobada, SHA `8d5256e6…`): render 7–12 min por vídeo en Actions
(paso «Generar vídeo»), 30–70 s por plano; planos con 1,5–2,7 s sin evolución perceptible (`s01`, `s02`, `s07`, `s10`).

## 2. Diagnóstico

1. El plano solo cambiaba por la cámara: un movimiento continuo y uniforme no «cuenta» nada.
2. Lo que se narra no tenía reflejo visual en el momento en que se dice.
3. El sonido de las reconstrucciones era genérico (barridos), no de los objetos de la historia.
4. Los paneles quedaban congelados cuando terminaba su animación interna.

## 3. Arquitectura (implementada)

```
storyboard + marcas por palabra (Whisper)
        │
animation_director.py ── reglas deterministas ──► scene.animation (esquema tipado, saneado)
        │                                            camera[] · actions[] · ambient[] · sfx[] · bed
        ├──► render3d: Living.tsx (cameraAt, WorldActions, ScreenActions) dentro de Scene2D / Still2D
        └──► sfx.py → sound_design.py (efectos sintetizados + fondo ambiental) → editor (ducking bajo la voz)
                                                     │
                                       motion_qa.py → manifest.qa_live (movimiento, repetición, pico verdadero)
```

- **Esquema** (`animation_director.sanitize`): `camera` (≤6 fotogramas clave: t, zoom 1,02–1,6, x, y, ease),
  `actions` (≤3; tipos del catálogo; `at` dentro del plano), `ambient` (≤2), `sfx` (≤4), `bed`.
  Lo desconocido se descarta. Si el storyboard trae su propia `animation`, manda (saneada).
- **Sincronía**: `narration._single_call_segments` guarda `work/words.json`; el director coloca cada acción
  en el instante en que se dice la palabra que la motiva (primera mención), con `SEGMENT_LEAD_S` de desfase.
- **Cámara virtual** (`Living.cameraAt`): interpolación con curvas, límite de desplazamiento según el zoom
  para no enseñar bordes. Patrones: push, pull, pan izquierda/derecha, drift y *reveal* (se acerca al punto de la
  acción justo cuando ocurre). Nunca el mismo patrón en dos planos seguidos; el primero entra cerca y se abre.
- **Paralaje**: en `Scene2D` el primer plano se mueve 1,25× más que el fondo. En ilustraciones IA sin capas
  (`Still2D`) solo hay movimiento de cámara (no se separan capas automáticamente para evitar artefactos).
- **Reglas anti-repetición**: máximo 3 usos por acción y vídeo, penalización si se usó en el plano anterior,
  máximo 2 acciones por plano y separación ≥0,9 s entre ellas; ambientes por lugar, parpadeo solo en planos alternos.

### Biblioteca de acciones (`Living.tsx`)

| Mundo (se mueven con la cámara) | Pantalla (gráficos) | Ambiente |
|---|---|---|
| grate_open, door_open, raft_drift, vehicle_pass, shadow_pass, flashlight_sweep, searchlight_sweep, evidence_highlight, light_on, light_off, clock_spin, object_drop (tools/keys/bag/cash) | document_slide, letter_unfold, photo_drop, newspaper_spin, map_pin, connect_line, date_stamp (solo con texto del rótulo inferior, ya respaldado) | rain, fog_drift, smoke, water_shimmer, blinds_shadow, car_lights, flicker, embers |

### Diseño sonoro (`sound_design.py`)

17 efectos y 7 fondos sintetizados con numpy (deterministas, semilla fija; sin grabaciones de terceros → sin
licencias ni riesgo de parecer grabaciones históricas). Cada efecto se normaliza a −12 dBFS de pico y se aplica la
ganancia del plan; los fondos van a −36 dBFS RMS. El bus de efectos se aparta bajo la voz (sidechain 2:1).
Si una acción no tiene sonido adecuado, no suena nada.

## 4. Uso

- **Despliegue gradual:** apagado en la producción diaria (`config.yaml → animation.enabled: false`) hasta que Luis
  apruebe el piloto. Activarlo = poner `true` (un cambio de una línea).
- Volver al motor anterior: `animation.enabled: false`, variable `ORYNAX_ANIMATION=off` o, en Actions,
  `Run workflow → animation: off`.
- Piloto sin riesgo: `Run workflow → experimental: true`. Se guarda en `renders/experiments/<ep>-<on|off>/`
  (el publicador solo mira `renders_out/`) y el manifest lleva `experimental: true` y `ready_for_publish: false`.
- Informe por vídeo: `manifest.animation` (plan por plano) y `manifest.qa_live` (movimiento, repetición, audio).
  Saturación (pico verdadero > −0,5 dBTP) bloquea; planos quietos > 2 s generan aviso.

## 5. Límites y riesgos

- Las acciones se superponen a la ilustración; no «saben» dónde está cada objeto dibujado salvo que el director
  visual haya puesto la pieza (p. ej. el reloj o la cama). Algunas posiciones son por defecto.
- La calidad de base de los lugares vectoriales sigue siendo el límite principal. Las ilustraciones IA gratuitas
  (Cloudflare) siguen sin activarse: faltan los secretos `CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_API_TOKEN`.
- Un piloto con y sin animación usa dos llamadas TTS distintas: la narración no es idéntica (duración ±3 s).
- La selección de acciones es por palabras clave: frases sin vocabulario visual reciben solo cámara/ambiente.
- La métrica de movimiento mide evolución, no calidad: no demuestra más retención. Eso solo se verá con datos reales.
- Render ~35 % más lento en el piloto (12 min frente a 9 min); viable para dos vídeos diarios.

## 6. Piloto Alcatraz (fase 5) — resultados medidos

Mismo storyboard (`2026-11-19-alcatraz-escape-1962-03-en`), mismo código; solo cambia el interruptor. Ambos en
`renders/experiments/` (`…-off` = A′, `…-on` = B). El MP4 aprobado (`renders_out/…-03-en`, SHA `8d5256e6…`) no se tocó.

| Métrica | A′ motor anterior | B escenas vivas |
|---|---|---|
| Paso «Generar vídeo» en Actions | 9 min 04 s | 10 min 36 s (primer intento 12 min 13 s) |
| Duración | 42,06 s | 42,87 s (otra toma TTS) |
| Planos con >2 s sin evolución | 1 (s10) | 0 |
| Cambio medio en 1 s (0–255, por plano) | 3,4–11,9 | 4,9–16,0 |
| Acciones narrativas | 0 | 9 (7 tipos, ninguna >2 veces) |
| Sincronía con palabra | — | sí (words.json de Whisper) |
| Pico verdadero / sonoridad | −1,3 dBTP / −14,5 LUFS | −1,4 dBTP / −14,8 LUFS |
| Puerta visual | pasa | pasa |

Pruebas: 45 rápidas + 1 de integración (mock completo) en verde; `tsc` sin errores; renders locales de planos con
acciones revisados fotograma a fotograma; pilotos completos en Actions revisados por hojas de contacto (1 fps).
**No** se ha visto ni escuchado el vídeo entero en tiempo real: la revisión audiovisual completa queda para Luis.

## 7. Siguiente capa: AV3 (experimental)
Atmósfera WebGL (Three.js), figuras articuladas, acciones nuevas y sonido por evento sobre este mismo plan.
Apagado por defecto (`animation.av3: false`). Ver `video_engine/AV3.md`.
