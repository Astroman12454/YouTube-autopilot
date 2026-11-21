# Retención, selección de historias y QA por niveles

## Guion (`video_engine/retention.py`)
`python -m video_engine.retention storyboards/<sb>.json` estima la duración (2,55 palabras/s, calibrado con pilotos narrados:
Mona Lisa estimada 41,5 s → real 40,2 s) y revisa: duración objetivo 25–35 s (R01), gancho ≤3 s (R02), gancho sin
contexto lento (R03) y con dato concreto (R04), frases ≤5,6 s (R05), giro en cada tramo 3–8 / 8–15 / 15–22 / 22–30 s (R06),
cierre con resolución o pregunta (R07), palabras repetidas (R08) y muletillas de IA (R09). Son **avisos**: orientan la
edición, no bloquean ni prometen retención. Va al manifiesto como `retention`.

## Selección de historias
`python -m video_engine.retention --stories` puntúa los storyboards: suma desaparición, misterio técnico/señal, fuga,
suceso extraño, objeto reconocible y reparto pequeño; resta robos de arte (ya repetidos), peleas, persecuciones, multitudes
y repartos grandes. Manifiesto: `story_fit`.

## Tarjeta QA (`video_engine/qa_score.py`)
Manifiesto: `scorecard`. Cinco niveles que no se mezclan:
1. técnico (automático) · 2. narrativo (automático, heurístico) · 3. validación visual automática (fotogramas vacíos,
planos quietos, movimiento propio frente a cámara, saltos, nitidez, repetición) · 4. **aprobación editorial: humana**,
el motor la deja en `PENDING_HUMAN` · 5. **autorización de publicación: humana**, siempre `NOT_AUTHORIZED` desde el motor.
Las métricas no ven manos raras, objetos que se atraviesan ni incoherencias con la narración: hace falta ver el vídeo.

## Aprendizaje con datos reales (`video_engine/learning/`)
`ledger.json` guarda observaciones por vídeo y plataforma a 24 h y 72 h, siempre con fuente. `record()` rechaza ventanas
no estándar, datos sin fuente o no numéricos. `summary()` no compara rasgos con menos de 8 observaciones y nunca afirma
causas. Datos iniciales: agregados del canal que dio el dueño el 2026-11-21 (sin ventana conocida).
