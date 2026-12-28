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
| horn | Freesound CC0 (abajo) |
| paper_bag | unrolling-a-strip-of-seed-tape |
| bark | dog-double-bark |
| flop | close-palm-slap-with-wet-tail |
| clunk | armored-hatch-latch-dogs-engage |
| hammer | drive-fence-stake |
| collapse | charred-wood-trestle-progressive-collapse |
| rubble | stone-rubble-slide-after-collapse |
| car_crash | car-crash-metal-glass |
| planks | wood-planks-drop-landing-and-recovery |
| quake | deep-quarry-explosion-rock-slap |
| arc | electrical-arc-loop + electrical-arc-snap |
| slide | small-van-door-track-rattle |
| smash | car-side-window-first-piece-gives-way + cardboard-box-crush + shards |
| earthmover | tracked-earthmover-steady-steel-run-loop + tractor-diesel-idle-loop |
| siren | quick-response-siren-loop |
| shore | ocean-shore-break-loop |
| jet | passenger-turbofan-cabin-over-the-wing-loop · Freesound CC0 (abajo) |
| purr | cat-rubs-against-a-coat / cat-stirs-beside-a-sleeping-player |
| robin | robin-song |
| screw | single-casing-lands-on-dry-pine-floor |
| screws | spent-brass-spills-from-a-pouch-on-dry-pine-floor |
| parts | socket-tool-on-bench-drop-and-settle + chain-rattle-short |
| rattle | small-van-door-track-rattle |
| printer | desktop-printer-paper-feed-engagement + desktop-printer-paper-exits-tray |
| gulls | cat-meow, acelerado |
| flare | flames-moving-through-straw-bedding-sustained-burn-loop + ruido grave |
| shaker | sow-small-seeds |
| rubber | leather-strap-flex + rubber-wiper-blade-lifting-off-glass |
| till | metal-desk-drawer-rail-slide-and-stop + coin-pile-drop |
| intercom | radio-stack-push-to-talk + radio-stack-carrier-release + voz sintética del motor |
| feedback / buzzer | síntesis del motor |
| belt | airport-service-tug-at-low-power-loop · Freesound CC0 (abajo) |
| cheer, laughs, screams, slurp, bells, tick, birds | Freesound CC0 (abajo) |

Las filas desde `door_slam` se añadieron el 25-12-2026 para `cutaway/engine/piece_sounds.py`. Salen de grabaciones CC0 de Freesound que la propia
biblioteca identifica en `sources/recordings.json`.

## Freesound, dominio público (CC0)
Tomas CC0 de Freesound (sin atribución obligatoria; se citan igual): recortes de 5 s sacados del índice de ESC-50, que marca la licencia de cada una; solo se
usaron las marcadas CC0. Usuario y número de sonido: Agaxly 233607, AlaskaRobotics 221567, AlaskaRobotics 221568, C_Rogers 203375, C_Rogers 203374, C_Rogers 203377, caculo 164243, DJ Burnham 141681, Eneasz 119459, Erik Pritzens 151557, GJOS 207811, guitarguy1985 54086, Huminaatio 159347, JulieBaka 181599, keweldog 223127, laribum 215445, life_interconnected 62849, MentalSanityOff 188191, morningfrost 118487, morosopher 191497, nickrave 112557, Ohrwurm 87936, sagetyrtle 72695, sagetyrtle 36164, sarson 150364, scottemoil 263775, smartxxd 244526, stijnjobse 103401, toiletrolltube 175855, toiletrolltube 175845, trentbh 233312, urupin 122616.
Las mezclas las monta un guion de trabajo (cortar, igualar volumen, bucle sin costura); aquí queda solo el resultado.

## Dominio público (CC0), 26-12-2026
66 sonidos, montados con `scripts/dev/build_takes.py` (qué archivo, de dónde a dónde y a qué velocidad: ahí está todo y se puede rehacer). Son de uso libre, sin atribución; se citan igual.
- [CC0-Public-Domain-Sounds](https://github.com/lavenderdotpet/CC0-Public-Domain-Sounds): paquetes de sonidos cuyos autores los ponen en el dominio público (Kenney, rubberduck, BB…), según el README de cada uno.
- [ESC-50](https://github.com/karolpiczak/ESC-50) (los que se llaman `1-103995-A-30.wav`): la colección entera NO es libre; solo se han usado recortes que su `LICENSE.txt` marca **[CC0]** uno a uno.

| archivo | tomas | sale de |
|---|---|---|
| door_knock | 4 | 1-103995-A-30.wav · 5-250026-A-30.wav · 5-251426-B-30.wav · 1-81001-A-30.wav |
| meow | 4 | 5-177614-A-5.wav · 2-110011-A-5.wav · 5-214759-A-5.wav · Cat Meows - Food Time 10.wav |
| boing | 3 | spring_07.ogg · spring_06.ogg · spring_02.ogg |
| whistle_down | 2 | Tone Drop Fast.wav |
| whistle_up | 2 | Quick Rise 2.wav · Quick Rise.wav |
| creak | 3 | 3-103401-A-33.wav · 1-51805-G-33.wav |
| shards | 3 | 2-112213-B-39.wav · 4-204777-B-39.wav · 2-173618-A-39.wav |
| zipper | 2 | Twirl Smol 3.wav · Twirl Smol 6.wav |
| tape_pull | 3 | Pull Tape 2.wav |
| rip | 2 | Riffle Turn Page 1.wav |
| paper_ball | 2 | Crumple Thick Plastic 2.wav · Crinkly Plastic.wav |
| pen | 3 | Mech Pencil Writing 1.wav · Mech Pencil Writing 2.wav · Pen Writing 3.wav |
| ting | 3 | impactMetal_light_003.ogg · impactMetal_light_000.ogg · Silverware Ting 2.wav |
| tins | 2 | Small Crushed Can - Clatter 3.wav · Small Crushed Can - Clatter 2.wav |
| nail | 3 | bfh1_metal_hit_05.ogg · hit_03.ogg · slam_02.ogg |
| splash | 2 | splash_02.ogg · splash_11.ogg |
| clap_one | 4 | 2-76408-C-22.wav · 2-76408-B-22.wav · 2-76408-D-22.wav |
| punch | 5 | impactPunch_medium_000.ogg · impactPunch_medium_001.ogg · impactPunch_medium_002.ogg · impactPunch_medium_003.ogg · impactPunch_medium_004.ogg |
| punch_big | 5 | impactPunch_heavy_000.ogg · impactPunch_heavy_001.ogg · impactPunch_heavy_002.ogg · impactPunch_heavy_003.ogg · impactPunch_heavy_004.ogg |
| smack | 2 | sfx100v2_misc_30.ogg · sfx100v2_misc_05.ogg |
| heart | 2 | Beefy Thud 1.wav · Beefy Thud 2.wav |
| shutter | 2 | other_02.ogg · Spring Loaded Plastic 2.wav |
| coins | 2 | item_coins_04.ogg |
| clink_cup | 3 | Ceramic Bowl 1.wav · Ceramic Bowl 3.wav · Ceramic Bowl 5.wav |
| door_big | 2 | doorOpen_2.ogg · doorClose_3.ogg |
| slide_door | 2 | 3-182710-B-35.wav |
| bite | 4 | Uncomfortable Gooshy Sounds 3.wav · Unimaginably Uncomfortable Gooshy Sounds 4.wav · Unimaginably Uncomfortable Gooshy Sounds 1.wav · 5-204114-A-29.wav |
| gulp | 2 | bubble_01.ogg · loop_bubbles_1.ogg |
| burp | 3 | 4-188191-A-29.wav · burp_02.ogg |
| gasp | 3 | 3-112557-A-23.wav · 3-112557-B-23.wav · 5-234335-A-23.wav |
| pizz_d3 | 2 | D3 - Pluck 1.wav · D3 - Pluck 2.wav |
| pizz_a3 | 2 | A3 - Pluck 1.wav · A3 - Pluck 2.wav |
| snort | 2 | 4-183882-B-28.wav · 4-183882-A-28.wav |
| ring_clock | 2 | 1-74517-A-37.wav · 2-96063-A-37.wav |
| cow | 3 | 5-194899-B-3.wav · 5-194899-C-3.wav · 4-181955-A-3.wav |
| pig | 2 | 2-158746-C-2.wav · 5-127990-A-2.wav |
| sheep | 2 | 3-140199-B-8.wav · 3-140199-C-8.wav |
| rooster | 2 | 1-34119-B-1.wav · 5-200334-A-1.wav |
| hen | 2 | 3-187549-B-6.wav · 4-200330-B-6.wav |
| crow | 2 | 5-214869-A-9.wav · 4-173865-A-9.wav |
| frog | 2 | 5-187201-B-4.wav · 5-187201-A-4.wav |
| fly | 2 | 1-46938-B-7.wav · 3-104761-B-7.wav |
| baby | 2 | 2-66637-A-20.wav · 4-185575-A-20.wav |
| sneeze | 2 | 4-157297-A-21.wav · 5-221518-A-21.wav |
| cough | 2 | 5-184871-A-24.wav · 2-87795-A-24.wav |
| flush | 2 | 3-112356-A-18.wav · 4-141365-A-18.wav |
| typing | 3 | 5-223099-A-32.wav · 3-154781-A-32.wav · 4-181708-A-32.wav |
| train | 2 | 3-136451-A-45.wav · 5-188945-A-45.wav |
| chainsaw | 2 | 4-169127-A-41.wav · 3-118972-B-41.wav |
| saw | 2 | 3-96606-B-49.wav · 2-59321-A-49.wav |
| fireworks | 2 | 2-117617-A-48.wav · 1-160563-B-48.wav |
| toothbrush | 2 | 4-144468-B-27.wav · 5-218196-A-27.wav |
| church_bell | 2 | 2-56926-A-46.wav · 5-219044-A-46.wav |
| applause | 3 | 3-138114-A-22.wav · 5-221567-A-22.wav · 2-25292-A-22.wav |
| snore | 2 | 4-183882-B-28.wav · 3-151557-B-28.wav |
| sobs | 3 | 3-151081-B-20.wav · 3-152007-A-20.wav · 4-185575-A-20.wav |
| rotor | 2 | 1-172649-E-40.wav · 2-37806-D-40.wav |
| vacuum | 2 | 5-231551-A-36.wav · 2-141682-A-36.wav |
| blaze | 2 | 1-17808-B-12.wav · 3-145774-A-12.wav |
| hose | 1 | loop_water_03.ogg |
| drag | 1 | Metal Lid 4.wav · Plastic Clatter 4.wav |
| paper_loop | 1 | Paper Scraps.wav |
| lid | 2 | bfh1_metal_falling_01.ogg |
| sizzle | 1 | 4-164661-A-12.wav |
| pills | 2 | Prescription - Roll 1.wav · Prescription - Roll 2.wav |
| bubbles | 2 | loop_bubbles_1.ogg · loop_bubbles_02.ogg |
| roll_cart | 2 | Chair Roll 1.wav · Coat Hangers.wav |
| roll_hard | 2 | Chair Roll 2.wav · Chair Roll 3.wav |
| mower | 1 | 4-186962-A-44.wav · 3-118972-A-41.wav |
| engine_car | 1 | 4-186962-A-44.wav |
| engine_boat | 1 | 4-157611-B-41.wav |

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

Dichos por la voz local del motor (Kokoro-82M, Apache-2.0) con el tono subido (`scripts/dev/build_takes.py`, `VOICED`); no son de ninguna colección:

| nombre | tomas | qué es |
|---|---|---|
| hic | 3 | «hic!», el hipo del borracho (28-12-2026) |
