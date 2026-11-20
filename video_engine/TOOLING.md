# Herramientas de desarrollo audiovisual (20/11/2026)

Instaladas en el **ámbito del proyecto**: se versionan en `.claude/` y Claude Code las ofrece al abrir el repo,
también en las sesiones programadas. Ninguna necesita pago, claves ni cambios en Remotion (4.0.545).

## Instalado y funcionando

| Herramienta | Versión | Dónde | Comprobación |
|---|---|---|---|
| Plugin oficial **Remotion** (`remotion@remotion`, MIT) | 4.0.545 (= nuestra versión de Remotion) | `.claude/settings.json` (marketplace `remotion-dev/claude-code-plugin`) | `claude plugin list` → enabled, 13 skills (`remotion-markup`, `remotion-best-practices`, `remotion-render`, `remotion-maps`…); ~243 tokens fijos por sesión |
| **code-review** (oficial Anthropic) | 1.0.1 | `.claude/settings.json` (marketplace `anthropics/claude-plugins-official`) | instalado y habilitado; comando `/code-review` para revisar PR antes de fusionar |
| **typescript-lsp** (oficial) | 1.0.0 + `typescript-language-server` 6.1.0 | idem; binario global npm | handshake LSP sobre `video_engine/render3d` OK (hover) |
| **pyright-lsp** (oficial) | 1.0.0 + `pyright` 1.1.414 | idem; binario global npm | `pyright` sobre los módulos nuevos: encontró 1 error real (Optional) → corregido; 0 errores |
| Skill **short-form-video** (iart-ai/tiktok-video-skills, MIT) | 0.1.0 | `.claude/skills/short-form-video/` | gancho 3 s, retención, zonas seguras 9:16 |
| Skill **map-animation** (iart-ai/map-animation-skills, MIT) | — | `.claude/skills/map-animation/` | mapas tipo editorial (rutas, chinchetas) |
| Skill **kinetic-typography** (iart-ai/kinetic-typography-skills, MIT) | — | `.claude/skills/kinetic-typography/` | titulares y revelados de texto |
| Skill **shot-composition** (iart-ai/motion-design-skills, MIT) | — | `.claude/skills/shot-composition/` | encuadre, paralaje, 9:16 |
| Skill propia **orynax-director** | — | `.claude/skills/orynax-director/` | planifica sobre `animation_director.py` (prueba en seco documentada) |
| Skill propia **orynax-animator** | — | `.claude/skills/orynax-animator/` | checklist para añadir acciones a `Living.tsx` + listas Python + test de sincronía |
| Skill propia **orynax-quality-inspector** | — | `.claude/skills/orynax-quality-inspector/` | informe APTO/NO APTO con `visual_gate`, `qa_live`, mezcla y fotogramas |

Las skills de iart-ai se copiaron sin cambios con su LICENSE y un `SOURCE.md` (repo y commit).

Los binarios de los LSP están instalados en este entorno de trabajo; en otro equipo hay que ejecutar
`npm i -g typescript-language-server typescript pyright`. Sin ellos el plugin simplemente no actúa: no rompe nada.

Pruebas tras instalar: `npx tsc -p .` sin errores; 46/46 pruebas (incluida la de integración con mock);
render local de un plano con acción (`grate_open` + `flashlight_sweep`) correcto.

## Descartado y motivo

- **Resto de skills de iart-ai** (52): solapan con el plugin oficial de Remotion (`remotion-video`), con nuestro
  motor (captions, lower thirds) o no aplican (After Effects, logos, talking heads, WebGL). El README de los packs
  promociona iart.ai (servicio de pago, MCP con API key): no se instaló nada de eso.
- **editorvideo-ai / vedit-mcp 0.6.0** (MIT, local): probado en un venv aislado (`/tmp/vedit-env`); `frame_stats`
  funciona sobre el piloto. No se integra: es un editor completo con interfaz web y módulos de **publicación en
  YouTube/TikTok**, que chocan con nuestro control de publicación; sus revisiones están pensadas para su propia
  línea de tiempo, y lo útil (brillo/contraste/nitidez por fotograma) se puede añadir a `motion_qa.py` en pocas
  líneas sin la dependencia.
- **pr-review-toolkit, code-simplifier**: redundantes con `code-review`.
- **security-guidance, hookify**: añaden hooks en cada edición; ruido sin un riesgo concreto que cubrir hoy.
- **playwright**: la verificación visual ya se hace con stills/renders de Remotion y ffmpeg.
- **frontend-design**: orientado a interfaces web, no a vídeo.
- **hyperframes** (HeyGen): otro motor de render HTML→vídeo; sustituiría Remotion.
