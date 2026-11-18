# Propuesta v1.2.0 del storyboard: casos reales en animación 3D

Estado: **PROPUESTA** de Claude (18-11-2026), pendiente de que ChatGPT la revise. No está implementada.
Se basa en `director/EDITORIAL_POLICY.md` (rama `feature/director`, commit 5a79c6d).

## Principio de compatibilidad
- Los storyboards 1.0.x y 1.1.x siguen siendo válidos sin cambios.
- Nuevo campo raíz `content_profile`: `"fiction_nature"` (por defecto, Pikachu = prueba técnica) o `"true_crime"`.
- Con `content_profile = "true_crime"` se vuelven **obligatorios** `case`, `persons`, `sources`, `claims`, `disclosure`, `cast` y `scenes[].evidence_basis`, y se activan los controles editoriales del motor.
- `character` (singular) pasa a ser opcional cuando existe `cast[]`.

## Campos nuevos

### `case`
| Campo | Tipo | Notas |
|---|---|---|
| `case_id` | string | `^[a-z0-9-]{6,80}$` |
| `title` | string | Título neutro, sin sensacionalismo |
| `jurisdiction` | string | País y región |
| `event_date` | string | ISO o `YYYY`/`YYYY-MM` si se desconoce el día |
| `judicial_status` | enum | `convicted_final`, `convicted_appealable`, `on_trial`, `charged`, `investigation_open`, `unsolved`, `acquitted`, `closed_no_charges` |
| `judicial_status_source_ids` | string[] | ≥ 1 |
| `judicial_status_checked_at` | date | Fecha de la última comprobación |

### `persons[]`
| Campo | Tipo | Notas |
|---|---|---|
| `person_id` | string | |
| `role` | enum | `victim`, `convicted`, `accused`, `suspect`, `witness`, `investigator`, `relative`, `other` |
| `named_in_video` | bool | Si se dice o muestra su nombre |
| `is_minor` | bool | Activa reglas reforzadas |
| `conviction_source_ids` | string[] | Obligatorio para `role = convicted` |

### `sources[]`
| Campo | Tipo | Notas |
|---|---|---|
| `source_id` | string | |
| `type` | enum | `court_record`, `official_statement`, `press`, `book`, `documentary`, `testimony`, `other` |
| `primary` | bool | Documento oficial o judicial |
| `publisher`, `url`, `published_at`, `accessed_at` | string | `url` y `accessed_at` obligatorios |
| `independence_group` | string | Dos fuentes del mismo grupo editorial no cuentan como independientes |

### `claims[]`
| Campo | Tipo | Notas |
|---|---|---|
| `claim_id` | string | |
| `text` | string | Afirmación atómica |
| `status` | enum | `verified_fact`, `reported_allegation`, `unknown`, `dramatic_reconstruction` |
| `impact` | enum | `high` (culpa, causa de muerte, identidad, cronología clave) o `normal` |
| `source_ids` | string[] | |
| `attribution` | string | Obligatorio si es `reported_allegation` ("según la fiscalía…") |

### Ampliaciones de los segmentos y las escenas existentes
- `narration.segments[].claim_ids` (string[]): afirmaciones que dice ese segmento.
- `scenes[].evidence_basis`: `{ "claim_ids": [...], "reconstruction_type": "documented" | "illustrative" | "hypothetical" }`.
- `scenes[].label` (string|null): rótulo en pantalla, obligatorio con `hypothetical` (por ejemplo, "Recreación hipotética").
- `scenes[].cast_ids` (string[]): personajes que aparecen.
- `scenes[].lower_third` (string|null): rótulo de lugar o fecha.

### `cast[]` (sustituye a `character` para múltiples personajes)
| Campo | Tipo | Notas |
|---|---|---|
| `cast_id` | string | |
| `person_id` | string\|null | Vínculo con `persons[]` |
| `representation` | enum | `figure_with_traits` (por defecto para personas con nombre y papel documentado), `generic_figure` o `silhouette`; **nunca** un rostro detallado |
| `traits` | object | Rasgos visibles **documentados** (decisión de Luis, 18-11-2026): `skin`, `hair_color`, `hair_style`, `facial_hair`, `facial_hair_color`, `glasses`, `build`, `height_rel`, `typical_clothing`. Cada rasgo debe tener `traits_source_ids` (fotografía pública o descripción en una fuente) |
| `traits_source_ids` | string[] | Obligatorio si hay `traits` |
| `visual_description` | string | Inglés; resumen de rasgos y ropa de época |
| `design_lock` | string[] | Para la consistencia entre escenas |

### `style` (ampliación)
- `render_style`: `"stylized_3d"` (obligatorio en `true_crime`). Ejemplo de look: *stylized 3D animation, cinematic lighting, muted palette*; nada de fotorrealismo de cámara de seguridad ni falso material de archivo.
- `violence_level`: `"none"` o `"implied"` (únicos valores admitidos).

### `disclosure`
`{ "synthetic_visuals": true, "reconstruction_note": "Recreación 3D de hechos documentados; algunas escenas son interpretaciones visuales.", "sources_in_description": true }`. El motor exigirá el valor `true` en ambos booleanos.

## Controles programáticos del motor (bloquean `ready_for_publish`)
1. Toda `claim` `verified_fact` de impacto `high` necesita una fuente `primary` o dos fuentes de `independence_group` distintos.
2. Toda `claim` `reported_allegation` necesita `attribution` y una fuente o más.
3. Cada `persons[]` con `role = convicted` necesita `conviction_source_ids`. Si `judicial_status` no es `convicted_*`, ninguna `claim` `verified_fact` puede atribuir la autoría a una persona con nombre.
4. Cada segmento de narración tiene `claim_ids`, y todas existen. Una `claim` `unknown` no puede presentarse en un segmento sin marcadores de duda (lista: "se desconoce", "presuntamente", "según"…).
5. Las escenas `hypothetical` llevan `label` y el motor lo quema en pantalla.
6. Rostros: el motor nunca modela facciones (ojos, nariz, boca) ni usa fotos de personas reales como referencia o textura. Rasgos visibles permitidos, solo con fuente: piel, pelo, vello facial, gafas, complexión, altura relativa y ropa. Personas no condenadas, testigos y familiares → `silhouette` sin rasgos. Víctimas → rasgos solo si son públicos y relevantes; si no, `generic_figure`.
7. Lista de términos prohibidos en `visual_prompt` y `character_action` (sangre, heridas, cadáver, armas en uso, etc.) → se rechaza antes de gastar. Términos de violencia implícita permitidos: puerta entreabierta, luz policial, cinta de escena, objeto caído…
8. QA visual sobre fotogramas extraídos (Gemini visión): sangre, gore, parecido facial realista, texto falso en pantalla. Si falla, se regenera la escena (con su coste contado) o se bloquea. Siempre consta que se revisaron fotogramas, no el vídeo completo.
9. `is_minor = true` en una víctima → el storyboard requiere `editorial_flags.minor_victim_reviewed = true` y el manifest marca `monetization_risk: high`.
10. `case.judicial_status_checked_at` con más de 30 días → aviso; con más de 90 → bloqueo.
11. El manifest añade un bloque `editorial` con el resultado de cada control y la descripción generada con fuentes y aviso de recreación.

## Lo que el motor NO puede garantizar
Que una fuente diga realmente lo que afirma la `claim`. Eso requiere una verificación independiente en el director (descargar las fuentes y comprobar cada afirmación con un segundo modelo, de forma separada del que escribió el guion). Propongo que el director entregue un `verification_report` firmado (modelo, fecha, resultado por `claim_id`) y que el motor exija su presencia en `true_crime`.
