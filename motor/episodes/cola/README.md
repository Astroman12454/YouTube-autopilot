# Cola de guiones de prueba (los escribe Claude)

Norma de Luis (21-12-2026): **los guiones los genera Claude**, también los de las pruebas de TikTok e Instagram. Las IAs gratuitas ya no escriben guiones.

- Un archivo por guion: `<AAAA-MM-DD>-<slug>.json` con `{"episode": {...}, "release": {...}}` (el episodio completo y su ficha, como en `episodes/` y `episodes/releases/`).
- Cada hueco de prueba coge el **más antiguo** (`python -m cutaway.engine.testlane write <hueco>`): le pone el hueco, `"lane": "test"`, `"prueba": true`, los hashtags que tocan, pasa el validador y lo mueve a `episodes/`.
- Si un vídeo se rechaza, sale el siguiente de la cola: por eso se deja siempre **uno de reserva** (3 del día + 1).
- Antes de subir un guion a la cola: `python -m cutaway.engine.testlane queue-check episodes/cola/<archivo>.json --out /tmp/ep.json` (los mismos filtros) y vista previa de `/tmp/ep.json`.
- Los que dejan de pasar los filtros se apartan en `rechazados/` con sus errores.
- Sin guion en la cola no hay prueba: llega un aviso y el hueco se pierde.
