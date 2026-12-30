# ORYNAX (YouTube-autopilot) — guía para Claude Code

Responde a Luis en español. Proyecto: Shorts verticales de HUMOR en 3D con Rocco el mapache (desde el 13-12-2026; antes true crime y terror).

## Motor común (Luis, 13-12-2026): ORYNAX produce HUMOR con personaje propio con el mismo motor que Mayday Atlas
- `motor/` = motor común copiado de disaster-shorts-lab/disaster-autopilot (versión en `motor/MOTOR_VERSION`). NO se edita aquí:
  `motor-sync.yml` lo sobrescribe cada día. Las mejoras del motor se hacen en el repo de Mayday Atlas (o se proponen allí).
- De ORYNAX son solo `motor/channel.json` (marca, cuentas, hashtags, `humor.narrator`, `humor.voice`) y `motor/episodes/`.
- Flujos: `motor-render.yml` (render), `motor-publish.yml` (Buffer de ORYNAX), `motor-sync.yml` (actualizar motor). Lanzar renders
  desde `motor/` con `bash scripts/dev/launch_render.sh episodes/<id>.json` (tests + hoja de planos + preflight).
- **Retocar un vídeo ya hecho** (29-12-2026, Luis: «no tener que volver a renderizar un vídeo entero solo por 5 segundos»; `NORMAS.md` §49 en el repo del motor): desde `motor/`, `python -m cutaway.engine.retouch <trozo del nombre>`
  (qué ha cambiado y sus fotos), `--lanza` (dibuja solo eso y une el resto), `--ver` (cómo va; al acabar, vídeo y antes/ahora). Nunca un render entero por un cambio pequeño. `--cambiar` lo pone en lo programado: solo con el sí de Luis.
- El motor antiguo (`video_engine/` de la raíz) queda como estaba; los vídeos nuevos de humor van por `motor/`.
- **Confirmar que cada vídeo salió (13-12-2026):** después de la hora de salida, `motor-buffer-status.yml` (input `episode`, solo lectura)
  da por red `status` (`sent`) y `externalLink`; las producciones lo lanzan con una comprobación `send_later` unos minutos después de la hora,
  pasan el episodio a `published` en `_produced.json` con los enlaces y se los mandan a Luis. Borrar lo programado: `motor-buffer-delete.yml`.
- **Reparto (Luis, 13-12-2026): Claude PRODUCE ORYNAX** (idea, episodio, escenarios, render, QA, publicación, aviso a Luis), igual que
  Mayday Atlas. **Guiones (Luis, 21-12-2026: «a partir de ahora los guiones los generas tú; las IAs gratis no hacen buenos guiones»):
  idea y guion los escribe Claude**, en los vídeos de verdad y en las pruebas de TikTok e Instagram (cola en `motor/episodes/cola/`;
  norma completa al principio del CLAUDE.md del motor). ChatGPT ya no propone ideas ni guiones y `guiones/propuestos/orynax/` de la nave
  ya no es el punto de partida. Arranque: un vídeo de prueba para Luis
  y, cuando lo apruebe, 3 vídeos al día con producciones programadas y aprobación por defecto. Normas del humor: las del motor
  (CLAUDE.md de disaster-autopilot), con Rocco (voz Puck) en lugar de Earl.

## ⭐⭐⭐ HOY, 20-12-2026: RECREAR VÍDEOS VIRALES (Luis, 10:10; MANDA sobre la serie del videojuego en las 3 producciones de hoy)
Cada salida de Rocco (18:00, 20:30, 23:00) recrea un vídeo viral ya analizado plano a plano: su ficha está en el repo del motor
(disaster-autopilot) en `ideas/virales/2026-12-20-rocco-<hora>-*.md`. Se copia la construcción (duración, planos y sus tiempos, cámara,
gancho, escaladas, giro, final, ritmo) con una historia, chistes y personajes NUESTROS con Rocco; nunca la narración ni los personajes de
otro canal. Todo el detalle en «HOY, 20-12-2026: RECREAR VÍDEOS VIRALES» del CLAUDE.md del motor.

## ⭐⭐ SERIE «SE COME ALGO RARO → HÉROE DE VIDEOJUEGO INVENTADO» (Luis, 19-12-2026 18:43: «haz más vídeos de este estilo»)
Vale para las producciones que quedan del 19-12 (ORYNAX 23:00, Earl 00:00) y TODAS las del 20-12, en los dos canales, salvo que Luis diga otra cosa
(manda sobre la dirección del 18-12 de zaza/alcohol). Idea: la primera sin `usado_por` de `ideas/serie/*.json` del canal (márcala con
`"usado_por": "<episode_id>"` al usarla; las pruebas automáticas también tiran de ahí). Misma construcción que el de las setas: algo raro que
se come (seta brillante, perrito de gasolinera, muestra gratis sin etiqueta, burrito de 11 minutos, chicle brillante, galleta de la suerte)
→ `stage: powerup` → traje `hero` + gráfico `arcade` → espiral de 4–5 giros sin sentido → jefe final con `stage: boss_fight` y `arcade mode boss`
→ final que no tiene nada que ver. Mismas prohibiciones de Mario/Nintendo y de juegos reales. Cada vídeo, además de los 3 sitios del videojuego
(`toon_mushroomwoods`, `toon_pixelworld`, `toon_bosslair`; reutilizarlos se justifica en `"set_reuse": {"mushroomwoods": "serie del héroe de videojuego inventado", …}` — clave SIN `toon_` y motivo de 20+ letras, si no el validador lo rechaza), lleva el sitio
real de SU historia (gasolinera, almacén, cocina, centro comercial, restaurante… del kit). Varía el jefe (casero, encargado, HOA, guarda del
centro comercial, la cuenta…), los giros y el final; nunca dos iguales.

- **Vídeo que falla = se sube igual y se avisa** (Luis, 22-12-2026 19:26, norma fija en los DOS canales): ningún vídeo se queda sin subir. Antes de avisar se prueban todas las vías: Buffer (premium en los dos canales) y, en Earl, la API de YouTube (`youtube_via=direct`; ORYNAX aún no tiene API). Ojo con el tope de Buffer para Shorts de YouTube: **3 por canal en 24 h móviles** (el 22-12 Papá Noel de Earl rebotó porque las 00:00 salieron tarde y duplicadas; el 4.º de ORYNAX también): si un vídeo choca, se reprograma unos minutos después de que caduque el más antiguo de las 24 h, o por la API. Y SIEMPRE un mensaje a Luis cuando algo falla, diciendo qué falló y cómo quedó.

## Mapa
- `video_engine/` motor: `generator.py` (orquestador), `animation_director.py` (escenas vivas), `sound_design.py`,
  `motion_qa.py`, `visual_gate.py`, `retention.py` (guion/historias), `qa_score.py` (QA por niveles), `learning/` (estadísticas), `config.yaml`. Render Remotion en `video_engine/render3d/src/` (`Scene2D.tsx`,
  `Composer.tsx`, `Living.tsx`, `Board2D.tsx`). Docs: `video_engine/LIVING_SCENES.md`, `TOOLING.md`, `AV3.md`, `ACTOR2D.md` (personajes, acciones, vestuario).
- `assets/orynax/` biblioteca visual (props, fondos por capas, personajes base, UI) generada por `tools/asset_factory/`; ver `assets/orynax/README.md`. No editar SVG a mano.
- `publisher/` publicación (YouTube, Buffer, Cloudinary, aprobaciones). `storyboards/*.json`, `library/<caso>/`.
- `.github/workflows/video-engine.yml` producción diaria (cron) y pilotos (`experimental: true`).
- Salidas de render: rama `renders` (`renders_out/` = producción, `experiments/` = pilotos). No está en `main`.

## Leer barato (el contexto se relee en cada turno: un archivo grande leído una vez se paga cientos de veces)
- Nunca leas enteros: `Scene2D.tsx` (65 KB), `Composer.tsx` (42 KB), `publisher/backlog_v2_storyboards.py` (64 KB),
  `music.py` (33 KB), `scene_director.py`, `generator.py`, `Board2D.tsx`, `Scene3D.tsx`, `animation_director.py`, `Living.tsx`.
  Primero `grep -n` para localizar, luego `sed -n 'A,Bp'` o Read con offset/limit del tramo que necesitas.
- Storyboards (~30 KB): extrae solo lo necesario, p. ej.
  `python3 -c "import json;d=json.load(open(F));print([s['scene_id'] for s in d['scenes']])"`.
- No abras `package-lock.json`, `node_modules/`, MP4 ni manifests completos de `renders` (usa `python3 -c`/`jq` para campos).
- Salidas de comandos: limita con `| tail -n 20`, `-q`, `--log=error`. Para vídeo, revisa hojas de contacto (1 imagen)
  en vez de muchos fotogramas sueltos.
- Una vez leído un fragmento, no lo vuelvas a leer: trabaja con lo que ya está en el contexto.

## Pruebas (no repetir lo que no ha cambiado)
- `scripts/dev/test_cached.sh` — pytest rápido + `tsc`; se salta cada parte si sus archivos no cambiaron desde la
  última pasada verde. `--force` para repetir. Lento (integración ~45 s): `scripts/dev/test_cached.sh --slow`.
- Renders completos (10–15 min) solo cuando cambia algo visual y ya pasan las pruebas; para iterar usa fotogramas
  sueltos (`npx remotion still … --frame=N`).

## Modelos y subagentes
- Tareas mecánicas (localizar código, resumir un log de Actions, listar archivos): subagente `orynax-explorer`
  o `ci-log-reader` (Haiku, solo lectura). Su informe es lo único que entra en el contexto principal.
- Arquitectura, depuración compleja, decisiones sobre vídeo o publicación: modelo principal.

## Límites
- No publiques, no toques `publisher/approvals/` ni MP4 aprobados, no hagas push a `renders` salvo pilotos.
- Sin servicios de pago ni credenciales en el código. **Instrucción actual de Luis (22-11-2026): las mejoras completadas del motor se integran directamente en main y se prueban después.** No publicar ni alterar vídeos aprobados sin orden explícita.
- Consumo de Claude: `scripts/dev/claude_usage_report.sh` (ccusage, local y sin red).


## Narrative Evidence Engine v2 (22-11-2026)
- Diez módulos Remotion reales en video_engine/render3d/src/NarrativeEvidence.tsx,
  conectados a Board2D.tsx, evidence_scenes.py y evidence_motion.py.
- Para los próximos storyboards, seleccionar scene.narrative_evidence con
  objective + idea + nodes + relations y afirmaciones por claim_id y fuente.
  Ver video_engine/INTERFACE.md y NARRATIVE_EVIDENCE_ARCHITECTURE.md.
- Evitar paneles sin contenido narrativo: nunca convertir board.links=[0,1]
  en relación real. El renderizador no muestra esos enlaces legacy.
- No inventar cartas, fechas, citas, rutas, planos ni conexiones históricas;
  rechazar los módulos v2 cuando no existan datos sustentados.
- La compilación y los tests de fotogramas sintéticos no sustituyen
  inspección editorial de un vídeo real antes de publicarlo.


## Autoría de guion y planificación de recursos (24-11-2026)

Antes de escribir plan.json para un guion nuevo: `python -m video_engine.story_builder library/<case_id> --planning-context`.
Este comando lee el guion y devuelve el catálogo vivo de escenas, objetos, acciones, duración natural, sonidos y claims ya verificados. Úsalo en el mismo proceso de autoría (sin TTS ni render).

- Primeras 5–8 palabras: anomalía o hecho documentado que abre una pregunta específica. Nada de saludo, fecha de relleno ni falsa promesa.
- Un avance informativo por beat: hecho, contexto indispensable, descubrimiento, contradicción documentada, desenlace real. No imponer un giro si no existe.
- Una frase debe tener un sujeto visual y un disparador literal; para Stickman el constructor conecta las anclas actor_action únicas con el director de rig cuando son compatibles.
- Elige el plano por el hecho y no por cuotas de animación: acción para hechos físicos, panel de evidencia para datos y documentos, plano de contexto cuando realmente sea necesario.
- No recortes detalles necesarios para encajar en 35/60 segundos. Conserva las bandas solo para experimentos A/B explícitos.
- Si falta una animación o recurso, mantenlo en visual_requirements y deja que el preflight existente lo identifique antes de iniciar gasto. No inventar acciones.
- Revisar el guion de forma editorial ANTES de construir; el constructor no reescribe afirmaciones históricas automáticamente.
