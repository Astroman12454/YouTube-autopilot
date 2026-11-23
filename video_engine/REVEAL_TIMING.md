# ORYNAX — revelaciones narradas y dirigidas por palabra

**Qué cambia respecto al director existente:** este ya sincroniza algunas
acciones con palabras y anima fichas documentales. La nueva capa permite
elegir deliberadamente cuándo la cámara dirige la atención a un elemento
físico importante, *dentro* de una reconstrucción, sin que se confunda
una panorámica con una aparición inventada de pruebas.

Ejemplo de plan de producción:

```json
{
  "reveal_contract_version": 1,
  "shots": {
    "s03": {
      "visual_story": {
        "role": "discovery",
        "subject": {"kind": "prop", "id": "tent"},
        "claim_ids": ["c03"],
        "why_this_image": "The existing tent establishes the recorded campsite.",
        "reveal_beats": [
          {
            "mode": "camera_attention",
            "trigger": "tent",
            "subject": {"kind": "prop", "id": "tent"},
            "claim_id": "c03"
          }
        ]
      }
    }
  }
}
```

1. **Antes de TTS:** un preflight requiere que el texto diga exactamente
   `trigger`, que el hecho esté verificado y que el sujeto dibujable
   exista en el decorado. Máximo dos cambios de atención por escena y
   al menos uno por episodio que opte por este sistema.
2. **Tras la voz:** calcula el instante con `words.json`, verificando la
   frase contigua en vez de adivinar el momento por su longitud. La
   cámara **no inicia el acercamiento hasta que se pronuncia** la palabra
   y hace un movimiento suave y limitado hacia el objeto.
3. **Restricciones:** nunca sustituye seguimiento de actores, coreografía
   manual, movimientos físicos ni sonidos. Si falta sincronización o
   el encuadre no es seguro, bloquea la producción para revisión.
4. **Sin pruebas falsas:** el objeto **ya está dibujado** durante el
   plano; se mueve la atención, no aparece una prueba o un sospechoso.
   Los módulos `evidence_motion` de documentos conservan su trabajo.
5. **Salida:** `manifest.reveal_preproduction` y
   `manifest.timed_attention`, con tiempos de voz y fotogramas clave.

Código: `video_engine/reveal_timing.py`.
Pruebas sin vídeo: `pytest -q video_engine/tests/test_reveal_timing.py`.

**La generación/publicación de vídeos sigue prohibida hasta autorización.**

**Calidad de alineación:** `audio_led_timing` guarda el método real de
`word_timings` (`whisper` o `proportional`). Los planes temporales solo
aceptan `whisper`; si el motor recupera una temporización proporcional,
la ejecución queda bloqueada para revisión antes de gastar en fotogramas.

**Confirmación por palabra:** `narration.py` ahora almacena en
`words.json` qué tokens fueron emparejados directamente con Whisper.
La interpolación de subtítulos nunca se utiliza como prueba de una
revelación sincronizada. Una frase con cualquier token interpolado
se detiene con `REVEAL_UNCONFIRMED_WORD` antes del render.

**Correcciones de precisión (23/11/2026):** si un trigger aparece varias
veces en la misma frase, se exige `occurrence` (1, 2, etc.) en el beat;
si no se especifica, la producción se devuelve a revisión. La palabra
seleccionada debe estar confirmada directamente por Whisper: un segundo
acierto verificado nunca sustituye silenciosamente a un primero interpolado.
Los índices confirmados se acumulan correctamente cuando hay varios segmentos
de narración asociados a una escena.

**Comportamiento atómico:** las cámaras se preparan para todo el episodio,
pero si falla una sola escena ninguna cámara cambia. Se mantiene la
versión previamente planificada y se informa del fallo. El zoom empieza
exactamente al pronunciar la palabra, no 0,24 segundos antes.

Ejemplo de segundo uso intencional de la palabra `tent`:

```json
{"mode":"camera_attention","trigger":"tent","occurrence":2,
 "subject":{"kind":"prop","id":"tent"},"claim_id":"c03"}
```

Estas salvaguardas se prueban sin crear MP4: `test_reveal_timing.py`.

**Lectura en pantalla:** tras terminar el cambio de cámara, el objeto
permanece enfocado al menos **0,35 segundos** antes de cortar. Los triggers
demasiado tardíos se rechazan en preproducción con `REVEAL_OUT_OF_WINDOW`.
El contrato no intenta modificar la velocidad real de la locución ni
eliminar palabras para encajar un zoom.
