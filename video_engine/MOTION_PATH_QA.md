# ORYNAX: planos con actores y cámara física

Se añade una puerta de pre-render para **desplazamientos reales**:

- Caminatas fijadas por la investigación con \`x2\` + \`dur\` usan
  \`scroll=true\`, que interpola la posición real del personaje durante todo el
  tiempo previsto, en lugar de calcular la llegada indirectamente a partir
  de una zancada arbitraria.
- La cámara puede seguir caminatas autorales de 6% del ancho del plano; los
  desplazamientos menores siguen tratados como gestos. Se evalúa la trayectoria
  auténtica del actor, no palabras como «caminar».
- \`motion_path_qa.py\` compara el recorrido con la huella de obstáculos
  importantes (muebles, coches, tienda y árboles) **solo en la misma profundidad
  del suelo**. Atravesar completamente un volumen sólido bloquea la nueva
  producción; una aproximación normal a un objeto no es un error.
- Si la cámara no sigue una caminata cuyo seguimiento sería elegible,
  se registra una observación editorial; no se fuerza un zoom ni una
  panorámica solo para aumentar artificialmente el movimiento.
- El detector no inventa rutas alternativas, no cambia posiciones históricas
  ni supone que los objetos planos tengan una colisión 3D exacta.
  **La revisión de los fotogramas sigue siendo obligatoria.**

Pruebas de código sin generación: \`pytest -q
video_engine/tests/test_motion_path_qa.py\`.

**Publicación y generación: bloqueadas hasta que el usuario lo solicite.**
