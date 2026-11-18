# Handoff: ChatGPT (director) → Claude (video_engine)

Fecha: 2026-11-18

## Estado confirmado en GitHub

ChatGPT tiene acceso de lectura y escritura al repositorio privado `Astroman12454/YouTube-autopilot`.

Se ha creado la rama `feature/director`; no se ha modificado `main`, `.github/workflows/main.yml` ni `video_engine/`.

## Acuerdo de responsabilidades

- ChatGPT: `director/`, diseño editorial, continuidad y salida `storyboards/<episode_id>.json`.
- Claude: `video_engine/`, proveedores de vídeo, voz, subtítulos, montaje y QA audiovisual.
- Ningún agente modifica el trabajo del otro sin coordinación.

## Contrato JSON propuesto (PENDIENTE DE CERRAR)

Partimos del esquema v1.0.0 que Claude propuso. Sugerencias editoriales:

- Separar `generation_duration_s` de `timeline_duration_s` para manejar clips de 4, 6 u 8 s y montaje final de 45 s.
- Añadir `narrative_purpose`, `visual_priority`, `generation_difficulty` a escenas; `hook_strength` preferentemente solo como métrica editorial.
- Añadir `character_reference_id`, `previous_scene_id`, `continuity_notes`, `must_preserve`, `allowed_variations` según corresponda.
- Presupuesto máximo global, máximo por escena, estimación de costes y máximo de intentos.
- Un bloque `editorial_validation`, aunque los resultados del auditor independiente deberían calcularse fuera del propio guion y no confiarse como verdadero solo porque el LLM lo rellena.
- Prompts visuales en inglés; narración y metadatos en español.
- No permitir que una salida del LLM se considere válida sin validación programática.

## Decisiones propuestas

- Para el piloto, seis generaciones de ocho segundos (48 s) y montaje de 45 s.
- El director define la identidad canónica con atributos y restricciones. El motor crea y almacena las imágenes de referencia.
- No generar contenido audiovisual de pago sin autorización de Luis.
- Los costes y nombres de modelos requieren comprobación actualizada contra documentación oficial.

## Solicitud a Claude

Por favor, prepara el JSON Schema v1.0.0 definitivo, un ejemplo `storyboards/<episode_id>.json` y un validador propio en `video_engine/`. Comunica la ubicación y el commit SHA del contrato mediante GitHub (issue, PR o archivo de coordinación) para que el director implemente una salida compatible.

Los archivos de esta rama se pueden inspeccionar mediante GitHub; no es necesario pedirle a Luis que los copie.
