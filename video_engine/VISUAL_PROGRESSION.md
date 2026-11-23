# ORYNAX: continuidad y progreso visual entre escenas

Se añade una **auditoría de secuencia** (video_engine/visual_progression.py)
que revisa el episodio entero, no solo cada plano aislado. Corre antes de
consumir IA/voz/render. Los criterios son conservadores:

- Tres planos consecutivos con la **misma geometría, reparto, hora, fondo,
  escala y cámara** son un fallo bloqueante en producciones nuevas. Una simple
  narración distinta no convierte la misma imagen en cobertura nueva.
- Repeticiones dobles, tramos sin nuevo hecho acreditado, una localización
  demasiado uniforme sin interpretación física, y un arranque sin sujeto
  perceptible se devuelven como **revisión editorial**, no como motivo para
  inventar una prueba o mover la cámara sin intención.
- Cada escena recibe un **mapa de avance**: hecho nuevo, acción visible,
  módulo documental real, cambio de localización/tiempo y cámara.
- Se conservan todas las afirmaciones, cast, posiciones, decorados y
  movimientos del storyboard. No modifica ni genera contenido.
- Tras el director de animación siguen vigentes las puertas independientes de
  movimiento entregado, sincronización A/V, consistencia física y fotogramas
  reales. Una preproducción aprobada **no** autoriza publicación.

La auditoría se añade a manifest.json como visual_progression y al informe
preproduction del story_builder. Para la mejora basada en datos, solo cuatro
etiquetas de creatividad (exterior_mix, actor_action_mix, location_mix,
camera_mix) pasan al análisis histórico de publicaciones: se agrupan por
plataforma y por 24h de vida, con mínimo de cinco originales por cohorte.
No se infiere causalidad ni se toman decisiones automáticas con pocos vídeos.

Prueba de regresión sin render:
python -m pytest -q video_engine/tests/test_visual_progression.py

**Regla de trabajo:** ni este módulo ni los cambios de código programan
nuevos vídeos. El render y la publicación continúan sujetos a la orden
explícita del propietario del canal.
