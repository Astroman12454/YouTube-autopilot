# The Next Breath

Una historia original de ORYNAX ambientada en una cabina de doblaje. La pista es una secuencia de dos inhalaciones. Se oye primero en el retorno, luego a través del cristal y finalmente al oído. El vúmetro sigue la envolvente del mismo sonido, incluso después de que se desconecte el micrófono.

`episodio.json` contiene los límites de los planos en fotogramas y las acciones. `cobertura.py` define las posiciones de cámara y los recursos que requiere cada plano. `sonido.json` contiene los eventos de ambiente y foley. `respiracion.json` vincula la respiración con la imagen, y `subtitulos.ass` contiene los subtítulos y la elección final en inglés estadounidense.

## Producción local

Desde la raíz del repositorio, usa Python con las dependencias de audio del proyecto, Kokoro, sus voces, un modelo ONNX compatible, FFmpeg y Blender con ModernGL. El preflight comprueba la cobertura y duración, los recursos, la sincronía de las respiraciones y la mezcla antes de renderizar.

```bash
PYTHONPATH=. python produccion/next-breath/preparar.py /path/to/kokoro.onnx /path/to/voices.bin /tmp/next-breath
python produccion/next-breath/preflight.py /tmp/next-breath/master.m4a
blender -b --factory-startup --python-exit-code 1 -P produccion/next-breath/stage.py -- /tmp/next-breath/preview --width 270 --stills
blender -b --factory-startup --python-exit-code 1 -P produccion/next-breath/stage.py -- /tmp/next-breath/ORYNAX-The-Next-Breath.mp4 --width 540 --audio /tmp/next-breath/master.m4a
```

El render usa el motor 3D del repositorio. La geometría parte de 540 × 960 y se exporta a 1080 × 1920 a 30 fps. Los subtítulos se componen a la resolución de salida. Si ModernGL está instalado fuera del Python de Blender, pasa su directorio con `--gl`.

## Verificación del máster

- MP4 1080 × 1920, H.264, 30 fps, 1.575 fotogramas y AAC estéreo. Duración de 52,5 s.
- 21 planos. FFmpeg detectó 20 cambios de imagen con `gt(scene,0.15)` sobre un mínimo de 9, en los 20 límites del montaje. `freezedetect` no encontró tramos congelados de 0,3 s con un umbral de −55 dB.
- −15,7 LUFS integrados y pico de −3,0 dBTP. El audio del MP4 coincide con el máster AAC comprobado en preflight.
- Revisión de 53 fotogramas, uno por segundo, y de fotogramas adicionales en el conmutador, el conector, los indicadores, el cristal y la aparición.
