"""Escenarios de la familia AIRE (2-12-2026). Uso: python tools/scen_air.py → src/scenarios/air.json"""
from scen_lib import I, P, HV, FF, Family, MED, FF

F = Family("air"); add = F.add

add("cargohold", "Bodega de carga", dict(t="room", floor="#4a4a46", wall="#8a8e94", w=4.4, d=14, h=2.4, ceil=True, amb=0.35, bg="#050608", fog=[6, 18]),
    [I("crate", -1.2, 0, -2, 0.2, 1.1), I("crate", -1.3, 0.9, -2.1, 0.5, 0.9), I("crate", 1.1, 0, -4, 0, 1.2), I("suitcase", 0.9, 0, -1, 0.4), I("suitcase", 1.3, 0, -1.3, 1.2), I("suitcase", -0.8, 0, -5, 0.3),
     I("crate", -1.0, 0, -7, 0.1, 1.2), I("barrel", 1.2, 0, -7.5), I("lamp", 0, 2.2, -1, c="#ffd9a0", i=6), I("lamp", 0, 2.2, -6, c="#ff5a40", i=5, blink=4), I("smoke", 0.5, 0, -8, n=16, h=3, s=0.4, opacity=0.35)],
    [P(0.2, -3.5, 0.4, shirt="#1f2f5a")], [0.3, 1.6, 5, 0, 1.0, -5], [[0.8, 1.2, 0.5, 0.9, 0.4, -1.2], [-0.4, 1.4, -1.5, 0.2, 1.2, -3.5], [0.6, 1.8, -4, -1, 0.6, -7]],
    ["cockpit", "cabin", "inflight"], bounds=dict(x=[-1.2, 1.2], y=[0.8, 2.0]))
add("galley", "Cocina del avión", dict(t="room", floor="#5a5a5e", wall="#d8d4ca", w=3.6, d=5, h=2.4, ceil=True, amb=0.8, fog=[6, 14]),
    [I("locker", 0, 0, -2.3, n=6, c="#b8bcc4"), I("box", 0, 1.9, -2.2, w=2.8, h=0.4, d=0.4, c="#c8ccd2"), I("door", -1.7, 0, 0, 1.57, c="#9aa0a8", exit=True), I("lamp", 0, 2.2, -0.5, c="#fff0d0", i=6), I("phone", 0.9, 1.2, -2.0)],
    [P(-0.5, -1.2, 0.2, shirt="#1f2f5a", pants="#1f2f5a"), P(0.6, -1.0, -0.4, shirt="#1f2f5a", pants="#1f2f5a", hair="#6b4a2a")], [0.4, 1.6, 2.0, 0, 1.3, -1.6],
    [[0.2, 1.6, 0.2, -0.5, 1.6, -1.2], [1.0, 1.5, 0, 0.9, 1.2, -2.0], [-0.6, 1.9, 1, 0.6, 1.5, -1]], ["cabin", "cockpit", "cargohold"], bounds=dict(x=[-1.2, 1.2], y=[1.0, 2.1]), pull=1.9)
add("jetway", "Pasarela y puerta de embarque", dict(t="outdoor", ground="#4a4d52"),
    [I("airliner", -1, 1.6, -8, 1.3, 1.6), I("jetway", 3.5, 0, -4.5, 0.2), I("tug", -2, 0, -2, 0.6), I("cone", 0, 0, -1), I("cone", 1, 0, -1.2), I("building", 4, 0, -16, w=16, h=6, d=6, lit=0.5)],
    [P(-1, -1, 0.3, **HV), P(0.5, -2, -0.2, **HV)], [5, 3, 9, -0.5, 2, -6], [[1.2, 4.6, -2, -1, 4.6, -6], [-2.5, 1.4, 1, -2, 0.6, -2], [0, 1.2, 4, -1, 1.4, -8]], ["terminal", "runway", "cabin"])
add("baggagehall", "Sala de recogida de equipajes", dict(t="room", floor="#9a958a", wall="#4a4e56", w=14, d=12, h=4, amb=0.8),
    [I("conveyor", 0, 0, -2.5, len=8), I("sign", 0, 0, -5.8, text="BAGGAGE CLAIM 4", w=4, h=0.8, y=3.2, bg="#1f2a44"), I("screen", -3.5, 0, -5.8, kind="news", w=1.8, h=1.1, y=2.6), I("lamp", 0, 3.6, -2, i=10), I("lamp", -4, 3.6, 0, i=8)],
    [P(-2, -0.8, 3.14, shirt="#7a2b2b"), P(-1, -1, 3.0, shirt="#3d5a3a"), P(1.2, -0.9, 3.3, shirt="#555555"), P(2.6, -0.7, 3.1, shirt="#8a6a2a"), P(0, 0.6, 3.14, shirt="#4b6fa8")],
    [1.5, 2.4, 6, 0, 1.6, -3], [[0.5, 1.6, 0.8, 0, 0.9, -2.5], [-2.4, 2.6, -2, -3.5, 2.6, -5.8], [2, 1.8, 1.5, -1, 1.6, -1]], ["terminal", "familyroom", "checkin"])
add("towernight", "Torre de control por fuera", dict(t="outdoor", ground="#2a3022"),
    [I("tower", 0, 0, -12, h=16), I("runway", -6, 0, 0, 0.3, len=90, w=5), I("windsock", 4, 0, -3), I("building", 9, 0, -16, w=12, h=5, d=6, lit=0.5), I("lamp", 0, 17.6, -12, c="#ff2a1a", i=6, blink=3)],
    [], [7, 3, 14, 0, 8, -12], [[2.5, 15, -6, 0, 16.5, -12], [5, 1.2, -1, 4, 2.5, -3], [-6, 4, 10, -6, 0, -20]], ["atc", "tracon", "runway"])
add("apron", "Plataforma de noche con el avión", dict(t="outdoor", ground="#3a3c40"),
    [I("airliner", 0, 1.6, -6, 1.57, 1.7), I("fueltruck", -3.5, 0, -2, 0.4), I("stairtruck", 2.5, 0, -4, 1.57), I("tug", 0, 0, 0, 0.2), I("floodlight", -6, 0, 2, 2.4), I("floodlight", 6, 0, 0, -2.2), I("cone", 1.5, 0, 1), I("cone", -1.5, 0, 1.2)],
    [P(-2, 0, 0.4, **HV), P(1, 0.5, -0.3, **HV)], [5, 2.6, 10, 0, 2, -5], [[-1.8, 1.4, 2, -3.5, 1.2, -2], [2.8, 2.6, -1, 2.5, 2.2, -4], [0, 0.8, 5, 0, 1.6, -6]], ["runway", "jetway", "towernight"])
add("deicing", "Plataforma de deshielo bajo la nieve", dict(t="outdoor", ground="#e8ecf0", fog=[14, 60]),
    [I("airliner", 0, 1.6, -7, 1.57, 1.7), I("truck", -4, 0, -4, 0.6, c="#d9a21a", c2="#d9a21a"), I("truck", 4, 0, -5, -0.6, c="#d9a21a", c2="#d9a21a"),
     I("smoke", -3, 2.4, -5, c="#f2f6fa", n=20, h=3, s=0.4, drift=3, opacity=0.5), I("smoke", 3, 2.4, -6, c="#f2f6fa", n=20, h=3, s=0.4, drift=-3, opacity=0.5), I("pine", 0, 0, -30, n=20, w=60, d=8, snow=True)],
    [P(-1, 1, 0.3, **HV)], [6, 3.2, 10, 0, 2, -6], [[-2.5, 2.6, -1, -4, 2, -4], [0, 1.0, 4, 0, 1.4, -7], [5, 5, -2, 0, 2.5, -7]], ["runway", "cockpit", "inflight"], weathers=["snow", "snow", "none", "snow"])
add("taxiwayfog", "Pista de rodaje en la niebla", dict(t="outdoor", ground="#3a4030", fog=[6, 30]),
    [I("runway", 0, 0, 10, len=80, w=6), I("airliner", 0, 1.6, -6, 0.1, 1.7), I("airliner", -3, 1.6, -22, 3.0, 1.7), I("taxilights", 3.6, 0, 5, n=30)],
    [], [4, 2.2, 10, 0, 1.8, -8], [[1.5, 1.6, 0, 0, 1.8, -6], [-2, 2, -12, -3, 1.8, -22], [3, 0.6, 4, 3.6, 0.1, -10]], ["atc", "cockpit", "crashsite"], weathers=["fog", "fog", "fog", "none"])
add("threshold", "Luces de aproximación al final de la pista", dict(t="outdoor", ground="#1c2418"),
    [I("runway", 0, 0, -6, len=80, w=6), I("taxilights", 0, 0, 8, n=10), I("taxilights", -1.5, 0, 8, n=10), I("taxilights", 1.5, 0, 8, n=10), I("airliner", 0, 5, -2, -1.57, 1.6)],
    [], [5, 1.4, 14, 0, 3, -4], [[1, 0.6, 9, 0, 0.2, 2], [-4, 3, 4, 0, 5, -2], [0, 8, 16, 0, 4, -2]], ["inflight", "cockpit", "runway"])
add("firestation", "Parque de bomberos del aeropuerto", dict(t="room", floor="#6a6a66", wall="#b8b4a8", w=12, d=10, h=5, amb=0.7),
    [I("firetruck", -2.4, 0, -2, 1.57, 1.1), I("firetruck", 2.4, 0, -2, 1.57, 1.1), I("locker", 0, 0, -4.8, n=8, c="#c8231b"), I("lamp", 0, 4.6, -1, c="#ff3020", i=8, blink=5), I("lamp", 0, 4.6, 2, i=10)],
    [P(-0.5, 0.5, 0.2, **FF), P(0.6, 1.2, -0.3, **FF), P(0, 2.3, 0.1, **FF)], [1.2, 2.4, 8, 0, 1.6, -2], [[-0.8, 1.7, 2.5, -2.4, 1.6, -2], [0.8, 1.8, 3.6, 0, 1.6, 1.2], [2.5, 3, 0, 0, 4, -4.8]], ["runway", "crashsite", "apron"])
add("opscenter", "Centro de operaciones de la aerolínea", dict(t="room", floor="#22252c", wall="#14171e", w=12, d=10, h=4, amb=0.4),
    [I("screen", -3, 0, -4.85, kind="map", w=2.8, h=1.6, y=2.6), I("screen", 0, 0, -4.85, kind="chart", w=2.8, h=1.6, y=2.6), I("screen", 3, 0, -4.85, kind="text", w=2.8, h=1.6, y=2.6, color="#ffd23a"),
     I("table", -2, 0, -1.8, w=3, d=1, c="#2a2e3a"), I("table", 2, 0, -1.8, w=3, d=1, c="#2a2e3a"), I("laptop", -2.5, 1, -1.8), I("laptop", -1.3, 1, -1.8), I("laptop", 2, 1, -1.8), I("phone", 2.8, 1, -1.6)],
    [P(-2.5, -1.0, 3.14, seated=True, headset=True, shirt="#4b6fa8"), P(-1.3, -1.0, 3.14, seated=True, shirt="#555555"), P(2, -1.0, 3.14, seated=True, headset=True, shirt="#3d5a3a"), P(0, -3.2, 0.3, shirt="#1d1f26")],
    [2, 2.8, 6, 0, 2.2, -3.5], [[-1.6, 2.0, 0.2, -2.5, 1.4, -1.6], [0, 2.8, -1.5, -3, 2.6, -4.8], [1.4, 1.8, -1.6, 0, 1.6, -3.2]], ["crisis", "tracon", "familyroom"])
add("simulator", "Simulador de vuelo", dict(t="room", floor="#3a3c42", wall="#2a2c32", w=14, d=12, h=6, amb=0.5),
    [I("box", 0, 1.6, -3, 0.3, w=3, h=2.6, d=3.2, c="#e8e8e8"), I("cyl", -1.2, 0, -2, r=0.15, h=1.6, c="#9aa0a6"), I("cyl", 1.2, 0, -2, r=0.15, h=1.6, c="#9aa0a6"), I("cyl", 0, 0, -4.2, r=0.15, h=1.6, c="#9aa0a6"),
     I("stairs", 2.6, 0, -0.4, 1.57, n=8, w=0.9), I("table", -3.5, 0, 0, 0.4, w=2, d=0.9, c="#2a2e3a"), I("screen", -3.5, 1, -0.3, 0.4, kind="chart", w=1, h=0.6, y=0.4), I("lamp", 0, 5.5, -2, i=14)],
    [P(-3.8, 0.8, 2.7, seated=True, shirt="#4b6fa8")], [4, 3, 7, 0, 2.4, -3], [[-2.5, 1.7, 1.8, -3.5, 1.4, 0], [1.5, 2.5, 0.5, 0, 2.6, -3], [-1, 0.8, 1, 0, 1.6, -3]], ["cockpit", "classroom", "boxlab"])
add("classroom", "Aula de una escuela de vuelo", dict(t="room", floor="#8a7a66", wall="#d8d0c0", w=9, d=9, h=3.2, win=[3, 1.8, 2.2, 1.4], amb=0.8),
    [I("board", -0.8, 0, -4.35, w=3.6, h=1.6, y=1.9, bg="#2a3a2a", head="#f2f2f2", fg="#f2f2f2", font="Arial", lines=["ENGINE FAILURE", "1. FLY THE AIRPLANE", "2. CHECKLIST", "3. LAND"]),
     I("chairs", 0, 0, 0.5, n=5, rows=3, c="#3a4a6a"), I("table", -2.8, 0, -3, w=1.6, d=0.8), I("laptop", -2.8, 1, -3)],
    [P(-1.6, -3.5, 0.4, shirt="#2b3a55"), P(-1.2, 0.5, 3.14, seated=True, shirt="#7a2b2b"), P(0, 0.5, 3.14, seated=True, shirt="#3d5a3a"), P(1.2, -0.6, 3.14, seated=True, shirt="#555555"), P(-0.6, -0.6, 3.14, seated=True, shirt="#8a6a2a")],
    [2, 2.3, 4, -0.8, 1.7, -3], [[-0.8, 1.9, -1.8, -0.8, 1.9, -4.3], [-1.0, 1.6, -2.2, -1.6, 1.6, -3.5], [1.2, 1.5, 1.8, 0, 1.2, 0]], ["simulator", "cockpit", "boxlab"])
add("boxlab", "Laboratorio de las cajas negras", dict(t="room", floor="#c8ccd0", wall="#e8ecee", w=9, d=8, h=3.2, amb=0.9),
    [I("table", 0, 0, -1.6, w=3, d=1.2, c="#d8dce0"), I("blackbox", -0.4, 1, -1.6, 0.4, 1.2), I("laptop", 0.7, 1, -1.6, -0.2), I("screen", -1.6, 0, -3.85, kind="chart", w=1.8, h=1.1, y=2.0, color="#ffb040"),
     I("screen", 0.6, 0, -3.85, kind="text", w=1.8, h=1.1, y=2.0), I("shelf", 3, 0, -3.6, w=2), I("lamp", 0, 3, -1.6, i=8)],
    [P(-1.4, -1.0, 2.6, shirt="#f2f2f2", pants="#3a3a46"), P(1.4, -0.6, 3.5, shirt="#f2f2f2", pants="#3a3a46", hair="#6b6b6b")], [1.6, 2.4, 4.6, -0.2, 1.4, -2],
    [[0, 1.6, -0.2, -0.4, 1.1, -1.6], [-0.8, 2.2, -1.5, -1.6, 2.0, -3.8], [1.6, 1.8, 0.8, 1.4, 1.6, -0.6]], ["hangar", "desk", "press"])
add("enginebay", "Motor desmontado en el taller", dict(t="room", floor="#5a5c60", wall="#3a3e46", w=12, d=10, h=6, amb=0.5),
    [I("engine", 0, 0.4, -2, 0.3, 1.6, spin=0.4), I("box", 0, 0, -2, 0.3, w=2.6, h=0.4, d=1.2, c="#d9a21a"), I("shelf", -4, 0, -4.5, w=2.4), I("crate", 3.5, 0, -3.5), I("generator", 3, 0, 0), I("lamp", 0, 5, -2, i=14, shadow=True)],
    [P(-1.4, -0.6, 1.0, **HV), P(1.6, -1.2, -1.2, **HV)], [3.2, 2.4, 5, 0, 1.4, -2], [[1.6, 1.6, -0.4, 1.3, 1.4, -1.6], [-1, 1.2, 0.6, -0.2, 1.2, -2], [0, 3.5, 1, 0, 1, -2]], ["hangar", "boxlab", "crashsite"])
add("maintenance", "Hangar de mantenimiento con el avión dentro", dict(t="room", floor="#6a6c70", wall="#4a4e56", w=30, d=24, h=12, amb=0.6, fog=[20, 50]),
    [I("airliner", 0, 1.8, -5, 0.4, 1.8), I("stairtruck", 3, 0, -2, 2.0), I("forklift", -4, 0, 0, 0.6), I("crate", -6, 0, -2), I("crate", -6.8, 0, -2.5, 0.4), I("lamp", -5, 11, -4, i=30), I("lamp", 5, 11, -4, i=30)],
    [P(1.5, -0.5, 0.4, **HV), P(-2, 1, -0.3, **HV)], [8, 4, 12, 0, 2.4, -4], [[2.5, 2.2, 0, 1.5, 1.8, -3], [-5, 1.6, 3, -4, 0.8, 0], [0, 7, 2, 0, 2, -5]], ["hangar", "enginebay", "boxlab"])
add("fuelfarm", "Depósitos de combustible del aeropuerto", dict(t="outdoor", ground="#5a5a52"),
    [I("tank", -5, 0, -10, r=3, h=5), I("tank", 3, 0, -12, r=3.5, h=6), I("tank", 9, 0, -9, r=2.5, h=4), I("pipe", 0, 0, -5, len=20, y=0.6), I("fueltruck", -1, 0, -3, 0.5), I("fence", 0, 0, 0, w=16)],
    [P(1.5, -2, 0.2, **HV)], [6, 3.5, 10, 0, 2.5, -8], [[1, 1.5, 0.5, -1, 1.2, -3], [-3, 5, -3, -5, 4, -10], [6, 1, -3, 3, 1, -6]], ["apron", "runway", "crashsite"])
add("radarsite", "Estación de radar", dict(t="outdoor", ground="#5a6a3a"),
    [I("radome", 0, 0, -10, h=7), I("antenna", -8, 0, -6, 0.3, n=6), I("house", 5, 0, -6, w=4, d=3, c="#d8d4c8", c2="#5a5a5a"), I("fence", 0, 0, -2, w=20), I("peak", -20, 0, -50, h=24)],
    [], [6, 2.6, 8, 0, 5, -10], [[2, 8, -5, 0, 8.5, -10], [-3, 2, -2, -6, 1.6, -6], [5, 2, -2, 5, 1.5, -6]], ["tracon", "atc", "inflight"])
add("airfield", "Aeródromo pequeño de avionetas", dict(t="outdoor", ground="#6a8a43"),
    [I("smallplane", 0, 0, -3, 0.6, 1.3), I("smallplane", -5, 0, -8, 0.3, 1.2, c="#d9a21a"), I("smallplane", 4, 0, -9, -0.2, 1.2, c="#1f4fa8"), I("windsock", 3, 0, -2), I("house", -2, 0, -16, w=8, d=5, c="#e8e2d0", c2="#5a5a5a"), I("runway", 8, 0, 10, len=60, w=4)],
    [P(1.3, -1.8, 0.4, shirt="#3d5a3a")], [4, 2.2, 6, 0, 1.2, -4], [[1.4, 1.2, -0.5, 0, 0.9, -3], [-2, 2, -2, -5, 1, -8], [5, 4, 2, 0, 1, -6]], ["inflight", "crashsite", "forest"])
add("helipad", "Helipuerto en una azotea", dict(t="outdoor", ground="#4a4e56", fog=[30, 140]),
    [I("slab", 0, 0, -3, w=8, h=0.05, d=8, c="#3a3e46"), I("cyl", 0, 0.06, -3, r=2.6, h=0.02, c="#d9a21a"), I("helicopter", 0, 0.06, -3, 0.6, c="#c8231b"), I("railing", 0, 0, 1, w=8), I("city", 0, -30, -40, n=40, w=120, d=40, h=40, lit=0.4)],
    [P(2.4, -1, 0.3, shirt="#d9a21a"), P(-2.2, -1.5, -0.4, shirt="#f2f2f2")], [5, 3, 7, 0, 1.6, -3], [[1.6, 2, 1, 0, 1.6, -3], [-3, 1.6, 2, -2.2, 1.5, -1.5], [0, 8, 4, 0, 0, -3]], ["inflight", "hospital", "street"], fams=["air", "city"])
add("seaplane", "Hidroavión en el muelle", dict(t="sea"),
    [I("pier", 3, 0, 4, len=12), I("smallplane", 0, 0.4, -2, 0.8, 1.3, c="#f2f2f2", c2="#1f4fa8"), I("boat", -4, 0, -8, 0.4), I("peak", -20, 0, -60, h=26, snow=False, c="#3a5a3a"), I("peak", 10, 0, -70, h=30, snow=False, c="#3a5a3a")],
    [P(3, 1, -0.8, shirt="#7a2b2b")], [4, 2.2, 8, 0, 1, -2], [[1.6, 1.4, 0, 0, 1, -2], [3, 2, 3, 3, 1.6, 0], [-6, 3, 2, -4, 0.6, -8]], ["inflight", "oceandebris", "searchship"])
add("mountaincrash", "Avión estrellado en la montaña", dict(t="outdoor", ground="#f2f5f8", fog=[16, 90]),
    [I("fuselage", 0, 0, -4, 0.4, len=3.4), I("tail", -3, 0, -6, 1.1), I("wing", 3, 0, -5, 0.3, len=4), I("debris", 0, 0, -4, n=40, w=12, d=8), I("peak", -10, 0, -40, h=30), I("peak", 12, 0, -45, h=36),
     I("helicopter", 4, 6, -10, -0.6, 0.9, c="#d8661a"), I("smoke", 0.5, 0.6, -4, n=16, h=6)],
    [P(-1.5, -1, 0.5, shirt="#d62828", hardhat=True, cap="#222222"), P(1.8, -1.5, -0.4, shirt="#1f4fa8", hardhat=True, cap="#222222")], [5, 3.6, 8, 0, 1.6, -5],
    [[2, 1.6, -1, 0, 0.8, -4], [-4, 2, -1, -3, 1.2, -6], [6, 7, -3, 4, 6, -10]], ["helo", "inflight", "crisis"], fams=["air", "land"], weathers=["snow", "none", "snow", "fog"])
add("junglecrash", "Restos del avión en la selva", dict(t="outdoor", ground="#2a4a22", fog=[10, 50]),
    [I("fuselage", 0, 0, -4, -0.3, len=3), I("wing", -3, 0, -5, 0.9, len=3.5), I("debris", 0, 0, -4, n=30, w=8, d=6), I("palm", 0, 0, -12, n=16, w=30, d=14), I("bush", 0, 0, -2, n=12, w=12, d=4), I("smoke", 0.4, 0.5, -4, n=12, h=5, opacity=0.3)],
    [P(1.6, -1.8, -0.6, shirt="#8a6a2a"), P(2.4, -2.4, -0.8, shirt="#555555", seated=True)], [4.5, 2.6, 6, 0, 1.4, -4.5], [[2.4, 1.6, 0, 1.8, 1.4, -2], [-2, 1.6, -1, -3, 0.6, -5], [0, 6, 2, 0, 0, -6]],
    ["forest", "helo", "inflight"], fams=["air", "land"])
add("desertcrash", "Avión caído en el desierto", dict(t="outdoor", ground="#d8b878", fog=[25, 120]),
    [I("fuselage", 0, 0, -5, 0.6, len=4), I("tail", 3.5, 0, -7, -0.8), I("debris", 0, 0, -5, n=30, w=10, d=6, c="#e8e0d0"), I("dune", -14, 0, -30, r=12), I("dune", 16, 0, -40, r=16), I("dune", 0, 0, -60, r=20)],
    [P(-1.5, -2, 0.6, shirt="#f2f2f2"), P(-2.2, -2.5, 0.8, shirt="#3a5a7a", seated=True)], [5, 3, 9, 0, 1.2, -5], [[1.5, 1.4, -2, 0, 0.8, -5], [-3, 1.4, 0, -1.8, 1.2, -2.3], [0, 8, 4, 0, 0, -8]],
    ["inflight", "helo", "crisis"], fams=["air", "land"], weathers=["dust", "none", "dust", "none"])
add("oceandebris", "Restos flotando en el mar", dict(t="sea"),
    [I("debris", 0, 0.05, -3, n=40, w=14, d=12), I("wing", 2, -0.2, -5, 0.4, len=3), I("tail", -3, -0.6, -7, 0.5), I("lifeboat", -1, 0.05, -2), I("buoy", 3, 0, -1), I("boat", -6, 0, -18, 0.6, 1.6, c="#f2f2f2", band="#d62828")],
    [], [3, 3, 7, 0, 0, -4], [[1, 1, 0, -1, 0.2, -2], [3.5, 1.2, -1, 2, 0, -5], [-4, 3, -10, -6, 1.2, -18]], ["searchship", "helo", "inflight"], fams=["air", "sea"])
add("searchheli", "Helicóptero buscando sobre el mar", dict(t="sea"),
    [I("helicopter", 0, 5, -4, 0.3, 1.2, c="#d8661a"), I("debris", 0, 0.05, -6, n=20, w=12, d=10), I("buoy", -2, 0, -6), I("spot", 0.6, 6, -4, i=40, tx=0, ty=-6, tz=-1)],
    [], [6, 4, 8, 0, 4, -4], [[2, 6, -1, 0, 6, -4], [-3, 1, -1, -2, 0.3, -6], [0, 12, 2, 0, 0, -6]], ["oceandebris", "searchship", "crisis"], fams=["air", "sea"])
add("searchship", "Barco de búsqueda con tripulación en cubierta", dict(t="sea"),
    [I("boat", 0, 0, -4, 0.3, 2.2, c="#f2f2f2", band="#d62828"), I("debris", -3, 0.05, -12, n=20, w=10, d=6), I("buoy", 4, 0, -10)],
    [P(1, -3.2, 2.6, y=1.8, shirt="#d9a21a"), P(2.2, -3.6, 2.8, y=1.8, shirt="#d9a21a")], [7, 4, 8, 0, 2, -5], [[3, 2.8, -1, 1.5, 2.6, -3.5], [-2, 1.5, -5, -3, 0.2, -12], [0, 9, 4, 0, 0, -6]],
    ["oceandebris", "searchheli", "port"], fams=["air", "sea"])
add("familyroom", "Sala de espera de los familiares", dict(t="room", floor="#7a6a5a", wall="#c8c0b0", w=10, d=9, h=3, amb=0.7),
    [I("chairs", 0, 0, -1, n=6, rows=2, c="#5a6a8a"), I("screen", -2.5, 0, -4.35, kind="news", w=2, h=1.2, y=2.1), I("table", 2.6, 0, -3, w=1.4, d=0.8), I("door", 3.5, 0, -4.35)],
    [P(-1.2, -1, 0.1, seated=True, shirt="#555555"), P(-0.6, -1, 0, seated=True, shirt="#7a2b2b"), P(0.6, -1, -0.1, seated=True, shirt="#2b3a55"), P(1.8, -2.1, -0.2, seated=True, shirt="#3d5a3a"), P(2.8, -2.5, -0.5, shirt="#1d1f26")],
    [2, 2.2, 4, -0.4, 1.4, -2], [[-0.6, 1.6, 0.6, -0.8, 1.2, -1], [-1.6, 2.2, -1.5, -2.5, 2.1, -4.3], [2, 1.8, -0.6, 2.8, 1.6, -2.5]], ["terminal", "press", "opscenter"])
add("hotelbrief", "Salón de hotel con la rueda de prensa", dict(t="room", floor="#5a3a3a", wall="#d8ccb4", w=12, d=10, h=3.6, amb=0.7),
    [I("table", 0, 0, -3.8, w=4.5, d=0.9, c="#2a2a46"), I("mic", -1, 1, -3.6), I("mic", 0, 1, -3.6), I("mic", 1, 1, -3.6), I("sign", 0, 0, -4.85, text="BRIEFING", w=4, h=0.7, y=2.8, bg="#2a2a46"),
     I("chairs", 0, 0, 1.5, 3.14, n=7, rows=3, c="#c8a24a"), I("tripod", 3.5, 0, 2.5, -0.4), I("tripod", -3.5, 0, 2.5, 0.4)],
    [P(-1, -4.4, 0, seated=True, shirt="#1d1f26"), P(0, -4.4, 0, seated=True, shirt="#1d1f26", hair="#8a8a8a"), P(1, -4.4, 0, seated=True, shirt="#2a3a5a")], [1.5, 2.6, 5, 0, 1.6, -4],
    [[0.3, 1.8, -1.8, 0, 1.6, -4.4], [2.8, 2.2, 3.5, 3.5, 1.8, 2.5], [0, 2.8, -2, 0, 2.8, -4.8]], ["press", "familyroom", "newsroom"])
add("memorial", "Memorial con flores y velas", dict(t="outdoor", ground="#5a6a4a"),
    [I("flowers", 0, 0, -2, n=30, w=3), I("candles", 0, 0, -1.4, n=16, w=2.4), I("photo", -0.6, 0, -2.6, 0.1), I("photo", 0.3, 0, -2.7, -0.1), I("photo", 1, 0, -2.5, -0.2), I("flag", -2, 0, -3, c="#1f2a44"), I("flag", 2, 0, -3, c="#1f2a44"),
     I("fence", 0, 0, -3.2, w=8), I("pine", 0, 0, -14, n=10, w=30, d=8)],
    [P(-2.4, 0.6, 2.8, shirt="#1d1f26"), P(2.2, 0.8, 3.4, shirt="#2a2a2a")], [1.2, 1.6, 4, 0, 0.8, -2], [[0.4, 0.8, -0.4, 0, 0.3, -1.4], [-0.2, 1.1, -1, -0.2, 0.5, -2.6], [-3, 2, 2, -2.4, 1.6, 0.6]],
    ["press", "familyroom", "newsroom"], fams=["air", "sea", "land", "city"])
add("hearing", "Audiencia pública de la investigación", dict(t="room", floor="#3a3a46", wall="#c8c0b0", w=14, d=10, h=4, amb=0.7),
    [I("table", 0, 0, -3.5, w=6, d=1, c="#1f2a44"), I("flag", -3.6, 0, -4.5, c="#1f4fa8"), I("flag", 3.6, 0, -4.5, c="#1f4fa8"), I("screen", 0, 0, -4.85, kind="text", w=3, h=1.6, y=2.6),
     I("chairs", 0, 0, 1.2, 3.14, n=8, rows=3, c="#3a3a46"), I("mic", -1.5, 1, -3.3), I("mic", 1.5, 1, -3.3)],
    [P(-2, -4.1, 0, seated=True, shirt="#1d1f26"), P(-0.7, -4.1, 0, seated=True, shirt="#1d1f26"), P(0.7, -4.1, 0, seated=True, shirt="#2a3a5a"), P(2, -4.1, 0, seated=True, shirt="#1d1f26")],
    [2, 2.6, 5, 0, 1.8, -4], [[0, 1.8, -1.6, -0.7, 1.6, -4.1], [0, 2.6, -1.5, 0, 2.6, -4.8], [3, 1.8, 2.8, 0, 1.2, 1.2]], ["boxlab", "press", "desk"], fams=["air", "sea", "land", "city"])
add("reconstruction", "Reconstrucción del fuselaje con andamios", dict(t="room", floor="#5a5c60", wall="#3a3e46", w=24, d=20, h=10, amb=0.55, fog=[18, 40]),
    [I("fuselage", 0, 0.6, -4, 0, 1.6, len=4, arc=4.2), I("railing", 0, 0, -1.6, w=8, c="#9aa0a6"), I("railing", 0, 1.6, -1.6, w=8, c="#9aa0a6"), I("stairs", -4.4, 0, -1.6, 1.57, n=9), I("debris", 4, 0, 1, n=20, w=5, d=4), I("lamp", 0, 9, -3, i=30, shadow=True)],
    [P(1, -1.0, 0.2, **HV), P(-1.5, -1.2, -0.2, y=1.6, **HV)], [5, 3.4, 9, 0, 2, -4], [[1.5, 2.4, -0.2, 0.5, 2.2, -3], [3.5, 1.2, 3, 4, 0.3, 1], [-4, 4, 0, -1, 2.4, -4]], ["hangar", "boxlab", "crashsite"])
add("airbase", "Base aérea militar", dict(t="outdoor", ground="#4a4c48"),
    [I("fighter", -2, 0, -4, 0.5, 1.2), I("fighter", 3, 0, -6, 0.3, 1.2), I("fighter", -6, 0, -9, 0.6, 1.2), I("bigtent", 8, 0, -16, w=10, d=8, c="#7a7a6a"), I("bigtent", -8, 0, -20, w=10, d=8, c="#7a7a6a"), I("tug", 0, 0, -1, 0.4, c="#5a6a3a")],
    [P(0.8, -2, 0.2, shirt="#5a6a3a", pants="#5a6a3a"), P(-0.6, -1.4, 0.4, shirt="#5a6a3a", pants="#5a6a3a")], [5, 2.6, 7, 0, 1, -5], [[1.2, 1.6, -1, -2, 1, -4], [4, 1.4, -2, 3, 1.2, -6], [0, 6, 3, 0, 0, -8]],
    ["inflight", "radarsite", "crisis"])
add("evacuation", "Evacuación por los toboganes", dict(t="outdoor", ground="#2e3036"),
    [I("runway", 0, 0, 10, len=60, w=8), I("airliner", 0, 1.6, -6, 1.57, 1.8), I("box", 1.6, 0, -3.6, w=0.9, h=0.05, d=3.2, c="#ffd23a"), I("firetruck", -5, 0, -1, 0.6), I("smoke", -1, 1.2, -6, n=20, h=8)],
    [P(1.4, -1.0, 0.2, shirt="#7a2b2b"), P(2.4, -0.4, 0.6, shirt="#3d5a3a"), P(0.4, 0.3, 0.3, shirt="#555555"), P(3, 0.8, 0.8, shirt="#4b6fa8"), P(-2, 0.5, 0.2, **FF)], [5, 2.4, 8, 0, 1.6, -4],
    [[2.5, 1.6, -0.5, 1.6, 0.8, -3], [-3, 1.6, 2, -5, 1.2, -1], [0, 1, 4, 0, 2, -6]], ["cabin", "runway", "crashsite"])
add("security", "Control de seguridad del aeropuerto", dict(t="room", floor="#9a958a", wall="#5a5e66", w=12, d=10, h=3.6, amb=0.8),
    [I("conveyor", -1, 0, -2, len=4), I("box", -1, 0.6, -2, w=1.2, h=0.9, d=1.1, c="#c8ccd2"), I("box", 2, 0, -2, w=0.2, h=2.2, d=1, c="#9aa0a6"), I("box", 3.2, 0, -2, w=0.2, h=2.2, d=1, c="#9aa0a6"),
     I("box", 2.6, 2.1, -2, w=1.4, h=0.2, d=1, c="#9aa0a6"), I("tape", 0, 0, 1, w=6), I("screen", -2.4, 0, -4.8, kind="cctv", w=1.6, h=1, y=2.3)],
    [P(0, -0.6, 2.9, shirt="#2a3a5a"), P(2.6, -3, 0, shirt="#1d1f26"), P(-1, 1.8, 3.1, shirt="#7a2b2b"), P(0, 2.2, 3.2, shirt="#555555"), P(1, 2.6, 3.0, shirt="#8a6a2a")], [2, 2.4, 6, 0, 1.4, -2],
    [[-0.5, 1.6, 0.4, -1, 1, -2], [2.6, 1.8, 0, 2.6, 1.4, -2], [-2, 2.3, -2.5, -2.4, 2.3, -4.8]], ["terminal", "checkin", "baggagehall"])
add("checkin", "Mostradores de facturación", dict(t="room", floor="#c8c0b0", wall="#3a3e46", w=14, d=10, h=4, amb=0.8),
    [I("box", -3, 0, -3, w=2, h=1.1, d=0.8, c="#d8dce0"), I("box", 0, 0, -3, w=2, h=1.1, d=0.8, c="#d8dce0"), I("box", 3, 0, -3, w=2, h=1.1, d=0.8, c="#d8dce0"),
     I("board", 0, 0, -4.85, w=4.4, h=1.6, y=2.8, lines=["DEPARTURES", "BOS 10:05 DELAYED", "ORD 10:40 CANCELLED", "DEN 11:15 ON TIME"]), I("suitcase", -1.4, 0, 0.4, 0.2), I("suitcase", 1.2, 0, 1, 0.6), I("tape", 0, 0, -1.2, w=6)],
    [P(-3, -3.6, 0, shirt="#1f4fa8"), P(0, -3.6, 0, shirt="#1f4fa8"), P(-1, 0, 3.1, shirt="#7a2b2b"), P(0.4, 0.6, 3.2, shirt="#3d5a3a"), P(1.6, 1.4, 3.0, shirt="#555555"), P(-2.4, 1.2, 3.3, shirt="#8a6a2a")],
    [2, 2.6, 6.5, 0, 1.8, -3], [[0.5, 1.7, -1.4, 0, 1.5, -3.6], [0, 2.8, -2, 0, 2.8, -4.8], [2.5, 1.6, 2.5, 1.2, 0.6, 1]], ["terminal", "security", "baggagehall"])
add("runwaycheck", "Inspección de la pista de noche", dict(t="outdoor", ground="#1c2418"),
    [I("runway", 0, 0, 10, len=80, w=6), I("car", 1.5, 0, -2, 0.3, c="#d9a21a"), I("beacon", 1.5, 1.05, -2, c="#ffb020"), I("debris", -1, 0, -4, n=6, w=2, d=2, c="#6a6a6a"), I("floodlight", 3.5, 0, -5, -2.2, reach=6)],
    [P(-0.6, -3, 0.6, **HV)], [3, 1.8, 5, 0, 0.6, -4], [[0, 0.6, -1.5, -1, 0.1, -4], [2.5, 1.4, 0.5, 1.5, 1, -2], [-3, 4, 0, 0, 0, -6]], ["runway", "inflight", "crashsite"])
add("wheelwell", "Tren de aterrizaje de cerca", dict(t="outdoor", ground="#2e3036"),
    [I("airliner", 0, 2.9, -2.5, 0.2, 2.4), I("cyl", 0.8, 0, -1, r=0.12, h=2.4, c="#9aa0a6"), I("cyl", 0.5, 0.45, -1, 1.57, r=0.45, h=0.35, c="#111111"), I("cyl", 1.1, 0.45, -1, 1.57, r=0.45, h=0.35, c="#111111"), I("runway", 0, 0, 10, len=40, w=10)],
    [P(-1.2, 0.4, 0.6, **HV)], [3, 1.0, 5, 0.6, 1.0, -1], [[1.6, 0.6, 0.6, 0.8, 0.5, -1], [-0.2, 1.8, 1.6, -1.2, 1.4, 0.4], [3, 0.3, 2, 0, 2.4, -2]], ["runway", "apron", "maintenance"])

# —— BA 5390 (3-12-2026): el parabrisas del capitán revienta a 17.300 ft; el capitán sale medio cuerpo fuera ——
PI = 3.1416
PILOT = dict(shirt="#f2f2f2", pants="#1d2a44", headset=True, hair="#3a2a1a")
CAPT = dict(shirt="#e8d8c8", pants="#1d2a44", hair="#5a4030")          # la camisa se la arrancó el viento: casi piel
CREW = dict(shirt="#1d2a44", pants="#1d2a44", hair="#2a1a12")          # tripulantes de cabina (Ogden, Heward, Rogers)
SKYV = dict(t="void", bg="#86b6e2", amb=0.95, fog=[30, 160])


def CKPT(blown=True, d=9.0):
    """Cabina de un One-Eleven vista desde dentro: suelo, laterales, techo, panel, la banda de ventanas con el cielo pasando detrás."""
    it = [I("box", 0, -0.02, d / 2 - 1.5, w=3.2, h=0.04, d=d, c="#3a3e46"), I("box", 1.6, 1.2, d / 2 - 1.5, w=0.1, h=2.4, d=d, c="#c8ccd2"),
          I("box", 0, 2.4, d / 2 - 1.5, w=3.2, h=0.1, d=d, c="#b8bcc4"), I("box", 0, 0.5, -1.35, w=2.8, h=1.0, d=0.5, c="#2a2e36"),
          I("box", 0, 2.2, -1.55, w=3.2, h=0.4, d=0.2, c="#c8ccd2"), I("box", 0, 1.8, -4.5, w=12, h=4, d=0.05, c="#8fbfe8"),
          I("clouds", 0, 0.4, -4.2, n=10, w=40, h=1.0, d=0.4, speed=8), I("streaks", 0, 1.6, -2.4, n=40, w=6, h=1.0, d=1.0, speed=12),
          I("box", 0, 1.5, -1.52, w=0.1, h=0.9, d=0.1, c="#2a2e36"),
          I("windowframe", -0.65, 1.5, -1.52, w=1.05, h=0.8, glass=not blown), I("windowframe", 0.65, 1.5, -1.52, w=1.05, h=0.8, glass=True),
          I("screen", -0.62, 0.75, -1.08, 0, 0.28, kind="alert" if blown else "chart"), I("screen", 0.62, 0.75, -1.08, 0, 0.28, kind="radar"),
          I("chair", -0.62, 0, -0.2, PI, 1.1, c="#3a4a6a"), I("chair", 0.62, 0, -0.2, PI, 1.1, c="#3a4a6a"),
          I("box", -0.62, 0.75, -0.9, w=0.07, h=0.6, d=0.07, c="#1a1a1a"), I("box", -0.62, 1.05, -0.88, w=0.36, h=0.16, d=0.05, c="#1a1a1a"),
          I("box", 0.62, 0.75, -0.9, w=0.07, h=0.6, d=0.07, c="#1a1a1a"), I("box", 0.62, 1.05, -0.88, w=0.36, h=0.16, d=0.05, c="#1a1a1a"),
          ]
    it += [I("spot", -0.3, 2.3, 0.6, i=28, dist=8, angle=0.9, tx=-0.4, ty=-1.0, tz=-2.0), I("lamp", 0.0, 2.33, -0.6)]
    if blown:
        it += [I("glassburst", -0.65, 1.5, -1.55, PI, n=30, period=2.0, **{"from": 0.15}), I("papers", -0.3, 1.25, -0.9, n=6, w=1.0)]
    return it


CKENV = dict(t="void", bg="#7fb0dc", amb=0.9, fog=[12, 60])   # cabina en corte: sin pared izquierda, la cámara mira desde fuera
OUT_CAPT = P(-0.62, -0.7, 0, pose="sprawl", mood="pain", y=1.35, **CAPT)     # pies dentro, el resto sale por la ventana (hacia -z)
CKB = dict(x=[-4.5, 1.4], y=[0.4, 2.6])
F.add("cockpitblow", "Cabina: el parabrisas del capitán revienta y él sale despedido", CKENV, CKPT(True),
    [OUT_CAPT, P(0.62, -0.2, PI, pose="sit", mood="fear", **PILOT)], [-3.0, 1.75, -0.3, -0.4, 1.45, -1.5],
    [[-2.0, 1.6, -1.0, -0.65, 1.5, -2.0], [-2.6, 1.6, 1.0, 0.6, 1.4, -0.3], [-3.8, 2.4, 1.5, 0, 1.3, -0.8]], ["holdlegs", "noseout", "copilotfly"], bounds=CKB, pull=1.0)
F.add("holdlegs", "Nigel Ogden agarra al capitán por el cinturón", CKENV, CKPT(True),
    [OUT_CAPT, P(-0.6, 0.15, PI, pose="brace", mood="resolve", **CREW), P(0.62, -0.2, PI, pose="sit", mood="fear", **PILOT)], [-2.8, 1.6, 1.4, -0.6, 1.35, -0.4],
    [[-1.9, 1.45, 0.6, -0.62, 1.35, -0.3], [-2.6, 1.9, -0.4, -0.62, 1.5, -1.6], [-2.2, 1.75, 1.2, -0.6, 1.7, 0.15]], ["cockpitblow", "crewchain", "noseout"], bounds=CKB, pull=1.0)
F.add("crewchain", "Tres tripulantes sujetan al capitán por turnos", CKENV, CKPT(True),
    [OUT_CAPT, P(-0.62, 0.15, PI, pose="brace", mood="resolve", **dict(CREW, hair="#6a4a2a")), P(-0.45, 0.95, PI, pose="brace", mood="resolve", **dict(CREW, shirt="#f2f2f2")),
     P(0.55, 0.9, -0.6, pose="slump", mood="pain", **CREW), P(0.62, -0.2, PI, pose="sit", mood="fear", **PILOT)], [-3.6, 1.9, 2.2, -0.3, 1.2, 0.0],
    [[-2.2, 1.5, 2.4, 0.55, 1.2, 0.9], [-2.4, 1.7, 1.6, -0.55, 1.3, 0.4], [-2.6, 1.9, -0.6, -0.62, 1.5, -1.5]], ["holdlegs", "copilotfly"], bounds=CKB, pull=1.0)
F.add("copilotfly", "El copiloto Aitchison vuela con el viento entrando", CKENV, CKPT(True),
    [OUT_CAPT, P(-0.6, 0.15, PI, pose="brace", mood="resolve", **CREW), P(0.62, -0.2, PI, pose="sit", mood="resolve", **PILOT)], [-2.8, 1.7, 1.2, 0.62, 1.5, -0.6],
    [[-1.6, 1.75, 0.6, 0.62, 1.75, -0.2], [-1.8, 1.6, 0.2, 0.62, 0.9, -1.08], [-3.0, 1.9, 0.2, -0.62, 1.55, -1.6]], ["crewchain", "descent5390", "cockpitblow"], bounds=CKB, pull=1.0)
F.add("capback", "El capitán vuelve a la cabina meses después", dict(CKENV, bg="#101318"), CKPT(False),
    [P(-0.62, -0.2, PI, pose="sit", mood="relief", **dict(PILOT, hair="#5a4030")), P(0.62, -0.2, PI, pose="sit", mood="calm", **PILOT)], [-2.6, 1.7, 0.8, -0.3, 1.4, -0.8],
    [[-1.5, 1.75, -0.9, -0.62, 1.7, -0.2], [-2.2, 1.9, -0.6, -0.62, 1.55, -1.5], [-2.8, 1.7, 1.6, 0, 1.1, -1.1]], ["landed5390", "ogdenclose"], bounds=CKB, pull=1.0)
NOSE = [I("airliner", 0, 0, 0, 0, 5, rear=True), I("glassburst", 19.0, 2.05, -0.75, -1.5708, 1.6, n=34, period=2.0, **{"from": 0.1}), I("spot", 24, 9, -6, i=60, dist=30, angle=0.5, tx=-7, ty=-7, tz=6), I("clouds", 0, -9, 0, n=18, w=90, h=4, d=50, speed=14), I("streaks", 10, 2, -1, n=60, w=24, h=6, d=6, speed=40)]
OUTSIDE = P(18.6, -0.6, 1.5708, pose="sprawl", mood="pain", y=2.1, **CAPT)
F.add("noseout", "Fuera del avión: el capitán doblado sobre el morro", SKYV, NOSE, [OUTSIDE], [20.5, 3.9, -5.2, 17.4, 2.4, -0.6],
    [[18.8, 3.2, -3.2, 17.2, 2.5, -0.6], [17.4, 5.6, -2.6, 17.2, 2.4, -0.6], [24, 3.0, -6, 15, 2.0, 0]], ["cockpitblow", "wingrisk", "holdlegs"], pull=1.0)
F.add("wingrisk", "Si lo sueltan, el cuerpo golpea el ala o el motor", SKYV, NOSE, [OUTSIDE], [20.2, 4.6, -2.6, 6, 0.8, -3],
    [[0, 8, -20, -10, 1, 0], [22, 8, -16, 15, 2, -1], [-6, 12, -28, 6, 0, 0]], ["noseout", "copilotfly"], pull=1.0)
F.add("climbout5390", "El One-Eleven sube sobre Inglaterra", dict(t="outdoor", ground="#5e7d3c", fog=[40, 220]),
    [I("airliner", 0, 14, 0, 0, 3, rear=True, rz=0.12), I("clouds", 0, 26, 30, n=16, w=120, h=4, d=60, speed=10), I("house", -20, 0, -30, n=1), I("runway", 30, 0, 20, len=90, w=8)],
    [], [-30, 16, -45, 2, 14, 0], [[12, 17, -22, 9, 14.5, 0], [-24, 14, -20, -4, 14.5, 0], [0, 28, -44, 0, 8, 0]], ["descent5390", "cockpitblow"], pull=1.0)
F.add("descent5390", "Descenso de emergencia hacia Southampton", dict(t="outdoor", ground="#587a3a", fog=[40, 200]),
    [I("airliner", 0, 10, 0, 0, 3, rear=True, rz=-0.14), I("clouds", 0, 22, 30, n=14, w=120, h=4, d=60, speed=16), I("runway", 0, 0, -40, 1.5708, len=120, w=10),
     I("streaks", 0, 10, 0, n=40, w=30, h=4, d=4, speed=40)],
    [], [22, 14, -26, 2, 9.5, 0], [[16, 12, -18, 9, 10.8, -0.5], [-26, 14, -22, 0, 8, -10], [0, 30, -40, 0, 0, -40]], ["copilotfly", "landed5390"], pull=1.0)
F.add("boltsbench", "Los 90 tornillos: 84 demasiado finos", dict(t="room", w=10, d=8, h=5, bg="#07090e", floor="#4a4e54", wall="#2a2e36", amb=0.5),
    [I("table", 0, 0, -1, w=2.0, d=1.1, c="#5a5e64"), I("boltstray", 0, 1.0, -1.05), I("windowframe", 0.75, 1.35, -1.45, 0, 1, w=0.95, h=0.55, glass=True),
     I("spot", 0, 4, -1, i=45, tx=0, ty=-4, tz=0), I("fuselage", -2.5, 0, -3.5, 0.3, 0.8)],
    [P(-1.1, -1.7, 0.5, pose="hold", mood="calm", **HV)], [0.35, 1.75, 0.3, 0, 1.0, -1.05],
    [[0.15, 1.35, -0.45, -0.1, 1.03, -1.0], [0.5, 1.5, -0.2, 0.75, 1.35, -1.45], [-0.3, 2.0, 0.5, -1.1, 1.7, -1.7]], ["maintenance", "noseout"], pull=1.0)
F.add("landed5390", "Ya en tierra: ambulancias junto al One-Eleven", dict(t="outdoor", ground="#5e7d3c", fog=[30, 160]),
    [I("runway", 0, 0, 20, len=80, w=10), I("airliner", 0, 1.6, -2, 0.25, 3, rear=True), I("firetruck", 6, 0, 3, -0.6), I("ambulance", -5, 0, 4, 0.5),
     I("stretcher", 2, 0, 4, 0.3, patient=True), I("beacon", -5, 2.4, 4)],
    [P(1.2, 4.6, 0.4, **MED), P(2.9, 3.4, -0.6, **MED), P(4.5, 5, -0.3, **FF), P(-0.6, 5.2, 0.3, **CREW)], [18, 10, 26, 0, 2, -1],
    [[8, 3, 13, 2, 1, 4], [-6, 3.5, 15, -5, 1.2, 4], [22, 9, 10, 0, 3, -2]], ["descent5390", "capback", "ogdenclose"], pull=1.0)
F.add("ogdenclose", "Nigel Ogden, el auxiliar que no le soltó", dict(t="room", w=4, d=6, h=2.4, bg="#0c0e12", floor="#3a3e46", wall="#b8bcc4", amb=0.6, ceil=True),
    [I("box", 0, 1.2, -1.2, w=3, h=2.4, d=0.1, c="#a8acb4"), I("locker", -1.2, 0, -1.0), I("locker", 1.2, 0, -1.0), I("lamp", 0, 2.3, 0.3)],
    [P(0, -0.4, 0, pose="stand", mood="resolve", **CREW)], [0.6, 1.7, 2.6, 0, 1.55, -0.4],
    [[0.25, 1.8, 1.2, 0, 1.75, -0.4], [0.7, 1.6, 1.8, 0, 1.4, -0.4], [-0.4, 1.9, 1.6, 0, 1.75, -0.4]], ["landed5390", "capback", "holdlegs"], pull=1.0)



if __name__ == "__main__":
    F.save()
