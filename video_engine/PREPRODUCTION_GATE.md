# ORYNAX: obligatorio antes de crear un nuevo vídeo

**Nunca se inicia el motor de vídeo directamente tras crear el guion.**

Secuencia completa, incluida la producción privada de pruebas:

1. **Guion e investigación.** Elegir caso, contrastar hechos, redactar
   narración en inglés, separar escenas y definir la intención de CADA frase.
   El guion no es una autorización de render.
2. **Inventario escena por escena.** Para cada frase declarar el tipo de
   visualización, decorado, fondo, objetos, cast/figuras, movimientos
   reales, transiciones y **sonidos necesarios**. Crear primero lo que no exista
   en el motor; nunca sustituir una prueba por una imagen genérica ni un
   movimiento real por un zoom.
3. **Preflight SIN créditos:** comprobar las fuentes/claims y la correspondencia
   narración-imagen; verificar decorado, geometría y dibujado real en
   Composer, personajes, rigs y recorridos, módulos de pruebas, sonidos
   realmente sintetizables y motivados por acciones, fuentes acústicas y
   compatibilidad del renderizador. Entregar un informe por escena que
   diga qué existe y qué falta.
4. **Resolver bloqueos y volver a comprobar** sobre el mismo guion definitivo.
   No iniciar con un informe `BLOCKED`. No fingir que disponer del nombre de
   un sonido/objeto equivale a disponer de su representación real.
5. **Revisión y autorización explícita del propietario:** únicamente
   cuando el informe indique `READY_FOR_OWNER_REVIEW`. La autorización
   está vinculada criptográficamente (SHA-256) al storyboard completo y
   al código de los materiales del motor; cualquier edición lo invalida.
6. **INICIAR por separado:** solo una solicitud/orden de generación
   explícita con la autorización vigente permite ejecutar TTS, IA,
   animación y render. El generador vuelve a validar la disponibilidad de
   materiales **antes de gastar**. La autorización nunca incluye publicación.
7. **Durante y después:** cotejar audio Whisper real y marcas de palabras;
   confirmar que las acciones, objetos y SFX entregados coinciden con
   el guion; comprobar colisiones, fotogramas, cortes, sonido y resultado
   audiovisual. El vídeo terminado vuelve al propietario para aprobación.

## Preproducción fuera de GitHub Actions (política de ahorro)
 
Las ediciones normales del motor y storyboard no deben iniciar un workflow.
Revisar primero el guion, reparto, acción visible, objetos, sonidos, iluminación
y cada toma aproximada de dos segundos contra el código real. Ejecutar la
comprobación existente en una copia local del repositorio, usando el mismo
renderizador nativo de producción. No descargar Chromium ni generar imágenes,
audio o clips para este paso. Si no se dispone de copia local, completar la
revisión de código y declarar la comprobación ejecutable pendiente; no simular
un resultado favorable ni lanzar workflows repetidos por cada corrección.
 
El informe incluye `delivered_action_preflight.production_shot_plan`: reparto
y aspecto compilados, trayectorias y acciones, objetos físicos, cámara, sonidos
y acciones que coinciden con cada toma estimada. Es una planificación, no una
prueba de los píxeles finales. Resolver los planos vacíos, personajes inmóviles,
interacciones sin objeto y tomas de relleno antes de autorizar producción.
Los datos de voz preliminares usan tres palabras por segundo; Whisper conserva
la autoridad sobre el tiempo definitivo. Una sola ejecución de producción
autorizada conserva su comprobación de seguridad antes del TTS; los renders
de prueba y los workflows de comprobación por cada commit quedan descartados.
 
## Prevención de regresiones y lanzamiento único

El informe revisa el reparto, el aspecto, las acciones y el objeto físico
del payload nativo realmente compilado, no solo las acciones solicitadas.
Un plano con mobiliario o un personaje inactivo no equivale a una acción.
La comprobación estática no certifica la imagen final: revisar el plan y
el resultado de cada producción, conservar los clips y la voz originales.

El recibo se emite exclusivamente fuera de GitHub Actions. Para producir
un episodio futuro, preparar el informe local y el recibo con
`ORYNAX_KIT3D=on`, guardarlos en `preproduction/<episode_id>.resources.json`
y `preproduction/<episode_id>.start.json`, respectivamente, y, solo después
de la aprobación explícita, actualizar `preproduction/production-request.json`
con {"episode_id":"<episode_id>","confirm":"INICIAR","publish_authorized":false,"max_budget_usd":0.02}.
El workflow único `orynax-reviewed-production.yml` comprueba esos archivos
y su huella antes de instalar el renderer. No emitir recibos dentro del runner.
Los workflows históricos que se autoautorizaban no son vías de producción.
No se inicia ni publica nada mediante la edición de este documento.

## Comandos de solo revisión

```bash
ORYNAX_KIT3D=on ORYNAX_AV3=off ORYNAX_PUBLISH_ENABLED=NO \
python -m video_engine.preproduction_gate check \
  storyboards/EPISODE.json \
  --report /tmp/orynax/preflight/EPISODE.resources.json
```

Respuesta: `BLOCKED` y lista `blocking[]` con `scene_id`,
`code`, `detail` y `fix`, o `READY_FOR_OWNER_REVIEW` con todos los
recursos validados. Contiene `scenes[]` con narración y requerimientos:
`objects`, `characters`, `animations`, `sounds` y evidencia.
**Este comando no genera nada, no publica y nunca aprueba START.**

## Solo tras autorización explícita de inicio

Tras recibir y verificar la aprobación explícita del propietario, el
responsable de producción ejecutará el siguiente paso (no hacerlo como parte
de la comprobación):

```bash
python -m video_engine.preproduction_gate authorize \
  storyboards/EPISODE.json \
  --report /tmp/orynax/preflight/EPISODE.resources.json \
  --authorization /tmp/orynax/preflight/EPISODE.start.json \
  --confirm INICIAR
```

**Tampoco produce MP4 ni envía nada.** Genera una autorización restringida a
`EPISODE_RENDER_ONLY`. Si el guion o los recursos del motor cambiaron,
debe repetirse la inspección y la aprobación.

Solo después de ello se puede ejecutar, **en un paso independiente**:

```bash
python -m video_engine.generator \
  storyboards/EPISODE.json --provider render3d \
  --start-authorization /tmp/orynax/preflight/EPISODE.start.json
```

El motor rechaza la ejecución real sin recibo y también rechaza recibos
obsoletos. Los tests con proveedor `mock` y el análisis `--plan-only`
siguen siendo posibles sin aprobar un render real.

## Importante: límites de la comprobación previa

Esta comprobación verifica código/modelos y documentación, no promete que un
servicio externo esté disponible ni que un vídeo aún no creado se vea bien.
La comprobación de timings reales, pasos/sounds de contacto, coste y QA del
MP4 continúa siendo obligatoria antes de publicar. Un informe verde tampoco
otorga permiso para subir un vídeo a YouTube, Instagram o TikTok.

**Este protocolo tiene prioridad sobre cualquier trabajo automatizado o
proceso antiguo que lance un render inmediatamente tras recibir un guion.**
Un workflow que invoque el generador sin el argumento de autorización tendrá
su ejecución detenida en el gate, sin producir vídeo.
