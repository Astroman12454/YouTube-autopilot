/** TODO LO QUE SE PUEDE LLEVAR EN LA MANO, por su nombre (25-12-2026). `z`: cuánto sale por delante del puño; `s`: tamaño; `flip`: se dibuja boca abajo porque sigue al brazo; `dy`: cuánto baja.
 *  Cada cosa se dibuja LA PRIMERA VEZ QUE SE ENSEÑA (`Toon3D.commonProps`): antes cada personaje cargaba en cada mano con las ciento y pico, y cada fotograma recorría ocho mil piezas escondidas. */
import * as P36 from "./Pieces36";
import * as P29 from "./Props29";
import * as THREE from "three";
import * as FP from "./FoodProps";
import { DISHES, PLATE_FOOD, TOOLS } from "./FoodPlates";
import * as HG from "./HandGear";
import * as HP from "./HandProps";
import * as P26 from "./Props26";
import * as P27 from "./Props27";
import * as P28 from "./Props28";
import * as P30 from "./Props30";
import * as P31 from "./Props31";
import * as P32 from "./Props32";
import * as P26N from "./Pieces26";
import * as P27N from "./Pieces27";
import { wholePizza } from "./Pieces18";
import * as D30 from "./HandD30";
import * as D31 from "./HandD31";
import * as D34 from "./HandD34";
import { soupHand } from "./Pieces22";
import { licenseCard } from "./Pieces45";
import { lighter, rangerHat, sockEvidence } from "./Pieces46";
import { rosesHand, wineHand } from "./Pieces47";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
export type Extras = { bill: () => THREE.Material; screw: (k: O, g: O) => void };
// OJO: `make` recibe como tercer dato el LADO de la mano (±1). Una función con color por defecto va envuelta, `(k, o) => HG.cup(k, o)`: sin envolver, el vaso, la taza, el libro y la mano de espuma salían negros o blancos (27-12-2026).
export type Thing = { z: number; make: (k: O, o: O, sd: number, x: Extras) => void; s?: number; flip?: boolean; dy?: number };
const t = (z: number, make: Thing["make"], more: Partial<Thing> = {}): Thing => ({ z, make, ...more });
const tool = (n: "spoon" | "fork" | "sticks") => t(0.09, (k, o) => { TOOLS[n](k, o); for (const [m, w] of Object.entries(DISHES)) if (w.tool === n && w.load) { const l = k.group(0, 0, 0, o); l.userData.load = m; w.load(k, l); } });   // con lo que lleva de cada plato
type Plate = keyof typeof PLATE_FOOD;
const plates = Object.fromEntries(Object.entries(PLATE_FOOD).map(([n, f]) => [n, t(0.09, f)])) as Record<Plate, Thing>;
export const THINGS = {
  ...plates, spoon: tool("spoon"), fork: tool("fork"), sticks: tool("sticks"), chip: t(0.09, (k, o) => DISHES.chips.load!(k, o)), kib: t(0.09, (k, o) => DISHES.kibble.load!(k, o)), fry: t(0.09, HG.fryPair), kernel: t(0.09, HG.kernels),
  grape: t(0.09, P36.grapeHand), celery: t(0.09, P36.celeryHand), lettuce_head: t(0.1, P36.lettuceHand),
  pizza_slice: t(0.09, FP.pizzaSlice), donut: t(0.09, FP.donut), ice_cream: t(0.09, FP.iceCream), sandwich: t(0.09, FP.sandwich), cupcake: t(0.09, FP.cupcake), apple: t(0.09, FP.apple), steak: t(0.09, FP.steak), candy_cane: t(0.09, FP.candyCane), nacho: t(0.09, FP.nacho),
  soda: t(0.09, FP.soda), milk: t(0.09, FP.milk), wine: t(0.09, FP.wine), beer_mug: t(0.09, FP.beerMug), snowball: t(0.1, HG.snowball), cookie: t(0.09, FP.cookieBig), drumstick: t(0.09, HG.drumstick),
  burger: t(0.08, HP.burger, { dy: -0.06 }), hotdog: t(0.08, HP.hotdog), coffee: t(0.09, HP.coffee), taco: t(0.08, (k, o) => HP.taco(k, o)), bag: t(0.1, HG.bag), popcorn: t(0.1, HG.popcorn), fries: t(0.1, HG.fries), turkey: t(0.14, HG.turkey), cookies: t(0.12, HG.cookiePlate), ham: t(0.12, HG.ham), sample_tray: t(0.1, HG.sampleTray), mug: t(0.1, (k, o) => HG.mug(k, o)),
  pie: t(0, HG.pie), fruitcake: t(0.13, HG.fruitcake), pizza_box: t(0.13, HG.pizzaBox), meatball: t(0.12, HP.frozenMeatball), water: t(0.09, HG.water, { flip: true }), cup: t(0.09, (k, o) => HG.cup(k, o), { flip: true }),
  // …y más (Props29.ts, 26-12-2026): ropa, deporte, casa, coche y salud
  jacket: t(0.12, P29.jacket, { s: 1.35 }), stopwatch: t(0.09, P29.stopwatch, { s: 1.25 }), coupon: t(0.09, P29.coupon, { s: 1.15 }), pillow: t(0.15, P29.pillow, { s: 1.35 }), newspaper: t(0.09, P29.newspaper), balloon: t(0.06, P29.balloon), baseball_bat: t(0.08, (k, o, sd) => P29.baseballBat(k, o, sd)), golf_club: t(0.05, (k, o, sd) => P29.golfClub(k, o, sd)), bowling_ball: t(0.14, P29.bowlingBall, { s: 1.25 }), bucket: t(0.05, P29.bucket), sponge: t(0.09, P29.sponge, { s: 1.15 }), thermometer: t(0.09, P29.thermometer, { s: 1.3 }),
  pill_bottle: t(0.09, P29.pillBottle, { s: 1.3 }), alarm_clock: t(0.09, P29.alarmClock, { s: 1.2 }), piggy_bank: t(0.14, P29.piggyBank, { s: 1.3 }), gas_nozzle: t(0.09, (k, o, sd) => P29.gasNozzle(k, o, sd)), fire_extinguisher: t(0.05, P29.fireExtinguisher), popsicle: t(0.09, P29.popsicle, { s: 1.15 }), plant_pot: t(0.13, P29.plantPot, { s: 1.35 }), lightbulb: t(0.09, P29.lightbulb, { s: 1.15 }), tape_measure: t(0.09, (k, o, sd) => P29.tapeMeasure(k, o, sd), { s: 1.2 }), fishbowl: t(0.14, P29.fishbowl, { s: 1.35 }), scratch_ticket: t(0.09, P29.scratchTicket),
  megaphone: t(0.06, HG.megaphone), mic: t(0.08, HG.mic, { flip: true }), trophy: t(0.09, HG.trophy, { flip: true }), cash: t(0.08, (k, o, _s, x) => HG.cash(k, o, x.bill)), wallet: t(0.08, HG.wallet), card: t(0.09, HP.card), license: t(0.09, licenseCard), lighter: t(0.09, lighter, { s: 1.5 }), sock_evidence: t(0.06, sockEvidence, { s: 1.15 }), wine_bottle: t(0.09, wineHand, { s: 1.12 }), date_roses: t(0.09, rosesHand, { s: 1.12 }), ranger_hat: t(0.1, rangerHat, { s: 0.82 }), ring: t(0.09, HG.ring), diploma: t(0.08, HP.diploma), book: t(0.08, (k, o) => HG.book(k, o)), notepad: t(0.09, HG.notepad),
  smartphone: t(0.09, (k, o) => HP.phone(k, o, "on")), phone_light: t(0.09, (k, o) => { HP.phone(k, o, "light"); HG.phoneBeam(o); }), phone_dead: t(0.09, (k, o) => HP.phone(k, o, "dead")), phone_chat: t(0.09, (k, o) => HP.phone(k, o, "on"), { s: 1.25 }), phone_call: t(0.09, (k, o) => HP.phone(k, o, "call"), { s: 1.25 }), phone_alarm: t(0.09, (k, o) => HP.phone(k, o, "alarm"), { s: 1.25 }), phone_map: t(0.09, (k, o) => HP.phone(k, o, "map"), { s: 1.25 }), phone_photo: t(0.09, (k, o) => HP.phone(k, o, "photo"), { s: 1.25 }), phone_video: t(0.09, (k, o) => HP.phone(k, o, "video"), { s: 1.25 }), phone_search: t(0.09, (k, o) => HP.phone(k, o, "search"), { s: 1.25 }), phone_shop: t(0.09, (k, o) => HP.phone(k, o, "shop"), { s: 1.25 }), phone_broke: t(0.09, (k, o) => HP.phone(k, o, "broke"), { s: 1.25 }), phone_paid: t(0.09, (k, o) => HP.phone(k, o, "paid"), { s: 1.25 }), phone_love: t(0.09, (k, o) => HP.phone(k, o, "love"), { s: 1.25 }), tv_remote: t(0.09, HG.remote), scanner: t(0.08, HP.scanner), smoke_alarm: t(0.1, HG.smokeAlarm), toothbrush: t(0.09, HG.toothbrush), toaster: t(0.02, HG.toaster), vacuum: t(0.14, (k, o, sd) => HG.vacuum(k, o, sd)),
  ball: t(0.11, HG.basketball), football: t(0.1, HP.football), paddle: t(0.08, HG.paddle, { s: 1.25 }), foam_finger: t(0.08, (k, o) => HP.foamFinger(k, o)), fishing_rod: t(0.04, (k, o, sd) => HP.fishingRod(k, o, sd)), catch_net: t(0.1, (k, o, sd) => HP.catchNet(k, o, sd)), steering_wheel: t(0, HG.wheel),
  match: t(0.08, HP.match), candle: t(0.09, HP.candle), hammer: t(0.06, HP.hammer), salt: t(0.09, HP.salt), screw: t(0.14, (k, o, _s, x) => x.screw(k, o)), duct_tape: t(0.1, HP.ductTape), bomb: t(0.12, HG.bomb), mushroom: t(0.1, HG.mushroom), watering_can: t(0.1, HG.wateringCan), trash_bag: t(0.1, HG.trashBag), string_lights: t(0.06, HP.stringLights), gift: t(0.2, HP.gift, { s: 0.6 }),
  purse: t(0.12, HG.purse), six_socks: t(0.15, HG.sixSocks), three_sweater: t(0.16, (k, o) => HG.threeSweater(k, o)), sweater: t(0.16, (k, o) => HG.threeSweater(k, o, false)), tiny_shirt: t(0.09, HG.tinyShirt), lint: t(0.12, HG.lint),
  calendar: t(0.09, P26.calendar), calendar_bite: t(0.09, P26.calendarBite), cotton_candy: t(0.09, P26.cottonCandy), candy_stick: t(0.09, P26.candyStick), lid_box: t(0.1, (k, o) => P26.lidBox(k, o, 0x2a6ad6)), lid_box_red: t(0.1, (k, o) => P26.lidBox(k, o, 0xd6262e)), gravy_tie: t(0.09, P26.gravyTie), lollipop: t(0.09, P26.lollipop), wet_paper: t(0.09, P26.wetPaper), store_key: t(0.09, P26.storeKey),
  magnifier: t(0.09, P26.magnifier), dog_treat: t(0.09, P26.dogTreat), milk_bottle: t(0.1, P26.milkBottle), photo: t(0.09, P26.photo), suitcase: t(0.1, P26.suitcase), tennis_ball: t(0.05, P26.tennisBall),   // vídeos del 26-12-2026
  // de todos los días (Props27.ts): papeles, Nochevieja, casa y garaje
  note: t(0.09, P27.note), receipt: t(0.09, P27.receipt), letter: t(0.09, P27.letter), ticket: t(0.09, P27.fine), list: t(0.09, P27.list), champagne: t(0.09, P27.champagne, { s: 1.25 }), champagne_bottle: t(0.09, P27.champagneBottle), sparkler: t(0.09, P27.sparkler), party_horn: t(0.09, (k, o, sd) => P27.partyHorn(k, o, sd)),
  parcel: t(0.15, P27.parcel, { s: 1.4 }), car_keys: t(0.09, P27.carKeys, { s: 1.5 }), controller: t(0.09, P27.controller, { s: 1.35 }), laptop: t(0.12, P27.laptop), flashlight: t(0.09, (k, o, sd) => P27.flashlight(k, o, sd)), plunger: t(0.09, P27.plunger), toilet_paper: t(0.1, P27.toiletPaper), frying_pan: t(0.1, P27.fryingPan), spatula: t(0.09, P27.spatula), tongs: t(0.09, P27.tongs), bouquet: t(0.1, P27.bouquet), teddy: t(0.1, P27.teddy),
  dumbbell: t(0.09, P27.dumbbell), wrench: t(0.09, P27.wrench), drill: t(0.09, (k, o, sd) => P27.drill(k, o, sd)), broom: t(0.09, P27.broom), snow_shovel: t(0.09, P27.snowShovel), leaf_blower: t(0.11, (k, o, sd) => P27.leafBlower(k, o, sd)), umbrella: t(0.06, (k, o, sd) => P27.umbrella(k, o, sd)), briefcase: t(0.05, P27.briefcase), tumbler: t(0.09, P27.tumbler), scissors: t(0.09, P27.scissors), tissues: t(0.11, P27.tissues),
  // la barbacoa del barrio (Props28.ts, 26-12-2026)
  moving_box: t(0.16, P28.movingBox("EARL")), moving_box_gary: t(0.16, P28.movingBox("GARY", true)), foil_plate: t(0.12, P28.foilPlate), plate_tower: t(0.14, P28.plateTower), salad_bowl: t(0.14, P28.saladBowl("marsh")), salad_plain: t(0.14, P28.saladBowl("plain")), salad_bears: t(0.14, P28.saladBowl("bears")), ice_bag: t(0.13, P28.iceBag), ice_baby: t(0.14, P28.iceBaby),
  mac_tray: t(0.14, P28.macTray(0xe0402e)), mac_tray_blue: t(0.14, P28.macTray(0x2f86d8)), mac_tray_green: t(0.14, P28.macTray(0x2fa866)), hand_fan: t(0.09, P28.handFan), garden_hose: t(0.09, (k, o, sd) => P28.gardenHose(k, o, sd)), reunion_tee: t(0.12, P28.reunionTee),
  spade: t(0.09, P30.spade), quarter: t(0.09, P30.quarter, { s: 1.15 }),   // la moneda (Props30.ts, 26-12-2026)
  trumpet: t(0.09, P31.trumpet, { s: 1.7, flip: true }), cup_broccoli: t(0.09, P31.cupNamed("BROCCOLI")), lunch_broccoli: t(0.12, P31.lunchNamed("BROCCOLI"), { s: 1.15 }), bbq_fork: t(0.09, P31.bbqFork, { s: 1.2 }), safety_card: t(0.09, P31.safetyCard), glass_water: t(0.09, P31.glassWater, { flip: true }), black_book: t(0.08, (k, o) => HG.book(k, o, 0x26262e)),   // los del 27-12-2026 (Props31.ts)
  cruise_fork: t(0.09, P32.cruiseFork, { s: 1.25 }), good_shampoo: t(0.09, P32.shampooOf(["GOOD", "STUFF"], 0x8a5ad8), { s: 1.15 }), hotel_shampoo: t(0.09, P32.shampooOf(["HOTEL"], 0x4ac0b0, 0.5)), job_duck: t(0.09, P32.jobDuck, { s: 1.15 }), duck_trophy: t(0.1, P32.duckTrophy, { s: 1.1 }),
  key_ring: t(0.09, P32.keyRing, { s: 1.15 }), shoes: t(0.08, P32.shoePair(0xe0402e)), shoes_pink: t(0.08, P32.shoePair(0xf07ab0)), plug_end: t(0.09, P32.plugEnd), sand_shovel: t(0.09, P32.sandShovel, { s: 1.15 }), tiny_knife: t(0.09, P32.tinyKnife), lunch_kevin: t(0.12, P32.lunchKevin, { s: 1.15 }),
  wife_page: t(0.09, P32.longPage("PAGE 60", ["THIS IS YOUR", "HUSBAND"]), { s: 1.15 }), last_page: t(0.09, P32.longPage("PAGE 4,812", ["AND THEY LIVED", "HAPPILY EVER", "AFTER"], "THE END"), { s: 1.15 }),
  bath_brush: t(0.09, P32.bathBrush, { s: 1.2 }), whole_pizza: t(0.12, wholePizza), soup_pot: t(0.12, soupHand), push_bar: t(0.09, (k, o) => { const b = k.ball(0.004, 0x1d1d22, 0, 0, 0, o); b.visible = false; }), walker_frame: t(0.09, P27N.walkerFrame), clippers: t(0.09, P27N.clippers), napkin_idea: t(0.09, P26N.napkinHand(false)), napkin_snot: t(0.09, P26N.napkinHand(true)),
  shoes_brown: t(0.08, P32.shoePair(0x9a6236)), mop: t(0.09, D34.mop, { s: 1.2 }), slipper: t(0.1, D34.slipper, { s: 1.5 }), marsh_stick: t(0.09, D31.marshStick), ice_water: t(0.09, D31.iceWater, { s: 1.3 }),
  ex_hoodie: t(0.1, D30.exHoodie), big_fork: t(0.09, D30.bigFork, { s: 1.15 }), sugar_cup: t(0.09, D30.sugarCup), burger_tray: t(0.12, D30.burgerTray), ladder_hand: t(0.12, D30.ladderHand), beige_dish: t(0.14, D30.beigeDish), bingo_card: t(0.09, D30.bingoCard), lunch_roco: t(0.09, D30.lunchBag("ROCO")), lunch_rocco: t(0.09, D30.lunchBag("ROCCO")), lunch_linda: t(0.09, D30.lunchBag("LINDA")), lunch_boss: t(0.09, D30.lunchBag("BOSS")), lunch_bitten: t(0.09, D30.lunchBag("ROCCO", true)), lunch_lock: t(0.09, D30.lunchLock), pickle: t(0.09, D30.pickle), photo_camera: t(0.1, D30.photoCamera), fold_chair_hand: t(0.12, D30.foldChairHand), cane: t(0.09, D30.cane), sunday_plate: t(0.12, D30.sundayPlate),   // los seis guiones del 30-12-2026
  phone_cookies: t(0.09, P32.askPhone(["ACCEPT", "ALL", "COOKIES?"], "ACCEPT"), { s: 1.35 }), phone_terms: t(0.09, P32.askPhone(["WE'VE", "UPDATED", "OUR TERMS"], "I AGREE"), { s: 1.35 }),   // los del 28-12-2026 (Props32.ts)
} satisfies Record<string, Thing>;
export type ThingName = keyof typeof THINGS;
