# Biblioteca de guiones (ChatGPT → Claude)

Reparto:
- **ChatGPT** investiga y deja aquí cada caso como guion verificado (texto + fuentes + afirmaciones + reparto).
- **Claude** convierte cada guion en storyboard (planos, escenarios, personajes, música), lo previsualiza, dibuja
  las piezas que falten y lo pone en la cola `storyboards/`. GitHub Actions genera el vídeo cada día.
- **ChatGPT (publicador)** toma los vídeos con `ready_for_publish: true` de la rama `renders` y los sube con
  descripciones por plataforma.

## Estructura

```
library/<case_id>/script.json   ← lo escribe ChatGPT (formato de _template/script.json)
library/<case_id>/status.json   ← lo actualiza Claude: {"state": "new|storyboarded|rendered|rejected", "episode_id": "...", "notes": "..."}
```

Reglas para `script.json`:
- `language: "en"`, 90–130 palabras en total, **una frase por elemento de `sentences`** (cada frase será un plano).
- La primera frase es el gancho.
- Cada frase lleva `claim_ids` si afirma un hecho; cada claim, `source_ids`. Mismas reglas editoriales que el storyboard v1.3
  (presunción de inocencia, sin violencia gráfica, estado judicial con fuente).
- `visual_hint` por frase (opcional): qué se debería ver (lugar, época, objetos). Claude decide el plano final.
- `cast`: personas que pueden aparecer, con `representation` (`figure_with_traits` solo con rasgos documentados y fuente,
  `generic_figure` o `silhouette`).
- No pongas texto en pantalla que no esté respaldado por un claim.

## Cinematic shot direction: new plans

New Claude-directed shot plans should set direction_contract_version = 2 and
visual_story per shot. This binds a narrative function and verified claim to
one prop/person/environment/board physically present in the frame. The
preproduction report fails closed when a new shot is not actually depictable.
See video_engine/SEMANTIC_STORY_DIRECTION.md. Prior existing plans remain
readable; no generated MP4 is authorized by a storyboard alone.
