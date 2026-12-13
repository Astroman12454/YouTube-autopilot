# The Machine Brought a Straw

Episodio original de Margo. El activo `Margo.blend` contiene el modelo ya aprobado de ORYNAX. `render.py` construye desde cero el quiosco, la pista y las piezas del episodio.

El workflow **ORYNAX Margo storyboard** renderiza cuatro poses por plano en Blender 4.3.2 y guarda un HTML autónomo con guion y plano en paralelo. Se ejecuta manualmente o tras subir cambios de este episodio. El HTML se puede abrir sin conexión y permite elegir un plano o reproducir los 30 segundos. Las marcas de voz son de planificación. La exportación del vídeo final requiere locución inglesa, alineación efectiva y el control completo de entrega de ORYNAX.

Para reproducir el workflow localmente desde la raíz:

```sh
python -m pip install 'Pillow>=10,<13'
python produccion/the-machine-brought-a-straw/storyboard.py ./preview --script-only
blender -b produccion/the-machine-brought-a-straw/Margo.blend -t 2 --python-exit-code 1 --python produccion/the-machine-brought-a-straw/render.py -- ./preview
python produccion/the-machine-brought-a-straw/storyboard.py ./preview
```
