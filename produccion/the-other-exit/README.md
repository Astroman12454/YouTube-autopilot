# The Other Exit

Corto original de terror espacial para ORYNAX. Las dos salidas se comparan con el mismo ángulo y la misma distancia. La sombrilla con una varilla torcida y la flecha desconchada sitúan al espectador. Un cono cae por una escalera y vuelve a subir por la otra.

El cambio principal frente a *The Next Breath* es el canal de la prueba. En el episodio anterior, se reconoce una respiración. En este, se comparan objetos y direcciones entre planos. Cambian también el entorno y el motivo musical. Se conserva el montaje compacto, la voz en inglés estadounidense y el final A/B. Una comparación entre ambos episodios sirve para formular una hipótesis editorial.

- Anomalía visual desde 00:00.
- Pistas emparejadas a 00:12,5 y 00:25 (sombrilla) y a 00:07,5 y 00:27,5 (cerámica).
- Revelación del retorno a 00:37,5. El ángulo recupera el del primer plano.
- Compara en cada plataforma los segundos medios vistos, los compartidos por 1.000 visitas y las visitas a las 72 h, cuando estén disponibles. Usa episodios de la misma edad de publicación según la [guía de medición](../../preproduction/medicion-editorial.md).

## Producción local

El guion contiene las acciones, los tiempos y el foley. `cobertura.py` fija las cámaras emparejadas. `stage.py` construye la bifurcación, los tramos de escalera, el mobiliario vial, la lluvia y los movimientos. `score.py` genera la partitura original.

Desde la raíz del repositorio, con Blender, ModernGL, FFmpeg y el entorno de audio de ORYNAX:

```bash
PYTHONPATH=. python produccion/the-other-exit/preparar.py /path/to/kokoro.onnx /path/to/voices.bin /tmp/the-other-exit
python produccion/the-other-exit/preflight.py /tmp/the-other-exit/master.m4a
blender -b --factory-startup --python-exit-code 1 -P produccion/the-other-exit/stage.py -- /tmp/the-other-exit/stills --width 180 --stills
blender -b --factory-startup --python-exit-code 1 -P produccion/the-other-exit/stage.py -- /tmp/the-other-exit/ORYNAX-The-Other-Exit.mp4 --width 540 --audio /tmp/the-other-exit/master.m4a
```

La imagen 3D se procesa a 540 × 960 y se exporta a 1080 × 1920 con los subtítulos a la resolución final. Si ModernGL está instalado fuera del Python de Blender, pasa su directorio con `--gl`.

## Comprobaciones del máster

- MP4 H.264, 1080 × 1920, 30 fps, 1.500 fotogramas y AAC estéreo. Duración de 50 s.
- 20 planos montados y 15 cambios de imagen detectados por FFmpeg con `gt(scene,0.15)`, frente a un mínimo de 9. El filtro `freezedetect` no encontró tramos congelados de 0,3 s con un umbral de −55 dB.
- −15,6 LUFS y pico de −2,9 dBTP. El audio coincide con el máster AAC aprobado en preflight.
- Revisión de un fotograma por segundo. El cartel de la entrada se reencuadró para evitar el solapamiento con el subtítulo.
