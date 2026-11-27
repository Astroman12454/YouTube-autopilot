"""Small mesh and PBR building blocks for native ORYNAX sets."""
import math
import bpy
from mathutils import Vector


def material(name, color, *, roughness=.75, metallic=0, texture=None, emission=0, finish="uniform"):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat["orynax_finish"]=finish
    mat.diffuse_color = (*color, 1)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    surface = nodes.get("Principled BSDF")
    surface.inputs["Base Color"].default_value = (*color, 1)
    surface.inputs["Roughness"].default_value = roughness
    surface.inputs["Metallic"].default_value = metallic
    surface.inputs["Emission Color"].default_value = (*color, 1)
    surface.inputs["Emission Strength"].default_value = emission
    if texture:
        light_scale, fine_scale, relief = texture
        coords = nodes.new("ShaderNodeTexCoord")
        coarse = nodes.new("ShaderNodeTexNoise")
        coarse.inputs["Scale"].default_value = light_scale
        coarse.inputs["Detail"].default_value = 2
        if finish=="concrete":
            stretch=nodes.new("ShaderNodeVectorMath")
            stretch.operation="MULTIPLY"
            stretch.inputs[1].default_value=(1.6,1.6,.34)
            links.new(coords.outputs["Object"],stretch.inputs[0])
            links.new(stretch.outputs["Vector"],coarse.inputs["Vector"])
        else:
            links.new(coords.outputs["Object"], coarse.inputs["Vector"])
        ramp = nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = .21
        ramp.color_ramp.elements[0].color = (*(n * .47 for n in color), 1)
        ramp.color_ramp.elements[1].position = .88
        ramp.color_ramp.elements[1].color = (*(min(1, n * 1.55) for n in color), 1)
        links.new(coarse.outputs["Fac"], ramp.inputs["Fac"])
        links.new(ramp.outputs["Color"], surface.inputs["Base Color"])
        fine = nodes.new("ShaderNodeTexNoise")
        fine.inputs["Scale"].default_value = fine_scale
        links.new(coords.outputs["Object"], fine.inputs["Vector"])
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Distance"].default_value = relief
        bump.inputs["Strength"].default_value = .32
        links.new(fine.outputs["Fac"], bump.inputs["Height"])
        links.new(bump.outputs["Normal"], surface.inputs["Normal"])
    return mat


def mesh(name, vertices, faces, mat, *, smooth=False, bevel=0):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    if mat:
        data.materials.append(mat)
    if smooth:
        for polygon in data.polygons:
            polygon.use_smooth = True
    if bevel:
        edge = obj.modifiers.new("Rounded manufactured edges", "BEVEL")
        edge.width, edge.segments = bevel, 2
        obj.modifiers.new("Weighted face normals", "WEIGHTED_NORMAL")
    return obj


def block(name, origin, size, mat, bevel=0):
    a, b, c = (v / 2 for v in size)
    verts = [(-a,-b,-c),(a,-b,-c),(a,b,-c),(-a,b,-c),
             (-a,-b,c),(a,-b,c),(a,b,c),(-a,b,c)]
    faces = [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    obj = mesh(name, verts, faces, mat, bevel=bevel)
    obj.location = origin
    return obj


def ellipsoid(name, origin, size, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, location=origin)
    obj = bpy.context.object
    obj.name = name
    obj.scale = size
    obj.data.materials.append(mat)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return obj


def empty(name, location=(0, 0, 0), parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = location
    return obj


def attach(obj, parent):
    obj.parent = parent
    return obj


def loft(name, rings, mat, sides=24, *, subdiv=0):
    """Horizontal rings of (height, width radius, depth radius, center-y)."""
    vertices = []
    for z, rx, ry, center in rings:
        for i in range(sides):
            theta = math.tau*i/sides
            vertices.append((rx*math.cos(theta), center+ry*math.sin(theta), z))
    faces = [tuple(reversed(range(sides)))]
    for level in range(len(rings)-1):
        for i in range(sides):
            a = level*sides+i
            b = level*sides+(i+1)%sides
            faces.append((a,b,b+sides,a+sides))
    faces.append(tuple(range(len(vertices)-sides,len(vertices))))
    obj = mesh(name, vertices, faces, mat, smooth=True)
    if subdiv:
        smooth = obj.modifiers.new("Tailored silhouette", "SUBSURF")
        smooth.levels = smooth.render_levels = subdiv
    return obj


def place_segment(obj, start, end, width=1):
    a, b = Vector(start), Vector(end)
    axis = b-a
    obj.location = a
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = axis.to_track_quat("Z", "Y")
    obj.scale = (width, width, axis.length)
    return obj


def tube(name, points, radius, mat):
    data = bpy.data.curves.new(name, "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = radius
    data.bevel_resolution = 2
    poly = data.splines.new("POLY")
    poly.points.add(len(points)-1)
    for dest, value in zip(poly.points, points):
        dest.co = (*value,1)
    obj = bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    data.materials.append(mat)
    return obj


def light(name, kind, color, power, location, *, target=None, size=.4):
    data = bpy.data.lights.new(name, kind)
    data.color, data.energy = color, power
    if kind == "AREA":
        data.shape, data.size = "DISK", size
    else:
        data.shadow_soft_size = size
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    if target is not None:
        aim(obj, target)
    return obj


def aim(obj, target):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat("-Z", "Y").to_euler()
