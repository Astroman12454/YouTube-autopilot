# AV3 · Integración de tecnologías audiovisuales open source (20/11/2026)

Rama: `feature/av-tech-integration` · Estado: **activado por defecto** a petición de Luis (`config.yaml → animation.enabled: true`,
`animation.av3: true`). Red de seguridad: si un plano AV3 falla al renderizar, se repite con el plan v2 (sin su sonido AV3)
y el manifest lo avisa (`animation.av3_fallbacks`).
Encargo: «ORYNAX — integración de tecnologías audiovisuales open source». Objetivo: mejorar los MP4, no el proceso.

## 0. Auditoría previa (qué ya existía y no se duplica)

| Necesidad | Ya resuelto por | Decisión |
|---|---|---|
| Composición final, render por plano | Remotion 4.0.545 (`render3d/`) | Se mantiene como motor final |
| Cámara por fotogramas clave, paralaje fondo/primer plano | `Living.cameraAt`, `Scene2D` | Se reutiliza tal cual (mismo encuadre en A y B) |
| Acciones narrativas sincronizadas con la palabra | `animation_director.py` + `Living.tsx` | AV3 se aplica **encima** del plan v2, no lo sustituye |
| Etalonaje, grano, viñeta, polvo | `Grade.tsx` | Se reutiliza |
| Efectos sintetizados, fondos, ducking | `sound_design.py`, `sfx.py`, `editor.final_mix` | Se añaden eventos nuevos al mismo catálogo |
| Planos quietos, repetición, pico verdadero | `motion_qa.py` | Se complementa con OpenCV (no lo reemplaza) |
| 3D / WebGL | Three.js 0.180 + `@remotion/three` **ya instalados** (solo los usaba `Scene3D`) | Se usan ahora también en los planos 2D |

Defectos del motor actual encontrados en la auditoría (visibles en el piloto `…-03-en-on`):
1. **Rejilla duplicada y mal colocada** (s08, s04): `_target` convierte la `y` de las piezas de pared con otra fórmula que
   `Composer` → la rejilla animada cae ~350 px por debajo de la dibujada, y además en otra capa de paralaje.
2. **Dos balsas** (s09): `raft_drift` se dibuja encima de la balsa estática del escenario.
3. **Reflector que sale de la luna** (s07): origen por defecto (0,86; 0,16) junto a la luna de `Sky` (860; 260).
4. **Incoherencia narrativa** (s08): «West stayed behind because his ventilator opening was **not ready**» → v2 abre la rejilla.
5. Siluetas rígidas y solapadas: `Person` solo anda/está de pie; tres figuras a 200 px se funden en un bloque.

## 1. Tabla de tecnologías evaluadas

| Tecnología | Licencia (comprobada) | Encaje con Remotion | Coste | Decisión |
|---|---|---|---|---|
| **Remotion** 4.0.545 | Remotion License: gratis para particulares y empresas ≤3 empleados; si no, licencia de empresa (LICENSE.md del repo) | — | 0 | **Se mantiene** como compositor final |
| **Three.js** 0.180 + **@remotion/three** 4.0.545 + R3F | MIT / MIT | Oficial, determinista (`ThreeCanvas` avanza por fotograma) | 0; render WebGL por CPU (`--gl=swangle`) | **Integrado** (capa atmosférica de los planos 2D) |
| **OpenCV** (opencv-python-headless 5.1) | Apache-2.0 | Fuera del render (QA) | 0; ~3 s por vídeo corto | **Integrado** (QA opcional, `cv_qa.py`) |
| **FFmpeg** 6.1 | LGPL/GPL (binario del sistema, ya usado) | Ya es la base del montaje | 0 | **Ampliado**: mezcla igualada en sonoridad, hojas de contacto y comparativas |
| PixiJS 8.23 | MIT | Sin integración oficial; habría que sincronizar su ticker a mano | 0 | **Descartado**: duplica la capa WebGL que ya da Three.js (otro contexto WebGL por fotograma = más tiempo) |
| Lottie (lottie-web 5.13 / @remotion/lottie) | MIT / Remotion License | Oficial y determinista | 0 | **Aplazado**: no hay activos Lottie; crearlos exige After Effects/LottieFiles. Útil si un diseñador produce una biblioteca de documentos/mapas animados |
| Blender | GPL (los .blend/renders generados no heredan GPL) | Indirecto (pre-render de activos) | 0, pero CPU: Cycles en 4 vCPU es demasiado lento para render por vídeo; EEVEE sin GPU no es fiable en Actions | **No instalado** (no probado en esta sesión). Uso recomendado: generar *offline* hojas de sprites/poses reutilizables, nunca en la producción diaria |
| Motion Canvas 3.17 | MIT | Es otro motor de render con su propia línea de tiempo | 0 | **Descartado**: sustituiría a Remotion sin ventaja técnica |
| Rive (rive-wasm 2.52, @remotion/rive) | Runtime MIT; editor propietario | Oficial | El README del runtime dice «Free exports play a short Rive splash screen; paid plans export without it» | **Descartado**: con el plan gratuito los .riv llevan pantalla de Rive → exigiría plan de pago. (rive.app no resolvió desde este entorno: precios no verificados) |
| GSAP 3.15.1 | «Standard 'no charge' license» (npm); no es licencia OSI. gsap.com no resolvió desde aquí: condiciones no leídas | Posible con `timeline.seek(frame/fps)` | 0 | **Descartado**: no aporta nada que no den `interpolate`/`Easing`/`spring` de Remotion, y añade una licencia propietaria |

## 2. Instalado y motivo
- **Ninguna dependencia nueva en Node**: Three.js, R3F y `@remotion/three` ya estaban en `package.json`.
- **opencv-python-headless** (Python, `requirements.txt`): QA de movimiento con flujo óptico. Opcional: si falta, se omite.

## 3. Componentes implementados (biblioteca reutilizable)

| Pieza | Archivo | Qué hace |
|---|---|---|
| Atmósfera WebGL (fondo) | `render3d/src/Atmos.tsx` → `AtmosBack` | **Agua** con oleaje en perspectiva, reflejo de luna con destellos, espuma de orilla y **estelas** que siguen a la balsa; **bancos de niebla** con volumen (fbm); **luces lejanas** que titilan |
| Atmósfera WebGL (frente, mezcla *screen*) | `Atmos.tsx` → `AtmosFront` | **Haz volumétrico** (reflector con barrido, polvo dentro del haz, foco caliente); **bombilla que oscila** con charco de luz en el suelo; **luz de ventana** en bandas; **motas de polvo** que brillan solo dentro de la luz; **bruma cercana**; **lluvia con 3 capas de profundidad** |
| Iluminación dinámica | `Atmos.tsx` → `SwingShade`, `AtmosProps` | La sombra sigue a la bombilla que oscila; torre del reflector y bombilla dibujadas |
| Figuras articuladas | `render3d/src/Rig.tsx` → `RigFigure`, `clips` | Esqueleto con cinemática directa, pies apoyados en el suelo, filo de luz (rim light). Clips: andar agachado, remar de rodillas, forzar con los brazos en alto, respirar |
| Acciones nuevas | `Rig.tsx` (registradas en `Living.tsx`) | `figures_cross` (siluetas que cruzan), `raft_launch` (balsa con remeros que se aleja y empequeñece), `grate_stuck` (rejilla que tiembla, suelta polvo y **no** cede) |
| Capas de profundidad | `Scene2D.tsx` (solo si `animation.av3`) | cielo/horizonte/suelo → agua WebGL → piezas del escenario → personajes → luz/bruma WebGL → gráficos → etalonaje |
| Director AV3 | `video_engine/av3.py` | Reglas genéricas por lugar y vocabulario: elige atmósfera, corrige los defectos 1–4, sustituye figuras por siluetas articuladas, genera sonido por evento |
| Sonido por evento | `sound_design.py` | `footstep_gravel`, `paddle_splash`, `water_push`, `grate_rattle`, `searchlight_on`, `foghorn` + panorama fijo por evento (`pan`) |
| QA OpenCV | `video_engine/cv_qa.py` | % de movimiento dentro de la escena (restando la cámara estimada por RANSAC), velocidad y tirones de cámara, saltos, tramo quieto, nitidez, contraste, luminancia → `manifest.qa_live.cv` |
| Banco A/B | `video_engine/experiments/ab_alcatraz.py`, `stills.py` | Reproduce planos del piloto con el mismo plan y audio; mide tiempo y memoria (RSS de todo el árbol de procesos) |

**Sincronía audio-imagen**: el sonido no se «estima»; `av3.py` calcula cada pisada/palada/tirón con la misma fórmula de
fase que `Rig.tsx` (`t = at + (k − fase)·periodo`). Comprobado en fotogramas: la salpicadura aparece en el fotograma del
efecto y se desvanece en los 2–3 siguientes. Un test verifica la fórmula.

Cobertura de categorías pedidas: escenarios (agua, exteriores nocturnos, prisión/interiores con bombilla, oficinas y
habitaciones con luz de ventana, calles con lluvia); objetos (rejilla, balsa, torre, bombilla); personajes (4 clips);
ambientes (lluvia, niebla, bruma, polvo, agua, reflejos, luces); cámara (se conserva la de v2: push, reveal, pans,
parallax); sonido por acción. **No** implementado: puertas, documentos, cartas, relojes, mapas y vehículos nuevos
(siguen las versiones v2, que ya existían).

## 4. Prueba comparativa: Alcatraz s07–s09 (tejado → West se queda → balsa en la bahía)

Mismo storyboard (`2026-11-19-alcatraz-escape-1962-03-en`), mismas duraciones (3,73 + 4,03 + 3,95 s del piloto), mismo
plan v2 de cámara, misma narración+música (extraídas del MP4 del piloto). B añade su bus de efectos y se iguala en
sonoridad a A (−14,4 LUFS). Render local en 4 vCPU / 15 GB (equivalente a un runner de Actions), Chromium headless.

Archivos (`docs/av3_ab/`): `alcatraz_A_motor_actual.mp4`, `alcatraz_B_motor_av3.mp4`, `alcatraz_A_vs_B_lado_a_lado.mp4`
(audio de B), `hoja_contacto_A.jpg`, `hoja_contacto_B.jpg`, `hoja_contacto_A_sobre_B.jpg`, `medidas_qa.json`,
`metrics_A.json`, `metrics_B.json`, `s0*.anim.json` (plan AV3 de cada plano).

### Medidas

| Métrica | A (motor actual) | B (AV3) | Lectura |
|---|---|---|---|
| Tiempo de render (3 planos, 11,7 s) | **109 s** | 222 s | B ≈ 2× más lento |
| Pico de memoria (árbol de procesos) | 3,1 GB | 2,8 GB | Similar (dentro del ruido) |
| Movimiento dentro de la escena (OpenCV, sin cámara) | 25,5 % | **32,9 %** | s07 36→50 %, s09 25→36 %, **s08 16→13 % (baja)** |
| Evolución por plano (`motion_qa`, 0–255/s) | s07 13,5 · s08 6,6 · s09 7,2 | s07 13,8 · s08 11,8 · s09 11,2 | B evoluciona más en s08 y s09 |
| Planos quietos > 2 s | 0 | 0 | Igual |
| Tirones de cámara (judder) | 0,040 | 0,030 | Igual cámara; diferencia pequeña |
| Saltos no intencionados | 0 | 0 | OpenCV marca el parpadeo `flicker` de s07 (intencionado, presente en ambos) |
| Nitidez (varianza laplaciano) | 164 | 187 | B algo más definido (agua, ciudad) |
| Contraste / luminancia media | 29,3 / 49,4 | 33,4 / 41,2 | **B es más oscuro** (más contraste) |
| Pico verdadero / sonoridad | −1,4 dBTP / −14,4 LUFS | −1,4 dBTP / −14,5 LUFS | Igualados a propósito |
| Eventos de sonido ligados a acciones | 3 (heredados del piloto) | 3 + 24 nuevos (pisadas, palas, tirones, reflector) | |
| Defectos 1–4 de la auditoría | presentes | corregidos | Ver hoja A sobre B |

### Valoración (con evidencia y límites)
- **Coherencia narrativa**: B mejor de forma verificable: la rejilla de West no se abre («not ready»), hay una sola balsa
  y se aleja de la orilla, el reflector sale de una torre. Comprobado en la hoja de contacto.
- **Personajes y objetos**: B tiene figuras que realizan acciones (cruzar agachados, remar, forzar); en A son bloques
  estáticos solapados. Las siluetas de B siguen siendo esquemáticas (palos gruesos): mejor que A, lejos de animación profesional.
- **Profundidad e iluminación**: B tiene agua con reflejo, niebla sobre el horizonte, luces lejanas y luz que se mueve.
- **Naturalidad del movimiento**: la cámara es la misma (diferencias de *judder* mínimas). El movimiento de personajes
  es cíclico y algo mecánico.
- **Peores en B**: render ×2; imagen más oscura (las siluetas negras se pierden en s07 al acercarse la cámara);
  en s07 la cámara *reveal* heredada de v2 corta a las figuras por abajo; s08 tiene menos movimiento local que A
  (la rejilla de A gira y cae; la de B solo tiembla, que es lo correcto narrativamente).
- **No comprobado**: no he visto ni escuchado los vídeos en tiempo real; la revisión es por fotogramas, métricas y
  medición de audio. La mezcla de B reutiliza el audio del piloto, que ya lleva los efectos v2 (p. ej. el rascado de la
  rejilla en s08 coincide con el primer tirón de B). Un piloto real de AV3 en Actions tendrá narración nueva (otra toma TTS).
- Conclusión prudente: **B es mejor en coherencia, acción de personajes y atmósfera; es peor en coste de render y algo
  en legibilidad por oscuridad.** Que el espectador lo note solo se puede confirmar viéndolo y con datos de retención.

## 5. Pruebas de funcionamiento
- `python -m pytest -c video_engine/pytest.ini video_engine/tests -q -m "not slow"` → **51 passed** (45 previas + 6 AV3:
  interruptor, v2 intacto con AV3 apagado, catálogo Python↔TSX, coherencia y sincronía en Alcatraz, sonidos y panorama,
  OpenCV distingue movimiento de escena de zoom).
- Integración con proveedor mock (`-m slow`): **1 passed**. Publicador: **103 passed** (no se tocó).
- `npx tsc -p .` sin errores.
- Regresión del motor anterior: fotograma de A renderizado con el código nuevo frente al render previo → PSNR 43 dB
  (idéntico salvo compresión).

## 6. Riesgos pendientes
1. **Tiempo de render ×2** en planos con atmósfera (≈ +7 min en un vídeo de 43 s: ~17 min por vídeo en Actions, dentro
   del límite de 75 min; viable para 2 diarios, pero sin margen si se suman ilustraciones IA).
2. **WebGL por CPU (SwANGLE)** en Actions: probado aquí con Chromium headless 4 vCPU; **no** probado aún en un runner de
   GitHub. Si falla, el plano falla y el motor reintenta; mitigación: `ORYNAX_AV3=off`.
3. Imagen más oscura en B: revisar la exposición de siluetas (subir el filo de luz o aclarar el suelo) antes de producción.
4. Las reglas AV3 se han ajustado sobre Alcatraz; en otros casos (calles, oficinas) solo se ha probado el plan, no el render.
5. Licencia de Remotion: gratuita mientras ORYNAX sea un particular o empresa de ≤3 empleados.
6. GSAP y Rive: condiciones de sus webs no leídas (no resolvían desde este entorno); descartados por motivos técnicos de todos modos.

## 7. Uso
- Producción diaria: AV3 activo por configuración (cron sin inputs → manda `config.yaml`).
- Piloto sin riesgo: Actions → **Video Engine** → Run workflow → `experimental: true`, `animation: on`, `av3: on`.
  Se guarda en `renders/experiments/<ep>-on-av3/` y nunca es publicable. `av3: off` en un lanzamiento manual lo apaga solo para ese vídeo.
- Local: `ORYNAX_AV3=on python -m video_engine.generator <storyboard> --provider render3d …`
- Vuelta al motor anterior: `animation.av3: false` (solo escenas vivas v2) o `animation.enabled: false` (motor v1 completo),
  o las variables `ORYNAX_AV3=off` / `ORYNAX_ANIMATION=off`. Con AV3 apagado no cambia
  ni un campo del plan v2 (test `test_av3_off_leaves_v2_plan_untouched`) ni el dibujo (PSNR).
- Reproducir la comparativa: descargar `on_final.mp4`, `on_manifest.json`, `on_subs.srt` del piloto
  (`renders:experiments/2026-11-19-alcatraz-escape-1962-03-en-on/`) a una carpeta y ejecutar
  `python -m video_engine.experiments.ab_alcatraz --ref <carpeta> --out <salida>` (`--reuse` solo remezcla).
- Añadir una atmósfera: tipo en `Atmos.ATMOS_TYPES` + uniforme/shader + `av3.ATMOS` + regla en `av3.enhance`.
  Añadir una acción con personajes: entrada en `RIG_WORLD` + línea en `WORLD` de `Living.tsx` + `av3.RIG_ACTIONS` +
  sonido con la misma fórmula de fase. Los tests de catálogo fallan si falta una de las partes.

## 8. Recomendaciones para la siguiente fase
1. Piloto AV3 completo en Actions (`experimental: true`, `av3: on`) para medir tiempo real y validar SwANGLE en el runner.
2. Exposición: filo de luz más ancho y suelo algo más claro en exteriores nocturnos; cámara *reveal* que no corte figuras.
3. Optimizar render: un solo lienzo WebGL cuando no hay agua, 3 octavas de ruido en vez de 4, atmósfera a 0,4× de resolución.
4. Más clips del rig (trepar, correr, girarse, sentarse a escribir) y objetos articulados (puertas con bisagra real, cajones).
5. Lottie solo si hay un diseñador que produzca activos reutilizables (documentos, mapas) con licencia propia.
6. Blender *offline* para una biblioteca de poses/sprites con iluminación real, nunca en la producción diaria.
7. Medir retención (vídeos con y sin AV3) antes de activarlo por defecto.
