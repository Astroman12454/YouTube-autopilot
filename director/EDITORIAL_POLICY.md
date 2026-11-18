# Política editorial — Crímenes reales recreados en 3D

## Alcance
Documentales cortos en animación 3D sobre asesinatos y homicidios reales, con calidad de cine documental y narración factual. El carácter visual de una escena dramatizada **nunca** implica que se conozca exactamente cómo ocurrió.

## Investigación mínima para producir
- Identificar caso, jurisdicción, fechas, personas implicadas y estado judicial, solo si está confirmado.
- Documentar fuentes mediante URL, editor, fecha de publicación y fecha de consulta; distinguir documentos oficiales, periodismo contrastado y testimonios.
- Comprobar los hechos de alto impacto con una fuente primaria o dos fuentes independientes cuando sea viable.
- Evitar casos recientes de información incompleta si existe riesgo para víctimas, familiares o personas no condenadas.
- No usar acusaciones como hechos: reflejar explícitamente `presuntamente`, `según la fiscalía`, `según la sentencia`, etc.

## Reglas de escritura y storyboard
- No inventar pruebas, causas de muerte, motivaciones, diálogos, cronologías o acciones de personas reales.
- Diferenciar en el texto del guion entre `verified_fact`, `reported_allegation`, `unknown` y `dramatic_reconstruction`.
- Si un plano presenta algo no observado o acreditado, representarlo de forma simbólica o identificarlo como recreación hipotética.
- Animación 3D estilizada/cinematográfica, no simulación de vídeo de seguridad ni falso archivo histórico.
- No recrear heridas de manera gráfica ni escenas de sufrimiento prolongado. Mostrar tensión por encuadre, objetos, espacios, sonidos y consecuencias.
- No romantizar a homicidas ni convertir violencia en un tutorial. Centrar la historia en el caso, la investigación y las consecuencias humanas.
- No utilizar rostros de víctimas ni su voz clonada sin permisos adecuados. Si se precisa un personaje, utilizar figura 3D genérica y declararla reconstrucción.
- Añadir a la publicación una descripción explícita de `Recreación 3D de hechos documentados; algunas escenas son interpretaciones visuales`, con fuentes y aclaraciones pertinentes.

## QA y bloqueo de publicación
El motor debe rechazar `ready_for_publish=true` si faltan fuentes para hechos materiales, existe incoherencia grave con la evidencia, la identidad de una persona se atribuye erróneamente, hay incertidumbre judicial omitida o se insertan secuencias gráficas/engañosas.
La revisión del LLM por sí sola no es verificación independiente; incorporar comprobaciones programáticas y trazabilidad.

## Monetización
Las condiciones de publicación, uso de IA y elegibilidad para monetización dependen de las políticas vigentes de YouTube; verificar las reglas cuando se implemente la subida. El cumplimiento de esta política no garantiza monetización.

## Contrato JSON futuro (propuesta no implementada)
`case`: `case_id`, `location`, `event_date`, `judicial_status`, `sources[]`.
`claims[]`: `claim_id`, `text`, `status`, `source_ids[]`.
`scenes[].evidence_basis`: `claim_ids[]`, `reconstruction_type` (verified / illustrative / hypothetical).
`disclosure`: `synthetic_visuals`, `reconstruction_note`, `sources_in_description`.
No añadir estos campos directamente al storyboard v1.0.0: su raíz prohíbe propiedades extra. Acordar ampliación con Claude y validador actualizado.
