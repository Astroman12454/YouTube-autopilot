# Audio grabado (dominio público, CC0)

Todo lo que hay aquí es **CC0 1.0**: se puede usar en vídeos monetizados sin atribución ni licencias.
Cada carpeta tiene un `manifest.json` con el origen exacto (repositorio, commit, página original) y el procesado.

- `vcsl/` — instrumentos del Versilian Community Sample Library (piano de cola, vibráfono con arco, timbales,
  bombo orquestal, plato suspendido, campanas tubulares). Los usa `video_engine/music.py` vía `samples.py`.
- `sfx/` — pasos (Kenney), papel y golpes de madera (OpenGameArt, filtrado por CC0) y golpe grave/barrido
  (AtomCut, CC0), vía la réplica `novincode/atomcut-library`. Los usa `video_engine/sfx.py`.

Reglas: solo se añaden archivos CC0 y cada archivo nuevo va en su `manifest.json` (un test lo comprueba).
Vuelta atrás a la síntesis anterior: `ORYNAX_SAMPLES=off`.
