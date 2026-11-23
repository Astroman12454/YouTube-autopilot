# ORYNAX: dirección cinematográfica vinculada a la historia

Antes solo medíamos repeticiones de decorado y cámara. Ahora cada plano
debe explicar qué hecho documentado muestra y qué sujeto aparece realmente.

En planes nuevos usar direction_contract_version: 2. Cada shot lleva
visual_story: role, subject (kind/id), claim_ids y why_this_image.
Las funciones dramáticas NO son una plantilla rígida de 9 escenas:
cada crimen tendrá la secuencia de descubrimientos que acrediten sus fuentes.

Los tipos de sujeto son prop, cast, environment, board y negative_space.
El objeto debe figurar en staging.spec.items; el actor, en figuras y cast;
un documento informativo debe contener datos reales en board. Una ausencia
solo se acepta para funciones ausencia/transición/caso sin resolver.

Tres escenas seguidas con el mismo sujeto y función narrativa bloquean
una producción nueva aunque usen movimientos de cámara distintos.
El objeto seleccionado, si está probado y modelado, pasa como
staging.brief.primary_subject al compositor 9:16 existente. La geometría
bloqueada nunca se modifica y no se añaden pruebas, armas ni sospechosos.

Integración: story_builder produce informe semántico en el preproduction
JSON y generator verifica lo mismo antes del motor de vídeo/voz.
El autogenerador FBI adjunta informe visual-readiness de borrador:
no confunde un guion verificado con un vídeo realizable.

Pruebas sin créditos: python -m pytest -q video_engine/tests/test_semantic_story.py
Una auditoría previa no sustituye revisar fotogramas reales.
Sin render ni publicación hasta aprobación explícita del usuario.
