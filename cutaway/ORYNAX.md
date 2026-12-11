# Humor 3D de ORYNAX

Adaptación del motor de Mayday Atlas en la revisión `b88805113c152f8730f567b93c6ccacf1a0c0dcb`. El personaje propio y sus escenarios se incorporan después de elegir el diseño. El render de un narrador 3D falla hasta que se conecte el modelo propio.

## Flujo local

1. Instala `cutaway/requirements.txt` y ejecuta `npm ci` en `cutaway/render`. Si el checkout no contiene las texturas, ejecuta desde la raíz `python cutaway/render/tools/make_textures.py` para regenerar los materiales del renderizador. El motor reutiliza la configuración, la voz, los subtítulos y la música de ORYNAX.
2. Ejecuta `python -m cutaway.engine.shotsheet <episodio.json>`. Revisa cada plano, los subtítulos, las manos, los pies, los objetos y el encuadre. Registra la revisión con `--approve --note "<observaciones>"` y guarda el episodio y la aprobación en Git.
3. Ejecuta `python -m cutaway.engine.orynax <episodio.json> --out <directorio-de-salida>`. Exige un árbol limpio, pasa las pruebas, comprueba la vigencia de la hoja de planos y mide el movimiento de un vídeo de baja resolución antes de renderizar.
4. Revisa `manifest.json`, `contact.jpg` y el MP4 con voz. Comprueba el lip-sync, la escala, los apoyos, las oclusiones, los pies y las manos. Para una previa con voz utiliza `python -m cutaway.engine.clip <props.json> <final.mp4> <salida.mp4> --frames A-B`.

El comando de producción funciona en local. Cuando se autorice un render en la nube, comprueba su ejecución mediante una tarea programada.
