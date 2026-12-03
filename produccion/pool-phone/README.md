# The Pool Phone

Short original de La Norma en inglés. `guion.md` define las 21 tomas y su intención. `cobertura.py` asigna a cada una su cámara y recursos. El código de escena usa el raster 3D del motor, con material animado de agua, dos estados del vaso y objetos interactivos específicos de la piscina.

Desde la raíz del repositorio, prepara primero el audio con el modelo Kokoro v1.0, su archivo de voces y FFmpeg. Comprueba después el reloj y la cobertura antes de abrir Blender.

```sh
PYTHONPATH=. python produccion/pool-phone/preparar.py /path/to/kokoro.onnx /path/to/voices.bin build/pool-phone
python produccion/pool-phone/preflight.py build/pool-phone/master.m4a
blender -b --python-exit-code 1 -P produccion/pool-phone/stage.py -- build/pool-phone/stills --stills --width 270
blender -b --python-exit-code 1 -P produccion/pool-phone/stage.py -- build/pool-phone/ORYNAX-The-Pool-Phone.mp4 --audio build/pool-phone/master.m4a
```

Instala los módulos Python habituales del motor y `moderngl` para el Python de Blender. Si ModernGL está en un directorio dedicado, pásalo con `--gl`. La revisión de fotogramas representa el raster sin los subtítulos. La exportación final añade los subtítulos y la tarjeta A/B. El MP4 y la mezcla no forman parte del código fuente.
