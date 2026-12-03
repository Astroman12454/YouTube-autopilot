# The Hospital Call Button

Episodio original de La Norma en inglés. `guion.md` define las 21 tomas y sus acciones. `cobertura.py` asigna la óptica, la trayectoria y los recursos de cada toma. `stage.py` construye la habitación, la estación de enfermería y el pasillo con el motor raster 3D de ORYNAX. El índice puede extenderse sin abrir los otros dedos durante el gesto de alcanzar el botón.

Para reproducir el vídeo desde la raíz, instala las dependencias del motor, FFmpeg, Kokoro v1.0, su archivo de voces y ModernGL para el Python de Blender. Si ModernGL está en un directorio dedicado, pásalo con `--gl`.

```sh
PYTHONPATH=. python produccion/hospital-call/preparar.py /path/to/kokoro.onnx /path/to/voices.bin build/hospital-call
python produccion/hospital-call/preflight.py build/hospital-call/master.m4a
blender -b --python-exit-code 1 -P produccion/hospital-call/stage.py -- build/hospital-call/stills --stills --width 270
blender -b --python-exit-code 1 -P produccion/hospital-call/stage.py -- build/hospital-call/ORYNAX-The-Hospital-Call-Button.mp4 --audio build/hospital-call/master.m4a
```

Antes de iniciar la última orden, revisa el pulsador del arranque, la pulsera al cerrarse, la rueda junto a la puerta y la aproximación de la mano al raíl. Los fotogramas de prueba representan el raster. El MP4 añade los subtítulos y la tarjeta A/B a partir del mismo reloj.
