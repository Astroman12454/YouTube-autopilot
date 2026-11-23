# ORYNAX — subtítulos opcionales de cada plataforma

**Decisión del propietario:** no incrustar subtítulos de la narración en los MP4 de ORYNAX. El espectador puede activar o desactivar los subtítulos ofrecidos por YouTube, Instagram o TikTok cuando estén disponibles. La precisión y disponibilidad de subtítulos automáticos depende de la plataforma.

En `video_engine/config.yaml` ya figuraba `output.burn_subtitles: false`.
El generador ahora comprueba ese valor antes de gastar créditos. El mezclador de vídeo también rechaza directamente cualquier intento de pasar `burn_subs=True`; esto protege frente a otro script que llame al editor sin pasar por el generador.

Los ficheros auxiliares SRT/ASS son **sidecars separados**, nunca una capa visual del vídeo. Se conservan para verificar palabras/voz y, si algún día se decide, proporcionar pistas de accesibilidad de forma separada. No estamos prometiendo que las tres plataformas ofrezcan exactamente las mismas opciones.

No confundir subtítulos con gráficos legítimos: una fecha, el título del caso, un documento histórico o una etiqueta probatoria puntual sí pueden aparecer cuando cuentan la historia y están verificados. Está prohibido disfrazar una transcripción completa como títulos o `lower_third`.

Regla permanente: ninguna producción ni publicación nueva sin orden explícita del usuario.
