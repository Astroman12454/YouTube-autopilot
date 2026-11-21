# Actor 2D: personajes con rostro, acciones con objetos y decorados por arquetipo

Activo cuando lo está AV3 (`config.yaml → animation.enabled` y `animation.av3`). Funciona en cualquier storyboard.

## Piezas
| Archivo | Qué hace |
|---|---|
| `render3d/src/Actor.tsx` | Cuerpo con volumen y tinta, rostro 3/4 (ojos que miran, parpadeo, cejas, boca, 5 expresiones), vestuario paramétrico (`Look`), IK de brazos, ciclo de marcha, poses de rodillas y sentado, modo silueta. |
| `render3d/src/ActorActions.tsx` | Acciones: `actor_idle`, `actor_walk`, `actor_talk`, `actor_phone`, `actor_point`, `actor_read`, `actor_take`, `actor_stash`, `actor_write`, `actor_work`. El objeto manda y las manos lo siguen (IK). |
| `render3d/src/Sets2D.tsx` | Arquetipos detallados: `gallery_interior`, `service_corridor`, `building_exit`, `period_room`, con detalles por época (`set_era`). |
| `render3d/src/Rig.tsx` | Coreografías AV3 (cruzar, remar, forzar rejilla); sus figuras se dibujan como Actor si la acción trae `looks`. |
| `video_engine/costume.py` | Aspecto por época, papel y rasgos documentados; mismo personaje = mismo aspecto en todo el vídeo. |
| `video_engine/actor_director.py` | `assign_sets` (antes del director visual) y `direct_scene` (dentro de AV3): acción por verbo, anclaje al objeto real del decorado, encuadre, sonido. |
| `video_engine/experiments/actor_gallery.py` | Fotogramas de planos reales de varios storyboards para revisión visual. |

## Cómo decide
1. Plano con personas (figuras del storyboard) o con decorado detallado → cada figura pasa a Actor en su posición (zona segura 0,24–0,76).
2. Verbo de la frase narrada → acción: coger, guardar, trabajar, escribir, teléfono, leer, señalar, hablar, caminar; si no, reposo con vida (mirada, peso, gestos).
3. Ancla al objeto del decorado compuesto: marco de pared, mesa/escritorio/mostrador, caja fuerte, caja… Si no hay objeto, no lo inventa en el aire: sale andando con él en las manos.
4. Si AV3 ya tiene una coreografía específica (tejado, balsa, rejilla), se conserva y sus figuras reciben el vestuario del reparto.
5. Siluetas obligatorias por rol editorial: siguen siendo siluetas, pero actúan.

## Añadir una acción
`ActorActions.tsx` (función pura de `(a, t)`) → entrada en `ACTOR_WORLD` y en `WORLD` de `Living.tsx` → nombre en
`actor_director.ACTOR_ACTIONS`, `av3.RIG_ACTIONS`, `providers/render3d.RIG_ACTIONS`, `animation_director.WORLD_ACTIONS`
→ regla en `choose_verb`/`direct_scene` con sus sonidos (misma fórmula de tiempo que el render). Los tests de catálogo
fallan si falta una parte. Revisión visual: `python -m video_engine.experiments.actor_gallery <dir> <storyboard>:<scene>@<s>`.

## Límites conocidos
- Personajes vectoriales de estilo ilustración plana: con rostro y acción, no pintados.
- Los decorados clásicos (`street_night`, `police_station`…) no exponen anclajes de muebles: allí las acciones con objeto
  usan el objeto en mano; en decorados compuestos (`generated`) sí se anclan.
- La conversación no sincroniza labios (la voz es de narrador), salvo al teléfono.

## Segunda tanda de acciones (ActorMore.tsx) y verificación visual
| acción | qué hace | parámetros clave |
|---|---|---|
| `actor_run` | carrera con fase aérea y brazos a 90°; al llegar a `x2` se para jadeando | `x`, `x2`, `period` (0,62 s) |
| `actor_look` | mira a otro lado, se gira en `at` (volteo de 0,3 s) y fija la vista en el objeto | `ox`, `oy`, `reveal`, `asset_file` (objeto opcional) |
| `actor_sit` | sentarse (`kind: sit_down`) o levantarse (`stand_up`) cargando el peso hacia delante; silla incluida | `dur` (1,3 s) |
| `actor_door` | alcanza el pomo (IK), la hoja gira sobre la bisagra, entra luz y da dos pasos al umbral | `ox` (puerta), `kind: dark` |
| `actor_window` | se asoma a una ventana nocturna (estrellas, vía láctea o calle); mano al alféizar si llega | `ox`, `oy`, `kind: sky/street`, `reveal` |
| `actor_examine` | sostiene un documento con las dos manos, lo acerca y reacciona en `reveal` | `kind: printout/papers/lib`, `mark` |
| `insert_printout` | inserto a pantalla completa: una pluma rodea `mark` y escribe `text` al margen (sin primer término del decorado) | `mark`, `text`, `reveal`, `scale` |
| `fx_signal` | ondas de radio de un punto del cielo a la antena y registro que se dispara: movimiento desde el fotograma 0 | `ox`, `oy`, `x`, `y`, `y2`, `at`, `dur` |

Regla: **una acción solo entra en producción después de revisar su hoja** (`python -m video_engine.experiments.action_sheet <dir> [acción…]`:
3 fotogramas por acción sobre decorados reales). Texto legible solo si es un dato real del caso (`mark`); el resto son barras.

El guion puede fijar la acción de un plano con `staging.actor_action` (solo tipos de `ACTOR_ACTIONS`) y su cámara con
`staging.actor_camera`. Planos sin personas con efecto/inserto: `scene.animation` con `version: 1` (el saneado conserva
`ox, oy, scale, reveal, period, amp, mark, seed`).

## Reparto por plano (regla editorial)
- Como mucho **2 personas** por plano (`MAX_PEOPLE`); las demás figuras del storyboard se descartan del plano.
- **Sin conversaciones cara a cara**: en «interrogó / preguntó», quien habla mira hacia fuera y el otro está detrás, a lo
  suyo (nervioso). Solo `actor_point` mira al señalado (la acción es identificarle). Gestos desfasados por semilla.
- Sin multitudes ni movimientos sincronizados; sin primeros planos de manos.
