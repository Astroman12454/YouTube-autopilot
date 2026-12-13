"""Escenarios de la familia CIUDAD (2-12-2026): derrumbes, incendios, explosiones, estampidas y emergencias urbanas.
Uso: python tools/scen_city.py → src/scenarios/city.json"""
from scen_lib import I, P, HV, FF, MED, COP, Family

F = Family("city"); add = F.add
S8 = ["#2b3a55", "#7a2b2b", "#3d5a3a", "#555555", "#8a6a2a", "#4b6fa8", "#6a3d7a", "#b8b0a0"]

add("stadium", "Gradas de un estadio abarrotado", dict(t="outdoor", ground="#3a7a3a", fog=[30, 140]),
    [I("stairs", -6, 0, -10, 0, 3, n=10, w=10, c="#9a9a96"), I("stairs", 6, 0, -10, 0, 3, n=10, w=10, c="#9a9a96"), I("crowd", -6, 1.2, -12, n=20, w=8, d=4, ry=0), I("crowd", 6, 1.2, -12, n=20, w=8, d=4, ry=0),
     I("crowd", -6, 3.2, -15, n=16, w=8, d=3), I("crowd", 6, 3.2, -15, n=16, w=8, d=3), I("floodlight", -12, 0, -6, 0.6, i=80), I("floodlight", 12, 0, -6, -0.6, i=80)],
    [P(0, -2, 3.0, shirt="#f2f2f2", pants="#1d1f26")], [2, 2.4, 6, 0, 3, -12], [[-3, 3, -5, -6, 2.4, -12], [0.6, 1.8, 0, 0, 1.6, -2], [0, 10, 2, 0, 2, -12]], ["street", "hospital", "newsroom"])
add("nightclub", "Discoteca en llamas", dict(t="room", floor="#1a1416", wall="#2a1a22", w=12, d=12, h=4, ceil=True, amb=0.3, bg="#050304"),
    [I("box", 0, 0, -5, w=6, h=0.8, d=2.4, c="#2a2a2e"), I("fire", 0, 3.6, -5, s=1.5, n=14, w=5, i=16), I("smoke", 0, 3.6, -5, n=30, h=1.2, s=0.8, drift=8, grow=3), I("crowd", 0, 0, -1, n=14, w=8, d=4, ry=3.14, spread=1.4),
     I("lamp", -3, 3.6, -3, c="#d62bd6", i=8), I("lamp", 3, 3.6, -3, c="#2b6ad6", i=8), I("door", 5.9, 0, 2, -1.57, exit=True)],
    [], [1, 2.4, 6, 0, 1.8, -3], [[0, 3, -2, 0, 3.6, -5], [2, 1.7, 1.5, 0, 1.6, -1], [4.6, 2.2, 3, 5.9, 2.4, 2]], ["street", "hospital", "courtroom"])
add("theater", "Teatro con el público", dict(t="room", floor="#5a1a1a", wall="#3a1a1a", w=14, d=14, h=7, amb=0.45),
    [I("box", 0, 0, -6, w=10, h=1.2, d=3, c="#5a3a2a"), I("box", -5.5, 0, -6.5, w=1, h=7, d=1, c="#8a1a1a"), I("box", 5.5, 0, -6.5, w=1, h=7, d=1, c="#8a1a1a"), I("box", 0, 6, -6.8, w=12, h=1.4, d=0.4, c="#8a1a1a"),
     I("chairs", 0, 0, 0, n=10, rows=4, c="#8a1a1a"), I("crowd", 0, 0, -0.6, n=20, w=6, d=3.6, seated=True, ry=3.14, spread=0.3), I("spot", 0, 6, 2, i=60, tx=0, ty=1, tz=-6, angle=0.5)],
    [P(0, -6, 0, y=1.2, shirt="#f2f2f2")], [1.5, 3, 7, 0, 2, -4], [[0, 2.6, -2, 0, 2.4, -6], [3, 1.8, 2, 0, 1.2, -0.5], [-4, 4, 0, -5.5, 4, -6.5]], ["street", "nightclub", "hospital"])
add("mallcollapse", "Centro comercial derrumbado por dentro", dict(t="room", floor="#c8c0b0", wall="#d8d0c0", w=20, d=16, h=10, amb=0.6, fog=[14, 40]),
    [I("slab", -4, 4, -5, w=8, h=0.4, d=8, rz=0.4, c="#b8b0a0"), I("slab", 4, 7, -6, w=8, h=0.4, d=8, rz=-0.2, c="#b8b0a0"), I("rubble", 0, 0, -4, n=24, w=10, d=6, h=3), I("pillar", -6, 0, -2, w=0.8, h=10), I("pillar", 6, 0, -2, w=0.8, h=10),
     I("sign", 5, 0, -7.8, text="SALE", w=2, h=0.8, y=6, bg="#d62828"), I("smoke", 0, 0, -6, n=20, h=8, c="#b8b0a0", opacity=0.3, s=1)],
    [P(-1, 1, 0.3, **FF), P(1.2, 0.4, -0.2, **FF)], [3, 3, 8, 0, 2.6, -4], [[0, 2, 2, -1, 1.6, 1], [-3, 4, -1, -4, 4, -5], [4, 7, -2, 5, 6, -7.8]], ["rubble", "street", "hospital"])
add("officefloor", "Oficina con humo en la planta", dict(t="room", floor="#5a5e66", wall="#c8ccd2", w=14, d=12, h=3.2, ceil=True, win=[0, 1.7, 12, 2.0], amb=0.6),
    [I("table", -3, 0, -2, w=2, d=1, c="#d8d4cc"), I("table", 0, 0, -2, w=2, d=1, c="#d8d4cc"), I("table", 3, 0, -2, w=2, d=1, c="#d8d4cc"), I("laptop", -3, 1, -2), I("laptop", 0, 1, -2), I("laptop", 3, 1, -2), I("chair", -3, 0, -1.2, 3.14),
     I("smoke", 0, 2.6, -4, n=30, h=0.6, s=0.8, drift=10, grow=2, opacity=0.5), I("lamp", 0, 3, -1, c="#ff4a30", i=5, blink=3)],
    [P(-2.6, -1.0, 0.4, shirt="#f2f2f2"), P(2.4, -0.6, -0.6, shirt="#2b3a55"), P(3.2, -1.4, -0.4, shirt="#7a2b2b")], [-0.6, 2.2, 5, 0, 1.6, -4], [[-0.6, 1.8, 1.4, -1.4, 1.6, -0.2], [0, 2.6, -1, 0, 2.8, -5], [2.5, 1.6, 0.6, 3, 1.1, -2]], ["stairwell", "highrise", "street"])
add("stairwell", "Escalera de emergencia con la gente bajando", dict(t="room", floor="#7a7a76", wall="#c8c0a8", w=4, d=5, h=8, ceil=False, amb=0.6, fog=[5, 14]),
    [I("stairs", -0.8, 0, 1.5, 0, 1, n=12, w=1.4), I("stairs", 0.8, 2.2, -2, 3.14, 1, n=12, w=1.4), I("railing", 0, 2.2, -0.2, w=3), I("sign", 0, 0, -2.4, text="EXIT", w=0.8, h=0.3, y=4.2, bg="#2a7a3a"), I("lamp", 0, 3, 0, c="#fff0d0", i=6),
     I("smoke", 0, 4, -1, n=16, h=3, s=0.5, opacity=0.3, c="#9a9a9a")],
    [P(-0.8, 0.4, 0, y=0.36, shirt="#f2f2f2"), P(-0.8, -0.5, 0, y=0.9, shirt="#2b3a55"), P(0.8, -1, 3.14, y=2.6, **FF)], [1.6, 2.6, 3.4, 0, 1.6, -0.6], [[0.6, 1.8, 1.4, -0.8, 1.4, 0.4], [1, 3.4, 0, 0.8, 3.4, -1], [-1, 4.6, 1, 0, 4.2, -2.4]], ["officefloor", "highrise", "street"],
    bounds=dict(x=[-1.6, 1.6], y=[1, 6]), pull=1.4)
add("parkinggarage", "Aparcamiento subterráneo derrumbado", dict(t="room", floor="#4a4a4e", wall="#6a6a6e", w=16, d=16, h=3, ceil=True, amb=0.35, bg="#050506", fog=[6, 22]),
    [I("car", -3, 0, -2, 0, c="#c8231b"), I("car", 3, 0, -3, 0.1, c="#f2f2f2"), I("car", -3, 0, -6, 0, c="#1f4fa8"), I("pillar", 0, 0, -2, w=0.6, h=3), I("pillar", 0, 0, -8, w=0.6, h=3), I("slab", 1, 1.6, -7, w=6, h=0.4, d=5, rz=0.35, c="#7a7a76"),
     I("rubble", 2, 0, -7, n=12, w=5, d=4, c="#8a8a86"), I("lamp", -2, 2.8, 0, c="#ffe0b0", i=5)],
    [P(1.6, -2.4, 0.3, **FF)], [1.5, 1.8, 5, 0, 1.2, -4], [[0.4, 1.4, 1.6, 1, 1.4, 0.5], [2.6, 1.6, -3, 1, 1.2, -7], [-2, 1.2, -1, -3, 0.6, -2]], ["rubble", "street", "crisis"], bounds=dict(x=[-6, 6], y=[0.8, 2.6]))
add("apartment", "Cocina de un piso tras la explosión", dict(t="room", floor="#8a7a66", wall="#d8ccb4", w=6, d=6, h=2.8, ceil=True, win=[1.4, 1.6, 1.4, 1.0], amb=0.6),
    [I("box", -1.6, 0, -2.6, w=2.4, h=0.9, d=0.6, c="#e8e2d0"), I("box", -1.6, 1.6, -2.75, w=2.4, h=0.7, d=0.3, c="#e8e2d0"), I("table", 1, 0, -1, w=1.2, d=0.8, c="#8a6a4a"), I("chair", 1.6, 0, -0.4, 2.6, rz=1.5),
     I("debris", 0, 0, -1, n=20, w=4, d=3), I("smoke", -1.6, 1, -2.4, n=14, h=2, s=0.4, opacity=0.4)],
    [P(1.4, -1.6, -0.6, **FF)], [1, 1.8, 2.6, -0.4, 1.3, -2], [[-0.6, 1.4, -0.6, -1.6, 1.1, -2.6], [1.2, 1.6, 0.6, 1, 1.1, -1], [0.2, 1.8, 1.6, 0.4, 1.6, 0.4]], ["apartmentblock", "street", "hospital"],
    bounds=dict(x=[-2.6, 2.6], y=[1, 2.5]), pull=1.6)
add("apartmentblock", "Bloque de pisos partido por la mitad", dict(t="outdoor", ground="#5a5a56"),
    [I("building", -4, 0, -10, w=7, h=24, d=8, lit=0.3, c="#d8d0c0"), I("rubble", 2, 0, -9, n=30, w=8, d=6, h=6, c="#c8c0b0"), I("slab", 3, 8, -10, w=5, h=0.3, d=6, rz=0.6, c="#b8b0a0"), I("crane", 9, 0, -6, 2.6, h=18, len=14),
     I("firetruck", -2, 0, -1, 0.4), I("floodlight", 6, 0, -2, -0.6, i=70)],
    [P(1, -3, 0.2, **FF), P(2, -4, -0.2, **FF)], [8, 4, 12, 0, 6, -9], [[3, 3, -1, 2, 2, -8], [-6, 10, -2, -4, 12, -10], [0, 2, 3, -2, 1.4, -1]], ["rubble", "street", "crisis"])
add("erbay", "Entrada de urgencias con ambulancias", dict(t="outdoor", ground="#4a4c50"),
    [I("building", 0, 0, -12, w=16, h=10, d=6, lit=0.6, c="#e8e8e2"), I("sign", 0, 0, -8.9, text="EMERGENCY", w=4, h=0.7, y=4.2, bg="#d62828"), I("box", 0, 3.6, -7, w=8, h=0.2, d=4, c="#c8ccd2"), I("ambulance", -2.4, 0, -4, 1.57), I("ambulance", 2.4, 0, -3, 1.57),
     I("stretcher", 0, 0, -2, 0.3)], [P(-0.6, -2.4, 0.4, **MED), P(0.8, -1.4, -0.4, **MED)], [3, 2.6, 6, 0, 2, -5], [[0.8, 1.8, 0.6, 0, 1.2, -2], [-1, 3, -2, 0, 4.2, -8.9], [3, 1.6, -1, 2.4, 1.2, -3]], ["hospital", "street", "fieldhospital"])
add("dispatch", "Centro de emergencias 911", dict(t="room", floor="#22252c", wall="#14171e", w=10, d=8, h=3.4, amb=0.75),
    [I("screen", -2.4, 0, -3.85, kind="map", w=2.4, h=1.4, y=2.3), I("screen", 0.4, 0, -3.85, kind="cctv", w=2.4, h=1.4, y=2.3), I("screen", 3, 0, -3.85, kind="alert", text="CALLS 214", w=2, h=1.2, y=2.3),
     I("table", -1.5, 0, -1.4, w=3, d=0.9, c="#2a2e3a"), I("table", 2, 0, -1.4, w=3, d=0.9, c="#2a2e3a"), I("laptop", -2, 1, -1.4), I("laptop", -0.8, 1, -1.4), I("laptop", 2, 1, -1.4)],
    [P(-2, -0.6, 3.14, seated=True, headset=True, shirt="#2b3a55"), P(-0.8, -0.6, 3.14, seated=True, headset=True, shirt="#555555"), P(2, -0.6, 3.14, seated=True, headset=True, shirt="#7a2b2b")], [1.6, 2.4, 4.6, 0, 1.8, -3],
    [[-1.4, 1.8, 0.4, -2, 1.5, -0.6], [0, 2.4, -1.6, 0.4, 2.3, -3.8], [2.6, 1.8, 0.4, 2, 1.5, -0.6]], ["crisis", "street", "newsroom"])
add("ladderrescue", "Autoescala rescatando en la fachada", dict(t="outdoor", ground="#3a3a3e"),
    [I("building", 0, 0, -8, w=10, h=16, d=6, lit=0.3, c="#b89a80"), I("fire", 2, 9, -4.9, s=1.5, n=10, w=3, i=18), I("smoke", 2, 10, -4.9, n=26, h=14, s=1, grow=4), I("firetruck", -2, 0, 0, 1.57, 1.2),
     I("box", -2, 1.8, -2, w=0.6, h=0.3, d=8, rx=-0.9, c="#c0c0c0")], [P(-2, -4.6, 0, y=7.2, **FF), P(-2.6, -5, 0.4, y=7.2, shirt="#7a2b2b")], [6, 3, 8, -1, 5, -5],
    [[1, 7.6, -1, -2, 7.4, -4.8], [-4, 1.6, 3, -2, 1.4, 0], [6, 10, 0, 2, 9, -5]], ["highrise", "street", "hospital"])
add("overpass", "Paso elevado de autopista derrumbado", dict(t="outdoor", ground="#4a4a46"),
    [I("box", -8, 5, -6, w=12, h=0.8, d=6, c="#9a9a96"), I("box", 8, 5, -6, w=12, h=0.8, d=6, c="#9a9a96"), I("box", 0, 2.4, -6, w=6, h=0.8, d=6, rz=0.3, c="#8a8a86"), I("pillar", -6, 0, -6, w=1, h=5), I("pillar", 6, 0, -6, w=1, h=5),
     I("car", 1, 3.0, -5, 0, rz=0.3, c="#c8231b"), I("car", -1, 0, -2, 0.4, c="#1f4fa8"), I("ambulance", 5, 0, -1, -0.6)], [P(0, -1, 0.3, **FF), P(2, -0.4, -0.4, **MED)], [6, 3, 9, 0, 3, -6],
    [[2, 2, 0, 0.5, 2.4, -4], [-5, 6, -1, -8, 5.4, -6], [0, 12, 4, 0, 2, -6]], ["roadbridge", "street", "hospital"])
add("cranecollapse", "Grúa caída sobre la calle", dict(t="outdoor", ground="#4a4c50"),
    [I("building", -6, 0, -12, w=8, h=18, d=6, lit=0.3), I("building", 6, 0, -14, w=8, h=14, d=6, lit=0.3), I("crane", 0, 0, -8, 0.4, h=16, len=14, rz=-1.1), I("car", 2, 0, -3, 0.3, c="#f2f2f2"), I("rubble", 3, 0, -4, n=10, w=4, d=3, c="#d9a21a"), I("tape", 0, 0, 1, w=8)],
    [P(-1, 0, 0.3, **COP), P(1.5, 0.4, -0.3, **HV)], [5, 2.6, 8, 0, 3, -6], [[1.6, 1.6, 2, 2, 1, -3], [-2, 4, 0, 0, 3, -8], [0, 14, 4, 0, 0, -6]], ["construction", "street", "crisis"])
add("construction", "Obra con andamios", dict(t="outdoor", ground="#6a5a4a"),
    [I("box", 0, 0, -10, w=10, h=12, d=6, c="#8a8a86"), I("railing", 0, 3, -6.8, w=10), I("railing", 0, 6, -6.8, w=10), I("railing", 0, 9, -6.8, w=10), I("crane", 6, 0, -4, 2.4, h=20, len=16), I("forklift", -2, 0, -3, 0.6), I("crate", 2, 0, -3), I("fence", 0, 0, 0, w=14)],
    [P(-1, -6.6, 0, y=6, **HV), P(1.4, -6.6, 0.4, y=3, **HV), P(0, -2, 0.3, **HV)], [4, 3, 8, 0, 4, -7], [[1, 6.6, -3, -1, 6.6, -6.6], [0.6, 1.6, 0, 0, 1.4, -2], [8, 14, 0, 6, 19, -4]], ["cranecollapse", "rubble", "hospital"])
add("schoolroom", "Aula del colegio", dict(t="room", floor="#8a7a5a", wall="#e8e0c8", w=9, d=8, h=3.2, win=[2.6, 1.8, 2.6, 1.4], amb=0.8),
    [I("board", -1, 0, -3.85, w=3.6, h=1.4, y=1.8, bg="#2a3a2a", head="#f2f2f2", fg="#f2f2f2", font="Arial", lines=["EVACUATION DRILL", "WALK  DON'T RUN"]), I("chairs", 0, 0, 0, n=5, rows=3, c="#d9a21a"), I("table", -2.6, 0, -2.6, w=1.6, d=0.8)],
    [P(-2, -3, 0.4, shirt="#7a2b2b"), P(-1, 0.5, 3.14, seated=True, shirt="#4b6fa8", s=0.8), P(0.2, 0.5, 3.14, seated=True, shirt="#3d5a3a", s=0.8), P(1.2, -0.6, 3.14, seated=True, shirt="#d62828", s=0.8)], [2, 2.2, 4, -0.6, 1.5, -2.6],
    [[-1, 1.8, -1.4, -1, 1.8, -3.8], [-1.4, 1.6, -1.2, -2, 1.6, -3], [1.4, 1.4, 1.8, 0, 1, 0]], ["street", "hospital", "newsroom"])
add("piercollapse", "Pasarela del paseo marítimo hundida", dict(t="outdoor", ground="#d8c08a"),
    [I("water", 0, -0.4, -12, w=200, d=20), I("pier", 0, 0, 0, len=14), I("box", 0, 0.5, -10, w=2.4, h=0.2, d=4, rx=0.5, c="#7a5a3a"), I("crowd", 0, 0.9, 0, n=10, w=2, d=4, ry=3.14), I("lifeboat", 1, -0.3, -10)],
    [P(0.6, -9.6, 0.4, y=-0.6, **FF)], [4, 3, 6, 0, 0.6, -6], [[1.6, 1.8, -2, 0, 1, -0.5], [2, 1, -6, 0.6, 0, -9.6], [0, 8, 4, 0, 0, -6]], ["beach", "hospital", "street"])
add("rooftopwait", "Gente esperando rescate en una azotea", dict(t="outdoor", ground="#6a5a40", fog=[20, 90]),
    [I("water", 0, 3, 0, w=200, d=200, c="#6a5a40", amp=0.06), I("building", 0, 0, -6, w=8, h=4.4, d=6, c="#d8d0c0"), I("building", -10, 0, -14, w=6, h=6, d=6), I("building", 10, 0, -16, w=6, h=8, d=6), I("helicopter", 3, 9, -6, -0.4, 0.9, c="#d8661a"),
     I("box", -1, 4.4, -4.4, w=2, h=0.02, d=1, c="#f2f2f2")], [P(-0.6, -5, 0.3, y=4.4, shirt="#7a2b2b"), P(0.4, -5.6, 0, y=4.4, shirt="#555555"), P(1.2, -5, -0.4, y=4.4, shirt="#4b6fa8", s=0.7)], [6, 6, 6, 0, 5, -6],
    [[1.8, 5.8, -2, 0.4, 5.4, -5.4], [5, 10, -2, 3, 9, -6], [0, 14, 2, 0, 4, -6]], ["floodvillage", "helo", "crisis"], weathers=["rain", "rain", "none", "fog"])
add("skylinesmoke", "Ciudad de noche con una columna de humo", dict(t="outdoor", ground="#2a2c30", fog=[60, 260]),
    [I("city", 0, 0, -60, n=60, w=160, d=60, h=40, lit=0.5), I("smoke", 10, 4, -60, n=30, h=50, s=1.5, grow=4, drift=-8), I("fire", 10, 0, -60, s=6, n=12, w=6, i=60)],
    [], [0, 10, 30, 0, 12, -60], [[6, 12, -10, 10, 10, -60], [-20, 6, 0, -20, 10, -60], [0, 30, 10, 10, 20, -60]], ["street", "newsroom", "crisis"])
add("portblast", "Explosión en el puerto con la nube", dict(t="outdoor", ground="#5a5a56", fog=[40, 200]),
    [I("water", 0, -0.3, 20, w=200, d=40), I("box", -10, 0, -20, w=12, h=6, d=8, c="#9a9a96"), I("box", 8, 0, -24, w=14, h=8, d=8, c="#8a8a86"), I("smoke", 0, 2, -30, n=40, h=36, s=2, grow=4, c="#d8c8b8", opacity=0.5),
     I("fire", 0, 0, -30, s=6, n=14, w=8, i=70), I("ship", 14, 0, 6, 1.57, 1.0, decks=1, containers=True), I("city", 0, 0, -70, n=40, w=160, d=20, h=30, lit=0.2)],
    [], [20, 6, 30, 0, 12, -30], [[6, 10, -10, 0, 14, -30], [-14, 3, 0, -10, 3, -20], [10, 2, 14, 14, 2, 6]], ["port", "hospital", "newsroom"], fams=["city", "sea"])
add("church", "Funeral en la iglesia", dict(t="room", floor="#6a5a4a", wall="#d8d0c0", w=12, d=16, h=8, win=[0, 4.6, 2.4, 3.6], amb=0.55),
    [I("chairs", -2.4, 0, 0, n=4, rows=5, c="#6a4426"), I("chairs", 2.4, 0, 0, n=4, rows=5, c="#6a4426"), I("crowd", -2.4, 0, -0.6, n=10, w=2.4, d=4, seated=True, ry=3.14, spread=0.2), I("crowd", 2.4, 0, -0.6, n=10, w=2.4, d=4, seated=True, ry=3.14, spread=0.2),
     I("box", 0, 0, -6.5, w=3, h=1, d=1.2, c="#e8e2d0"), I("flowers", 0, 1, -6.5, n=20, w=2.4), I("candles", -2, 0, -7, n=10, w=1), I("candles", 2, 0, -7, n=10, w=1), I("photo", 0, 1.2, -7.2, 0, 1.6)],
    [], [0.6, 2.6, 7, 0, 2, -6], [[0, 1.8, -3, 0, 1.4, -6.5], [-3, 2, 3, -2.4, 1.2, -1], [1, 4.6, -3, 0, 4.6, -7.9]], ["memorial", "newsroom", "courtroom"], fams=["city", "air", "sea", "land"])
add("tickethall", "Vestíbulo del metro con los torniquetes", dict(t="room", floor="#9a958a", wall="#d8d4c4", w=14, d=10, h=3.6, ceil=True, amb=0.7),
    [I("box", -2, 0, -2, w=0.3, h=1, d=1, c="#9aa0a6"), I("box", -0.6, 0, -2, w=0.3, h=1, d=1, c="#9aa0a6"), I("box", 0.8, 0, -2, w=0.3, h=1, d=1, c="#9aa0a6"), I("box", 2.2, 0, -2, w=0.3, h=1, d=1, c="#9aa0a6"),
     I("sign", 0, 0, -4.85, text="TRAINS  ↓", w=3, h=0.6, y=2.8, bg="#1f2a44"), I("stairs", -4, 0, -2, 3.14, 1, n=6, w=2), I("crowd", 0, 0, 1, n=10, w=8, d=3, ry=3.14), I("smoke", -4, 0, -4, n=16, h=3, s=0.6, opacity=0.35)],
    [P(3.6, -3, -0.4, **COP)], [1.5, 2.6, 6, 0, 1.6, -2], [[0, 1.6, 0, -0.6, 1, -2], [3, 2, -1, 3.6, 1.6, -3], [-2.5, 2, 0, -4, 1, -3]], ["subway", "street", "hospital"])
add("sinkhole", "Socavón en mitad de la calle", dict(t="outdoor", ground="#3a3a3e"),
    [I("building", -8, 0, -10, w=6, h=14, d=8, lit=0.3), I("building", 8, 0, -12, w=6, h=18, d=8, lit=0.3), I("cyl", 0, 0.01, -4, r=3, h=0.03, c="#0a0a0a"), I("car", 0.6, -0.8, -4, 0.4, rx=0.8, c="#1f4fa8"), I("water", 0, 0.05, -4, w=4, d=4, c="#3a4a50", amp=0.02),
     I("tape", 0, 0, 0, w=8), I("police", -4, 0, -1, 0.6)], [P(-2, 0.4, 0.4, **COP), P(2.6, -1, -0.4, **HV)], [4, 4, 7, 0, 0, -4], [[1.6, 2, -1, 0.6, -0.4, -4], [-3, 1.6, 2, -4, 1, -1], [0, 10, 2, 0, -1, -4]], ["street", "crisis", "newsroom"])
add("blackout", "Ciudad a oscuras durante el apagón", dict(t="outdoor", ground="#1a1c20", fog=[20, 120]),
    [I("city", 0, 0, -30, n=50, w=100, d=40, h=30, lit=0.02), I("car", -1.6, 0, -2, 0, c="#3a3a3a"), I("car", 1.8, 0, -6, 3.14, c="#c8231b"), I("lamp", -1.6, 0.6, -1.0, c="#fff2d0", i=6), I("candles", 4, 0, -2, n=6, w=0.6)],
    [P(3.6, -1.6, -0.6, shirt="#555555"), P(4.4, -2.2, -0.8, shirt="#2b3a55")], [2, 2.4, 8, 0, 3, -10], [[3, 1.6, 1, 3.6, 1.4, -1.6], [-1, 1.4, 1, -1.6, 0.8, -2], [0, 14, 4, 0, 6, -30]], ["street", "hospital", "crisis"])

if __name__ == "__main__":
    F.save()
