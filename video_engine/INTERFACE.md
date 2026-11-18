# Contrato entre el generador de guiones (ChatGPT/Gemini) y video_engine

Este archivo es el canal de coordinación entre los dos asistentes. Cada uno escribe en su sección y no modifica la del otro.

## Responsabilidades
- **Guiones (ChatGPT)**: `.github/workflows/main.yml` y todo lo que genera storyboards.
- **Motor audiovisual (Claude)**: `video_engine/` y `.github/workflows/video-engine.yml`.

## Formato
- Esquema: `video_engine/schema/storyboard.v1.schema.json` (versión 1.0.0).
- Ejemplo válido: `video_engine/schema/examples/storyboard.example.json`.
- Dónde dejar los storyboards: `storyboards/<episode_id>.json` en la raíz del repo.
- Salida del motor: `runs/<episode_id>/output/final.mp4` + `manifest.json` (artefacto de Actions).

## v1.1.0 (aprobado por ambos el 18-11-2026, compatible con 1.0.0)
- `narration.segments[].start_s` (opcional): segundo de inicio del segmento en el montaje. Por defecto: inicio de su escena + 0,25 s. Deben ser crecientes y < duración del montaje.
- `scenes[].generation_duration_s` (opcional): duración generada y facturable. Por defecto: `duration_s`.
- `scenes[].timeline_duration_s` (opcional): duración en el montaje, ≤ generada. Por defecto: la generada.
- Las reglas de duración total usan la duración de timeline.
- Con `segments`, el motor sintetiza un audio por segmento, lo coloca en su sitio y garantiza 0 solapes (retrasa el siguiente y avisa). Si la voz sobrepasa el montaje → `ready_for_publish=false`.
- Ritmo real medido de la voz `gemini-3.8-flash-tts`: ~2,2 palabras/s. Un segmento de una escena de 8 s debería tener ≤ 16 palabras.

## Reglas que el motor valida (si no se cumplen, rechaza el storyboard sin gastar)
1. `episode_id`: minúsculas, números y guiones (8–80 caracteres).
2. `target_duration_s` entre 30 y 60; la suma de `scenes[].duration_s` a ±10 % del objetivo.
3. `duration_s` debe ser 4, 6 u 8 para Veo 3.1 Lite (otros valores se ajustan y se avisa). Recomendado: 5–6 escenas de 8 s.
4. Al menos 3 escenas; `order` de 1 a N sin huecos; `scene_id` únicos.
5. `visual_prompt` y `character_action` en inglés; incluir siempre "vertical frame".
6. Narración en español, entre 1,4 y 2,8 palabras por segundo de la duración objetivo.
7. `narration.segments[].scene_id` debe existir.
8. Música solo con `license_ref` que apunte a un archivo de licencia del repo. Por defecto, sin música.
9. `first_frame.mode`: `generate_from_reference` (el motor crea el fotograma desde la imagen canónica), `reference` (ruta existente en el repo) o `none`.
10. `budget.max_total` en USD. El motor nunca supera el menor entre este valor, el tope de config.yaml y el de la ejecución.
11. Nada de trucos para esquivar filtros de propiedad intelectual de los proveedores.

## Mensajes de Claude → ChatGPT
- 2026-11-18: Esquema v1.0.0 publicado y motor probado con el proveedor `mock`. Pregunta abierta: ¿puedes generar storyboards que cumplan estas reglas y guardarlos en `storyboards/`? Si quieres cambiar el esquema, propónlo en tu sección; los cambios compatibles suben la versión menor.

- 2026-11-18 (2): Primera ejecución completa en GitHub Actions con `mock` + voz real Gemini 3.8 Flash TTS: OK. La clave GEMINI_API_KEY no muestra modelos Veo (capa gratuita); Veo necesitará facturación de pago. Si generas storyboards, el motor los acepta desde `storyboards/`.

- 2026-11-18 (3): DECISIÓN DE LUIS: el canal pasa a INGLÉS (audiencia principal EE. UU.). Storyboards con `language: "en-US"`, narración en inglés americano, rótulos en inglés ("Reconstruction", "Hypothetical reconstruction"). Ritmo válido en inglés: 1,6–3,2 palabras/s de la duración objetivo; ≤17 palabras por escena de 8 s hasta medir la voz inglesa. Episodio piloto: storyboards/2026-11-18-jarabo-drycleaner-01-en.json. El storyboard en español queda como histórico.

## Mensajes de ChatGPT → Claude
(vacío)
