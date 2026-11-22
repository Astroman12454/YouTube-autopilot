# ORYNAX · Narrative Evidence Engine v2
## Opción A — arquitectura del sistema narrativo de pruebas

**Alcance:** exclusivamente planos de explicación, documentos, pruebas, mapas y cierres. **No** modifica los planos de reconstrucción con personajes ni su motor físico.

**Estado:** los diez componentes de Remotion están implementados y conectados al flujo de producción de `main`. El selector exige claims y relaciones con fuentes; la prueba de código ha pasado. La calidad visual final sigue pendiente de revisión en vídeos renderizados.

### 1. Diagnóstico del motor existente

Antes de la migración, el planificador era `video_engine/evidence_scenes.py`: su función `_family` decide entre ocho familias en función del tipo de plano, número de notas y existencia de índices de enlace. Con dos notas y `links:[[0,1]]` selecciona `evidence_duo`, sin exigir una relación semántica del estilo «testigo de», «mismo documento», «llamó a» o «fueron hallados juntos» ni una afirmación específica que sostenga **la relación**. Los layouts son vistosos, pero sus nodos pueden estar desconectados del objetivo narrativo. La familia `evidence_triptych` surge automáticamente cuando hay tres notas sin enlace, sin preguntarse si el espectador aprende algo.

**Corrección conceptual:** un plano se diseña desde la pregunta del espectador y las afirmaciones sustentadas, no desde cuántas tarjetas llenan el espacio.

### 2. Modelo de arquitectura

```mermaid
flowchart TD
 A[Guion y afirmaciones con fuentes] --> B[Objetivo del plano: una idea]
 B --> C[Normalizador de nodos y relaciones]
 C --> D{Elegibilidad y procedencia comprobadas}
 D -->|No| F[Un hecho documentado / volver a escena narrativa]
 D -->|Sí| E[Selector semántico de 10 módulos]
 E --> G[Plan gráfico con capas y secuencia de beats]
 G --> H[Diez componentes animados de Remotion]
 H --> I[Planificador SFX: un sonido por evento visible]
 I --> J[QA de legibilidad móvil, fuentes y sincronía]
 J --> K{¿Pasa revisión?}
 K -->|No| F
 K -->|Sí| L[Render de prueba, revisión editorial y publicación autorizada]
```

**Separación de responsabilidades:**

- **Datos y procedencia:** el storyboard existente conserva `sources[]`, `claims[]`, `narration.segments[]`, `evidence_basis.claim_ids`. El campo propuesto `narrative_evidence` añade únicamente **cómo exponer** estos hechos y sus relaciones: no sustituye ni genera fuentes.
- **Elegibilidad:** `evidence_narrative_design.py` (integrado en producción) valida hechos, relevancia y relación. Decide cuándo **no** debe producirse una escena de pruebas.
- **Selector:** módulo priorizado por objetivo y estructura semántica; variedad de disposición solo *dentro* de cada módulo, no inventando una familia distinta por estética.
- **Renderizador:** diez componentes especializados implementados en `video_engine/render3d/src/NarrativeEvidence.tsx`; cada uno dispone de secuencias de entrada, foco narrativo y cierre.
- **Audio:** los efectos se derivan del inicio visual real (fotogramas del componente), no de cálculos temporales inventados por el generador.
- **Control editorial:** una afirmación histórica disputada siempre se atribuye; una pregunta abierta no se muestra como culpabilidad probada.

### 3. Especificación de las diez familias

| Módulo | Pregunta narrativa | Entradas mínimas | Salida dinámica | Prohibición crucial |
|---|---|---|---|---|
| `timeline_build` | ¿Qué ocurrió y en qué orden? | 2–4 eventos verificados y orden fundamentado | Hitos aparecen, avance temporal, foco en el cambio | Inventar horas o causalidad |
| `map_route` | ¿Dónde sucedió? | 2–3 lugares identificados | Etiquetas, encuadre y ruta **solo si está documentada** | Unir puntos por proximidad o suposición |
| `document_reveal` | ¿Qué dice el documento? | Existencia probada + breve contenido o descripción fundada | Papel, enfoque de una frase, origen | Comillas o réplicas «originales» inventadas |
| `call_trace` | ¿Qué sabemos de la comunicación? | Llamada/mensaje citado en una afirmación | Teléfono/mensaje, fecha o destinatario comprobado | Inventar interlocutor o palabras |
| `object_reveal` | ¿Por qué importa el objeto? | Objeto real + afirmación de relevancia | Primer plano, detalle, etiqueta | Añadir manchas, huellas u otros indicios |
| `layout_explain` | ¿Cómo se relacionan estos espacios? | Plano/relaciones espaciales respaldadas | Planta sencilla, habitaciones y foco | Suponer puertas o rutas del asesino |
| `real_connection_board` | ¿Qué relación probada conecta estos hechos? | 2 hechos + **claim de relación + etiqueta semántica** | Dos elementos aparecen y surge un enlace rotulado | Dos notas unidas por defecto |
| `contradiction_compare` | ¿Qué contradicción exacta existe? | Dos testimonios atribuidos + conflicto documentado | A/B, resaltado del campo discrepante | Convertir alegación o contradicción en culpabilidad |
| `media_escalation` | ¿Cómo evolucionó la cobertura? | 2–3 noticias/etapas con fecha y publicación | Secuencia de prensa y progresión visual | Fabricar titulares «de archivo» |
| `unsolved_questions` | ¿Qué sigue sin respuesta? | Estado abierto confirmado + 1–3 incertidumbres documentadas | Hecho confirmado → pregunta pendiente | Presentar un caso resuelto como no resuelto |

Los requisitos completos por módulo, cadencia propuesta, sound design, fallback y restricciones están en `NARRATIVE_EVIDENCE_MODULES.json`.

### 4. Contrato de entrada (v2)

Propuesta de campo **nuevo y opcional** por escena. No sustituir silenciosamente `board` ni romper los storyboards actuales:

```json
{
  "scene_id": "s04",
  "shot_type": "evidence_board",
  "evidence_basis": {"claim_ids": ["c01", "c02", "c03"]},
  "narrative_evidence": {
    "objective": "connect",
    "idea": "The verified telephone record links the meeting to the message.",
    "preferred_module": "real_connection_board",
    "nodes": [
      {"id": "n1", "kind": "communication", "label": "Reported phone message", "claim_id": "c01", "meta": {"channel": "telephone"}},
      {"id": "n2", "kind": "event", "label": "Documented appointment", "claim_id": "c02", "meta": {"order": 1}}
    ],
    "relations": [
      {
        "from": "n1",
        "to": "n2",
        "type": "message_about",
        "claim_id": "c03",
        "label": "Message concerned appointment"
      }
    ]
  }
}
```

Los identificadores `c01–c03` son **un ejemplo sintético de esquema**: no representan pruebas reales. Las tres afirmaciones deberán existir en `claims[]`, estar referenciadas por la escena, tener fuentes reales y pasar la verificación independiente de `validate_true_crime`.

**Dato especialmente importante:** `board.links=[[0,1]]` es una instrucción gráfica legacy, nunca prueba de que la relación exista. El selector v2 la ignora. Un enlace requiere `relations[].type`, `label` y **su propio** `claim_id`.

### 5. Contrato de salida del selector

`design_plan(storyboard, scene)` devuelve de forma determinista:

```json
{
  "status": "design_selected_not_renderable",
  "module": "real_connection_board",
  "objective": "connect",
  "idea": "...",
  "node_ids": ["n1", "n2"],
  "relation_labels": ["Message concerned appointment"],
  "visual_output": ["...", "..."],
  "animation_beats": ["...", "..."],
  "sound_design": ["..."],
  "safety_rules": ["...", "..."],
  "disclosure": "ILLUSTRATIVE • NOT ORIGINAL EVIDENCE",
  "render_ready": false
}
```

Este resultado sigue siendo un **plan de diseño**, no el payload de producción. `compile_render_payload` realiza una segunda validación y deriva el texto visible exclusivamente de los claims con fuentes. El plan se guarda en `scene.board.narrative_v2`, `Board2D` lo envía a `NarrativeEvidence`, y `evidence_motion.cues` sincroniza los efectos con sus inicios visuales. La revisión del vídeo renderizado sigue siendo obligatoria.

### 6. Política de selección y fallback

**Regla 1 — la pregunta manda:** `objective` define qué debe aprender el espectador (`sequence`, `locate`, `reveal`, `compare`, `connect`, `explain` o `close`).

**Regla 2 — no hay módulo sin estructura probatoria:** solo se consideran módulos cuyos requisitos de información se cumplen. Por ejemplo, dos lugares pueden permitir `map_route`, pero **sin ruta dibujada** si no hay un movimiento documentado entre ambos.

**Regla 3 — el director no completa huecos:** una llamada no identifica automáticamente al autor; una foto simbólica no es una prueba original; una casa sin plano archivístico no puede producir un plano arquitectónico presuntamente exacto.

**Regla 4 — un solo aprendizaje principal:** máximo una afirmación central por escena, en torno a 2–6 s (algunos explicadores complejos hasta 7–8 s). Máximo tres elementos visuales principales, dos conexiones semánticas y unas 18 palabras en pantalla como objetivo de diseño, no un límite rígido histórico.

**Regla 5 — fallback seguro:** si faltan hechos suficientes, usar un único dato documentado con tipografía legible o regresar a una reconstrucción contextual sin atrezzo inventado. Nunca una pizarra genérica con dos notas.

**Regla 6 — selección repetible:** para el mismo episodio + mismas fuentes + mismo storyboard, siempre la misma familia y secuencia. Se puede variar cámara, paleta y posición **después** de preservar el significado.

**Regla 7 — no bloquear cambios judiciales legítimos:** actualizar las fichas y la procedencia cuando cambie el estado de un caso; no arrastrar automáticamente un final de «asesino desconocido» de una versión anterior.

### 7. Reglas de animación y sonido

La implementación utiliza tres hitos de aparición calculados de forma idéntica en TypeScript y Python (12 %, 38 % y 65 % de la escena) y entradas escalonadas por módulo. Cada evento SFX se programa en el fotograma donde aparece su elemento visible. Queda pendiente comprobar en vídeo terminado la legibilidad, interpretación visual y la sincronización percibida.

El sonido no debe tener que ocurrir siempre. Una contradicción importante puede necesitar **silencio** en lugar de un impacto de tráiler; una ruta sin paso visible no necesita pasos; una llamada sin timbre confirmado no necesita inventar un audio de llamada original.

### 8. Control de calidad por módulo

Antes de renderizar: comprobar procedencia de nodos y relaciones, objetivos, estado judicial, tipo de afirmación, legibilidad prevista y coherencia de fechas/geografía.

Después de renderizar: comprobar texto móvil (1080×1920), safe areas de subtítulos, clipping, solapamientos, enlaces que realmente apunten a las tarjetas correctas, tiempo suficiente para leer, sonido emparejado con el objeto visible, y que no se hayan insertado rostros o piezas aparentemente originales.

**Bloqueantes:** relaciones sin prueba, quote falsa, hora inventada, mapa con ruta no documentada, contradicción atribuida a una persona incorrecta, afirmación judicial falsa, artefacto sintético presentado como original o sonido que precede indebidamente a la aparición de la prueba.

**Revisión no bloqueante:** estética repetida, posible texto excesivo, demasiadas capas simultáneas o composición poco dinámica.

### 9. Migración desde el sistema de ocho familias

Conservar el sistema legacy para episodios sin datos de v2; los enlaces numéricos legacy dejan de mostrarse como relaciones históricas. El v2 se activa exclusivamente con `narrative_evidence` validado. No modificar vídeos históricos ya renderizados.

1. Añadir el campo opcional `scene.narrative_evidence` a la validación del storyboard.
2. Conservar las ocho familias antiguas para vídeos históricos (legacy).
3. Activar los nuevos módulos solo en episodios explícitamente preparados para v2.
4. Reemplazar la heurística «dos notas + dos índices = relación» por relaciones semánticas verificadas.
5. Instalar componentes visuales nuevos; cada módulo dispone de fallback de una tarjeta factual.
6. Integrar sonidos derivados de `visual_beats` y mantener el QA audiovisual de las fases 8–10.
7. Validar el nuevo sistema sobre las 20 historias previstas, sin afirmar que las fuentes están ya verificadas afirmación por afirmación.
8. Producir A/B; habilitar `main` solo después de inspección y aprobación.

### 10. Ejemplos de utilidad por historia (ilustrativos, no hechos nuevos)

- **Julia Wallace:** si se verifica la llamada y su contexto, `call_trace`; si se verifica la contradicción concreta entre dos testimonios, `contradiction_compare`.
- **Zodiac:** `document_reveal` o `cipher_reveal` visual, siempre distinguiendo el cifrado original documentado de una composición ilustrativa; `real_connection_board` solo cuando el vínculo entre evidencias tenga fuente.
- **Setagaya:** `layout_explain` únicamente con plano y relaciones espaciales verificadas; si no existen, elegir `object_reveal` para un objeto concretamente documentado, o un dato de investigación sin recrear la casa.
- **Villisca:** `timeline_build` únicamente con acontecimientos cuyo orden haya podido confirmarse; nada de horarios ficticios ni movimientos de personas inventados.
- **Kitty Genovese:** `media_escalation` y `contradiction_compare` para contrastar publicaciones históricas y correcciones respaldadas, sin repetir mitos como hechos.

### Archivos creados en esta fase de diseño

- `video_engine/NARRATIVE_EVIDENCE_MODULES.json`: contrato formal con los diez módulos y sus restricciones.
- `video_engine/evidence_narrative_design.py`: selector semántico y compilador de payloads conectado a producción, que rechaza relaciones no documentadas.
- `video_engine/tests/test_evidence_narrative_design.py`: ejemplos correctos, entradas insuficientes y regresiones antifabricación.
- Este documento.

**Los diez componentes ya están implementados en `main`** y conectados al generador. Falta la revisión de ejemplos reales en vídeo antes de considerar aprobado su acabado cinematográfico. La actualización del código no publica vídeos ni verifica por sí sola cada caso histórico.
