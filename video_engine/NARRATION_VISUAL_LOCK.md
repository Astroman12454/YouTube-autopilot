# ORYNAX — Narration-to-shot lock (v1)

**Regla de producción:** cada frase que se escucha debe tener un sujeto visual
concreto, relacionado con ESA frase y con sus afirmaciones verificadas. Un
decorado apropiado para el caso no es una justificación suficiente.

## Activación

- Todo storyboard nuevo generado con `story_builder.build` marca
  `provenance.narration_visual_lock_required = true`.
- En `production_readiness.run`, cualquier producción real
  `true_crime` con `asset_preflight_required = true` activa la exigencia
  automáticamente; no basta con omitir el campo.
- Los previews históricos `test_only = true` conservan su estado privado y
  los proyectos antiguos permanecen inspectables. Esto **no** concede
  autorización de publicación.
- Se comprueba antes de TTS/render y de nuevo contra los módulos de evidencia
  realmente entregados al renderizador. Ninguna comprobación sustituye ver el
  MP4 final.

## Contrato por frase

Para cada escena, el autor debe escribir
`narration_visual_lock.beats`: **un elemento por oración pronunciada**,
en el mismo orden de la narración. El texto `quote` debe coincidir
literalmente con la oración del segmento correspondiente. El programa no
crea anclajes automáticamente ni inventa recursos.

Ejemplo para un plano documental de Julia Wallace (el texto del guion y el
claim_id son deliberadamente idénticos a la frase que se comprueba):

```json
{
  "narration_visual_lock": {
    "beats": [
      {
        "quote": "Menlove Gardens East did not exist.",
        "claim_ids": ["c05"],
        "anchors": [
          {
            "function": "nonexistent_address",
            "kind": "evidence_node",
            "id": "n_address",
            "claim_id": "c05"
          }
        ]
      }
    ]
  }
}
```

Ese plano debe contar, además, con un `narrative_evidence` válido cuya
`nodes[]` incluya `n_address` enlazado a `c05`. El motor recompila el
módulo usando el texto de `claims[]` y sus fuentes; no acepta una
etiqueta inventada en el JSON ni un mapa con la dirección inexistente.

Para una toma física con llamada telefónica puede utilizarse:

```json
{
  "quote": "A phone call came before Wallace arrived.",
  "claim_ids": ["c12"],
  "anchors": [{
    "function": "communication",
    "kind": "prop",
    "id": "phone",
    "claim_id": "c12"
  }]
}
```

Aquí `phone` debe estar realmente en `staging.spec.items` y ser el sujeto
principal elegido mediante `visual_story.subject` o
`staging.brief.primary_subject`. Un escritorio antiguo sin teléfono visible
no satisface el contrato.

## Funciones admitidas

- `communication`: llamada/mensaje comprobado; teléfono protagonista o
  nodo `communication` de evidencia validada.
- `nonexistent_address`: inexistencia verificada; documento o declaración
  de origen verificado. Nunca una calle genérica o un punto inventado.
- `judicial_outcome`: condena, absolución o revocación; evento/documento
  judicial de fuente comprobada. Un tribunal como decorado no basta.
- `spatial_fact`: distancia/lugar explícito; nodo con afirmación de
  distancia real, sin atribuir recorridos policiales o del agresor.
- `unresolved`: resultado no esclarecido; nodo `unknown` o declaración.
- `physical_detail`: un hecho concreto fuera de las categorías anteriores,
  con términos comunes al texto del claim y sujeto físico verdaderamente
  relacionado con la frase. Una mesa, una ventana o un teléfono ajeno al
  acontecimiento no se consideran pruebas visuales.

Si una oración expresa varias ideas —por ejemplo, «hubo una llamada y la
dirección no existía»— debe suministrar anclajes **distintos para cada una**.
Cuando un solo plano no puede expresar ambas, dividir el segmento en dos
tomas y usar el tiempo que necesite cada una, sin imponer cortes de seis
segundos. El motor no rellena la ausencia de una prueba con imágenes genéricas.

## Reglas de bloqueo importantes

`NVL_MISSING`: sin contrato; `NVL_COVERAGE`: oraciones sin correspondencia;
`NVL_QUOTE`: frase parafraseada o de otra escena; `NVL_CLAIMS`: el claim
no se narra en ese segmento; `NVL_UNRELATED_CLAIM`: claim real pero no
apoya la idea; `NVL_NOT_RENDERED`: sujeto ausente, genérico o sustituido;
`NVL_IDEA_MISSING`: falta mostrar una de las ideas pronunciadas.

La coincidencia semántica usa criterios deterministas y conservadores. Una
comprobación estructural satisfactoria **no garantiza** por sí sola que el
vídeo final resulte expresivo o legible: hay que seguir revisando las tomas.
Las historias cuyos elementos son difíciles de representar deben rediseñar su
storyboard; no se inventan acciones, pruebas, rostros ni material de archivo.

## Prueba rápida sin render

```sh
python -m pytest -q video_engine/tests/test_narration_visual_lock.py
```
