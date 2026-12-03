"""Original ORYNAX municipal underpass, rendered by the native raster."""
import argparse
import json
import math
from pathlib import Path
import subprocess
import sys
from types import SimpleNamespace

import bpy
from mathutils import Vector

HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE),str(HERE.parents[1]/"video_engine/render3d/blender")]
from cobertura import COVERAGE
from geometry import aim, attach, block, ellipsoid, empty, light, loft, material, mesh, tube
from second_passenger import glyphs


def ease(value):
    t=min(1.,max(0.,value))
    return t*t*(3-2*t)


def part(method,name,*args,parent=None,**kwargs):
    obj=method(name,*args,**kwargs)
    return attach(obj,parent) if parent else obj


def box(name,at,size,mat,parent=None,edge=.007):
    return part(block,name,at,size,mat,bevel=edge,parent=parent)


def pipe(name,coords,radius,mat,parent=None):
    return part(tube,name,coords,radius,mat,parent=parent)


def ball(name,at,size,mat,parent=None):
    return part(ellipsoid,name,at,size,mat,parent=parent)


def label(text,at,size,mat,parent=None,flat=False):
    obj=glyphs(text,text,at,mat,size,parent)
    if flat:
        obj.rotation_euler.x=0.
    return obj


class Underpass:
    raster_interior=True
    raster_hall_mask=0.
    raster_exposure=1.03
    found_footage=True
    spacing=.290
    rise=.157
    top=11*rise

    def __init__(self):
        bpy.ops.object.select_all(action="SELECT")
        bpy.ops.object.delete()
        camera=bpy.data.cameras.new("Underpass eyeline")
        camera.sensor_fit="VERTICAL"
        self.camera=bpy.data.objects.new("Pedestrian POV",camera)
        bpy.context.collection.objects.link(self.camera)
        bpy.context.scene.camera=self.camera
        self.air=SimpleNamespace(default_value=.16)
        self.assets={}
        self.materials()
        self.masonry()
        self.street()
        self.props()
        self.lights()

    def materials(self):
        def mat(name,color,rough=.72,metal=0.,surface="concrete",e=0.):
            return material(name,color,roughness=rough,metallic=metal,texture=(5,136,.006),finish=surface,emission=e)
        self.stone=mat("Sand and aggregate on worn steps",(.287,.299,.275),.57)
        self.wet=mat("Wet concrete and black joints",(.105,.142,.133),.32,surface="terrazzo")
        self.grout=mat("Dark mortar",(.086,.119,.110))
        self.tiles=[mat("Slight variations in old glazed ceramic",(.36+i*.018,.413+i*.018,.386+i*.017),.51) for i in range(4)]
        self.moss=mat("Clotted green mortar",(.123,.193,.149),.84)
        self.steel=mat("Rain on steel rails",(.190,.248,.251),.36,.62,"metal")
        self.black=mat("Black rubber and soaked wool",(.030,.039,.037),.56)
        self.oxide=mat("Oxidized red arrow",(.46,.129,.094),.53)
        self.paper=mat("Enamel street signs",(.55,.65,.59),.74,surface="uniform",e=.42)
        self.amber=mat("Weather-stained sodium lamp",(.92,.56,.206),.33,surface="lamp",e=1.14)
        self.cyan=mat("Old blue architectural fluorescent",(.30,.72,.68),.35,surface="lamp",e=1.16)
        self.yellow=mat("Wet torn yellow nylon",(.62,.44,.073),.57,surface="fabric")
        self.orange=mat("Scuffed orange safety cone",(.77,.215,.044),.57)
        self.band=mat("Reflective film",(.70,.634,.435),.38,surface="metal",e=.27)
        self.water=mat("Cold light in pooled rain",(.106,.195,.184),.19,.25,"uniform",.17)
        self.rim=mat("Water surface streak",(.23,.35,.30),.27,surface="uniform",e=.19)
        self.umbra=mat("Soft underpass umbra",(.028,.046,.039),.85,surface="uniform")

    def masonry(self):
        box("Approach floor",(0,-1.75,-.10),(5.09,5.55,.20),self.wet)
        box("Tunnel ceiling",(0,-1.65,2.54),(5.16,5.70,.20),self.stone)
        box("Tunnel rear raised threshold",(0,-4.58,.85),(5.10,.28,2.20),self.stone)
        for side in (-1,1):
            box("Outer approach masonry",(side*2.7,-1.75,1.25),(.32,5.61,2.50),self.stone)
            for i in range(16):
                box("Ceramic wall panel",(side*2.523,-4.41+i*.35,.87),(.020,.342,1.28),
                    self.tiles[(i*3+side)%4],edge=.002)
            x=side*1.35
            box("Stair shaft wall",(side*2.56,2.75,1.59),(.23,4.05,3.18),self.grout)
            for j in range(12):
                z=.43+j*.194
                for i in range(6):
                    y=3.12+i*.288
                    box("Glazed stair panel",(side*2.431,y,z),(.032,.276,.185),self.tiles[(j+3*i)%4],edge=.0012)
            for i in range(11):
                y=1.20+i*self.spacing
                z=self.rise*(i+1)
                box("Cast tread",(x,y,z/2),(2.15,self.spacing+.014,z),self.stone,edge=.005)
                box("Dark anti-slip strip",(x,y-.108,z+.005),(2.06,.044,.008),self.wet,edge=.001)
            box("Granite landing",(x,5.20,self.top-.081),(2.17,2.31,.16),self.wet)
            box("Stair drain riser",(x,4.90,self.top-.025),(2.09,.24,.051),self.grout)
            for i in range(12):
                box("Drain grille bar",(x-.67+.124*i,4.90,self.top+.004),(.015,.228,.012),self.steel,edge=.001)
            box("Center ramp wall",(side*.17,2.60,.91),(.32,3.74,1.82),self.stone)
            box("Center landing divider",(side*.11,4.36,2.16),(.23,1.78,1.10),self.stone)
            pipe("Stair handrail",[(x-side*.87,1.04,.93),(x-side*.87,4.21,2.61),
                                    (x-side*.87,5.32,2.61)],.034,self.steel)
            for i in range(6):
                y=1.21+i*.63
                z=min(self.top,.15+(y-1.20)*self.rise/self.spacing)
                pipe("Handrail post",[(x-side*.87,y,z),(x-side*.87,y,z+.90)],.020,self.steel)
            cell=side*2.407
            for i in range(3):
                y=3.79+.196*i
                z=2.53
                arrow=[(cell,y-.065,z-.083),(cell,y+.074,z),(cell,y-.065,z+.083),
                       (cell,y-.065,z+.037),(cell,y+.006,z),(cell,y-.065,z-.037)]
                if i==1:
                    arrow[1]=(cell,y+.032,z+.019)
                    arrow.insert(2,(cell,y+.034,z-.015))
                mesh("Ceramic chevron with a missing tip" if i==1 else "Ceramic chevron",
                     arrow,[(0,1,2,3,4,5,6)] if i==1 else [(0,1,2,3,4,5)],self.oxide)
        for i in range(20):
            for x in (-1.35,1.35):
                box("Runoff channel",(x,-4.42+i*.279,.008),(.054,.275,.015),self.grout,edge=0)
        box("Junction soffit",(0,.96,2.48),(5.13,.40,.22),self.stone)
        for x,text in ((-1.35,"EAST"),(1.35,"WEST")):
            box("Exit sign frame",(x,.716,2.29),(1.36,.13,.30),self.steel)
            label(text,(x,.641,2.29),.189,self.paper)
        box("Municipal notice backing",(-.73,-.84,1.81),(.77,.067,.40),self.steel)
        label("NORTH ROAD",(-.73,-.879,1.916),.065,self.paper)
        label("AT 11 PM",(-.73,-.879,1.812),.066,self.paper)
        label("USE WEST",(-.73,-.879,1.707),.075,self.amber)
        self.fixtures=empty("Moving fixtures")
        self.steps=[]
        for i in range(5):
            for side in (-1,1):
                y=1.25+i*.61
                z=.50+i*.332
                box("Skirt lamp cast housing",(side*2.404,y,z),(.068,.237,.123),self.steel)
                lamp=box("Recessed step lamp",(side*2.36,y-.004,z),(.025,.192,.075),
                         self.amber if side<0 else self.cyan,self.fixtures,edge=.001)
                self.steps.append((side,i,lamp))
        self.assets.update(stairs=True,notice=True,fork=True,east=True,west=True,tile=True,rail=True,steps_light=True,drain=True)

    def street(self):
        box("Paved street above the underpass",(0,8.77,self.top-.02),(9.85,5.28,.25),self.wet)
        box("Opposite retaining wall",(0,11.50,2.61),(10.02,.22,1.54),self.grout)
        box("Limestone curb",(0,6.42,self.top+.085),(6.9,.25,.19),self.stone)
        for x in (-3.9,.0,3.9):
            box("Cladding across the road",(x,12.11,3.60),(3.73,.63,3.56),self.stone)
            for y in (11.781,):
                for i in range(3):
                    box("Upper windows",(x+i*.67-.67,y,4.42),(.42,.033,.69),self.black)
        for center in (-1.35,1.35):
            for i in range(11):
                x=center+(i-5)*.213
                pipe("Fence upright",[(x,6.11,self.top),(x,6.11,self.top+1.18)],.012,self.steel)
            for z in (self.top+.18,self.top+.66,self.top+1.16):
                pipe("Wet fence cross member",[(center-1.065,6.11,z),(center+1.065,6.11,z)],.017,self.steel)
            box("North Road nameplate",(center+.05,6.095,3.061),(.95,.06,.18),self.steel)
            label("NORTH ROAD",(center+.05,6.057,3.071),.094,self.paper)
            pipe("Streetlight post",[(center+.85,6.78,1.7),(center+.85,6.78,4.30),
                                     (center+.61,6.57,4.58),(center+.43,6.29,4.58)],.037,self.steel)
            box("Streetlight housing",(center+.42,6.29,4.565),(.29,.32,.073),self.steel)
            box("Sodium lamp diffuser",(center+.42,6.29,4.512),(.23,.23,.034),self.amber)
        self.assets.update(road=True,street_light=True,fence=True)

    def props(self):
        self.cone=empty("Can tilt, roll and skid as a single cone")
        box("Rubber cone base",(0,0,.026),(.309,.309,.051),self.black,self.cone,edge=.015)
        for mat,z0,z1,r0,r1 in ((self.orange,.049,.218,.120,.073),
                                (self.band,.218,.306,.073,.049),
                                (self.orange,.306,.499,.049,.012)):
            part(loft,"Traffic cone conical shell",[(z0,r0,r0,0),(z1,r1,r1,0)],mat,parent=self.cone)
        self.boot=empty("POV shoe and continuous cuff")
        ball("Black sole",(0,.04,.031),(.068,.148,.030),self.black,self.boot)
        ball("Wet shoe",(.001,.03,.063),(.067,.139,.043),self.steel,self.boot)
        pipe("Waterproof cotton trouser leg",[(0,-.058,.09),(0,-.16,.32),(0,-.25,.47)],.067,self.black,self.boot)
        self.umbrella=empty("Repeated, torn umbrella")
        points=[(0,-.022,.025)]
        ribs=9
        for i in range(ribs):
            angle=math.tau*i/ribs
            r=.34 if i!=6 else .20
            points.append((r*math.cos(angle),.199 if i!=6 else .134,r*math.sin(angle)))
        mesh("Torn umbrella panels",points,[(0,i+1,(i+1)%ribs+1) for i in range(ribs)],self.yellow).parent=self.umbrella
        for i,(x,y,z) in enumerate(points[1:]):
            pipe("Storm-bent umbrella rib",[points[0],(x*.60,y*.64,z*.63),(x,y,z)],
                 .006,self.steel,self.umbrella)
        pipe("Exposed umbrella handle",[(0,.02,0),(0,.292,0),(.05,.35,-.025),(.110,.35,-.018)],.011,self.black,self.umbrella)
        self.ripples=empty("Moving water glints")
        for i in range(13):
            x=.48*math.sin(i*12.23)
            y=.37*math.cos(i*13.23)
            box("Water meniscus",(x,y,.0),(.068+i*.013,.008,.003),self.rim,self.ripples,edge=.001)
        reflected_nylon=material("Broken-up reflection in rain",(.23,.211,.12),roughness=.71,emission=.08)
        self.reflection=empty("Rippling reflection of the yellow umbrella")
        for i in range(7):
            y=(i-3)*.033
            width=.20-.017*abs(i-3)+.019*math.sin(1.7*i)
            dx=.021*math.sin(2.4*i)
            vertices=[(dx-width,y,.0),(dx-.08,y-.014,.0),(dx+.11,y-.012,.0),
                      (dx+width,y+.004,.0),(dx+.04,y+.015,.0),(dx-.10,y+.012,.0)]
            mesh("Rippling canopy highlight",vertices,[tuple(range(6))],reflected_nylon).parent=self.reflection
        self.pools=[]
        for x in (-1.35,1.35):
            self.pools.append(ball("Shallow rain pool",(x,5.75,self.top+.003),(.48,.44,.007),self.water))
        self.drips=[]
        for i in range(17):
            obj=pipe("Rain in sodium light",[(0,0,0),(.011,.005,-.096)],.0019,self.rim,self.fixtures)
            self.drips.append(obj)
        self.shade=empty("Silhouette cast across tile")
        # A cropped shape seen on two or three tile courses at a time.
        mesh("Elongated soft-edged shadow",[
            (0,-.28,-.85),(0,.21,-.85),(0,.24,-.20),(0,.19,.12),
            (0,.101,.31),(0,.144,.43),(0,.104,.60),(0,.012,.67),
            (0,-.08,.61),(0,-.14,.45),(0,-.11,.34),(0,-.24,.21),
            (0,-.36,-.09),(0,-.37,-.40)], [tuple(range(14))],self.umbra).parent=self.shade
        self.assets.update(cone=True,boot=True,umbrella=True,runoff=True,puddle=True,shadow=True,choice_overlay=True)

    def lights(self):
        amber=light("Sodium exterior","SPOT",(.97,.63,.36),53,(-.93,5.97,4.48),target=(-1.42,4.02,1.36))
        cyan=light("West stair fluorescent","SPOT",(.39,.75,.73),49,(2.25,4.29,3.69),target=(1.03,3.36,.95))
        entry=light("Approach lamp","SPOT",(.71,.81,.74),44,(-.45,-1.81,2.39),target=(0,.46,.71))
        street=light("Wet exterior bounce","POINT",(.36,.47,.65),26,(1.33,6.76,3.90))
        fill=light("Secondary scatter from floor and wall","SPOT",(.69,.77,.71),12,(.0,-2.16,1.77),target=(.0,1.07,.62))
        for lamp in (amber,cyan,entry,fill):
            lamp.data.spot_size=1.58
        self.raster_lights=[amber,cyan,entry,street,fill]

    def pose(self,role,frame,start):
        n=(frame-start)/30
        t=frame/30
        eye,target,lens,delta,_=COVERAGE[role]
        camera_step=role in {"rail","fork","choose_west"}
        travel=.31*ease(n/.52)+.69*ease(n/2.5)
        step=.027*math.sin(13*n)*math.sin(math.pi*n/2.5) if camera_step else .008*math.sin(t*5)
        recoil=ease((n-.72)/.37) if role=="landing" else 0.
        self.camera.location=tuple(a+d*travel+w for a,d,w in zip(
            eye,delta,(.008*math.sin(t*7)+.043*recoil,.005*math.sin(t*7.7),step)))
        pan=.65*ease((n-.18)/1.20) if role=="choose_west" else 0.
        look_back=.7*ease((n-.88)/.83) if role=="rail_choice" else 0.
        aim(self.camera,(target[0]+pan+.01*math.sin(t*4.05),target[1]-2.12*look_back,target[2]+step*.47-.36*look_back))
        self.camera.rotation_euler.rotate_axis("Z",.010*math.sin(t*4.6)+.06*recoil)
        self.camera.data.lens=lens
        self.tape_frame=float(frame)
        self.tape=(.12*recoil,.11 if role=="rail_choice" and 51<=frame-start<=54 else 0.,
                   1. if role=="choice" else 0.,.94)
        self.raster_lamp_output=.94+.055*math.sin(t*3.1)
        self.animate_lights(role,n,t,target)
        self.animate_props(role,n,t)

    def animate_lights(self,role,n,t,target):
        amber,cyan,entry,street,fill=self.raster_lights
        east=role in {"rise_hook","east_tile","puddle","umbrella","push_cone","fall"}
        x=-1.35 if east else 1.35
        amber.location=(x+.48,5.93,4.48)
        aim(amber,(x,4.10,1.37))
        amber.data.energy=51+4*math.sin(t*3.6)
        cyan.data.energy=34+6*math.sin(t*9.3)
        entry.data.energy=57 if role in {"notice","fork","choose_west"} else 43
        if role=="east_tile":
            amber.data.energy*=1-.66*ease((n-1.02)/.29)
        if role=="notice":
            entry.data.energy*=.84+.16*math.cos(t*18)
        if role=="lights_out":
            cyan.data.energy*=1-.72*ease((n-1.04)/.27)
        if role=="rail_choice":
            amber.data.energy*=1-.84*ease((n-1.61)/.21)
        street.data.energy=26+32*math.exp(-((n-1.04)/.42)**2) if role=="road" else 24.
        fill.location=self.camera.location+Vector((-.20,-.08,.21))
        aim(fill,target)
        fill.data.energy=13 if role in {"east_tile","west_tile","notice","push_cone"} else 8
        for side,i,lamp in self.steps:
            lamp.hide_render=side>0 and role=="lights_out" and n>.30+i*.31
            if role in {"rise_repeat","landing","shadow"} and side>0:
                lamp.hide_render=i<4

    def animate_props(self,role,n,t):
        east=role in {"rise_hook","east_tile","puddle","umbrella","push_cone","fall"}
        x=-1.35 if east else 1.35
        self.umbrella.location=(x+.04,5.97,2.49+.017*math.sin(t*6))
        self.umbrella.rotation_euler=(.13+.095*math.sin(n*6.2),-.38+.14*math.sin(n*7.3),-.37+.09*math.sin(n*5.7))
        self.ripples.location=(x,5.74,self.top+.018)
        self.ripples.scale=(.92+.135*math.sin(t*4.5),.86+.08*math.sin(t*5.5),1.)
        self.ripples.rotation_euler.z=.12*math.sin(t*2.8)
        self.reflection.location=(x,5.76,self.top+.013) if role=="puddle" else (500,0,0)
        self.reflection.scale.x=1+.14*math.sin(5.1*t)
        self.reflection.rotation_euler.z=.16+.10*math.sin(3.2*t)
        if role=="drain":
            self.ripples.location.y=4.72+.39*ease(n/2.3)
        elif role=="fork":
            self.ripples.location=((.74*ease(n/2.1)-.5),-.11,.016)
            self.ripples.scale=(1.17,.25,1.)
        for i,drop in enumerate(self.drips):
            drop.location=(x+.51*math.sin(i*13.17),4.88+1.28*(i*.618%1),self.top+.35+(i*.146-t*1.75)%1.65)
            drop.hide_render=role not in {"puddle","umbrella","umbrella_repeat","road","rail_choice","landing","rise_hook","rise_repeat"}
        self.shade.location=(2.409,3.67+.78*ease((n-.30)/1.55),2.52) if role=="shadow" else (500,0,0)
        self.shade.rotation_euler.x=-.25+.17*ease(n/2.5)
        self.boot.location=(500,0,0)
        self.cone.location=(500,0,0)
        if role in {"rise_hook","rise_repeat","fall"}:
            rising=role!="fall"
            phase=min(1.,(.07+n)/2.34)
            y=(2.78+1.49*phase) if rising else (4.38-2.28*phase)
            progress=max(0.,min(11.,(y-1.048)/self.spacing+1))
            step=math.floor(progress)
            stair_height=(step+ease(progress-step))*self.rise
            # Roll around the cone's length. The lowest point of its base or
            # shell defines contact, so the cone follows the grade of the stair.
            spin=n*math.tau*1.15
            self.cone.rotation_euler=(1.25 if rising else -1.25,.13*math.sin(n*6),.21*math.sin(n*5))
            self.cone.rotation_euler.rotate_axis("Z",spin)
            orientation=self.cone.rotation_euler.to_matrix()
            bottom=min((orientation@Vector((a,b,0))).z for a in (-.1545,.1545) for b in (-.1545,.1545))
            tip=(orientation@Vector((0.,0.,.499))).z-.012
            bottom=min(bottom,tip)
            bump=.049*abs(math.sin(n*math.pi*1.50))**2
            self.cone.location=(x+.062*math.sin(n*4.),y,stair_height-bottom+bump)

        elif role=="push_cone":
            p=ease((n-.51)/.90)
            slip=ease((n-1.28)/.84)
            self.cone.location=(x-.025,4.42-.35*slip,self.top+.092*slip)
            self.cone.rotation_euler=(.061*math.sin(12*n)-1.21*slip,.09*slip,.14)
            self.boot.location=(x+.04,4.66-.115*p+.12*slip,self.top+.012)
            self.boot.rotation_euler=(.16-.24*p,0,math.pi)
        elif role=="landing":
            p=ease(n/1.53)
            self.cone.location=(x-.15+.32*p,4.47+.41*p,self.top+.104*(1-p)+.064)
            self.cone.rotation_euler=(1.21-.1*p,2.88+3.74*p,.25+.91*p)

def grade(raster):
    original=raster.source
    def source(name):
        s=original(name)
        if name=="found_footage.frag":
            return (s.replace("1.-.73*smoothstep(.04,.48,radius)","1.-.38*smoothstep(.06,.50,radius)")
                     .replace("rgb,.44","rgb,.72").replace("float intensity=.050+.027","float intensity=.024+.013"))
        if name=="raster.frag":
            return s.replace("float aggregate=noise3(world*mix(63.,106.,worn_tread));","float aggregate=mix(broad,fine,.34);").replace(
                   "float runoff = noise3(world*vec3(7.5,7.5,1.1)+broad*.58);","float runoff=broad;")
        return s
    raster.source=source


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("output",type=Path)
    parser.add_argument("--width",type=int,default=540)
    parser.add_argument("--gl",type=Path)
    parser.add_argument("--audio",type=Path)
    parser.add_argument("--stills",action="store_true")
    parser.add_argument("--frame",type=int,action="append")
    parser.add_argument("--range",nargs=2,type=int,metavar=("FIRST","STOP"))
    args=parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    if args.gl:
        sys.path.insert(0,str(args.gl))
    if args.frame and not args.stills:
        parser.error("--frame only selects stills")
    if not (args.stills or args.range or (args.audio and args.audio.is_file())):
        parser.error("Render needs the validated audio")
    import raster
    grade(raster)
    rows=json.loads((HERE/"episodio.json").read_text())["shots"]
    assert tuple(COVERAGE)==tuple(row["role"] for row in rows)
    stage=Underpass()
    assert {resource for *_,required in COVERAGE.values() for resource in required}<=set(stage.assets)
    width,height=args.width,round(args.width*16/9)
    bpy.context.scene.render.resolution_x=width
    bpy.context.scene.render.resolution_y=height
    stage.pose(rows[0]["role"],0,0)
    engine=raster.Raster(stage,width,height)
    start,stop=args.range or (0,1500)
    encoder=None
    if args.stills:
        args.output.mkdir(parents=True,exist_ok=True)
    else:
        audio=["-i",str(args.audio)] if args.audio and not args.range else []
        audio_map=["-map","1:a:0","-c:a","copy"] if audio else []
        chain=f"vflip,scale=1080:1920:flags=bicubic,ass={HERE/'subtitulos.ass'}"
        if start:
            chain=f"setpts=PTS+{start},{chain},setpts=PTS-STARTPTS"
        encoder=subprocess.Popen(["ffmpeg","-v","error","-n","-f","rawvideo","-pix_fmt","rgba",
             "-s",f"{width}x{height}","-framerate","30","-i","pipe:0",*audio,"-map","0:v:0",*audio_map,
             "-filter_threads","1","-vf",chain,"-c:v","libx264","-preset","ultrafast","-crf","20",
             "-maxrate","3500k","-bufsize","5M","-threads","2","-pix_fmt","yuv420p","-color_primaries","bt709",
             "-color_trc","bt709","-colorspace","bt709","-movflags","+faststart",str(args.output)],stdin=subprocess.PIPE)
    try:
        for i,row in enumerate(rows):
            role,a,b=(row[k] for k in ("role","first","stop"))
            if b<=start or a>=stop:continue
            if args.stills:
                frames=[f for f in (args.frame or [a+31]) if a<=f<b]
            else:
                frames=range(max(a,start),min(b,stop))
            for f in frames:
                stage.pose(role,f,a)
                pixels=engine.render(role)
                if encoder:
                    encoder.stdin.write(pixels)
                else:
                    (args.output/f"{i+1:02}-{f:04}.rgba").write_bytes(pixels)
            if frames:
                print(f"{i+1}/20 {role}",flush=True)
    finally:
        if encoder:
            encoder.stdin.close()
            if encoder.wait():raise RuntimeError("Underpass encoder failed")


if __name__=="__main__":
    main()
