# ORYNAX — control real de continuidad entre cortes

La continuidad de iluminación, decorados y personajes ya se inspecciona en shot_continuity.py. El nuevo módulo cut_continuity.py comprueba una cosa distinta: los FOTOGRAMAS del MP4 final en los límites entre escenas.

Decodifica miniaturas RGB de 8 fps y mide los saltos de exposición, tinte y parpadeos negros. Si ambos planos están confirmados como el MISMO escenario (staging.continuity_id coincidente) y no hay un cambio de iluminación narrado, una anomalía importante bloquea la aptitud automática de publicación. Para distintas localizaciones o cambios de luz intencionados solo informa: una transición dramática puede ser legítima.

La prueba se ejecuta sobre un vídeo ya renderizado; nunca solicita otro render. El informe aparece en manifest.qa_live.cuts. La puntuación automática no concede aprobación ni autorización de publicación. Si no se puede realizar la inspección, falla la puerta técnica antes de marcar el vídeo publicable.

La fase también elimina chasquidos en los extremos de las pistas de ambiente de escena mediante una rampa micro de 8 ms que no afecta a música ni narración.

Pruebas de código sin MP4: pytest -q video_engine/tests/test_cut_continuity.py video_engine/tests/test_sfx_declick.py

No generar ni publicar vídeos sin autorización explícita.
