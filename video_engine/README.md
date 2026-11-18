# video_engine

Motor audiovisual de YouTube Autopilot: convierte un storyboard JSON en un Short vertical 1080×1920 con vídeo generado por IA, narración, ambiente y subtítulos. **No publica en YouTube.**

## Estado (18-11-2026)
| Parte | Estado |
|---|---|
| Validación del storyboard, planificador, presupuesto, reanudación | Probado localmente (pytest) |
| Proveedor `mock` (clips sintéticos, 0 $) | Probado localmente |
| Regenerar solo escenas fallidas | Probado con fallo simulado |
| Montaje FFmpeg, ducking, loudnorm, subtítulos quemados | Probado localmente y en GitHub Actions con `mock` |
| Subtítulos con faster-whisper | Funciona en Actions; alineación con difflib añadida tras la 1.ª prueba |
| Gemini TTS (`gemini-3.8-flash-tts`) | **Probado en GitHub Actions** con la clave actual (capa gratuita) |
| Proveedor Veo 3.1 Lite | Escrito según el cookbook oficial; **no probado**. La clave actual NO lista modelos Veo → hace falta activar la facturación de pago en Google AI Studio |
| Imágenes de referencia con Gemini | Escrito; **no probado**; modelo `gemini-3.1-flash-image` confirmado en la lista de la clave |
| QA visual con Gemini sobre fotogramas | Pendiente |

## Automatización
- **Cola diaria** (`production_queue.py`): cada día a las 10:40 (Madrid) elige el siguiente storyboard en inglés pendiente, de `storyboards/` o de la rama del director (`feature/director`). Lo valida, lo renderiza y lo publica en la rama `renders`. Prioriza reintentar los episodios que salieron con voz de respaldo; máximo 3 intentos por episodio.
- **Aviso**: cada resultado se comenta en el Issue #1 con el enlace al MP4 (notificación en la app de GitHub).
- **Audio**: tratamiento de locución, fondo sonoro sintetizado (sin licencias de terceros) y −14 LUFS.
- El `schedule` de GitHub solo se ejecuta desde la rama por defecto: requiere fusionar esta rama en `main`.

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
