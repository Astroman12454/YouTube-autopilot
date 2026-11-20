# Optimización de tokens de Claude Code en ORYNAX (20/11/2026)

Rama: `chore/token-optimization` (desde `main`). No toca `video_engine/` (salvo dejar de versionar `__pycache__`) ni `publisher/`.

## 1. Tres cosas distintas que no hay que mezclar
| Concepto | Qué es | Cómo se mide aquí |
|---|---|---|
| **Tokens** | Lo que el modelo procesa: entrada nueva, escritura en caché, **lectura de caché** (el contexto previo se relee en cada llamada) y salida | Registros locales `~/.claude/projects/*.jsonl` → ccusage y `scripts/dev/context_audit.py` |
| **Coste API (USD)** | Tokens × precio de la API. Es lo que pagaría alguien con clave de API | ccusage lo **estima** con su tabla de precios. Con suscripción no se paga esa cifra |
| **Límites de suscripción** (Pro/Max) | Cupos de uso por ventanas de tiempo que fija Anthropic | **No** aparecen en los registros. Solo se ven en la app (/usage) o con herramientas que leen tu credencial (tokenmeter), que no instalo |

Reducir tokens (sobre todo lecturas de caché) es lo que ayuda a la vez al coste API y a los límites de la suscripción.

## 2. Herramientas evaluadas

| Herramienta | Qué es | Licencia / mantenimiento | Compatible aquí | Decisión |
|---|---|---|---|---|
| **ccusage** 20.0.51 | CLI que resume los registros JSONL (diario, sesión, mensual, bloques de 5 h, statusline) | MIT · actualizado el 20/11/2026 · paquete npm sin dependencias (690 KB) | **Sí** (probado `--offline`) | **Adoptado**, versión fijada, vía `npx` (sin instalar nada global) |
| TokenUsage (happy-token) | App de escritorio Electron con 9 detectores de desperdicio | MIT · último commit 15/05/2026 · 98 MB | No: necesita interfaz gráfica (cloud sin pantalla) | **Descartado aquí**. Opcional en tu Mac; solapa con ccusage + `context_audit.py` |
| claude-token-optimizer | Reglas de comportamiento (CLAUDE.md + SKILL + 3 reglas, ~24 KB) | MIT · 04/07/2026 · sin código | Sí, pero añade ~6.000 tokens fijos por sesión | **Descartado**: pensado para chats que reescriben archivos enteros; Claude Code ya edita por diffs. Sus 3 ideas útiles (cargar solo lo necesario, no repetir lecturas, salida corta) están en 3 líneas de `CLAUDE.md` |
| tokenmeter | Panel web local (1 Python + 1 HTML) con coste por prompt, caché y **límites de suscripción** | MIT · 06/10/2026 · sin dependencias | Sí técnicamente | **Descartado aquí**: redundante con ccusage, y para los límites lee tu credencial OAuth de Claude (llavero o `.credentials.json`) y llama a un endpoint no documentado de Anthropic. Si quieres ver el % de límite en tu Mac, es la única de la lista que lo hace; decisión tuya |
| claude-cost-guard | Hook en cada prompt que estima tokens del texto que escribes | MIT · 12/07/2026 · instalación con placeholder `YOUR_GITHUB_USERNAME` | Sí | **Descartado**: mide solo tu prompt (una fracción mínima del contexto), su salida entra en el contexto en cada turno (gasta tokens) y `#optimize` llama a la API de pago |

## 3. Cambios aplicados
1. **`CLAUDE.md` nuevo** (2.951 caracteres ≈ 750 tokens fijos por sesión): mapa del proyecto, lista de archivos grandes que
   no se leen enteros (con su tamaño), recetas para extraer campos de storyboards y manifests, cómo probar sin repetir,
   cuándo delegar en subagentes baratos y los límites (no publicar, no tocar aprobaciones).
2. **Subagentes de solo lectura con Haiku** (`.claude/agents/`): `orynax-explorer` (localizar código y resumir tramos) y
   `ci-log-reader` (resumir una ejecución de Actions). Solo su informe entra en el contexto del modelo principal.
   Arquitectura, depuración y decisiones siguen en el modelo principal.
3. **Pruebas con caché** (`scripts/dev/test_cached.sh`): pytest del motor, del publicador y `tsc`. Cada bloque se salta
   si el contenido de sus archivos no cambió desde su última pasada verde (`--force` repite, `--slow` añade integración).
4. **Bloqueo de lecturas inútiles** (`.claude/settings.json → permissions.deny`): `package-lock.json`, `node_modules`,
   `__pycache__`, `*.pyc`, `*.mp4` con la herramienta Read.
5. **`__pycache__` fuera de git** (20 `.pyc` versionados): cada ejecución de pruebas los cambiaba y ensuciaba `git status`/`diff`
   (salida extra en cada comprobación y riesgo de commits accidentales; ya ocurrió dos veces en esta sesión).
6. **Informes**: `scripts/dev/claude_usage_report.sh [daily|session|monthly|blocks] [--json]` (ccusage fijado, sin red)
   y `scripts/dev/context_audit.py` (qué resultados de herramientas engordaron el contexto de una sesión).

## 4. Medidas (sesión del 20/11/2026: AV3 + esta optimización)

**Antes** (ccusage `session --offline`, medido): 50,3 M tokens totales: 379 de entrada nueva, 156 K de salida,
419 K de escritura en caché y **49,75 M de lectura de caché (98,9 %)**. Coste API estimado por ccusage: 16,02 $
(no es lo que se paga con suscripción). Contexto máximo ~430 K tokens; 176 llamadas al modelo.

**Dónde se fue** (`context_audit.py`, medido en caracteres): resultados de Bash 240 K, de Read 32 K. Las lecturas de
archivos completos (Living.tsx 32 K caracteres, storyboard en bruto 20,6 K, animation_director.py 19,3 K, docs 19,2 K,
skill 9,7 K, Composer.tsx 12,5 K…) se releyeron entre 150 y 170 veces cada una: **≈ 4–5 M tokens de lectura de caché
(≈ 9–10 % de la sesión) atribuibles a lecturas completas** (estimación: caracteres/4 × llamadas posteriores). Parte de
ese contenido era necesario, así que el ahorro alcanzable con lecturas por tramos es **menor** que esa cifra.

**Pruebas con caché** (medido): sin cambios, 0,03 s y 3 líneas de salida, frente a ~6 s y ~25 líneas por ejecución completa.

**Contexto fijo añadido**: +2.951 caracteres (`CLAUDE.md`) y ~1.800 de descripciones de subagentes. Se amortiza si
evita una sola lectura completa de un archivo de ~3 K caracteres al principio de una sesión larga.

**Después: no medido todavía.** El efecto de `CLAUDE.md` y de los subagentes solo se puede medir en sesiones futuras.
Cómo hacerlo: al terminar una sesión, `scripts/dev/claude_usage_report.sh session` y `python3 scripts/dev/context_audit.py`
y comparar «lectura de caché por llamada» y «resultados de Read/Bash» con las cifras de arriba. No doy un porcentaje de
ahorro porque no lo he medido.

## 5. No cambiado (a propósito)
- Skills del proyecto (7, ~3.000 caracteres de descripciones fijas). Las 4 de iart-ai (kinetic-typography, map-animation,
  short-form-video, shot-composition) no se usaron en esta sesión: retirarlas ahorraría ~1.800 caracteres por sesión. Las
  instalaste tú a propósito; decide si se quedan.
- Plugins de `.claude/settings.json` (Remotion, code-review, LSP): en las sesiones cloud no llegaron a cargarse (no
  aparecen sus skills), así que hoy no consumen contexto aquí.
- No se fija el modelo principal en la configuración: la elección por tarea está en `CLAUDE.md`.
