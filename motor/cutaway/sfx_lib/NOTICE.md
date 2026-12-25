# Efectos grabados (Lumina SFX)

Tomas exportadas de [Lumina SFX](https://github.com/LuminaBench/lumina-sfx) v1.5.0 con su propio exportador
(`install-sfx.mjs --engine wav`) y pasadas a FLAC mono 48 kHz. Las carga `cutaway/engine/sfx_lib.py`.

Licencia de los sonidos: **Lumina Open Game Audio License 1.0**, copyright (c) 2026 LuminaBench contributors.
Permite usarlos en vídeos y proyectos personales y comerciales, sin pagar derechos y sin atribución.
Prohíbe redistribuir la colección como pack de sonidos competidor, librería de muestras, conjunto de
entrenamiento o skill de agente. Esta carpeta es solo la pequeña selección que usa el motor de vídeo:
no se publica ni se ofrece aparte.

| archivo | toma original |
|---|---|
| rain | rainfall-open-air-clean-loop |
| thunder / thunder_far | thunder-isolated-rolling-strike / distant-rolling-thunder |
| wind / wind_strong | dry-grass-wind-loop / howling-wind-loop |
| crickets | crickets-beneath-a-half-open-window-loop |
| step_tile / step_wood / step_grass / step_gravel | ceramic-tile-footstep / indoor-hardwood-shoe-step / stride-grass / stride-gravel |
| skid | glazed-tile-braking-skid-to-a-stop |
| fall / fall_soft | heavy-fall-onto-empty-crates / heavy-fall-into-wet-leaves |
| box / glass / ball | cardboard-box-crush / glass-wall-collapse / basketball-hardwood-single-dribble |
| door_slam | room-door-slam |
| cell_slam | heavy-metal-door-slam |
| creak | Freesound CC0 (abajo) |
| horn | Freesound CC0 (abajo) |
| zipper | pencil-case-zipper-pull |
| rip | paper-parcel-torn-open-at-seam |
| paper_bag | unrolling-a-strip-of-seed-tape |
| bark | dog-double-bark |
| shutter | film-camera-shutter-close |
| flop | close-palm-slap-with-wet-tail |
| lid | apartment-recycling-lid-loose-lid-closes |
| clunk | armored-hatch-latch-dogs-engage |
| hammer | drive-fence-stake |
| collapse | charred-wood-trestle-progressive-collapse |
| rubble | stone-rubble-slide-after-collapse |
| car_crash | car-crash-metal-glass |
| planks | wood-planks-drop-landing-and-recovery |
| quake | deep-quarry-explosion-rock-slap |
| splash | rowboat-at-reed-bank-arrival-splash |
| coins | coin-pile-drop |
| arc | electrical-arc-loop + electrical-arc-snap |
| meow | cat-meow |
| slide | small-van-door-track-rattle |
| smash | car-side-window-first-piece-gives-way + cardboard-box-crush + shards |
| earthmover | tracked-earthmover-steady-steel-run-loop + tractor-diesel-idle-loop |
| rotor | helicopter-rotor-steady-emitter |
| blaze | flames-moving-through-straw-bedding-sustained-burn-loop |
| siren | quick-response-siren-loop |
| shore | ocean-shore-break-loop |
| jet | passenger-turbofan-cabin-over-the-wing-loop · Freesound CC0 (abajo) |
| purr | cat-rubs-against-a-coat / cat-stirs-beside-a-sleeping-player |
| drag | parking-lot-scrape + tracked-earthmover-steady-steel-run-loop |
| robin | robin-song |
| screw | single-casing-lands-on-dry-pine-floor |
| screws | spent-brass-spills-from-a-pouch-on-dry-pine-floor |
| parts | socket-tool-on-bench-drop-and-settle + chain-rattle-short |
| shards | Freesound CC0 (abajo) |
| rattle | small-van-door-track-rattle |
| printer | desktop-printer-paper-feed-engagement + desktop-printer-paper-exits-tray |
| gulls | cat-meow, acelerado |
| hose | hose-nozzle-short-spray · rainfall-open-air-clean-loop + metal-pail-pour |
| flare | flames-moving-through-straw-bedding-sustained-burn-loop + ruido grave |
| shaker | sow-small-seeds |
| rubber | leather-strap-flex + rubber-wiper-blade-lifting-off-glass |
| till | metal-desk-drawer-rail-slide-and-stop + coin-pile-drop |
| intercom | radio-stack-push-to-talk + radio-stack-carrier-release + voz sintética del motor |
| feedback / buzzer | síntesis del motor |
| belt | airport-service-tug-at-low-power-loop · Freesound CC0 (abajo) |
| cheer, laughs, sobs, screams, gasp, snore, slurp, vacuum, bells, tick, birds | Freesound CC0 (abajo) |

Las filas desde `door_slam` se añadieron el 25-12-2026 para `cutaway/engine/piece_sounds.py`. Salen de grabaciones CC0 de Freesound que la propia
biblioteca identifica en `sources/recordings.json`.

## Freesound, dominio público (CC0)
Tomas CC0 de Freesound (sin atribución obligatoria; se citan igual): recortes de 5 s sacados del índice de ESC-50, que marca la licencia de cada una; solo se
usaron las marcadas CC0. Usuario y número de sonido: Agaxly 233607, AlaskaRobotics 221567, AlaskaRobotics 221568, C_Rogers 203375, C_Rogers 203374, C_Rogers 203377, caculo 164243, DJ Burnham 141681, Eneasz 119459, Erik Pritzens 151557, GJOS 207811, guitarguy1985 54086, Huminaatio 159347, JulieBaka 181599, keweldog 223127, laribum 215445, life_interconnected 62849, MentalSanityOff 188191, morningfrost 118487, morosopher 191497, nickrave 112557, Ohrwurm 87936, sagetyrtle 72695, sagetyrtle 36164, sarson 150364, scottemoil 263775, smartxxd 244526, stijnjobse 103401, toiletrolltube 175855, toiletrolltube 175845, trentbh 233312, urupin 122616.
Las mezclas las monta un guion de trabajo (cortar, igualar volumen, bucle sin costura); aquí queda solo el resultado.
