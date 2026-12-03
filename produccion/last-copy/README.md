# The Last Copy

Episodio original de La Norma en inglés. `guion.md` define las 21 tomas y `cobertura.py` asigna la óptica, la trayectoria y los recursos de cada una. En `stage.py`, las copias son objetos físicos con figuras de tinta que cambian de posición entre páginas. Las manos se deforman con la malla articulada del motor nativo.

Desde la raíz, instala las dependencias del motor, FFmpeg, Kokoro v1.0, su archivo de voces y ModernGL para el Python de Blender. Si ModernGL está en un directorio dedicado, pásalo con `--gl`.

```sh
PYTHONPATH=. python produccion/last-copy/preparar.py /path/to/kokoro.onnx /path/to/voices.bin build/last-copy
python produccion/last-copy/preflight.py build/last-copy/master.m4a
blender -b --python-exit-code 1 -P produccion/last-copy/stage.py -- build/last-copy/stills --stills --width 270
blender -b --python-exit-code 1 -P produccion/last-copy/stage.py -- build/last-copy/ORYNAX-The-Last-Copy.mp4 --audio build/last-copy/master.m4a
```

Antes de iniciar la última orden, revisa la primera impresión, la distancia de la figura en cada página, la franja de subtítulos en el móvil y el contacto de los dedos con el borde de la máquina.
