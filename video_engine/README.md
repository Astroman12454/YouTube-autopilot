# video_engine

Motor audiovisual de YouTube Autopilot: convierte un storyboard JSON en un Short vertical 1080×1920 con vídeo generado por IA, narración, ambiente y subtítulos. **No publica en YouTube.**

## Estado (18-11-2026)
| Parte | Estado |
|---|---|
| Validación del storyboard, planificador, presupuesto, reanudación | Probado localmente (pytest) |
| Proveedor `mock` (clips sintéticos, 0 $) | Probado localmente |
| Regenerar solo escenas fallidas | Probado con fallo simulado |
| Montaje FFmpeg, ducking, loudnorm, subtítulos quemados | Probado localmente con `mock` |
| Subtítulos con faster-whisper | Escrito; probado solo el reparto proporcional (sin acceso a la descarga del modelo en local) |
| Gemini TTS | Escrito según el cookbook oficial; **no probado** |
| Proveedor Veo 3.1 Lite | Escrito según el cookbook oficial; **no probado** (requiere facturación) |
| Imágenes de referencia con Gemini | Escrito; **no probado**; modelo de imagen pendiente de confirmar en `config.yaml` |
| QA visual con Gemini sobre fotogramas | Pendiente |

## Uso
GitHub app → Actions → **Video Engine** → Run workflow.
- `provider: mock` → prueba gratuita de todo el montaje.
- `provider: veo-3.1-lite` → requiere `confirm_paid: SI` y `max_budget` > 0.

Local: `python -m video_engine.generator <storyboard.json> --provider mock --allow-voice-fallback`

## Flujo
validar → planificar y estimar coste → imágenes de referencia → envío asíncrono por escena → sondeo → descarga → QA por clip → reintento solo de escenas fallidas → voz → subtítulos → montaje → QA final → `manifest.json`.

## Archivos
`generator.py` (orquestador) · `validate.py` · `planner.py` · `budget.py` · `state.py` · `references.py` · `providers/` (`mock`, `veo`) · `voice.py` · `subtitles.py` · `editor.py` · `quality_check.py` · `config.yaml` · `schema/` · `INTERFACE.md` (contrato con el generador de guiones).

## Secretos
`GEMINI_API_KEY` (ya configurado). Los proveedores futuros usarán `MINIMAX_API_KEY`, `BYTEPLUS_API_KEY` y `XAI_API_KEY`, solo si se aprueban.

## Precios usados (USD, a 18-11-2026)
Veo 3.1 Lite: 0,05 $/s a 720p y 0,08 $/s a 1080p (Gemini API). Fuentes y comparativa: documento `video-engine-diseno.md` del proyecto.
