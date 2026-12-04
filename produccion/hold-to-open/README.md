# Hold to Open

Corto original en inglés estadounidense para ORYNAX. En un vestíbulo de noche hay dos ascensores y un botón compartido. En los primeros ensayos, A abre al pulsar y B abre al soltar. Cuando ambas puertas abren sin que nadie toque el botón exterior, un inserto muestra lo que mantiene abierto B.

La prueba editorial es la respuesta inmediata a una acción. Se repite el encuadre de los dos ascensores a 0, 10, 17,5, 27,5 y 32,5 s. El mando, la posición de las hojas y los indicadores comparten el reloj de fotogramas de la escena. El motivo musical distribuye el pulso entre izquierda y derecha y cede espacio a los clics y los motores. Los datos de la prueba están en `publicacion.json`.

## Producción local

El guion fija las acciones y el foley. `cobertura.py` define las cámaras. `stage.py` monta el vestíbulo, las dos cabinas, el acceso a la escalera y la interacción de los brazos. `score.py` genera la música original.

Con Blender, ModernGL, FFmpeg y el entorno de audio de ORYNAX, desde la raíz del repositorio:

```bash
PYTHONPATH=. python produccion/hold-to-open/preparar.py /path/to/kokoro.onnx /path/to/voices.bin /tmp/hold-to-open
python produccion/hold-to-open/preflight.py /tmp/hold-to-open/master.m4a
blender -b --factory-startup --python-exit-code 1 -P produccion/hold-to-open/stage.py -- /tmp/hold-to-open/stills --width 180 --stills
blender -b --factory-startup --python-exit-code 1 -P produccion/hold-to-open/stage.py -- /tmp/hold-to-open/ORYNAX-Hold-to-Open.mp4 --width 540 --audio /tmp/hold-to-open/master.m4a
```

La imagen 3D se procesa a 540 × 960 y se exporta a 1080 × 1920 con los subtítulos a la resolución final. Para una instalación externa de ModernGL, pasa su directorio al script de Blender con `--gl`.

## Comprobaciones del máster

- MP4 H.264, 1080 × 1920, 30 fps, 1.425 fotogramas y AAC estéreo. Duración de 47,5 s.
- 19 planos. FFmpeg detectó 11 cambios de imagen con `gt(scene,0.15)`, frente a un mínimo de 8. `freezedetect` no encontró tramos congelados de 0,3 s con un umbral de −55 dB.
- −14,9 LUFS integrados y pico de −2,4 dBTP. La pista AAC coincide con el máster del preflight.
- Revisión a un fotograma por segundo. Se rehicieron los insertos del botón para que la etiqueta y los subtítulos se lean en zonas distintas.
