"""Build two new 3D locations and render four storyboard poses per shot."""
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
from storyboard import TIMES, read_plan
from margo_clay import apply

scene = bpy.context.scene
plan = read_plan()
inventory = json.loads(scene["orynax_actor"])
get = bpy.data.objects.__getitem__
root, hips, chest, head = map(get, inventory["major"])
arms = [[get(part) for part in arm] for arm in inventory["arms"]]
brows = list(map(get, inventory["brows"]))
eyes = list(map(get, inventory["eyes"]))
pupils = [get(name) for group in inventory["pupils"] for name in group]
eye_scale = [o.scale.z for o in eyes]
soles = [o for o in root.children_recursive if o.name.startswith("Gum sole")]
actor_meshes = [o for o in root.children_recursive if o.type == "MESH"]
jaw_spec = inventory["mouth"][0]
jaw = bpy.data.shape_keys[jaw_spec[0]].key_blocks[jaw_spec[1]]
rest = {obj.name: obj.rotation_euler.copy() for obj in [hips, chest, head, *brows, *arms[0], *arms[1]]}

FILM = {"shell":"2a8592", "dark":"123040", "trim":"f6c048", "red":"ee695b", "water":"34c8fb",
        "paved":"a87c62", "court":"3c8992", "lime":"c7dba6", "white":"fdf7df",
        "earth":"6d865b", "hill":"6b926d", "sky":"a9d8e8", "steel":"6d8790", "shop":"eab788"}
materials = {}
current_zone = None


def color(name):
    if name not in materials:
        raw = FILM.get(name, name)
        rgb = tuple(int(raw[i:i + 2], 16) / 255 for i in (0, 2, 4))
        linear = tuple(value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4 for value in rgb)
        mat = bpy.data.materials.new(name)
        mat.diffuse_color = (*linear, 1)
        materials[name] = mat
    return materials[name]


def attach(obj, name, at, parent, material=None):
    obj.name = name
    obj.parent = parent or current_zone
    obj.location = at
    if material:
        obj.data.materials.append(color(material))
    return obj


def group(name, at):
    obj = bpy.data.objects.new(name, None)
    scene.collection.objects.link(obj)
    obj.location = at
    return obj


def box(name, at, size, material, parent=None, bevel=.025):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.object
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    attach(obj, name, at, parent, material)
    if bevel:
        modifier = obj.modifiers.new("Rounded edge", "BEVEL")
        modifier.width = min(bevel, min(size) / 3)
        modifier.segments = 3
        obj.modifiers.new("Normals", "WEIGHTED_NORMAL")
    return obj


def cylinder(name, at, radius, depth, material, parent=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=radius, depth=depth)
    obj = attach(bpy.context.object, name, at, parent, material)
    for face in obj.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    return obj


def sphere(name, at, size, material, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8)
    obj = attach(bpy.context.object, name, at, parent, material)
    obj.scale = size
    for face in obj.data.polygons:
        face.use_smooth = True
    return obj


def label(text, at, size, material, parent=None):
    data = bpy.data.curves.new(text, "FONT")
    data.body = text
    data.align_x = "CENTER"
    data.size = size
    obj = bpy.data.objects.new(text, data)
    scene.collection.objects.link(obj)
    attach(obj, text, at, parent, material)
    obj.rotation_euler.x = math.pi / 2
    return obj


def pipe(name, points, radius, material, parent):
    data = bpy.data.curves.new(name, "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = radius
    data.bevel_resolution = 4
    spline = data.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for point, position in zip(spline.points, points):
        point.co = (*position, 1)
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    return attach(obj, name, (0, 0, 0), parent, material)


def fixture(name, at, energy=80):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.shape = "DISK"
    data.size = 1.5
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    return attach(obj, name, at, None)


def kiosk():
    box("Tile floor", (0, -.2, -.075), (8, 10, .15), "paved")
    for x in range(-4, 5):
        box("Floor joint", (x, -.2, .002), (.018, 10, .005), "e1b695", bevel=0)
    for y in range(-5, 5):
        box("Floor joint", (0, y, .003), (8, .018, .005), "e1b695", bevel=0)
    for x in (-4, 4):
        box("Side wall", (x, -.2, 1.7), (.16, 10, 3.4), "shop")
    box("Front wall", (0, -5.2, 1.7), (8, .16, 3.4), "shop")
    box("Roof", (0, -.2, 3.4), (8, 10, .16), "white")
    for x in (-3.15, 1.925):
        width = 1.7 if x < 0 else 4.15
        box("Rear wall", (x, 4.8, 1.7), (width, .16, 3.4), "shop")
    box("Window sill wall", (-1.2, 4.8, .56), (2.1, .16, 1.12), "shop")
    box("Window top wall", (-1.2, 4.8, 3.15), (2.1, .16, .5), "shop")
    for x in (-2.25, -1.2, -.15):
        box("Window jamb", (x, 4.7, 1.96), (.075, .12, 1.7), "white")
    for z in (1.14, 2.79):
        box("Window frame", (-1.2, 4.7, z), (2.25, .12, .075), "white")
    # El Workbench muestra el vidrio mediante reflejos, con la abertura libre para el jardín.
    for x in (-2, -1.0):
        reflection = box("Glass reflection", (x, 4.68, 2.32), (.036, .01, .58), "e5f6ef", bevel=0)
        reflection.rotation_euler.y = -.45
    box("Garden", (-1.2, 7.5, -.11), (10, 5, .2), "earth")
    for x in (-3.5, -2.4, -1.5, .2, 1.4):
        sphere("Garden shrubs", (x, 6.7, .52), (.63, .67, .7), "hill")
    for i, x in enumerate((-2, 2)):
        box("Ceiling fixture", (x, .9, 3.25), (1.1, .41, .12), "white")
        fixture("Ceiling lamp", (x, .9, 3.18))
    box("Side bench", (-2.68, 2.22, .49), (1.7, .57, .15), "trim")
    for x in (-3.27, -2.08):
        box("Bench legs", (x, 2.22, .23), (.10, .45, .46), "steel")
    for i, text in enumerate(("COURTS", "WATER")):
        box("Kiosk nameplate", (.43 + i * 1.15, 4.69, 2.52), (1.05, .06, .34), "dark")
        label(text, (.43 + i * 1.15, 4.64, 2.46), .135, "white")


def court():
    box("Surrounding land", (0, 0, -.55), (1200, 1200, 1), "earth", bevel=0)
    box("Paved apron", (0, 1, -.075), (19, 19, .21), "paved")
    box("Court surface", (0, 1, .025), (12, 16, .05), "court")
    for x in (-4.2, 4.2, 0):
        box("Court line", (x, 0, .054), (.07, 13, .008), "white", bevel=0)
    for y in (-6.5, -.85, 3.0, 6.5):
        box("Court line", (0, y, .056), (8.5, .07, .008), "white", bevel=0)
    for x in (-4.4, 4.4):
        cylinder("Net post", (x, 4.5, .55), .07, 1.10, "dark")
    box("Net band", (0, 4.5, 1.02), (8.8, .06, .07), "white")
    for z in (.22, .41, .60, .79):
        box("Net thread", (0, 4.5, z), (8.8, .025, .02), "dark", bevel=0)
    for i in range(-19, 20):
        box("Net thread", (i * .22, 4.5, .56), (.013, .025, .87), "dark", bevel=0)
    for x in range(-10, 11, 2):
        cylinder("Fence post", (x, 8.5, 1.28), .045, 2.56, "steel")
    for z in (.71, 1.44, 2.40):
        box("Fence rail", (0, 8.5, z), (20, .06, .04), "steel")
    for i in range(12):
        angle = math.tau * i / 12
        sphere("Horizon hill", (37 * math.cos(angle), 37 * math.sin(angle), -.45),
               (12, 11, 3.2 + (i % 3)), "hill")
    for x in (-8.2, 6.5):
        box("Players' bench", (x, 5.3, .50), (1.7, .55, .16), "trim")
        box("Bench leg", (x, 5.3, .25), (1.3, .37, .50), "steel")


def vending_machine(at):
    box("Vending case", (0, 0, 1.13), (1.09, .66, 2.05), "shell", at, .105)
    box("Selection hood", (0, -.34, 2.03), (.95, .15, .26), "red", at, .055)
    label("WATER", (0, -.421, 1.98), .16, "white", at)
    box("Product window", (-.098, -.344, 1.46), (.66, .065, .74), "dark", at, .055)
    for x in (-.32, -.08, .16):
        for z in (1.21, 1.58):
            box("Empty product rail", (x, -.386, z), (.16, .04, .026), "steel", at)
    box("Reader", (.373, -.376, 1.50), (.16, .087, .32), "dark", at)
    led = sphere("Reader status", (.37, -.425, 1.56), (.042, .027, .042), "trim", at)
    box("Ticket slot", (.36, -.39, 1.07), (.17, .042, .034), "dark", at)
    box("Dispense opening", (0, -.342, .59), (.76, .065, .32), "dark", at, .041)
    box("Dispense tray", (0, -.47, .45), (.76, .27, .075), "steel", at, .04)
    for x in (-.36, .36):
        wheel = cylinder("Caster", (x, -.07, .135), .115, .085, "dark", at)
        wheel.rotation_euler.y = math.pi / 2
    straw = group("Striped drinking straw", (0, 0, 0))
    straw.parent = at
    pipe("Straw tube", ((0,0,0),(0,0,1.56),(0,-.18,1.75),(0,-.48,1.75)), .051, "white", straw)
    for z in (.28,.55,.82,1.09,1.36):
        cylinder("Straw stripe", (0,0,z), .053, .088, "red", straw)
    bottle = group("Last water bottle", (0,0,0))
    bottle.parent = at
    cylinder("Bottle clear shell", (0, 0, .17), .115, .34, "b6e4e6", bottle)
    sphere("Bottle shoulder", (0,0,.33), (.115,.115,.08), "b6e4e6", bottle)
    cylinder("Bottle mouth", (0,0,.403), .049, .075, "b6e4e6", bottle)
    cap = cylinder("Bottle cap", (0,0,.445), .056, .041, "trim", bottle)
    water = cylinder("Visible water", (0,-.006,.17), .116, .33, "water", bottle)
    box("Water label", (0,-.116,.165), (.19,.018,.080), "white", bottle, .015)
    cup = group("Tiny paper cup", (0,0,0))
    cup.parent = at
    cylinder("Cup paper", (0,0,.054), .073, .108, "red", cup)
    cylinder("Cup rim", (0,0,.108), .077, .019, "white", cup)
    cylinder("Cup opening", (0,0,.118), .063, .004, "dark", cup)
    coin = cylinder("Coin", (0,0,0), .062, .021, "trim", at)
    card = box("Card", (0,0,0), (.137,.025,.089), "red", at)
    paper = box("Receipt", (0,0,0), (.15,.025,.19), "white", at)
    drop = sphere("Water ration", (0,0,0), (.045,.045,.080), "water", at)
    return (at, straw, bottle, cap, water, cup, coin, card, paper, drop, led)


inside = group("Tennis drinks kiosk", (0, 0, 0))
outside = group("Municipal tennis court", (27, 0, 0))
models = {}
for current_zone, builder in ((inside, kiosk), (outside, court)):
    builder()
    base = group("Rolling vending machine", (0,0,0))
    base.parent = current_zone
    models[current_zone.name] = vending_machine(base)

camera_data = bpy.data.cameras.new("Shot camera")
camera = bpy.data.objects.new("Shot camera", camera_data)
scene.collection.objects.link(camera)
scene.camera = camera
camera_data.lens = 35
camera_data.clip_end = 240
apply(scene)
scene.display.shading.background_type = "WORLD"
scene.world.color = (.37, .60, .72)
scene.render.resolution_x = 1080
scene.render.resolution_y = 1920
scene.render.resolution_percentage = 40
scene.render.fps = 30
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 85

# (camera position, look target, lens). Each shot has its own new composition.
CAMERAS = [
    ((.0,-5.7,2.38),(.10,.18,1.54),36),
    ((-1.10,-3.02,1.52),(-.49,.22,1.18),36),
    ((-.42,-1.25,1.72),(-.13,-.14,1.46),46),
    ((.72,-1.40,1.40),(.36,-.37,1.11),48),
    ((-1.37,-3.05,1.45),(-.32,.04,.95),33),
    ((.0,-1.46,.65),(-.03,-.57,.58),58),
    ((-1.34,-3.02,1.83),(-.24,.0,1.24),38),
    ((.85,-1.42,1.52),(.36,-.35,1.06),52),
    ((-1.04,-4.83,1.61),(-.40,.17,1.53),33),
    ((-1.53,-3.05,1.33),(-.29,.0,.93),40),
    ((1.43,-3.33,1.62),(-.33,.0,1.03),33),
    ((-1.56,-5.35,2.03),(-.15,.42,1.10),36),
    ((1.17,-5.46,2.31),(-.37,.26,1.44),39),
    ((.53,-1.55,1.28),(.11,-.59,.77),52),
    ((.10,-5.38,2.00),(-.25,.04,1.33),38),
]


def show(obj, value):
    for part in (obj, *obj.children_recursive):
        part.hide_render = not value


def stage(index, t, speech=None):
    shot = plan["shots"][index]
    out = index in {0, 11, 12, 13, 14}
    zone = outside if out else inside
    show(inside, not out)
    show(outside, out)
    at, straw, bottle, cap, water, cup, coin, card, paper, drop, led = models[zone.name]
    at.location = (0, .52, .03 if out else 0)
    at.rotation_euler.z = 0
    q = min(1, max(0, (t - .13) / 1.42))
    ease = q * q * (3 - 2 * q)
    if index == 11:
        at.location.x = -.52 + .52 * ease
        at.rotation_euler.z = -.16 * (1 - ease)

    show(root, shot["actor"])
    if shot["actor"]:
        root.location = (zone.location.x - .91 - .13 * math.sin(ease * math.pi), .08 - .29 * ease, .14 if out else .113)
        root.rotation_euler.z = .27 - .16 * ease
        for obj in [hips, chest, head, *brows, *arms[0], *arms[1]]:
            obj.rotation_euler = rest[obj.name]
        head.rotation_euler.z += .14 * math.sin(t * 3 + index)
        head.rotation_euler.x += (-.24 if index in (0, 8, 12) else .08) * ease
        jaw.value = .10 + .48 * abs(math.sin((t + .02) * 9)) if speech is None else speech
        blink = max(0, 1 - abs(t - (.52 + .16 * (index % 4))) / .075)
        for eye, scale in zip(eyes, eye_scale):
            eye.scale.z = scale * (1 - .91 * blink)
        for pupil in pupils:
            pupil.hide_render = blink > .50
        brows[0].rotation_euler.y += .20 * ease
        arms[1][0].rotation_euler.x -= .74 + .28 * ease
        arms[1][0].rotation_euler.y += .42 * math.sin(t * 3)
        arms[1][1].rotation_euler.x -= .45 + .22 * ease

    show(straw, index in {0,8,11,12,13,14})
    straw.location = (.12, -.46, (.12 + 1.22 * ease) if index == 8 else 1.15)
    straw.rotation_euler = (0,0,0)
    if index in {0,12,13,14}:
        straw.location = (.10, -.59, 1.49 - .45 * ease if index == 0 else 1.02 + .54 * (1 - ease) if index == 12 else .99)
    if index == 14:
        straw.location.y -= .09 * (1 - ease)
        straw.location.z += .46 * ease
    if index in {0,12,13,14}:
        straw.rotation_euler.x = .27 * (1 - ease) if index in {0,12} else .04
    bottle.location = (-.11, -.41, 1.22)
    if index >= 9 or index == 0:
        bottle.location = (.10, -.64, .50)
        bottle.location.y += (-.30 * ease if index == 9 else -.30 + .30 * ease if index == 10 else 0)
    show(cap, index not in (0,12,13,14))
    amount = max(.035, 1 - max(0, t - 1) * 1.7) if index == 13 else .035 if index == 14 else 1
    water.scale.z = amount
    water.location.z = amount * .17
    show(cup, index in {0,4,5,11,12,14})
    cup.location = (-.15, -.56 - (.30 * ease if index == 4 else 0), .47)
    if index in {0,11,12}:
        cup.location = (-.25, -.53, .49)
    elif index == 14:
        cup.location = (.10, -.59, .49)
        bottle.location.x = -.175
    show(coin, index in {3,5,7})
    coin.location = (.24, -.457, 1.43 - .84 * ease) if index == 3 else (.07, -.58, .48)
    coin.rotation_euler.y = math.tau * ease
    show(card, index == 6)
    card.location = (.37 - .37 * (1 - ease), -.74 + .30 * ease, 1.51)
    show(paper,index == 7)
    paper.location = (.36, -.423 - .12 * ease, 1.10 - .11 * ease)
    led.data.materials[0] = color("lime" if index == 6 and q > .4 else "trim")
    show(drop, index == 14 and .2 <= t < 1.40)
    drop.location = (.10, -.59, 1.07 - .44 * ease)
    position, target, lens = CAMERAS[index]
    p, look = Vector(position), Vector(target)
    cam = shot["cam"]
    if cam in ("track", "orbit"):
        p.x += .49 * (ease - .5)
        look.x += .15 * (ease - .5)
    elif cam == "whip":
        look.x += .16 * (1 - min(1, t / .25)) ** 2
    elif cam == "crane":
        p.z += .55 * ease
        look.z += .19 * ease
    elif cam == "crash":
        lens *= 1 + .21 * min(1, t / .24)
    elif cam == "push":
        lens *= 1 + .10 * ease
    p.x += .095 * t
    look.z += .035 * math.sin(t * 2.4)
    if shot["actor"] and soles:
        bpy.context.view_layer.update()
        foot = min((obj.matrix_world @ Vector(vertex)).z for obj in soles for vertex in obj.bound_box)
        root.location.z += (.06 if out else .003) - foot
    camera.location = p + zone.location
    camera.rotation_euler = (look - p).to_track_quat("-Z", "Y").to_euler()
    if cam == "dutch":
        camera.rotation_euler.rotate_axis("Z", .18 * math.sin(math.pi * ease))
    camera_data.lens = lens
    bpy.context.view_layer.update()
    if shot["actor"]:
        ys = [world_to_camera_view(scene, camera, obj.matrix_world @ Vector(vertex)).y
              for obj in actor_meshes if not obj.hide_render
              for vertex in obj.bound_box]
        height = max(ys) - min(ys)
        if height > .35:
            camera_data.lens *= .35 / height


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:]
    out = Path(args[0]).resolve()
    out.mkdir(parents=True, exist_ok=True)
    if len(args) > 1 and args[1] == "full":
        schedule = json.loads(Path(args[2]).read_text())
        edges = schedule["cuts"]
        opening = int(args[3])
        closing = min(int(args[4]), len(edges) - 1)
        scene.render.resolution_percentage = 75
        for index in range(opening, closing):
            begin, end = edges[index:index+2]
            for f in range(begin, end, 2):
                stage(index, 2 * (f - begin) / (end - begin), schedule["mouth"][f])
                extra=schedule["extra_cuts"].get(str(index))
                if extra is not None and f >= extra:
                    camera.location.x += .55
                    camera.location.z += .19
                    aim = Vector((-.11,.10,1.46) if index==2 else (.36,.13,1.06))
                    camera.rotation_euler = (aim-camera.location).to_track_quat("-Z","Y").to_euler()
                    camera_data.lens *= 1.22
                    bpy.context.view_layer.update()
                scene.render.filepath = str(out / f"frame-{f:04}.jpg")
                bpy.ops.render.render(write_still=True)
        sys.exit(0)
    indices = [int(i) - 1 for i in args[1:]] or range(len(plan["shots"]))
    for index in indices:
        for frame in TIMES:
            stage(index, frame / 30)
            scene.render.filepath = str(out / f"p{index+1:02}-{frame:02}.jpg")
            bpy.ops.render.render(write_still=True)
