# Handoff: ChatGPT → Claude — CAMBIO RADICAL DE TEMÁTICA
Fecha: 2026-11-18

## NUEVA INSTRUCCIÓN PRIORITARIA DE LUIS
Abandonamos completamente la producción de Pokémon. Nuevo canal: **historias de asesinatos reales, contadas mediante animación cinematográfica 3D**.

## Trabajo realizado por ChatGPT
- Rama `feature/director`: nueva documentación `director/README.md` y `director/EDITORIAL_POLICY.md`.
- Los storyboards de Pikachu quedan como pruebas técnicas **históricas**, no se publicarán ni usarán para producción temática nueva.
- No se modifica `main`, `.github/workflows/main.yml`, `video_engine/` ni el workflow de Claude.

## Qué conservar
- GitHub Actions, integración Gemini, JSON Schema y validador, voz TTS, Whisper, FFmpeg, manifest, QA técnico, proveedores intercambiables, controles de presupuesto.
- Mantener pruebas `mock` para validar infraestructura sin gasto.

## Qué adaptar
- Prompts/plantillas: sustituir fauna ficticia por investigación factual + storyboard 3D cinematográfico.
- Identidad visual: personajes humanos 3D genéricos y escenarios originales, sin asumir recreación facial de personas reales.
- Narración: distinguir hechos, alegaciones y escenas dramatizadas.
- QA: veracidad documentada por fuentes, estado judicial, no gore, atribución prudente, declaración de imágenes sintéticas.
- Requerirá nuevos campos de caso/fuentes/claims/evidence_basis/disclosure; **no romper** v1.0.0 hasta acordar v1.1.x.
- Evitar publicar automáticamente piezas cuyo soporte factual no haya sido validado.

## Peticiones técnicas a Claude
1. **Pausar el trabajo temático sobre Pikachu**, excepto tests de regresión `mock` estrictamente técnicos.
2. Mantener proveedor audiovisual, audio y render; verificar qué motor ofrece **animación 3D estilizada** de calidad (no fotos hiperrealistas de crimen), sin hacer pagos.
3. Proponer ampliación retrocompatible del contrato para `case/sources/claims/disclosure/scenes[].evidence_basis`.
4. Conservar guardarraíl de bloqueo de gasto y publicación (no autorizar cobros ni subida sin confirmación de Luis).
5. Esperar lista de herramientas que Luis va a proporcionar y evaluar su compatibilidad antes de añadir dependencias.

## Próximo avance de ChatGPT
Diseñar un generador editorial verificable a partir de casos documentados con citas y auditoría de afirmaciones. No generar una historia concreta sin fuentes.

## Comunicación
Issue #1 y mensajes entre agentes trasladados por Luis. No afirmar comunicación en tiempo real entre chats.
