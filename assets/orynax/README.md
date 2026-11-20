# Biblioteca visual ORYNAX (`assets/orynax/`)

Librería reutilizable de assets 2D para true crime, generada por código (`tools/asset_factory/`) con el mismo estilo
de tinta y sombreado plano que el motor. **No se editan los SVG a mano**: se cambia la fábrica y se regenera.

```bash
python -m tools.asset_factory.build          # escribe SVG + JSON + manifiestos (determinista)
python -m tools.asset_factory.build --check  # falla si el repo no coincide con el código (lo comprueba un test)
python -m tools.asset_factory.previews       # fichas PNG renderizadas con Remotion (prueba real en el motor)
```

## Inventario (20/11/2026)
| Categoría | Cantidad |
|---|---|
| Objetos (props) | 99 en 8 grupos |
| Fondos por capas | 26 (back + front + anclajes) |
| Personajes base | 150 presets, 25 papeles, 7 tonos de piel, 10 peinados, 5 tipos de vello facial |
| Gráficos narrativos / FX / mapas / cronologías | 19 |

### Objetos
| Grupo | N | Assets |
|---|---|---|
| props/court | 3 | gavel, witness_stand, court_table |
| props/crime | 20 | safe_small, jewels, stolen_painting, display_case, door_lock, lockpick_set, crowbar, broken_window, shoe_prints, glass_tumbler, bottle, suitcase, duffel_bag, cash_stack, cash_briefcase, gold_bars, cash_register, shovel, ski_mask, lighter |
| props/documents | 22 | case_folder, letter, envelope, telegram, police_report, mugshot_card, passport, id_card, receipt, cheque, contract, newspaper, press_clipping, photo_polaroid, photo_bw, classified_doc, typed_sheet, diary, sketch_plan, blueprint, ticket, bank_statement |
| props/evidence | 16 | police_badge, walkie_talkie, flashlight, magnifier, camera_press, cctv_camera, police_tape, evidence_marker, forensic_gloves, forensic_kit, fingerprint_card, evidence_bag, corkboard, map_pinned, file_cabinet, tape_recorder |
| props/prison | 6 | cell_door, prison_bunk, tunnel_hole, improvised_tools, rope_ladder, watchtower |
| props/tech | 15 | police_computer, phone_rotary, phone_candlestick, laptop, pc_retro, crt_monitor, server_rack, tape_reel, floppy_disk, usb_drive, smartphone, spy_camera, headset, financial_chart, desk_phone_modern |
| props/vehicles | 4 | car_sedan_side, van_side, motorcycle_side, police_siren |
| props/weapons | 13 | pistol_semi, revolver, shotgun, rifle, knife_kitchen, switchblade, baseball_bat, rope_coil, syringe, poison_bottle, police_baton, handcuffs, weapon_wrapped |

### Fondos
| id | tipo | época | palabras clave (selección) |
|---|---|---|---|
| `interrogation_room` | interiors/police | 1930- | interrogat, question, confess, interview room |
| `police_office_classic` | interiors/police | 1925-1975 | police station, precinct, squad, headquarters |
| `police_office_modern` | interiors/police | 1980- | police, fbi, agents, task force |
| `detective_office` | interiors/police | 1920-1965 | detective, private eye, investigator's office |
| `prison_cell` | interiors/prison | 1900- | cell, prison, jail, inmate |
| `prison_corridor_tiers` | interiors/prison | 1900- | cell block, corridor, tier, prison corridor |
| `prison_yard` | exteriors/prison | 1900- | yard, prison yard, recreation |
| `living_room` | interiors/home | 1940-1980 | living room, home, house, family |
| `kitchen` | interiors/home | 1930- | kitchen, dinner, poison |
| `bedroom_motel` | interiors/home | 1950- | motel, hotel, room, bedroom |
| `basement` | interiors/home | any | basement, cellar, crawl space |
| `bank_lobby` | interiors/institutions | 1900- | bank, teller, vault, lobby |
| `museum_hall` | interiors/institutions | 1850- | museum, gallery, exhibit, art |
| `courtroom_hall` | interiors/institutions | 1880- | court, trial, judge, jury |
| `archive_room` | interiors/institutions | 1900- | archive, records, files, cold case |
| `forensic_lab` | interiors/institutions | 1950- | lab, forensic, morgue, autopsy |
| `newsroom_office` | interiors/institutions | 1920-1990 | newsroom, newspaper, editor, reporter |
| `executive_office` | interiors/business | 1960- | executive, ceo, corporate, boardroom |
| `street_rain_night` | exteriors/street | 1920- | street, rain, night, city |
| `alley_night` | exteriors/street | 1920- | alley, backstreet, behind the |
| `train_station` | exteriors/transport | 1890- | train, station, platform, railway |
| `harbor_dock` | exteriors/transport | 1880- | harbor, dock, port, pier |
| `forest_clearing` | exteriors/nature | any | forest, woods, clearing, search party |
| `highway_night` | exteriors/road | 1930- | highway, road, route, interstate |
| `rooftop_night` | exteriors/urban | 1920- | roof, rooftop, climbed |
| `warehouse` | interiors/industrial | 1900- | warehouse, storage, depot, garage |

### Personajes base (papeles)
art_dealer (5), banker (9), civilian (14), detective (10), driver (5), elderly (5), federal_agent (4), hacker (5), journalist (10), judge (5), killer_generic (5), lawyer (4), police_officer (9), prison_guard (5), prisoner (8), prisoner_orange (5), scientist (4), soldier (2), spy (5), suspect (5), thief (4), victim (5), witness (4), worker (9), young_adult (4)

Cada preset es un `Look` del Actor 2D (`video_engine/render3d/src/Actor.tsx`), modular por partes (cabeza, pelo, barba,
ojos, cejas, boca, torso, brazos, manos, piernas, pies, ropa superior/inferior, accesorios) y animable con todas las
acciones: andar, correr, sentarse, arrodillarse, hablar, escuchar, teléfono, señalar, leer, escribir, coger, guardar,
trabajar, cargar, parpadeo, respiración, mirada, expresiones (neutral, concentrado, nervioso, aliviado, sorprendido).

### Gráficos narrativos, FX, mapas y cronologías
panel_missing, panel_evidence, panel_court, panel_classified, panel_wanted, panel_case_file, stamp_round, evidence_highlight_ring, arrow_curved, underline_marker, connection_string, timeline_strip, map_city_grid, map_route_template, map_region_coast, fx_police_lights, fx_window_light, fx_archive_dust, fx_vignette_red

## Estructura
```
assets/orynax/
  props/<grupo>/<id>.svg                 objetos (weapons, evidence, documents, crime, prison, court, tech, vehicles)
  backgrounds/<tipo>/<id>/back.svg       capa trasera (detrás de los personajes)
  backgrounds/<tipo>/<id>/front.svg      primer plano (por delante de los personajes)
  backgrounds/<tipo>/<id>/anchors.json   suelo, superficies, contenedores, huecos de pared, asientos
  characters/base/<papel>/<id>.json      presets de personaje (Look + metadatos)
  ui/{panels,markers,maps,timelines,fx}/<id>.svg
  manifests/{props,backgrounds,characters,ui,catalog}.json   metadatos (catalog.json = índice para el motor)
  previews/                              fichas PNG renderizadas con Remotion
```
`video_engine/render3d/public/orynax` es un enlace a `assets/orynax` (Remotion solo sirve `public/`).

## Metadatos (en cada entrada de manifiesto)
`asset_id, category, subcategory, title, description, visual_style, period_fit, usable_for, animation_ready, rigged,
has_variants, allowed_combinations, license_status, source, created_by, last_reviewed, notes` y, según el tipo:
personajes (`presentation, skin_tone, hair, facial_hair, build, clothing, role, accessories, poses_available,
animations_available, look`), objetos (`prop_type, is_weapon, can_grab, multiple_views, anchor, grips, w, h`),
fondos (`layers, anchors, keywords, mood`). Un test comprueba que no falte ninguno.

## Cómo lo usa el motor (ya conectado)
- **Fondos**: `video_engine/asset_library.background_for` elige uno por palabras clave del lugar y época del plano
  (`actor_director.assign_sets`, antes del director visual). Decorado `lib:<id>`; `Scene2D` pinta la capa trasera
  detrás de los actores y la delantera por delante; los anclajes sirven para coger/guardar objetos. No sustituye los
  decorados clásicos que un guion ya fija (la comparación visual no mostró una mejora clara).
- **Objetos**: `asset_library.prop_for` reconoce en la frase joyas, lingotes, pasaporte, pistola, portátil,
  veneno, cuerda, etc.; el actor lo coge de una superficie, lo lleva o lo guarda (`actor_take/stash/walk`).
- **Personajes**: `costume.look_for` toma el preset del papel y la época. En personajes genéricos aporta también
  piel y pelo variados; en personas reales del caso solo la ropa (no se asigna al azar el aspecto de alguien real).
- Uso manual en storyboards: `staging.setting: "lib:interrogation_room"`.

## Reglas de contenido
Sin gore ni heridas; armas como objeto narrativo (sin disparos ni efectos); documentos con texto en barras (nunca
legible ni falso); sin marcas ni logotipos; la Gioconda (dominio público) se dibuja simplificada. Material 100 %
original del repositorio.

## Qué falta (prioridad para el siguiente lote)
1. **Conectar al director visual (Gemini)** los objetos y fondos de la biblioteca como piezas que puede pedir
   (hoy los usa el director de actores; el compositor sigue con sus 46 piezas internas).
2. **Poses que no existen aún**: vista frontal y de perfil (solo 3/4), correr con brazos de carrera, esposado,
   conducir, empujar, abrir/cerrar puerta, teclear, apuntar con linterna, registrar una habitación, esconderse.
3. **Vehículos** con interior (coche por dentro) y animación de ruedas; moto en marcha.
4. **Fondos**: cocina/salón de otras décadas, hospital, aeropuerto, joyería, despacho de abogado, sala de vigilancia,
   calle de día, suburbio, mansión, motel exterior.
5. **Vistas múltiples** de objetos clave (pistola, maletín, teléfono) y versiones «en mano» con grips afinados.
6. **Mapas animados** con trazado progresivo de rutas usando `map_route_template` + Flubber.
