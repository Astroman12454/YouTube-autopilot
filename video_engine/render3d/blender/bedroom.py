"""A low first-person bedroom set built around practical light and quilt contact."""
import math
from types import SimpleNamespace

import bpy

from bedroom_plan import FOOT_CONTACT, FOOT_RELEASE, PILLOW_CONTACT, PRESSURE_CENTERS
from character import face_shell
from geometry import aim, attach, block, ellipsoid, empty, light, loft, material, mesh, tube


def smooth(x):
    x=max(0.,min(1.,x))
    return x*x*(3.-2.*x)


def engage(u, start, span):
    return smooth((u-start)/span)


def blend(a,b,t):
    return tuple(p+(q-p)*t for p,q in zip(a,b))


class Stage:
    raster_interior=True
    raster_hall_mask=0.
    raster_exposure=1.48

    def __init__(self, view):
        if view!="pov":
            raise ValueError("This episode is staged at pillow height")
        scene=bpy.context.scene
        data=bpy.data.cameras.new("Pillow-height eyeline")
        data.sensor_fit="VERTICAL"
        data.clip_start=.028
        self.camera=bpy.data.objects.new("Pillow-height eyeline",data)
        bpy.context.collection.objects.link(self.camera)
        scene.camera=self.camera
        scene.view_settings.exposure=.29
        self.air=SimpleNamespace(default_value=.0)
        self.architecture()
        self.bedding()
        self.presence()
        self.lighting()

    def architecture(self):
        plaster=material("Tobacco-stained olive plaster",(.171,.190,.151),texture=(3,59,.017),finish="concrete")
        floor=material("Scratched pine boards",(.158,.100,.064),texture=(5,76,.009),roughness=.61)
        gap=material("Tar and dirt in floor joints",(.053,.035,.025),texture=(8,90,.004))
        self.wood=material("Worn dark walnut",(.104,.059,.033),texture=(5,83,.008),roughness=.52)
        self.trim=material("Yellowed enamel door and casing",(.206,.183,.128),texture=(6,83,.004),roughness=.59)
        handle=material("Nickel hardware",(.29,.255,.195),metallic=.64,roughness=.39,finish="metal")
        blue=material("Corridor wallpaper",(.099,.116,.134),texture=(4,54,.008))
        rug=material("Frayed wool runner",(.096,.076,.064),texture=(8,103,.007),finish="fabric")
        block("Bedroom floor",(0,1.78,-.065),(5.2,5.66,.13),floor)
        for i in range(27):
            x=-2.52+i*.191
            block("Long floorboard seam",(x,1.76,.001),(.004,5.58,.004),gap)
            for j in range(4):
                y=-.88+j*1.29+(i%3)*.34
                block("Staggered floorboard edge",(x+.096,y,.001),(.186,.005,.004),gap)
        block("Boot-worn strip of rug",(1.11,1.31,.012),(.71,2.68,.025),rug,.01)
        block("End ceiling",(0,1.73,2.66),(5.18,5.61,.11),plaster)
        block("Wall behind headboard",(0,-.90,1.32),(5.19,.09,2.67),plaster)
        block("Right wall", (2.54,1.73,1.32),(.11,5.61,2.67),plaster)
        for start,end in ((-.91,.38),(2.35,4.53)):
            block("Left window wall",(-2.54,(start+end)/2,1.33),(.11,end-start,2.69),plaster)
        block("Window apron wall",(-2.54,1.366,.47),(.11,1.98,.94),plaster)
        block("Window header",(-2.54,1.366,2.435),(.11,1.98,.46),plaster)
        for x,span in ((-2.20,.64),(.865,3.36)):
            block("Far wall with door recess",(x,4.49,1.31),(span,.147,2.63),plaster)
        block("Transom above door",(-1.36,4.49,2.369),(1.10,.147,.51),plaster)
        for name,loc,size in (
            ("Right", (2.469,1.8,.078),(.035,5.35,.155)),
            ("Left",(-2.472,1.8,.078),(.035,5.35,.155)),
            ("Back", (0,-.837,.078),(4.96,.034,.155)),
            ("Far", (.865,4.398,.078),(3.34,.034,.155)),
        ):
            block(name+" worn skirting",loc,size,self.trim,.006)
        for x in (-1.902,-.825):
            block("Door jamb",(x,4.39,1.049),(.087,.158,2.10),self.trim,.012)
        block("Door upper casing",(-1.363,4.392,2.11),(1.18,.155,.105),self.trim,.010)
        door=empty("Bedroom door fixed ajar",(-1.849,4.505,0.))
        door.rotation_euler.z=1.09
        attach(block("Recessed-panel door leaf",(.435,0,1.029),(.870,.049,1.998),self.wood,.013),door)
        for z in (.56,1.48):
            attach(block("Beveled inset panel",(.424,-.027,z),(.664,.022,.705),self.trim,.022),door)
        attach(block("Latch and backplate",(.782,-.043,1.001),(.124,.025,.157),handle,.009),door)
        attach(ellipsoid("Nickel doorknob",(.781,-.073,1.011),(.040,.043,.038),handle),door)
        for x in (-1.91,-.79):
            block("Corridor reveal wall",(x,5.11,1.25),(.09,1.18,2.58),blue)
        block("Corridor beyond door",(-1.36,5.72,1.27),(1.21,.1,2.61),blue)
        block("Corridor floor",(-1.35,5.13,-.055),(1.2,1.34,.101),floor)
        for z in (.956,1.482,2.02):
            block("Window horizontal sash",(-2.47,1.366,z),(.113,1.99,.053),self.trim,.008)
        for y in (.40,1.37,2.33):
            block("Window vertical sash",(-2.47,y,1.484),(.091,.053,1.08),self.trim,.008)
        block("Window sill",(-2.377,1.37,.915),(.319,2.101,.067),self.wood,.015)
        block("Dark exterior across the street",(-4.3,1.36,1.44),(.07,6.0,3.9),blue)
        curtain=material("Thin linen curtains",(.224,.228,.166),texture=(7,104,.004),finish="fabric")
        for y in (.56,2.19):
            vertices=[]
            faces=[]
            for iz in range(13):
                z=2.138-iz*.104
                for j in range(23):
                    k=j/22
                    vertices.append((-2.372+.047*math.sin(k*math.tau*3+iz*.06),y+(k-.5)*(.55+iz*.003),z+.018*math.sin(k*10)*iz/12))
            for iz in range(12):
                for j in range(22):
                    i=iz*23+j
                    faces.append((i,i+1,i+24,i+23))
            panel=mesh("Pleated linen curtain",vertices,faces,curtain,smooth=True)
            panel.modifiers.new("Cloth thickness","SOLIDIFY").thickness=.004
        tube("Curtain rod",[(-2.35,.14,2.14),(-2.35,2.57,2.14)],.020,handle)
        for x in (-1.154,1.357):
            block("Bedside cabinet body",(x,.05,.286),(.48,.55,.526),self.wood,.024)
            block("Rounded nightstand top",(x,.05,.563),(.55,.605,.054),self.wood,.021)
            for z in (.225,.424):
                block("Nightstand drawer",(x,.326,z),(.44,.024,.19),self.wood,.014)
                block("Small old drawer pull",(x,.349,z),(.119,.031,.015),handle,.008)
        shade=material("Unlit nicotine-colored lampshade",(.219,.179,.092),texture=(5,79,.004),finish="fabric")
        lamp=loft("Unlit bedside lamp shade",[(.838,.124,.126,0),(1.002,.089,.088,0)],shade,24)
        lamp.location=(-1.145,-.01,0)
        block("Lamp base",(-1.146,-.015,.609),(.190,.171,.046),handle,.023)
        tube("Lamp stem",[(-1.146,-.015,.621),(-1.146,-.015,.880)],.018,handle)
        book=material("Faded clothbound book",(.114,.148,.122),texture=(8,100,.005),finish="fabric")
        block("Closed book on nightstand",(1.35,.058,.602),(.225,.154,.029),book,.008)
        for x,z,w,h in ((.77,1.85,.46,.54),(1.43,1.69,.312,.35)):
            block("Wooden picture frame",(x,4.39,z),(w,.041,h),self.wood,.012)
            block("Picture matte",(x,4.365,z),(w-.047,.009,h-.05),self.trim,.004)
            block("Dark landscape print",(x,4.358,z),(w-.103,.006,h-.118),blue,.003)

    def bedding(self):
        mattress=material("Used mattress edge with stitched ticking",(.242,.240,.201),texture=(5,126,.006),finish="pressure-fabric")
        cover=material("Dusty blue quilt under pressure",(.228,.292,.323),texture=(4,112,.007),finish="pressure-fabric")
        pillow_mat=material("Aged linen pillowcases",(.318,.296,.231),texture=(6,112,.004),finish="fabric")
        block("Walnut bed base",(0,1.01,.284),(1.77,2.27,.293),self.wood,.038)
        spring=material("Box spring shadow below quilt",(.133,.143,.123),texture=(6,107,.005),finish="fabric")
        block("Box spring beneath deformable top", (0,1.015,.421),(1.65,2.105,.094),spring,.031)
        for x in (-.81,.81):
            block("High footboard post",(x,2.122,.457),(.076,.09,.902),self.wood,.023)
            block("Headboard post",(x,-.138,.59),(.083,.11,1.18),self.wood,.023)
        block("Footboard solid bottom rail",(0,2.128,.365),(1.606,.078,.43),self.wood,.016)
        block("Footboard polished top rail",(0,2.128,.698),(1.643,.099,.082),self.wood,.019)
        for x in range(-6,7):
            block("Footboard spindle",(x*.113,2.127,.622),(.032,.049,.186),self.wood,.009)
        block("Headboard upper rail",(0,-.15,1.117),(1.68,.091,.153),self.wood,.019)
        block("Headboard recessed panel",(0,-.147,.798),(1.53,.058,.506),self.wood,.015)
        self.pillow=empty("Near second pillow contact",(.417,.20,.637))
        attach(ellipsoid("Unoccupied pillow",(0,0,.025),(.355,.212,.095),pillow_mat),self.pillow)
        attach(tube("Piped pillowcase seam",[(-.319,-.049,.007),(-.23,.122,.04),(0,.18,.034),
                    (.23,.117,.035),(.326,-.06,.01)],.0045,pillow_mat),self.pillow)
        occupied=ellipsoid("Pillow beneath viewpoint",(-.416,.18,.65),(.359,.216,.105),pillow_mat)
        occupied.rotation_euler.z=-.10
        quilt=self.quilt_surface(cover)
        ticking=self.ticking_surface(mattress)
        self.keys=[]
        for upholstered in (quilt,ticking):
            upholstered.shape_key_add(name="Unloaded",from_mix=False)
            for (cx,cy),label in zip(PRESSURE_CENTERS,("Foot contact","Pillow contact")):
                key=upholstered.shape_key_add(name=label,from_mix=False)
                for vertex in key.data:
                    x,y,z=vertex.co
                    vertex.co.z=z-math.exp(-13.*(x-cx)**2-9.*(y-cy)**2)
                self.keys.append(key)

    @staticmethod
    def ticking_surface(mat):
        width,depth=43,52
        vertices=[]
        faces=[]
        for j in range(depth):
            y=-.022+2.097*j/(depth-1)
            for i in range(width):
                x=.823*(2.*i/(width-1)-1.)
                edge=max(0.,(abs(x)-.737)/.086)
                ends=max(0.,(.065-y)/.087,(y-2.0)/.075)
                vertices.append((x,y,.601-.134*max(edge,ends)**2))
        for j in range(depth-1):
            for i in range(width-1):
                k=j*width+i
                faces.append((k,k+1,k+width+1,k+width))
        return mesh("Mattress top and curved sides",vertices,faces,mat,smooth=True)

    @staticmethod
    def quilt_surface(mat):
        vertices=[]
        faces=[]
        width,depth=55,59
        for j in range(depth):
            y=.31+1.77*j/(depth-1)
            for i in range(width):
                x=.88*(2.*i/(width-1)-1.)
                edge=max(0.,(abs(x)-.74)/.14)**1.36
                hem=max(0.,(y-1.99)/.09)**1.16
                bunched=.021*math.sin(15*x+2.6*y)+.012*math.sin(28*x-7*y)
                quilt=.009*(1-math.exp(-5.5*abs(math.sin(13*x)))-.55*math.exp(-6*abs(math.sin(14*y))))
                legs=.089*math.exp(-((x+.32)/.27)**2-((y-1.43)/.55)**2)
                vertices.append((x,y,.661+bunched+quilt+legs-.24*max(edge,hem*.55)))
        for j in range(depth-1):
            for i in range(width-1):
                k=j*width+i
                faces.append((k,k+1,k+width+1,k+width))
        return mesh("Single continuous hanging quilt",vertices,faces,mat,smooth=True)

    def presence(self):
        skin=material("Unhealthy weathered skin",(.124,.115,.094),texture=(5,95,.002),roughness=.73)
        hair=material("Damp, close dark hair",(.046,.050,.045),texture=(6,107,.004),roughness=.66)
        dark=material("Dense dark fibers",(.049,.052,.046),texture=(7,97,.004),finish="fabric")
        self.shape=empty("Presence behind the footboard",(.30,2.34,.74))
        head=attach(face_shell("Low asymmetrical head",skin,entity=True),self.shape)
        head.scale=(.87,1.04,1.02)
        for vertex in head.data.vertices:
            x,y,z=vertex.co
            vertex.co.x+=.025*((z+.012)/.15)**2
            vertex.co.y-=.010*math.exp(-((x+.046)/.030)**2-((z+.006)/.031)**2)
        head.modifiers[0].levels=head.modifiers[0].render_levels=0
        crown=attach(ellipsoid("Soft silhouette of hair",(0,.026,.082),(.088,.078,.063),hair),self.shape)
        crown.rotation_euler.y=-.12
        attach(loft("Dark neck and shoulder just below the rail",
            [(-.39,.184,.093,0),(-.24,.146,.085,.005),(-.172,.081,.062,.008),(-.113,.059,.051,.009)],dark,20),self.shape)
        for x in (-.041,.042):
            attach(ellipsoid("Unlit eyes set into socket",(x,-.077,.022),(.012,.009,.004),dark),self.shape)

    def lighting(self):
        self.headlights=light("Car headlights crossing the left window","SPOT",(1.,.81,.51),0.,(-2.38,.76,1.61),
                              target=(.44,3.12,.87),size=.085)
        self.headlights.data.spot_size=.59
        self.headlights.data.spot_blend=.54
        moon=light("Cool night spill","AREA",(.58,.72,1.),15.,(-2.31,1.34,1.76),target=(.42,2.17,.38),size=1.03)
        door=light("Cool strip at corridor floor","AREA",(.58,.71,.85),14.,(-1.48,4.45,.66),target=(-.56,2.32,.17),size=.64)
        bed=light("Faint reflection above bed","AREA",(.69,.73,.81),11.,(-.58,1.08,2.44),target=(.16,1.20,.52),size=1.31)
        rim=light("Street spill past curtains","AREA",(.55,.68,.82),6.,(1.32,2.57,1.87),target=(0,1.29,.55),size=.77)
        self.raster_lights=(self.headlights,moon,door,bed,rim)

    def frame(self,role,u,frame):
        t=frame/30
        foot=(engage(u,FOOT_CONTACT,.29) if role=="wake" else
              1. if role in ("look_feet","seam") else
              1.-engage(u,FOOT_RELEASE,.35) if role=="release" else 0.)
        pillow=(engage(u,PILLOW_CONTACT,.31) if role=="pillow_weight" else float(role=="listen"))
        amount=(foot*.176,pillow*.169)
        self.raster_dents=tuple((x,y,a,0.) for (x,y),a in zip(PRESSURE_CENTERS,amount))
        for key,a in zip(self.keys,amount*2):
            key.value=a
        self.pillow.location.z=.637-.089*pillow
        self.pillow.rotation_euler.y=-.13*pillow
        sweep=.49*u if role=="first_light" else .49+.51*u if role=="passing_head" else 0.
        practical=math.sin(math.pi*sweep)**2
        self.headlights.location=(-2.448,.62+1.62*sweep,1.24+.23*sweep)
        aim(self.headlights,(blend((-.18,4.42,1.67),(1.87,2.33,.91),sweep)))
        self.headlights.data.energy=107.*practical
        reveal=engage(sweep,.42,.21)*(1.-engage(sweep,.80,.19))
        self.shape.location=(.27+.14*sweep,2.385,.45+.315*reveal+.006*math.sin(t*2.1))
        self.shape.rotation_euler=(.09,.12,-.27+.24*sweep)
        eye=(-.296,.18,1.10)
        focal=(.19,2.32,.87)
        lens=24
        if role=="wake":
            focal=blend((.40,2.25,1.16),(.35,1.85,.77),smooth(u))
            lens=23
        elif role=="look_feet":
            focal=(.30,1.87,.723)
            lens=25
        elif role in ("seam","release"):
            eye=(-.232,.41,1.08)
            focal=(.375,1.78,.720)
            lens=31
        elif role=="first_light":
            focal=blend((.52,4.24,1.45),(.37,2.43,.87),smooth(u))
            lens=25
        elif role=="passing_head":
            eye=blend((-.296,.18,1.10),(-.28,.28,1.12),smooth(u))
            focal=(.36,2.35,.815)
            lens=30
        elif role=="dark_door":
            focal=blend((.30,2.34,.86),(-1.21,4.48,1.06),engage(u,.18,.57))
            lens=25
        elif role=="pillow_weight":
            eye=( -.30+.052*pillow,.18,1.105-.043*pillow)
            focal=blend((-.64,2.49,.94),(.49,.54,.72),engage(u,.10,.70)*.94)
            lens=23
        elif role=="listen":
            eye=(-.248,.18,1.062)
            focal=(.21-.035*smooth(u),2.22,.826)
            lens=30
        self.camera.location=(eye[0]+.0026*math.sin(t*2.45),eye[1],eye[2]+.0046*math.sin(t*2.17))
        self.camera.data.lens=lens
        aim(self.camera,focal)
        self.camera.rotation_euler.rotate_axis("Z",.052*pillow+.005*math.sin(t*2.19))
