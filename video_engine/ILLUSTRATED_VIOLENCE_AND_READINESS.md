# ORYNAX — clasificación de violencia ilustrada y control previo obligatorio

**Decisión editorial:** el canal utiliza monigotes y dibujos 2D, no imágenes realistas. Un pequeño trazo rojo, una mancha de tinta parecida a sangre o una reconstrucción ilustrada de un delito no se censura por palabras clave. Las palabras 'blood', 'knife', 'stab' o 'murder' pueden aparecer en instrucciones, voz o contexto documental. Se distinguen de solicitudes de gore explícito: órganos expuestos, desmembramientos, sangre a chorros, primerísimos planos de heridas abiertas y violencia hiperrrealista. Los términos negados ('no exposed organs') no bloquean el guion.

El nivel `style.violence_level` admite `none`, `implied` y `stylized_mild`. No significa que la plataforma garantice distribución o monetización. Los límites sobre violencia gráfica y las etiquetas para audiencia sensible siguen aplicándose a dibujos. La precisión histórica y la posible representación de menores continúan sometidas a control editorial.

El compositor incorpora `stylized_red_stain`, una discreta marca de tinta roja plana, **solo cuando se añade explícitamente** a un escenario a partir de hechos documentados; nunca se inserta automáticamente como decoración del crimen. No se muestran heridas, cuerpos ni sufrimiento gráfico por defecto.

## Antes de producir cada nuevo vídeo

`python -m video_engine.production_readiness storyboards/<id>.json --report /tmp/orynax-readiness.json`

Une la validación histórica, inventario de localizaciones/época/fondos, modelos y objetos reales, cast, animaciones, efectos sonoros, propósito narrativo y escena, diversidad visual, revelaciones, el catálogo y cambios de geometría. Cualquier activo ausente se convierte en tarea de desarrollo concreta. Las sustituciones silenciosas no cuentan como recursos resueltos. Si el informe contiene `ready_for_render:false`, no se inicia el vídeo.

Tras superar el preflight hay que comprobar rig/acciones **realmente entregadas**, sincronización, colisiones, continuidad visual, vídeo final y revisión del propietario. El informe jamás autoriza publicar. El diseño debe ser una recreación históricamente anclada, no una invención para subir la tensión.

**El usuario ha autorizado generar el próximo vídeo como previsualización privada una vez completadas y aprobadas las verificaciones, no publicarlo.**
