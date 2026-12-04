# The Fourth Frame

Corto original de ORYNAX ambientado en el escaparate de una zapatería después del cierre. Una cámara instantánea fotografía un cambio antes de que ocurra. El espectador puede comparar tres predicciones con el zapato, la lámpara y la manga dentro del escaparate. Poner la última foto boca abajo detiene la mano tras el cristal mientras la lluvia sigue cayendo.

El experimento editorial cambia el orden de la información. Cada foto prepara una predicción que se comprueba después. El tercer par termina con una intervención del protagonista. Se conserva el formato compacto en inglés estadounidense y el final A/B. Los tiempos de cada predicción y sus resoluciones están en `publicacion.json`.

## Producción local

El guion fija las acciones y el foley. `cobertura.py` define las cámaras. `stage.py` monta el escaparate, la cámara instantánea y los planos con el motor 3D del canal. Las fotos se capturan desde la misma geometría con las posiciones y estados adelantados. `bake.py` convierte las capturas a una paleta compacta y crea los segmentos que forman las superficies de papel. `score.py` genera la música original.

Con Blender, ModernGL, FFmpeg y el entorno de audio de ORYNAX, desde la raíz del repositorio:

```bash
PYTHONPATH=. python produccion/fourth-frame/preparar.py /path/to/kokoro.onnx /path/to/voices.bin /tmp/fourth-frame
blender -b --factory-startup --python-exit-code 1 -P produccion/fourth-frame/stage.py -- /tmp/fourth-frame/plates --width 180 --plates
python produccion/fourth-frame/bake.py /tmp/fourth-frame/plates produccion/fourth-frame/plates.json
python produccion/fourth-frame/preflight.py /tmp/fourth-frame/master.m4a
blender -b --factory-startup --python-exit-code 1 -P produccion/fourth-frame/stage.py -- /tmp/fourth-frame/stills --width 180 --stills
blender -b --factory-startup --python-exit-code 1 -P produccion/fourth-frame/stage.py -- /tmp/fourth-frame/ORYNAX-The-Fourth-Frame.mp4 --width 540 --audio /tmp/fourth-frame/master.m4a
```

La imagen 3D se procesa a 540 × 960 y se exporta a 1080 × 1920 con los subtítulos a la resolución final. Para una instalación externa de ModernGL, pasa su directorio al script de Blender con `--gl`.

## Comprobaciones del máster

- MP4 H.264, 1080 × 1920, 30 fps, 1.425 fotogramas y AAC estéreo. Duración de 47,5 s.
- 19 planos. FFmpeg detectó 13 cambios de imagen con `gt(scene,0.15)`, frente a un mínimo de 8. El filtro `freezedetect` no encontró tramos congelados de 0,3 s con un umbral de −55 dB.
- −14,3 LUFS integrados y pico de −2,7 dBTP. La pista AAC coincide con el máster del preflight.
- Revisión de un fotograma por segundo y de las tres exposiciones antes de renderizar. La segunda foto usa un encuadre más corto que el resto para reconocer la lámpara apagada en penumbra.
