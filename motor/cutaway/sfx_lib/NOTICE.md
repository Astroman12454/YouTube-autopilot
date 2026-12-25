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

## Ambientes de los sitios (`amb/`, 25-12-2026)
Los prepara `scripts/dev/build_ambiences.py` y los monta `cutaway/engine/ambience.py`.

De Lumina SFX (licencia de arriba):

| archivo | toma original |
|---|---|
| amb/alpine | alpine-treeline-by-day-loop |
| amb/canyon | narrow-sandstone-canyon-by-day-loop |
| amb/car | commuter-sedan-windows-up-cabin-cruise-loop |
| amb/cruise | farm-diesel-pickup-arterial-road-cruise-loop |
| amb/frogs | frogs-beyond-a-garden-wall-loop |
| amb/lake | ripples-against-a-floating-pontoon-gentle-laps-loop |
| amb/metro | electric-metro-rattle-between-cars-loop |
| amb/metropass | subway-passing-under-bridge |
| amb/moto | four-cylinder-sportbike-rider-approaching-roadside |
| amb/pass2 | car-wet-asphalt-pass |
| amb/pasture | dawn-at-a-cow-pasture-loop |
| amb/plane | passenger-turbofan-cabin-over-the-wing-loop |
| amb/platform | empty-platform-between-services-loop |
| amb/roof | rooftop-dusk-air-loop |
| amb/shop | quiet-farm-shop-interior-loop |
| amb/truckhorn | heavy-truck-horn |

De Freesound, CC0, a través del índice de ESC-50 (número de sonido): airpl1 36929 · baby2 152007 · bell2 57191 · bell3 87936 · bell4 150364 · birds2 182795 · birds3 181132 · breath1 166125 · breath2 54961 · clap 115920 · clock1 62849 · cough1 63679 · cough2 87412 · cow1 202111 · cow2 81269 · dog1 59513 · dog2 30226 · dog4 207124 · dog5 203128 · dog6 118072 · drops 139748 · eng1 128160 · hen1 171281 · hen2 187549 · honk2 100648 · honk3 175845 · laugh1 33658 · laugh2 119459 · laugh3 164243 · pour 50625 · roost1 34119 · roost2 44831 · saw1 9886 · saw2 9887 · sea2 133863 · sea3 182613 · sheep 121951 · sir1 54084 · sir2 70936 · train 159445 · train3 136451 · typing1 62594 · typing2 109316 · typing3 118817 · washer 32373.

De los paquetes **CC0** de Kenney (www.kenney.nl: RPG Audio, Impact Sounds y Casino Audio): bookput bookPlace1 · chips1 chipsHandle1 · chips2 chipsStack1 · chips3 chipsCollide1 · coins handleCoins · dice diceThrow1 · flip1 bookFlip1 · flip2 bookFlip2 · flip3 bookFlip3 · glass1 impactGlass_light_000 · glass2 impactGlass_light_001 · glass3 impactGlass_light_002 · iron1 impactMetal_heavy_000 · iron2 impactMetal_heavy_002 · iron3 impactMetal_medium_000 · latch metalLatch · plate1 impactPlate_light_000 · plate2 impactPlate_light_001 · plate3 impactPlate_light_003 · pot1 metalPot1 · pot2 metalPot2 · run1 footstep_concrete · shuffle cardShuffle · shut1 doorClose_1 · shut2 doorClose_4 · tin1 impactTin_medium_000 · walk1 footstep_concrete · walk2 footstep_wood.

El murmullo de gente (`walla`, `wallabar`, `wallabig`, `wallakids`, `wallafar`) está hecho con las voces sintéticas de nuestros propios vídeos, cortadas en trozos y montadas unas sobre otras: no se
entiende ninguna palabra ni sale nadie real. Los pitidos, timbres, cubiertos y monedas de las tragaperras, la bocina del barco y el aire de los cuartos son síntesis del motor.
