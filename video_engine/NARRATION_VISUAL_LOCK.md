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

## Dirección temporal y montaje sincronizado (v2)

El **audio real** es el reloj del montaje, no los porcentajes de la toma.
`narration_choreography.apply` lee las palabras reconocidas directamente por
Whisper y convierte `narration_visual_lock.beats[].anchors` en acciones sobre
los elementos que **ya existen** en el renderizador.

- `kind=evidence_node`: el texto, nota, documento o fecha concreta entra
  al llegar su palabra. El sonido de la ficha reproduce el mismo fotograma.
- `kind=evidence_relation`: `id` usa `nodo_origen:nodo_destino`; un
  vínculo documental solo aparece cuando se narra la relación verificable,
  nunca por un retraso genérico fijo.
- `kind=prop`: la cámara se desplaza hacia la geometría existente cuando
  el narrador menciona el objeto, sin generar ni mover artificialmente un
  objeto o una persona.
- `kind=actor_action`: la narración exige una **acción física
  ya planificada y realmente entregada** (`id: actor_walk`, `actor_phone`,
  `actor_write`, etc.). El motor comprueba que la acción comienza cerca
  de la palabra pronunciada. No la sustituye por un zoom, no vuelve a
  inventar movimientos, ni modifica trayectorias, colisiones o efectos de
  contacto previamente validados.
- `trigger` es opcional y contiene palabras literales de esa oración:
  `"phone call"`, `"did not exist"`, `"specific connection"`. Sin
  `trigger`, se utiliza el **primer término confirmado** de la frase.
- No se añaden acciones de actor por una palabra sin prueba. Los movimientos
  físicos ya coreografiados conservan su cámara y las verificaciones de
  colisiones y sonidos existentes.

Bloqueos adicionales:
`CHOREO_UNVERIFIED_AUDIO` (alineación aproximada),
`CHOREO_TRIGGER_UNCONFIRMED` (marca interpolada),
`CHOREO_NO_READING_HOLD` (dato sin tiempo de lectura),
`CHOREO_OVERLAP` (dos conceptos simultáneos sin dirección concreta),
`CHOREO_UNSPOKEN_NODE` (prueba en pantalla no narrada),
`CHOREO_UNTIMED_RELATION` (enlace sin frase),
`CHOREO_PREMATURE_RELATION` (conexión antes de explicar sus componentes),
`CHOREO_PHYSICAL_CONFLICT` (movimiento de cámara incompatible).

Varios **segmentos de TTS independientes** dentro de una toma aún requieren
marcas absolutas verificadas: el motor bloquea ese supuesto y pide unir las
oraciones en un único segmento o aportar offsets reales, en lugar de
utilizar una estimación que desincronice el montaje.

Pruebas sin render:
```sh
python -m pytest -q video_engine/tests/test_narration_choreography.py
```

## Montaje entre tomas: cortes dictados por la narración

`video_engine/cut_director.py` toma la secuencia original de frases y
duraciones *audio_led*; no reorganiza acontecimientos, duplica escenas ni
introduce objetos para justificar transiciones.

- **Corte seco por defecto:** cambios de idea, entrada de una prueba, decisión
  judicial o continuidad dentro de la misma habitación. No se funde una
  ficha informativa justo cuando el narrador la está introduciendo.
- **Encadenado de 6 fotogramas (0,2 s) solo en cambios temporales reales:**
  la siguiente frase contiene una referencia temporal explícita, respaldada
  por un claim verificado y una fuente HTTPS. La nueva toma debe ser una
  reconstrucción sin movimientos físicos activos ni revelaciones durante
  los primeros 0,65 s. El motor comprueba que existen marcas reales de
  coreografía en esa toma; no deduce seguridad del título del episodio.
- **Continuidad de escena:** un `staging.continuity_id` idéntico en
  planos consecutivos fuerza un corte limpio. Los movimientos físicos
  completados conservan su cámara, recorrido y audio de contacto.
- **Tiempo de vídeo, voz y sonidos:** `editor.concat_directed` mide el
  número de fotogramas de cada clip normalizado y devuelve los inicios
  reales (incluido cualquier solapamiento de encadenado) al montaje de
  narración, SFX, música y control de cortes. Si un archivo difiere
  significativamente de su duración verificada, se exige revisión en vez
  de adelantar o recortar la voz para disimularlo.
- **FFmpeg:** cortes normales conservan la concatenación por copia
  de streams. Los encadenados justificados utilizan `xfade` para vídeo
  y `acrossfade` para el audio del clip. No se crea una transición negra
  artificial, ni se re-renderizan las animaciones 2D/3D por un cambio
  de corte.

La comprobación RGB posterior al vídeo tiene en cuenta el solapamiento
de una transición expresamente planificada, pero **sigue inspeccionando
las imágenes finales** antes de que el propietario pueda aprobar el vídeo.
La conformidad técnica no sustituye revisar el MP4.

Tests sin render de producción:
```sh
python -m pytest -q video_engine/tests/test_cut_director.py
```
