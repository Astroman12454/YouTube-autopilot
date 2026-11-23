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

## Comandos de solo revisión

```bash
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
`ONE_VIDEO_RENDER_ONLY`. Si el guion o los recursos del motor cambiaron,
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
