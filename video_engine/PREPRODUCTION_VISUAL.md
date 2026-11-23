# ORYNAX — investigación visual y contrato de preproducción (2026-11-23)

**Objetivo:** elegir historias que podamos contar con paisajes, sujetos, material,
movimiento y sonido *reales dentro del motor*, no solo guiones interesantes. Los
recursos se comprueban antes de consumir Gemini TTS, API de vídeo o minutos de
Remotion. No atribuir culpabilidad sin verificación ni recrear violencia gráfica.

## Flujo integrado

1. **Investigación de hechos.** Buscar fuentes fiables e independientes, guardar
   `sources`, `claims`, fechas y estado judicial, y evitar confundir hipótesis con
   hechos. `publisher/research_scout.py` añade a cada ficha
   `visual_preproduction`. Si el caso ya figura en la biblioteca de 20 crímenes,
   muestra sus cinco escenarios disponibles y la lista de modelos; si no,
   devuelve **NEEDS_VISUAL_DESIGN**, nunca un falso «listo».
2. **Desglose de producción.** Por cada frase decidir lugar, época, atmósfera,
   personaje, acciones físicas, objetos visibles, efectos y fuentes. La escena
   debe tener `visual_requirements` y un `recipe` específico; los términos
   narrativos NO hacen aparecer objetos en el compositor por arte de magia.
3. **Completar materiales.** `video_engine/production_contract.py` conecta las
   recetas conocidas con la geometría real. Solo coloca objetos de contexto
   permitidos cuando la planificación incluye posición, escala y evidencia.
   Si se requiere una acción o modelo inexistente, pide implementarlo:
   **no sustituye una escena por una oficina genérica** ni inventa pruebas.
4. **Control previo.** `story_builder.py` genera
   `<storyboard>.preproduction.json` y marca las nuevas producciones como
   `asset_preflight_required`. `generator.py` revisa de nuevo antes de
   iniciar el director de IA, la voz o la renderización.
5. **Producción y revisión posterior.** Solo después se renderiza el vídeo.
   Hay que comprobar fotogramas reales, tamaño y colisiones, movimientos,
   sincronización, narración y sonido. **Aprobar assets no equivale a
   aprobar el vídeo o su publicación.**

## Ejemplo del plan de una escena

```json
{
  "shots": {
    "s03": {
      "shot_type": "reconstruction_3d",
      "setting": "Lake Bodom wooded lakeshore, Finland, June 1960",
      "recipe": "lake_campsite",
      "camera": "pan_left",
      "figures": [
        {"cast_id": "camper_a", "start": [-0.5, 0.1], "walk_to": [-0.2, 0.1]}
      ],
      "visual_requirements": {
        "recipe": "lake_campsite",
        "backdrop": "water",
        "props": ["tent", "pine", "rock"],
        "cast_ids": ["camper_a"],
        "actions": ["actor_walk"],
        "sound_cues": ["water_lap"],
        "evidence_claim_ids": ["c03"]
      }
    }
  }
}
```

Se permiten listas vacías de personajes, acciones y sonidos **si la decisión
es explícita**; no todas las escenas necesitan una persona ni gestos. Las
acciones solicitadas deben existir en el catálogo, estar vinculadas a
afirmaciones verificadas y poder ejecutarse con un personaje situado en el plano.

## Operaciones

- Inventario histórico preliminar sin render:
  `python -m video_engine.production_contract --case lake-bodom-1960`
- Validar y completar decorados existentes, sin gastar créditos:
  `python -m video_engine.production_contract storyboards/episodio.json --strict --out /tmp/completo.json --report /tmp/inventario.json`
- Construir storyboard desde la investigación:
  `python -m video_engine.story_builder library/caso --out storyboards/episodio.json`.
  Se escriben el storyboard y un inventario de errores; el comando devuelve
  código de error si faltan recursos esenciales.
- Pruebas: `python -m pytest -q video_engine/tests/test_production_contract.py`
  y `python3 -m unittest discover -s publisher -p test_research_scout.py -v`.

## Contrato de sonido sincronizado (23/11/2026)

En el mismo paquete de investigación cada plano incluye `sound_cues`.
`video_engine/audio_contract.py` se ejecuta después del director de
animación, antes de los fotogramas Remotion y sus cargas de render.

- **Movimiento y contacto:** los pasos, cierres, escritura, trabajo, toma y
  depósito de objetos deben aparecer en la lista `animation.sfx` al mismo
  instante que el gesto del rig, con una tolerancia máxima de ~1 fotograma
  a 30 fps. Un sonido no puede justificarse solo escribiendo su nombre en
  el storyboard.
- **Paisaje:** el ruido del agua solo se admite cuando el decorado contiene
  agua visible. Se admite música de tensión editorial diferenciada de hechos.
- **Superficies:** las pisadas en un decorado `generated` usan el suelo real
  de `staging.spec.floor.style` (hierba, tierra, piedra, madera); ya no el
  valor genérico `setting=generated`.
- **Seguridad:** los efectos fuera de tiempo, los sonidos de contacto
  fantasmas y los modelos de sonido inexistentes bloquean el render real.
  Un plano documental estático no debe tener foley de una acción inexistente.
- **Control:** `manifest.json` recibe `audio_sync_qa` con eventos y avisos;
  la publicación permanece pendiente de revisión audiovisual.

Pruebas sin generar vídeo: `python -m pytest -q
video_engine/tests/test_audio_contract.py
video_engine/tests/test_synced_audio.py`.

## Responsabilidad y control de costes

Los fallos muestran códigos `ASSET_SOURCE`, `ASSET_BRIEF`, `ASSET_SET`,
`ASSET_RECIPE`, `ASSET_MISSING_MODEL`, `ASSET_MISSING_PROP`,
`ASSET_ACTOR`, `ASSET_ACTION`, `ASSET_SOUND`, `ASSET_BACKGROUND`
y otros, con acción correctiva. Nunca se pagará por una escena que la
auditoría ya sabe que es incompleta.

Los modelos procedurales verdaderamente nuevos siguen requiriendo código en
`render3d/src/Composer.tsx` (objeto) o `ActorActions.tsx`/
`animation_director.py` (acción), y sus pruebas de humo. El sistema puede
detectar la necesidad y completar recetas preexistentes; **no puede
considerar creado un modelo que todavía no existe**.

El flujo del lago Bodom queda en `workflow_dispatch` manual para no
consumir los nuevos créditos de GitHub Actions accidentalmente. La
publicación continúa bloqueada hasta la aprobación del propietario.
