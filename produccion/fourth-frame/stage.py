"""Original ORYNAX storefront and instant-camera photographs, rendered by the native raster."""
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
from contact_arm import ContactArm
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


class Storefront:
    raster_interior=True
    raster_hall_mask=0.
    raster_exposure=1.09
    found_footage=True

    def __init__(self, *, plates=True):
        bpy.ops.object.select_all(action="SELECT")
        bpy.ops.object.delete()
        camera=bpy.data.cameras.new("Window eyeline")
        camera.sensor_fit="VERTICAL"
        self.camera=bpy.data.objects.new("Sidewalk POV",camera)
        bpy.context.collection.objects.link(self.camera)
        bpy.context.scene.camera=self.camera
        self.air=SimpleNamespace(default_value=.14)
        self.assets={}
        self.materials()
        self.shop()
        self.gear(plates)
        self.lights()

    def materials(self):
        def mat(name,color,rough=.7,metal=0.,finish="concrete",e=0.):
            return material(name,color,roughness=rough,metallic=metal,texture=(5,136,.006),finish=finish,emission=e)
        self.stone=mat("Wet sidewalk microtexture",(.166,.205,.211),.37,finish="terrazzo")
        self.green=mat("Petrol enamel trim",(.067,.162,.169),.54)
        self.oak=mat("Worn walnut veneer",(.34,.211,.125),.61,finish="metal")
        self.wall=mat("Aged dusty blue plaster",(.181,.251,.264))
        self.cream=mat("Fibrous photographic card",(.63,.637,.552),finish="uniform",e=.17)
        self.blank=mat("Undeveloped photosensitive surface",(.036,.054,.051),.6)
        self.backing=mat("Gray emulsion backing",(.235,.253,.251),.69)
        self.ink=mat("Printed black",(.052,.073,.058),finish="uniform")
        self.steel=mat("Window channel brushed steel",(.205,.251,.270),.36,.63,"metal")
        self.plastic=mat("Dark vulcanized rubber",(.037,.053,.057),.52)
        self.dark=mat("Dry black grille",(.020,.036,.046))
        self.glow=mat("Cold green neon and shutter lamp",(.29,.83,.68),.34,finish="lamp",e=1.26)
        self.warm=mat("Incandescent display lighting",(.84,.51,.22),.33,finish="lamp",e=1.29)
        self.red=mat("Worn vermilion suede",(.59,.071,.044),.57,finish="fabric")
        self.skin=mat("Cool skin under shop lighting",(.455,.283,.199),.67)
        self.pale=mat("Faint window skin",(.26,.294,.256),.68)
        self.cuff=mat("Orange ribbed cuff",(.64,.257,.069),.73,finish="fabric")
        self.sleeve=mat("Coal cotton coat",(.070,.110,.137),.74,finish="fabric")
        self.water=mat("Cyan glint in rain",(.23,.36,.38),.36,finish="uniform",e=.20)

    def shop(self):
        box("Shared street and shop floor",(0,.56,-.075),(6.16,8.35,.15),self.stone)
        box("Shop ceiling",(0,2.0,2.86),(5.10,3.55,.18),self.wall)
        box("Shop rear wall",(0,3.78,1.44),(5.3,.19,2.88),self.wall)
        for side in (-1,1):
            box("Side masonry",(side*2.56,1.94,1.40),(.28,3.5,2.81),self.wall)
            box("Facade pillar",(side*1.73,.80,1.46),(.37,.45,2.92),self.green)
            for i in range(5):
                box("Shop facade block course",(side*2.04,.61,.28+.56*i),(.45,.16,.543),self.wall)
        box("Facade header",(0,.83,2.69),(4.10,.42,.46),self.green)
        box("Sill body",(0,.69,.916),(2.99,.53,.17),self.green)
        box("Wet sill edge",(0,.51,1.006),(2.97,.59,.029),self.steel)
        box("Glass clips at base",(0,.806,1.042),(2.97,.046,.048),self.steel)
        box("Glass clips at top",(0,.806,2.524),(3.04,.041,.051),self.steel)
        for x in (-1.463,1.463,1.04):
            box("Multipane narrow window mullion",(x,.806,1.77),(.048,.089,1.49),self.steel)
        for row in range(10):
            box("Facade paving seam",(0,-3.22+row*.397,.004),(5.95,.013,.008),self.dark,edge=0)
        box("Deep window ledge",(0,1.20,.951),(2.93,1.15,.095),self.oak)
        box("Shoe riser",(-.27,1.61,1.073),(1.24,.75,.149),self.oak,edge=.015)
        box("Inset on shoe riser",(-.27,1.252,1.092),(1.17,.019,.084),self.green)
        label("SAMPLE 17",(-.27,1.234,1.094),.045,self.cream)
        for i in range(8):
            box("Vertical timber behind display",(-1.22+i*.34,3.06,1.64),(.073,.181,1.84),self.oak)
        for x in (-.99,.78):
            box("Rear display tier",(x,2.69,1.29),(.56,.44,.10),self.oak)
            box("Shoe display carton",(x,2.70,1.42),(.40,.27,.15),self.green,edge=.011)
        box("Neon sign backer",(0,.582,2.705),(1.84,.050,.27),self.dark)
        self.neon=empty("Minute variations in the shop neon")
        label("AFTER HOURS",(0,.550,2.714),.149,self.glow,self.neon)
        box("Digital clock shell",(.63,1.430,2.187),(.55,.14,.205),self.plastic)
        label("2 AM",(.63,1.346,2.196),.095,self.glow)
        box("Paper note on facade in window return",(.86,.548,1.879),(.51,.020,.286),self.cream)
        label("LEAVE FRAME 3",(.86,.529,1.917),.045,self.ink)
        label("FACE DOWN",(.86,.529,1.836),.058,self.ink)
        box("Window latch body",(.950,.723,1.406),(.157,.088,.174),self.steel)
        pipe("Closed window cam latch",[(.948,.669,1.424),(1.004,.666,1.465),(1.054,.660,1.458)],.016,self.plastic)
        box("Latch strike",(1.053,.728,1.428),(.052,.032,.090),self.steel)
        self.lampshade=empty("Hanging window spotlight")
        self.lampshade.location=(.20,1.68,2.256)
        pipe("Pendant downrod",[(.20,1.68,2.77),(.20,1.68,2.300)],.015,self.steel)
        part(loft,"Aged conical enamel shade",[(.00,.139,.139,0),(.038,.146,.146,0),
                     (.125,.058,.058,0),(.163,.035,.035,0)],self.green,parent=self.lampshade)
        ball("Dark glass when unpowered",(0,0,-.014),(.052,.052,.044),self.steel,self.lampshade)
        self.bulb=ball("Visible incandescent bulb",(0,0,-.017),(.054,.054,.045),self.warm,self.lampshade)
        self.drops=[]
        weather=empty("Rain on street and in front of glazing")
        for i in range(30):
            d=pipe("Fine backlit drop",[(0,0,0),(.008,.003,-.062-(i%3)*.016)],.00125,self.water,weather)
            self.drops.append(d)
        self.shoe=empty("Red suede sample shoe")
        ball("Red suede forefoot",(0,-.079,.070),(.081,.144,.052),self.red,self.shoe)
        ball("Red suede ankle",(0,.070,.105),(.081,.088,.082),self.red,self.shoe)
        ball("Resolved tongue and ankle opening",(0,.040,.150),(.055,.058,.026),self.plastic,self.shoe)
        ball("Flat black stacked sole",(0,-.028,.026),(.086,.181,.024),self.plastic,self.shoe)
        for i in range(3):
            pipe("Stitched laces",[(-.044,-.086+i*.020,.100+i*.013),(.044,-.064+i*.020,.100+i*.013)],
                 .0028,self.cream,self.shoe)
        self.assets.update(window=True,note=True,neon=True,clock=True,label=True,rain=True,shoe=True,
                           plinth=True,lamp=True,light_pool=True,sill=True,latch=True)

    def gear(self, plates):
        self.body=empty("Weathered instant camera")
        self.body.location=(.46,.38,1.096)
        box("Rubberized camera shell",(0,0,.065),(.346,.210,.232),self.plastic,self.body,edge=.018)
        box("Upper brushed faceplate",(0,-.110,.113),(.306,.019,.107),self.steel,self.body)
        ball("Large black lens mount",(-.028,-.132,.107),(.067,.035,.067),self.dark,self.body)
        ball("Optical element",(-.028,-.162,.107),(.047,.014,.047),self.green,self.body)
        self.iris=ball("Aperture movement",(-.028,-.176,.107),(.022,.003,.022),self.dark,self.body)
        box("Flash diffuser",(.105,-.126,.138),(.073,.020,.057),self.cream,self.body)
        box("Paper eject port",(0,-.115,.008),(.269,.021,.013),self.dark,self.body,edge=.001)
        self.shutter=box("Red shutter button",(.129,-.127,.067),(.038,.022,.031),self.red,self.body)
        box("Film count inset",(.091,-.092,.182),(.091,.027,.049),self.dark,self.body)
        self.counter=empty("One exposure remaining",parent=self.body)
        label("1",(.090,-.108,.182),.037,self.glow,self.counter)
        self.counter_light=box("Film feed ready light",(.141,-.109,.182),(.013,.006,.013),self.glow,self.counter)
        self.human=ContactArm("Operator",self.sleeve,self.cuff,self.skin,upper_extension=.34)
        self.copy=ContactArm("Arm in the predicted position",self.sleeve,self.cuff,self.pale,upper_extension=.52)
        self.photos=[]
        prepared=json.loads((HERE/"plates.json").read_text()) if plates else []
        for i in range(3):
            root=empty("Instant photograph "+str(i+1))
            box("Thick instant white border",(0,0,0),(.263,.007,.305),self.cream,root,edge=.003)
            cover=box("Undeveloped emulsion",(0,-.010,.020),(.229,.002,.233),self.blank,root,edge=.001)
            box("Instant film back",(0,.004,0),(.254,.002,.295),self.backing,root,edge=.002)
            label(str(i+1),(.083,-.005,-.121),.039,self.ink,root)
            picture=empty("Same view exposed on instant film",parent=root)
            if plates:
                self.build_plate(picture,prepared[i])
            self.photos.append((root,picture,cover))
        self.assets.update(camera=True,eject=True,counter=True,photographs=True,hand=True,cuff=True,
                           glass_hand=True,choice_overlay=True)

    def build_plate(self, root, data):
        width,height=data["size"]
        # Horizontal runs join adjacent pixels of the same colour into one face.
        for index,color in enumerate(data["palette"]):
            segments=data["runs"].get(str(index),[])
            if not segments:
                continue
            vertices=[]
            for row,a,b in segments:
                x0=(a/width-.5)*.229
                x1=(b/width-.5)*.229
                z0=.020+(.5-(row+1)/height)*.233
                z1=.020+(.5-row/height)*.233
                vertices.extend(((x0,-.006,z0),(x1,-.006,z0),(x1,-.006,z1),(x0,-.006,z1)))
            mat=material("Instant print pigment",tuple(channel/255 for channel in color),
                         roughness=.87,emission=.72,finish="uniform")
            obj=mesh("Merged strips of exposed film",vertices,
                     [tuple(range(i,i+4)) for i in range(0,len(vertices),4)],mat)
            attach(obj,root)

    def lights(self):
        display=light("Incandescent window pool","SPOT",(.96,.64,.34),54,(.20,1.68,2.217),
                      target=(-.26,1.60,1.16))
        rim=light("Neon over glass","SPOT",(.39,.75,.72),33,(.62,.66,2.67),
                  target=(.09,1.13,1.26))
        road=light("Wet sidewalk ambient reflection","POINT",(.36,.53,.69),21,(-.95,-.53,2.02))
        answer=light("Cool rear detail","SPOT",(.33,.56,.63),24,(.32,2.55,2.62),
                     target=(.1,1.28,1.32))
        fill=light("Faint pavement bounce at eye level","SPOT",(.66,.80,.74),11,(.10,-.62,1.76),
                   target=(.21,.66,1.11))
        for lamp in (display,rim,answer,fill):
            lamp.data.spot_size=1.61
        self.raster_lights=[display,rim,road,answer,fill]

    def place_photo(self,i,position,rotation,visible=True,developed=True):
        root,picture,cover=self.photos[i]
        root.location=position if visible else (500,0,0)
        root.rotation_euler=rotation
        picture.location.x=0 if developed else 500.
        cover.hide_render=developed>=1.
        cover.location.z=.020-.1165*developed
        cover.scale.z=max(.001,1-developed)

    def pose(self,role,frame,start):
        n=(frame-start)/30
        t=frame/30
        eye,target,lens,delta,_=COVERAGE[role]
        travel=.36*ease(n/.55)+.64*ease(n/2.5)
        retreat=ease((n-1.42)/.51) if role=="break_pause" else 0
        wobble=(.008*math.sin(5.5*t),.006*math.cos(7*t)-.18*retreat,.009*math.sin(5*t))
        self.camera.location=tuple(a+d*travel+w for a,d,w in zip(eye,delta,wobble))
        aim(self.camera,(target[0]+.012*math.sin(4*n),target[1],target[2]+.012*math.sin(4.2*n)))
        self.camera.rotation_euler.rotate_axis("Z",.014*math.sin(t*5)-.085*retreat)
        self.camera.data.lens=lens
        self.tape_frame=float(frame)
        self.tape=(.11*retreat,.09 if role=="break_pause" and 48<=frame-start<=51 else 0.,
                   1. if role=="choice" else 0.,.95)
        self.raster_lamp_output=1.+.041*math.sin(t*5)
        self.props(role,frame,n,t)
        self.illumination(role,frame,n,t,target)

    def props(self,role,frame,n,t):
        self.shoe.location=(-.27,1.53,1.155)
        progress=ease((n-.51)/.51) if role=="fall" else float(frame>=300)
        self.shoe.rotation_euler=(.11*progress,-1.34*progress,-.12-.43*progress)
        self.shoe.location.x+=.105*progress
        self.shoe.location.z+=.058*progress
        self.lampshade.rotation_euler=(.066*math.sin(t*2.7),.060*math.sin(t*3.1),0)
        self.shutter.location.y=-.127+.010*ease((n-.23)/.25) if role=="shot_two" else -.127
        iris_open=1+.32*math.sin(n*10) if role in {"shot_two","counter"} else 1.
        self.iris.scale=(.022*iris_open,.003,.022*iris_open)
        self.counter.location.x=0 if frame>=1200 else 500.
        self.counter_light.hide_render=math.sin(n*19)<-.30
        for i,drop in enumerate(self.drops):
            drop.location=(-1.51+(i*.618%1)*3.02,.52-(i%5)*.092,1.03+(i*.183-t*1.43)%1.81)
            drop.hide_render=role not in {"shop","sill","paused","break_pause","hook","note"}
        self.human.visible(role in {"hook","photo_two","shot_three","photo_three","cuff","flip"})
        self.copy.visible(role in {"behind","knuckles","paused","break_pause"})
        approach=0.
        if role=="behind":
            approach=.45*ease((n-.24)/1.39)
        if role=="knuckles":
            approach=.48+.51*ease((n-.19)/1.52)
        if role in {"paused","break_pause"}:
            approach=.99+.16*ease((n-1.24)/.78)*int(role=="break_pause")
        self.copy.root.location=(.27+.11*(1-approach),1.142-.112*approach,1.51+.16*(1-approach))
        self.copy.root.rotation_euler=(.36-.18*approach,-.27,math.pi+.23)
        self.copy.root.scale=(1.03,1.10,1.03)
        self.copy.pose(grip=.14+.46*approach,wrist=.14,forearm=(.05,.26),thumb=.57)
        for i in range(3):
            self.place_photo(i,(-.37+.275*i,.34,1.029),(-math.pi/2,0,.14-.23*i),False)
        if role in {"hook","photo_two","photo_three"}:
            i={"hook":0,"photo_two":1,"photo_three":2}[role]
            x={"hook":-.49,"photo_two":.151,"photo_three":.02}[role]
            y=.055 if role!="hook" else .18
            z=(1.295 if role=="hook" else 1.393)+.003*math.sin(9*n)
            pitch=.055+.052*math.sin(n*4.2)
            roll=-.056+.050*math.sin(n*3)
            self.place_photo(i,(x,y,z),(pitch,roll,.09),developed=1. if role=="hook" else ease((n-.28)/1.02))
            self.human.root.location=(x+.106,y-.096,z-.091)
            self.human.root.rotation_euler=(.32,.37,-.34)
            self.human.pose(grip=.63,wrist=.065,forearm=(.084,.055),thumb=.93)
        if role in {"shot_two","shot_three"}:
            i=1 if role=="shot_two" else 2
            ejected=ease((n-.52)/1.50)
            self.place_photo(i,(.461,.244-.219*ejected,1.113-.009*ejected),(-1.55,0,.036),developed=False)
        if role in {"sill","flip","break_pause"}:
            for i in (0,1):
                self.place_photo(i,(-.42+.275*i,.36,1.030),(-math.pi/2,0,.14-.20*i))
        if role=="flip":
            turn=ease((n-.39)/1.13)
            center=Vector((.135,.338,1.037+.123*math.sin(math.pi*turn)))
            self.place_photo(2,center,(-math.pi/2+math.pi*turn,0,.13))
            self.human.root.location=center+Vector((.109,-.096,.04-.019*turn))
            self.human.root.rotation_euler=(.35+.44*turn,.12,-.20)
            self.human.pose(grip=.58-.42*ease((n-1.80)/.42),wrist=.10,forearm=(.068,.060),thumb=.79)
        if role=="break_pause":
            tilt=.20*ease(n/.74)+.60*ease((n-.82)/.62)
            self.place_photo(2,(.155,.36,1.038+.091*tilt),(math.pi/2-tilt,.10,.09))
        if role in {"shot_three","cuff"}:
            reach=ease((n-.18)/.77)
            self.human.root.location=(.53+.10*reach,.12-.084*reach,1.176+.046*reach)
            if role=="cuff":
                self.human.root.location=(.63,.036+.084*reach,1.183+.061*reach)
            self.human.root.rotation_euler=(.06,-.27,-.23)
            self.human.pose(grip=.48+.12*reach,wrist=-.10,forearm=(.045,.054),thumb=.71,index_extension=.59-.38*reach)

    def illumination(self,role,frame,n,t,target):
        display,rim,road,answer,fill=self.raster_lights
        outgoing=1. if frame<525 else 1.-ease((n-.56)/.24) if role=="lights_out" else 0.
        if role=="lights_out":
            outgoing*=.62+.38*math.sin(22*n)**2
        display.data.energy=53*outgoing
        self.bulb.hide_render=outgoing<.24
        rim.data.energy=(49 if role in {"lit","lights_out"} else 35)+5*math.sin(t*6.6)
        road.data.energy=22+2.6*math.cos(t*3.4)
        answer.data.energy=38 if role in {"behind","knuckles","paused","break_pause"} else 27
        for obj in self.neon.children:
            obj.hide_render=role=="note" and math.sin(n*24)<-.83
        fill.location=self.camera.location+Vector((-.20,-.085,.25))
        aim(fill,target)
        fill.data.energy=24 if role in {"note","photo_two","photo_three","flip","counter","cuff"} else 15

    def plate_pose(self,i):
        # Exposures are captured against the actual window geometry. In the
        # first two, the shoe has fallen; in the third, the sleeve is inside.
        choices=(("fall",294,225),("lights_out",599,525),("knuckles",1042,975))
        self.pose(*choices[i])
        self.camera.location=((-.15,-.12,1.58),(.25,.32,1.99),(-.20,-.22,1.64))[i]
        aim(self.camera,(-.17,1.58,1.37) if i==0 else (.20,1.68,2.24) if i==1 else (.23,.92,1.54))
        self.camera.data.lens=36 if i==0 else 53 if i==1 else 39
        self.tape=(0.,0.,0.,.99)
        display,rim,road,answer,fill=self.raster_lights
        rim.data.energy=60 if i==1 else 48
        answer.data.energy=55 if i==1 else 49
        fill.data.energy=20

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
    parser.add_argument("--plates",action="store_true")
    parser.add_argument("--frame",type=int,action="append")
    parser.add_argument("--range",nargs=2,type=int,metavar=("FIRST","STOP"))
    args=parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    if args.gl:
        sys.path.insert(0,str(args.gl))
    if args.frame and not args.stills:
        parser.error("--frame only selects stills")
    if not (args.stills or args.plates or args.range or (args.audio and args.audio.is_file())):
        parser.error("Render needs the validated audio")
    import raster
    grade(raster)
    rows=json.loads((HERE/"episodio.json").read_text())["shots"]
    assert tuple(COVERAGE)==tuple(row["role"] for row in rows)
    stage=Storefront(plates=not args.plates)
    assert {resource for *_,required in COVERAGE.values() for resource in required}<=set(stage.assets)
    width,height=args.width,round(args.width*16/9)
    bpy.context.scene.render.resolution_x=width
    bpy.context.scene.render.resolution_y=height
    stage.pose(rows[0]["role"],0,0)
    engine=raster.Raster(stage,width,height)
    if args.plates:
        args.output.mkdir(parents=True,exist_ok=True)
        for i in range(3):
            stage.plate_pose(i)
            pixels=engine.render("plate")
            (args.output/f"plate-{i}.rgba").write_bytes(pixels)
        return
    start,stop=args.range or (0,1425)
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
             "-maxrate","3M","-bufsize","5M","-threads","2","-pix_fmt","yuv420p","-color_primaries","bt709",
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
                print(f"{i+1}/19 {role}",flush=True)
    finally:
        if encoder:
            encoder.stdin.close()
            if encoder.wait():raise RuntimeError("Storefront encoder failed")


if __name__=="__main__":
    main()
