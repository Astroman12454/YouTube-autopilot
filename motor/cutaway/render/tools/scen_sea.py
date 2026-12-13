"""Escenarios de la familia MAR (2-12-2026). Uso: python tools/scen_sea.py → src/scenarios/sea.json"""
from scen_lib import I, P, HV, FF, MED, SAILOR, CG, Family

F = Family("sea"); add = F.add
VEST = dict(shirt="#ff7a1a")   # chaleco salvavidas

add("lifeboatdeck", "Cubierta con los botes salvavidas", dict(t="outdoor", ground="#7a6a56", fog=[14, 60]),
    [I("slab", 0, 0, -3, w=6, h=0.05, d=14, c="#8a7a62"), I("railing", 2.9, 0, -3, 1.57, w=14, c="#f2f2f2"), I("box", -2.9, 0, -3, w=0.3, h=3, d=14, c="#f2f2f2"),
     I("boat", 2.4, 2.2, -1, 0, 0.6, c="#ff7a1a", c2="#ff7a1a", band="#f2f2f2"), I("boat", 2.4, 2.2, -5, 0, 0.6, c="#ff7a1a", c2="#ff7a1a", band="#f2f2f2"), I("lamp", 0, 2.8, -2, c="#ffe0b0", i=6)],
    [P(0.3, -1, 0.3, **VEST), P(-0.6, -2, 0.1, **VEST), P(0.9, -3, -0.2, **VEST), P(-0.4, -4, 0.2, **SAILOR)], [1.5, 2.2, 5, 0.4, 1.6, -3],
    [[0.8, 1.7, 0.6, 0.3, 1.5, -1], [1.6, 2.6, 1, 2.4, 2.4, -2], [-1.6, 2, 2, 0, 1.2, -3]], ["corridor", "ocean", "liferaft"], weathers=["none", "rain", "fog", "none"])
add("sinkingstern", "El barco hundiéndose de popa al aire", dict(t="sea", fog=[20, 120]),
    [I("ship", 0, -4, -18, 0.4, 1.4, rz=0.55, decks=3, lit=True), I("lifeboat", -4, 0.05, -6), I("lifeboat", 5, 0.05, -9), I("debris", 0, 0.05, -8, n=20, w=16, d=10)],
    [], [8, 3, 10, 0, 4, -18], [[2, 1, 0, -4, 0.2, -6], [-6, 6, -6, 0, 6, -18], [10, 1, -5, 5, 0.2, -9]], ["ocean", "liferaft", "lifeboatdeck"], weathers=["none", "none", "fog", "none"])
add("capsized", "Casco volcado con rescatadores encima", dict(t="sea"),
    [I("ship", 0, 1.7, -8, 0.3, 1, rz=3.14, decks=1, funnel=False, c="#5a1d1a"), I("boat", -6, 0, -3, 0.8, 0.8, c="#d8661a", band="#f2f2f2")],
    [P(-1, -8.2, 0.4, y=1.7, **CG), P(1.4, -8.6, -0.3, y=1.7, **CG)], [7, 4, 6, 0, 1.5, -8], [[2, 3, -4, 0, 2, -8], [-4, 1.4, 0, -6, 0.8, -3], [0, 8, 2, 0, 0, -8]], ["helo", "ocean", "crisis"])
add("oilrig", "Plataforma petrolífera en el mar", dict(t="sea", fog=[30, 140]),
    [I("rig", 0, 0, -14, 0.3), I("fire", 3, 12, -12, s=3, n=14, i=20), I("smoke", 3, 14, -12, n=30, h=20, s=1.2, grow=4), I("boat", -10, 0, -6, 0.6, 1.2, c="#f2f2f2", band="#d8661a")],
    [], [14, 6, 14, 0, 8, -14], [[4, 13, -4, 3, 12, -12], [-7, 2, 2, -10, 1, -6], [0, 2, 2, 0, 8, -14]], ["rigdeck", "helo", "crisis"], fams=["sea", "land"])
add("rigdeck", "Cubierta de la plataforma", dict(t="outdoor", ground="#5a5c60", fog=[14, 60]),
    [I("slab", 0, 0, -3, w=12, h=0.1, d=12, c="#6a6c70"), I("railing", 0, 0, 3, w=12), I("crane", -4, 0, -5, 0.4, h=9, len=10), I("pipe", 0, 0, -2, 0, len=8, y=0.4), I("pipe", 0, 0, -1.5, 0, len=8, y=0.4, c="#c8a02a"),
     I("box", 3, 0, -5, w=3, h=4, d=3, c="#e8e8e2"), I("barrel", -1, 0, -4), I("barrel", -0.4, 0, -4.4), I("water", 0, -12, 0, w=200, d=200)],
    [P(0.6, -3, 0.3, **HV), P(-1.2, -2.4, -0.4, **HV), P(1.8, -0.8, -0.6, **HV)], [4, 3, 6, 0, 1.6, -3], [[1.6, 1.8, -1, 0.6, 1.6, -3], [-2.5, 4, 0, -4, 6, -5], [3, 1.6, 0.5, 3, 2, -5]], ["oilrig", "helo", "radioroom"], fams=["sea", "land"])
add("ferrydeck", "Cubierta de coches del ferry", dict(t="room", floor="#4a4a46", wall="#8a8e94", w=10, d=18, h=4, ceil=True, amb=0.5, fog=[8, 26]),
    [I("car", -2.5, 0, -1, 0, c="#c8231b"), I("car", -2.5, 0, -4, 0, c="#f2f2f2"), I("car", 2.5, 0, -2, 0, c="#1f4fa8"), I("truck", 2.5, 0, -7, 1.57), I("bus", -2.5, 0, -10, 1.57),
     I("water", 0, 0.25, -8, w=10, d=18, c="#163242", amp=0.05, opacity=0.8), I("lamp", 0, 3.6, -3, i=8), I("lamp", 0, 3.6, -9, c="#ff4a30", i=6, blink=5)],
    [P(0, -3, 0.2, **VEST)], [0.6, 2.2, 6, 0, 1.2, -6], [[-1, 1.4, 1, -2.5, 0.6, -1], [1.5, 1.2, -4, 0, 0.3, -8], [0, 3, -2, 0, 1, -10]], ["corridor", "lifeboatdeck", "capsized"])
add("shipcabin", "Camarote del barco", dict(t="room", floor="#6a5a4a", wall="#d8d4c4", w=4, d=4, h=2.5, ceil=True, amb=0.6, fog=[5, 12]),
    [I("bunk", -1.0, 0, -1.4, 1.57), I("porthole", 0.6, 0, -1.89), I("suitcase", 1.2, 0, -0.6, 0.5), I("table", 1.2, 0, -1.4, w=0.8, d=0.6), I("lamp", 0, 2.2, -0.8, c="#ffd9a0", i=4), I("water", 0, 0.2, 0, w=4, d=4, c="#163242", amp=0.03, opacity=0.8)],
    [P(0.6, -1.2, 0.4, **VEST)], [0.4, 1.6, 1.8, 0, 1.2, -1.2], [[0.6, 1.6, -0.6, 0.6, 1.6, -1.9], [-0.4, 1.2, 0.3, -1, 0.8, -1.4], [1, 1.8, 0.6, 0.4, 1.6, -0.4]], ["corridor", "lifeboatdeck", "ocean"],
    bounds=dict(x=[-1.6, 1.6], y=[0.8, 2.2]), pull=2.4)
add("messhall", "Comedor del barco inclinado", dict(t="room", floor="#7a6a56", wall="#c8c0b0", w=10, d=10, h=3, ceil=True, amb=0.6),
    [I("table", -2, 0, -2, 0.15, w=3, d=1, c="#8a6a4a"), I("table", 2, 0, -2, 0.1, w=3, d=1, c="#8a6a4a"), I("table", -2, 0, -4.5, 0.2, w=3, d=1, c="#8a6a4a"), I("chair", -1, 0, -0.8, 1.2), I("chair", 1.2, 0, -3, 2.6, rz=1.4),
     I("porthole", -3, 0, -4.85), I("porthole", 0, 0, -4.85), I("porthole", 3, 0, -4.85), I("lamp", 0, 2.7, -2, c="#ffd9a0", i=8)],
    [P(0.4, -1, 0.5, **VEST), P(-0.8, -3, 0.1, shirt="#7a2b2b")], [1.5, 2.2, 4, 0, 1.2, -3], [[0.8, 1.6, 0, 0.4, 1.4, -1], [-1, 1.8, -1, -2, 1.2, -2], [0, 1.8, -2.5, 0, 1.6, -4.8]], ["shipcabin", "corridor", "lifeboatdeck"])
add("containerdeck", "Cubierta del portacontenedores", dict(t="outdoor", ground="#5a1d1a", fog=[16, 70]),
    [I("slab", 0, 0, -6, w=8, h=0.05, d=26, c="#7a2a24"), I("box", -2, 0, -8, w=2.4, h=2.6, d=8, c="#1f4fa8"), I("box", 2, 0, -9, w=2.4, h=2.6, d=8, c="#c8231b"), I("box", -2, 2.6, -9, w=2.4, h=2.6, d=8, c="#2a7a3a"),
     I("box", 2, 2.6, -10, w=2.4, h=2.6, d=8, c="#d98a1a"), I("railing", 3.9, 0, -6, 1.57, w=24), I("water", 0, -3, 0, w=200, d=200)],
    [P(0, -2, 0.2, **SAILOR), P(0.6, -3.5, -0.1, **SAILOR)], [1.2, 2.2, 5, 0, 2.5, -8], [[0.4, 1.7, 0, 0, 1.6, -2], [-1, 3, -2, -2, 4, -9], [3.5, 1.4, -1, 4, 0, -10]], ["freighter", "bridge", "port"], weathers=["rain", "none", "fog", "rain"])
add("lighthouse", "Faro en la costa durante la tormenta", dict(t="outdoor", ground="#4a4a40", fog=[20, 90]),
    [I("lighthouse", 0, 0, -10), I("rock", 0, -1, -6, n=10, w=12, d=6, s=1.6, c="#3a3a3a"), I("house", 4, 0, -12, w=3, d=3), I("water", 0, -0.8, 20, w=200, d=40)],
    [], [8, 3, 8, 0, 6, -10], [[2, 11, -4, 0, 10.7, -10], [5, 1.6, -6, 4, 1.4, -12], [-6, 1, 4, 0, 0, 20]], ["radioroom", "ocean", "freighter"], weathers=["rain", "none", "fog", "rain"])
add("cgstation", "Estación de guardacostas", dict(t="outdoor", ground="#7a7a72"),
    [I("house", 0, 0, -10, w=8, d=5, c="#f2f2f2", c2="#d62828"), I("flag", 4.5, 0, -8, c="#1f4fa8"), I("slab", -3, -0.4, -2, rx=-0.15, w=3, h=0.1, d=8, c="#5a5a5a"), I("boat", -3, 0.4, -4, 1.57, 0.8, c="#d8661a", band="#f2f2f2"),
     I("water", 0, -0.6, 10, w=200, d=30), I("antenna", 2, 0, -12, n=3)],
    [P(-1, -6, 0.3, **CG), P(0.2, -5, -0.3, **CG)], [5, 2.6, 8, -1, 1.5, -6], [[-1, 1.6, -2, -3, 1, -4], [2, 2, -4, 0, 2, -10], [0, 4, 2, -2, 1, -6]], ["radioroom", "helo", "rescueboat"])
add("rescueboat", "Lancha de rescate en el mar", dict(t="sea"),
    [I("boat", 0, 0, -3, 0.5, 1.1, c="#d8661a", c2="#f2f2f2", band="#1f2a44"), I("lifeboat", -4, 0.05, -6), I("buoy", 4, 0, -8)],
    [P(0.2, -2.5, 0.8, y=0.7, **CG), P(-0.8, -3.2, 0.5, y=0.7, **CG)], [5, 2.4, 6, 0, 1, -3], [[1.8, 1.8, -0.5, 0, 1.4, -3], [-2, 1, -2, -4, 0.2, -6], [0, 6, 1, 0, 0, -3]], ["liferaft", "helo", "cgstation"])
add("submarinesurf", "Submarino en superficie", dict(t="sea"),
    [I("submarine", 0, 0, -6, 0.5, 1.2)], [P(1.8, -5.4, 0.5, y=2.5, shirt="#1d2a44")], [7, 3, 6, 0, 1, -6], [[3, 3, -3, 1.8, 2.6, -5.5], [-6, 0.5, -2, 0, 0.5, -6], [0, 8, 4, 0, 0, -6]], ["subinterior", "ocean", "crisis"])
add("subinterior", "Sala de control del submarino", dict(t="room", floor="#3a3c40", wall="#5a5e5a", w=5, d=8, h=2.6, ceil=True, amb=0.25, fog=[5, 14]),
    [I("screen", -1.6, 0, -3.8, kind="radar", w=1, h=0.8, y=1.5), I("screen", 0, 0, -3.8, kind="chart", w=1, h=0.8, y=1.5), I("screen", 1.6, 0, -3.8, kind="alert", text="FLOOD", w=1, h=0.8, y=1.5), I("pipe", 0, 2.3, 0, 1.57, len=8, r=0.1, c="#9aa0a6"),
     I("cyl", 0, 0, -1, r=0.12, h=2.6, c="#5a5a5a"), I("lamp", 0, 2.3, -1, c="#ff3020", i=6, blink=3)],
    [P(-1.6, -3, 3.14, seated=True, shirt="#2a3a4a"), P(1.6, -3, 3.14, seated=True, shirt="#2a3a4a"), P(0.4, -1.6, 0.4, shirt="#1d2a44")], [0.6, 1.7, 2.5, 0, 1.4, -3],
    [[-1, 1.6, -1.8, -1.6, 1.5, -3.8], [1, 1.6, -0.5, 0.4, 1.6, -1.6], [1.4, 1.8, -2.4, 1.6, 1.5, -3.8]], ["submarinesurf", "radioroom", "crisis"], bounds=dict(x=[-1.8, 1.8], y=[0.9, 2.2]), pull=1.5)
add("icefield", "Barco atrapado en el hielo", dict(t="outdoor", ground="#e8f0f4", fog=[20, 100]),
    [I("ship", 0, -0.4, -12, 0.5, 1.1, decks=2, c="#1f2a44"), I("iceberg", 0, 0, -10, n=20, w=40, d=20, s=2, flat=True), I("iceberg", -14, 0, -40, s=8), I("iceberg", 18, 0, -50, s=10)],
    [P(-2, -6, 0.3, shirt="#d62828"), P(-1, -6.5, 0.2, shirt="#1d2a44")], [8, 4, 8, 0, 2, -10], [[-0.5, 1.8, -3, -2, 1.5, -6], [6, 4, -4, 0, 3, -12], [-10, 6, 0, -14, 4, -40]], ["ocean", "radioroom", "liferaft"], weathers=["snow", "none", "fog", "snow"])
add("beach", "Playa con supervivientes y restos", dict(t="outdoor", ground="#d8c08a"),
    [I("water", 0, -0.1, -14, w=200, d=20, amp=0.1), I("debris", 0, 0, -4, n=24, w=10, d=4, c="#c8a070"), I("lifeboat", 2, 0.1, -6, 0, 1.2), I("palm", -6, 0, -2, n=3, w=4, d=4)],
    [P(0, -3, 0.2, shirt="#7a2b2b", seated=True), P(0.8, -2.6, -0.3, shirt="#555555"), P(-1.6, -4, 0.6, **VEST)], [3, 2, 5, 0, 1, -4], [[1, 1.2, -1, 0, 0.8, -3], [3, 1, -3, 2, 0.2, -6], [-3, 3, 0, -6, 2, -2]], ["liferaft", "island", "helo"])
add("island", "Isla desierta con un náufrago", dict(t="sea"),
    [I("dune", 0, -0.6, -6, r=7, c="#d8c08a"), I("palm", 0, 0.8, -6, n=4, w=5, d=4), I("rock", -2, 0.6, -3.6, n=7, w=3, d=0.4, s=0.3, c="#5a5048"), I("fire", 1.5, 0.9, -4, s=0.6, n=6)],
    [P(0.6, -3.6, 0.3, y=0.7, shirt="#c8b08a")], [6, 2.6, 6, 0, 1.4, -5], [[1.8, 1.8, -1.5, 0.6, 1.6, -3.6], [-1, 1.4, -1, -2, 0.7, -3.6], [0, 10, 6, 0, 0, -6]], ["liferaft", "beach", "helo"])
add("marina", "Puerto deportivo de noche", dict(t="sea"),
    [I("pier", 0, 0, 2, len=16), I("boat", -3, 0, -4, 0.2, 0.9, c="#f2f2f2", band="#1f4fa8"), I("boat", 3, 0, -6, -0.2, 0.9, c="#f2f2f2", band="#2a7a3a"), I("boat", -2, 0, -10, 0.1, 1.0), I("lamp", 0, 2.4, -2, c="#ffd9a0", i=10), I("city", 0, 0, -40, n=20, w=80, d=10, h=14, lit=0.5)],
    [P(0.4, 0, 0.4, y=0.9, shirt="#2b3a55")], [2, 2.8, 8, 0, 1.2, -5], [[0.8, 1.9, 2, 0.4, 1.8, 0], [-1.5, 1.4, -1, -3, 0.8, -4], [3, 3, 0, 3, 0.8, -6]], ["port", "cgstation", "ocean"])
add("drydock", "Barco en dique seco", dict(t="outdoor", ground="#6a6a66"),
    [I("box", 0, 0, -8, w=1.2, h=0.9, d=4, c="#6a5a4a"), I("box", 0, 0, -14, w=1.2, h=0.9, d=4, c="#6a5a4a"), I("ship", 0, 0.9, -10, 1.57, 1.0, decks=2, c="#2a3a5a"), I("box", -5, 0, -10, w=1, h=3, d=26, c="#7a7a72"),
     I("box", 5, 0, -10, w=1, h=3, d=26, c="#7a7a72"), I("crane", 7, 0, -6, 2.5, h=16, len=14), I("stairs", 3.6, 0, -4, 0, n=10)],
    [P(3, -2, -0.6, **HV), P(-3, -3, 0.4, **HV)], [9, 5, 10, 0, 2, -9], [[4, 2, -2, 0, 2, -6], [-4, 2, 0, -3, 1.4, -3], [0, 14, 6, 0, 2, -10]], ["port", "freighter", "hearing"])
add("diveboat", "Barco de buzos sobre el naufragio", dict(t="sea"),
    [I("boat", 0, 0, -3, 0.3, 1.4, c="#f2f2f2", band="#d9a21a"), I("buoy", -4, 0, -6, c="#d9a21a"), I("crane", 1.5, 1.6, -3.5, 2.2, 0.3, h=8, len=8)],
    [P(0.6, -2.8, 0.6, y=0.9, shirt="#111418", hardhat=True, cap="#f2f2f2"), P(-0.6, -3.4, 0.2, y=0.9, shirt="#111418")], [5, 2.6, 6, 0, 1.2, -3], [[1.8, 1.8, -1, 0.6, 1.6, -2.8], [-3, 1, -2, -4, 0.4, -6], [0, 7, 1, 0, 0, -3]], ["seabed", "rovroom", "ocean"])
add("rovroom", "Sala de control del robot submarino", dict(t="room", floor="#22252c", wall="#14171e", w=6, d=5, h=2.6, ceil=True, amb=0.3),
    [I("screen", -1.2, 0, -2.35, kind="cctv", w=1.6, h=1.0, y=1.6), I("screen", 0.8, 0, -2.35, kind="map", w=1.6, h=1.0, y=1.6), I("table", 0, 0, -1.6, w=3.6, d=0.8, c="#2a2e3a"), I("box", 0.2, 1, -1.5, w=0.6, h=0.15, d=0.3, c="#3a3a3a")],
    [P(-0.6, -0.8, 3.14, seated=True, headset=True, shirt="#2b3a55"), P(0.9, -0.7, 3.14, seated=True, shirt="#555555")], [0.6, 1.8, 2.2, 0, 1.4, -2], [[-0.6, 1.6, -0.9, -1.2, 1.6, -2.3], [1.2, 1.6, -0.2, 0.9, 1.4, -0.7], [0.2, 1.7, -0.8, 0.8, 1.6, -2.3]],
    ["diveboat", "seabed", "crisis"], bounds=dict(x=[-2.6, 2.6], y=[1, 2.3]), pull=1.6)
add("oilspill", "Petrolero y la mancha de crudo", dict(t="sea", fog=[25, 120]),
    [I("ship", 0, -0.2, -16, 0.6, 1.5, decks=1, c="#3a1d1a"), I("oil", -2, 0, -8, r=10), I("boat", 6, 0, -6, -0.5, 0.8, c="#d9a21a")], [], [10, 5, 10, 0, 1, -10],
    [[3, 2, -2, -2, 0, -8], [-6, 3, -6, 0, 2, -16], [0, 14, 4, 0, 0, -10]], ["port", "crisis", "hearing"], fams=["sea", "land"])
add("trawlerstorm", "Pesquero entre olas enormes", dict(t="sea", water="#1a3040", fog=[12, 60]),
    [I("boat", 0, 0.5, -4, 0.5, 1.0, rz=0.25, rx=0.15, c="#2a5a3a", band="#d9a21a"), I("crane", -1, 1.2, -4, 0.5, 0.25, h=6, len=5), I("water", 0, 0.2, 0, w=200, d=200, amp=0.6, c="#1a3040")],
    [P(0.8, -3.6, 0.4, y=1.0, shirt="#d9a21a")], [5, 2.4, 6, 0, 1.2, -4], [[2, 1.8, -1.5, 0.8, 1.8, -3.6], [-3, 0.6, -1, 0, 0.8, -4], [0, 6, 3, 0, 0, -4]], ["radioroom", "cgstation", "liferaft"], weathers=["rain", "rain", "fog", "rain"])
add("cruiseship", "Crucero de noche con las luces encendidas", dict(t="sea", fog=[30, 140]),
    [I("ship", 0, 0, -18, 0.4, 2.2, decks=5, lit=True, boats=True, c="#f2f2f2", c2="#f2f2f2", band="#1f2a44", fc="#d62828"), I("lifeboat", 6, 0.05, -6)], [], [16, 5, 12, 0, 6, -18],
    [[6, 6, -6, 0, 7, -14], [-12, 3, -6, -6, 5, -18], [8, 1, 0, 6, 0.2, -6]], ["lifeboatdeck", "messhall", "sinkingstern"])
add("harbormaster", "Oficina del capitán del puerto", dict(t="room", floor="#5a4a3a", wall="#c8c0b0", w=7, d=6, h=3, win=[0, 1.9, 4, 1.6], amb=0.6),
    [I("table", 0, 0, -1.8, w=2.4, d=1, c="#6a4a2a"), I("phone", 0.6, 1, -1.8), I("papers", -0.4, 1, -1.8), I("screen", 2.6, 0, -2.85, -0.5, kind="radar", w=0.9, h=0.7, y=1.6), I("shelf", -2.8, 0, -2.6, 0.3, w=1.4)],
    [P(0, -2.4, 0.2, shirt="#f2f2f2", pants="#1d2a44", hair="#8a8a8a")], [1, 1.9, 3, 0, 1.6, -2.5], [[0.4, 1.6, -0.8, 0.4, 1.1, -1.8], [0, 2.0, -1, 0, 1.9, -3], [1.6, 1.8, -1.4, 2.6, 1.6, -2.85]], ["radioroom", "port", "crisis"])
add("tugrescue", "Remolcador tirando del barco averiado", dict(t="sea", fog=[25, 110]),
    [I("boat", 2, 0, -4, 0.3, 1.0, c="#c8231b", band="#1f2a44"), I("ship", -8, 0, -16, 0.4, 1.3, decks=2, rz=0.08, c="#3a3a3a"), I("cyl", -3, 0.6, -10, 0.92, r=0.03, h=11, c="#222222", rz=1.57)],
    [], [8, 3, 6, 0, 1, -8], [[4, 2, -1, 2, 1.2, -4], [-2, 2, -6, -8, 2, -16], [0, 10, 2, -3, 0, -10]], ["freighter", "port", "radioroom"], weathers=["none", "rain", "fog", "none"])
add("cliffledge", "Supervivientes en un saliente del acantilado", dict(t="sea", fog=[16, 80]),
    [I("box", 0, 0, -10, w=30, h=14, d=4, c="#4a4a44"), I("rock", 0, 0, -8, n=12, w=20, d=1.5, s=1.4, c="#3a3a36"), I("slab", 0, 3, -7.4, w=3, h=0.3, d=1.6, c="#4a4a44"), I("helicopter", 4, 9, -4, -0.6, 0.8, c="#d8661a")],
    [P(-0.4, -7.4, 0.2, y=3.3, shirt="#7a2b2b"), P(0.6, -7.5, -0.2, y=3.3, **VEST)], [6, 4, 6, 0, 4, -8], [[1.6, 4, -4, 0, 4.2, -7.4], [6, 8, 0, 4, 9, -4], [-4, 1, -2, 0, 0, -8]], ["helo", "rescueboat", "lighthouse"])
add("muster", "Punto de reunión con chalecos salvavidas", dict(t="room", floor="#7a6a56", wall="#d8d4c4", w=10, d=8, h=3, ceil=True, amb=0.6),
    [I("sign", 0, 0, -3.85, text="MUSTER STATION B", w=2.6, h=0.5, y=2.4, bg="#2a7a3a"), I("door", 3, 0, -3.85, exit=True), I("crowd", 0, 0, -1.5, n=12, w=6, d=3, shirt="#ff7a1a", ry=0, spread=1.2), I("lamp", 0, 2.7, -1, c="#ff4a30", i=6, blink=4)],
    [P(-2.4, -2.8, 0.4, **SAILOR)], [1, 2.4, 5, 0, 1.4, -2], [[-1.2, 1.8, -0.8, -2.4, 1.6, -2.8], [0, 2.4, -1.5, 0, 2.4, -3.8], [1.6, 1.4, 0.5, 0, 1.2, -1.5]], ["lifeboatdeck", "corridor", "messhall"])
add("shipside", "Evacuación por la escala del costado", dict(t="sea"),
    [I("ship", -2, 0, -8, 0, 1.6, decks=3, c="#2a2e3a"), I("box", 1.2, 0, -5.4, w=0.6, h=3.4, d=0.05, c="#9aa0a6", rx=0.2), I("boat", 3, 0, -3, 0.2, 0.8, c="#d8661a", band="#f2f2f2")],
    [P(1.2, -5.0, 0, y=1.6, **VEST), P(3, -2.8, 0.4, y=0.6, **CG)], [6, 2.6, 6, 0, 1.8, -5], [[3, 2, -2, 1.2, 2.2, -5], [4.5, 1.2, 0, 3, 0.8, -3], [-4, 2, 0, -2, 3, -8]], ["rescueboat", "lifeboatdeck", "capsized"])

if __name__ == "__main__":
    F.save()
