"""Offscreen raster delivery for the Blender scene on CPU-only Linux.

The meshes, evaluated transforms, light aims and camera come from Blender.
Two depth passes supply actual shadows for the moving lamp and hall practical.
"""
import math
from pathlib import Path

import bpy
from mathutils import Matrix
import moderngl as gl
import numpy as np


SHADERS = Path(__file__).with_name("shaders")
TRANSFORMS = 256


def source(name):
    code=(SHADERS/name).read_text()
    if '#include "cloth.glsl"' in code:
        code=code.replace('#include "cloth.glsl"', (SHADERS/"cloth.glsl").read_text())
    return code


def perspective(fov, aspect, near, far):
    a=1/math.tan(fov*.5)
    return Matrix(((a/aspect,0,0,0),(0,a,0,0),(0,0,(far+near)/(near-far),(2*far*near)/(near-far)),(0,0,-1,0)))


def packed(mat):
    return np.asarray(mat,dtype="f4").T.tobytes()


def properties(material):
    if not material:
        return (.23,.24,.24,.76,0,0,0)
    surface=material.node_tree.nodes.get("Principled BSDF") if material.use_nodes else None
    if surface is None:
        return (*material.diffuse_color[:3],.76,0,0,0)
    settings=surface.inputs
    finish={"uniform":0,"concrete":2,"metal":3,"fabric":4,"terrazzo":5,"tread":6,"lamp":7,"pressure-fabric":8}.get(material.get("orynax_finish"),0)
    texture_profile=finish or int(settings["Normal"].is_linked)
    return (*material.diffuse_color[:3],settings["Roughness"].default_value,
            settings["Metallic"].default_value,settings["Emission Strength"].default_value,
            texture_profile)


def mesh_data(obj, evaluated, index):
    transformed = evaluated.to_mesh()
    try:
        transformed.calc_loop_triangles()
        loops=np.empty(len(transformed.loop_triangles)*3,dtype="i4")
        transformed.loop_triangles.foreach_get("loops",loops)
        if not loops.size:
            return None
        corner=np.empty(len(transformed.loops)*3,dtype="f4")
        transformed.corner_normals.foreach_get("vector",corner)
        normal=corner.reshape(-1,3)[loops]
        mapping=np.empty(len(transformed.loops),dtype="i4")
        transformed.loops.foreach_get("vertex_index",mapping)
        verts=np.empty(len(transformed.vertices)*3,dtype="f4")
        transformed.vertices.foreach_get("co",verts)
        points=verts.reshape(-1,3)[mapping[loops]]
        if not index:
            transform=np.asarray(evaluated.matrix_world,dtype="f4")
            points=points@transform[:3,:3].T+transform[:3,3]
            normal=normal@np.linalg.inv(transform[:3,:3])
        data=np.empty((len(loops),14),dtype="f4")
        data[:,:3],data[:,3:6]=points,normal
        if obj.get("orynax_deform") and len(transformed.materials)>1:
            slots=np.empty(len(transformed.loop_triangles),dtype="i4")
            transformed.loop_triangles.foreach_get("material_index",slots)
            palette=np.asarray([properties(mat) for mat in transformed.materials],dtype="f4")
            data[:,6:13]=palette[np.repeat(slots,3)]
        else:
            data[:,6:13]=properties(evaluated.active_material)
        data[:,13]=index
        return data
    finally:
        evaluated.to_mesh_clear()


class Raster:
    def __init__(self, stage, width, height):
        self.stage,self.width,self.height=stage,width,height
        self.ctx=ctx=gl.create_standalone_context(require=330,backend="egl")
        print("ORYNAX OpenGL:",ctx.info["GL_RENDERER"],flush=True)
        self.picture=ctx.program(vertex_shader=source("raster.vert"),fragment_shader=source("raster.frag"))
        self.depth=ctx.program(vertex_shader=source("shadow.vert"),fragment_shader=source("shadow.frag"))
        self.dynamic=[]
        self.deforming=[]
        blocks=[]
        offset=0
        deps=bpy.context.evaluated_depsgraph_get()
        for obj in bpy.context.scene.objects:
            if obj.type not in {"MESH","CURVE"} or obj.get("orynax_volume") or obj.get("orynax_raster_exclude"):

                continue
            index=len(self.dynamic)+1 if obj.parent else 0
            data=mesh_data(obj,obj.evaluated_get(deps),index)
            if data is not None:
                blocks.append(data)
                if index:
                    self.dynamic.append(obj)
                    if obj.get("orynax_deform"):
                        self.deforming.append((obj,index,offset,data.nbytes))
                offset+=data.nbytes
        if len(self.dynamic)>=TRANSFORMS:
            raise RuntimeError("Too many animated objects for the software rasterizer")
        self.geometry=ctx.buffer(np.concatenate(blocks).tobytes())
        self.view=ctx.vertex_array(self.picture,[(self.geometry,"3f 3f 3f 4f f","position","normal","base","surface","actor")])
        self.casters=ctx.vertex_array(self.depth,[(self.geometry,"3f 36x f f","position","material_profile","actor")])
        self.mats=np.repeat(np.eye(4,dtype="f4")[None,:,:],TRANSFORMS,axis=0)
        self.matrices=ctx.buffer(reserve=self.mats.nbytes)
        self.matrices.bind_to_uniform_block(0)
        self.picture["Transforms"].binding=0
        self.depth["Transforms"].binding=0
        self.color=ctx.texture((width,height),4)
        self.frame=ctx.framebuffer(self.color,ctx.depth_renderbuffer((width,height)))
        self.tape=None
        if getattr(stage,"found_footage",False):
            self.tape=ctx.program(vertex_shader=source("found_footage.vert"),
                                  fragment_shader=source("found_footage.frag"))
            self.tape_view=ctx.vertex_array(self.tape,[])
            self.tape_buffer=ctx.simple_framebuffer((width,height),components=4)
            self.color.filter=(gl.LINEAR,gl.LINEAR)
            self.color.repeat_x=self.color.repeat_y=False
            self.tape["picture"].value=2
            self.tape["size"].value=(width,height)
        self.shadows=[]
        for size in (768,640):
            texture=ctx.depth_texture((size,size))
            texture.filter=(gl.LINEAR,gl.LINEAR)
            texture.repeat_x=texture.repeat_y=False
            texture.compare_func="<="
            self.shadows.append((ctx.framebuffer(depth_attachment=texture),texture))
        self.picture["torch_shadow"].value=0
        self.picture["hall_shadow"].value=1
        self.lights=getattr(stage, "raster_lights", None)
        if self.lights is None:
            self.lights=[stage.explorer.spot,stage.hall_light]
            self.lights.extend(next(o for o in bpy.context.scene.objects if o.name.startswith(name))
                               for name in ("Cool academic","Rear corridor pool"))
            self.lights.append(stage.arch_light)
        self.picture["hall_mask"].value=getattr(stage,"raster_hall_mask",1.0)
        ctx.enable(gl.DEPTH_TEST)
        print(f"ORYNAX raster geometry: {sum(len(b) for b in blocks)//3} triangles, {len(self.dynamic)} animated objects",flush=True)

    def render(self, role):
        bpy.context.view_layer.update()
        if self.deforming:
            deps=bpy.context.evaluated_depsgraph_get()
            for obj,index,offset,size in self.deforming:
                if obj.hide_render:
                    continue
                data=mesh_data(obj,obj.evaluated_get(deps),index)
                if data is None or data.nbytes!=size:
                    raise ValueError(f"{obj.name}: animated geometry must preserve its topology")
                self.geometry.write(data.tobytes(),offset=offset)
        for index,obj in enumerate(self.dynamic,1):
            if obj.hide_render:
                self.mats[index]=np.eye(4,dtype="f4")
                self.mats[index,3,2]=5000
            else:
                self.mats[index]=np.asarray(obj.matrix_world,dtype="f4").T
        self.matrices.write(self.mats)
        dents=getattr(self.stage,"raster_dents",((0.,0.,0.,0.),)*2)
        cloth=np.asarray(dents,dtype="f4").tobytes()
        self.picture["cloth_dents"].write(cloth)
        self.depth["cloth_dents"].write(cloth)
        ctx=self.ctx
        camera=self.stage.camera
        world=camera.matrix_world
        main=perspective(camera.data.angle_y,self.width/self.height,.028,55)@world.inverted()
        active_light=self.lights[0].data.energy>.01
        campus=getattr(self.stage,"raster_interior",False) or role in {"threshold","equipment","door","hall_comparison","collapse","empty_exit"}
        for index,(buffer,texture) in enumerate(self.shadows):
            fixture=self.lights[index]
            angle=fixture.data.spot_size if index==0 else 2.17
            model=perspective(angle,1,.04,18)@fixture.matrix_world.inverted()
            buffer.use()
            buffer.clear(depth=1)
            if (index==0 and active_light) or (index==1 and campus):
                self.depth["camera"].write(packed(model))
                self.casters.render()
            texture.use(index)
            self.picture["torch_camera" if index==0 else "hall_camera"].write(packed(model))
        brightness=(.085,.032,.026,.031,.056)
        falloff=(.12,.78,.66,.72,.45)
        data=[]
        for index,lamp in enumerate(self.lights):
            m=lamp.matrix_world
            direction=-m.to_3x3().col[2]
            spread=math.cos(lamp.data.spot_size*.5) if index==0 else 0
            data.extend((*m.translation,lamp.data.energy*brightness[index],*direction,spread,*lamp.data.color,falloff[index]))
        self.frame.use()
        self.frame.clear(.028,.035,.047,1,depth=1)
        self.picture["camera"].write(packed(main))
        self.picture["eye"].value=tuple(world.translation)
        self.picture["lights"].write(np.asarray(data,dtype="f4").tobytes())
        self.picture["practical"].value=(getattr(self.stage,"raster_exposure",1.47),.33 if campus else 1.,.38 if campus else .88)
        self.picture["bulb"].value=getattr(self.stage,"raster_lamp_output",1.0)
        self.picture["airborne"].value=float(self.stage.air.default_value)
        self.view.render()
        if self.tape is None:
            return self.frame.read(components=4)
        self.tape_buffer.use()
        self.color.use(2)
        self.tape["tape"].value=self.stage.tape
        self.tape["frame"].value=self.stage.tape_frame
        ctx.disable(gl.DEPTH_TEST)
        self.tape_view.render(mode=gl.TRIANGLES,vertices=3)
        ctx.enable(gl.DEPTH_TEST)
        return self.tape_buffer.read(components=4)
