# Auditoría de video_engine ante el cambio a casos reales en 3D (18-11-2026)

## Se conserva tal cual (independiente de la temática)
- `generator.py` (orquestación, reintentos por escena, reanudación), `state.py`, `budget.py`, `planner.py`.
- `providers/base.py` (interfaz intercambiable) y `providers/mock.py` (pruebas a 0 $).
- `narration.py` (segmentos anclados, sin solapes, ajuste de tempo ≤ x1,10), `voice.py` (Gemini TTS con respaldo y límite duro de 120 s).
- `subtitles.py` (Whisper + alineación difflib + detección de texto ajeno al guion), `editor.py` (FFmpeg, ducking, loudnorm), `quality_check.py` (QA técnico), manifest y workflow.
- Esquema v1.0/v1.1 y storyboards de Pikachu: solo como pruebas de regresión técnicas.

## Hay que adaptarlo
| Pieza | Problema actual | Cambio |
|---|---|---|
| `generator.build_prompt` | Plantilla de fauna ("Creature design", "wildlife") | Plantillas por `content_profile`; la de `true_crime` con estilo 3D estilizado y violencia implícita |
| `references.py` | Un solo personaje, foto de fauna | Hojas de personaje por `cast[]` (figuras genéricas) y escenarios recurrentes |
| `validate.py` | Sin reglas editoriales | Controles 1–11 de `PROPUESTA_v1.2_casos_reales.md` |
| `editor.py` | Sin rótulos | Rótulo "Recreación hipotética", rótulos de lugar/fecha y aviso inicial |
| `quality_check.py` | Solo técnico | QA visual de contenido sobre fotogramas (sangre/gore, parecido real, texto falso) |
| Negative prompt | Orientado a "cartoon" | Gore, sangre, armas en uso, rostros realistas, logotipos, texto |
| Proveedor de vídeo | Veo 3.1 Lite elegido por fotorrealismo de fauna | **En pausa** hasta evaluar las herramientas de Luis; los criterios serán animación 3D estilizada, consistencia entre personajes y políticas del proveedor sobre violencia o hechos reales |
| `manifest` | Sin bloque editorial | `editorial`, `monetization_risk` y descripción con fuentes y aviso de contenido sintético |

## Riesgos que conviene tener presentes
- Difamación y presunción de inocencia: es el riesgo legal principal; se trata con `claims` + `judicial_status` + bloqueo programático.
- Monetización: los anuncios dependen de que el tratamiento no sea gráfico; el contenido sobre abuso infantil sigue limitado.
- Los proveedores de vídeo pueden rechazar escenas violentas o de hechos reales; el motor ya registra `policy_rejected` sin intentar esquivarlo.
