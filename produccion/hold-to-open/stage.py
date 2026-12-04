"""Original ORYNAX twin elevators and physical tests, rendered by the native raster."""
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


class TwinLifts:
    raster_interior=True
    raster_hall_mask=0.
    raster_exposure=1.08
    found_footage=True
    centers=(-.86,.86)

    def __init__(self):
        bpy.ops.object.select_all(action="SELECT")
        bpy.ops.object.delete()
        camera=bpy.data.cameras.new("Elevator lobby eyeline")
        camera.sensor_fit="VERTICAL"
        self.camera=bpy.data.objects.new("Lift POV",camera)
        bpy.context.collection.objects.link(self.camera)
        bpy.context.scene.camera=self.camera
        self.air=SimpleNamespace(default_value=.15)
        self.assets={}
        self.materials()
        self.lobby()
        self.cars()
        self.devices()
        self.lights()

    def materials(self):
        def mat(name,color,rough=.7,metal=0.,finish="concrete",e=0.):
            return material(name,color,roughness=rough,metallic=metal,texture=(5,136,.006),finish=finish,emission=e)
        self.wall=mat("Cool smoke-blue stone",(.205,.246,.263))
        self.terrazzo=mat("Polished dark terrazzo",(.171,.20,.205),.37,finish="terrazzo")
        self.baseboard=mat("Dark stone tile joints",(.076,.097,.097),.60)
        self.wood=mat("Old walnut and filled nail holes",(.273,.176,.093),.66)
        self.grey=mat("Dull brushed steel",(.32,.357,.367),.40,.54,"metal")
        self.gold=mat("Oxidized bronze casing",(.37,.266,.144),.39,.56,"metal")
        self.tinted=mat("Smoked cabin mirror",(.22,.31,.34),.27,.66,"metal")
        self.dark=mat("Dark gray rubber floor mat",(.045,.054,.053),.70,finish="tread")
        self.black=mat("Black machine lettering and gaskets",(.026,.037,.039),finish="uniform")
        self.paper=mat("Worn enamel and safety lettering",(.64,.71,.67),.65,finish="uniform",e=.42)
        self.warm=mat("Amber cabin practical",(.85,.51,.22),.39,finish="lamp",e=1.22)
        self.cold=mat("Cool fluorescent trim",(.36,.70,.78),.39,finish="lamp",e=1.04)
        self.green=mat("Backlit green arrows",(.27,.79,.60),.40,finish="lamp",e=1.06)
        self.red=mat("Backlit emergency red",(.83,.14,.079),.42,finish="lamp",e=.98)
        self.skin=mat("Warm shadow on bare fingers",(.50,.315,.215),.58)
        self.pale=mat("Old cold skin in green light",(.295,.348,.33),.62)
        self.sleeve=mat("Graphite cotton jacket",(.084,.137,.178),.8,finish="fabric")
        self.ghost=mat("Damp hanging fabric",(.041,.064,.067),.75,finish="fabric")
        self.cuff=mat("Worn gray knit cuff",(.124,.182,.199),.81,finish="fabric")
        self.leaf=mat("Paper-dry street leaves",(.366,.217,.092),.81,finish="fabric")

    def lobby(self):
        box("Lobby floor",(0,-1.65,-.078),(5.15,5.51,.157),self.terrazzo)
        box("Lobby ceiling",(0,-1.47,2.79),(5.20,5.60,.14),self.wall)
        for side in (-1,1):
            box("Outer lobby side wall",(side*2.56,-1.59,1.36),(.22,5.53,2.73),self.wall)
            box("Continuous walnut wainscot",(side*2.44,-1.58,.44),(.05,5.32,.81),self.wood)
            box("Polished corner guard",(side*2.42,-1.52,.90),(.056,5.44,.062),self.gold)
            for i in range(7):
                box("Stone wall panel joints",(side*2.437,-4.1+i*.73,1.75),(.013,.015,1.65),self.baseboard,edge=0)
        for i in range(11):
            box("Tile joints along lobby",(0,-4.24+i*.471,.002),(5.0,.008,.003),self.baseboard,edge=0)
        for x in (-1.68,-.84,0,.84,1.68):
            box("Thin brass expansion seam",(x,-1.60,.003),(.009,5.34,.005),self.gold,edge=0)
        for x in (-1.17,0,1.17):
            box("Recessed lobby practical housing",(x,-1.27,2.661),(.42,.28,.072),self.dark)
            box("Frosted glass overhead",(x,-1.27,2.616),(.34,.21,.023),self.warm)
        for x,width in ((-2.03,1.11),(0,.37),(2.03,1.11)):
            box("Bronze and marble shaft wall",(x,.71,1.36),(width,.29,2.72),self.wall)
        box("Upper shaft facing",(0,.69,2.485),(3.10,.32,.49),self.wood)
        box("Thin bronze line above doors",(0,.508,2.637),(4.92,.024,.021),self.gold)
        box("Clock mounting plate",(-1.92,.548,1.932),(.67,.07,.221),self.dark)
        label("12:06 AM",(-1.92,.506,1.936),.099,self.cold)
        box("Map brushed frame",(-1.91,.54,1.414),(.55,.061,.55),self.gold)
        box("Evacuation map paper",(-1.91,.505,1.411),(.498,.012,.496),self.paper)
        label("FLOOR 6",(-1.91,.495,1.585),.056,self.black)
        for x,z,w,h in ((-1.93,1.46,.27,.016),(-2.01,1.336,.016,.25),(-1.86,1.286,.29,.014),
                        (-1.79,1.393,.014,.21),(-1.92,1.433,.013,.055),(-1.88,1.365,.08,.012)):
            box("Printed plan rule",(x,.494,z),(w,.004,h),self.black,edge=0)
        weather=empty("Draft near the emergency doors")
        self.leaves=[]
        for i in range(5):
            item=ball("Dry leaf caught in stairwell draft",(0,0,.008),(.035,.015,.007),self.leaf,weather)
            self.leaves.append(item)
        self.stairs()
        self.assets.update(lobby=True,clock=True,map=True)

    def stairs(self):
        for x,w in ((-1.01,3.0),(2.01,.91)):
            box("Rear wall with passage cutout",(x,-4.27,1.32),(w,.15,2.63),self.wall)
        box("Emergency stair lintel",(1.06,-4.30,2.53),(1.23,.23,.46),self.wood)
        for x in (.45,1.67):
            box("Steel rear passage jamb",(x,-4.31,1.19),(.072,.24,2.36),self.grey)
        box("Emergency sign body",(1.05,-4.151,2.414),(.56,.054,.185),self.dark)
        sign=label("STAIRS",(1.05,-4.116,2.415),.093,self.green)
        sign.rotation_euler.z=math.pi
        for i in range(7):
            h=.147*(i+1)
            y=-4.53-.277*i
            box("Cast stair behind lobby",(1.06,y,h/2),(1.17,.284,h),self.wall)
            box("Emergency anti-slip strip",(1.06,y+.106,h+.003),(1.16,.042,.007),self.dark,edge=0)
        box("Stairwell outside right wall",(1.76,-5.27,1.33),(.14,2.13,2.85),self.wall)
        box("Stairwell outside left wall",(.40,-5.27,1.33),(.10,2.13,2.85),self.wall)
        pipe("Stair railing",[(1.58,-4.37,.91),(1.58,-6.32,1.98)],.027,self.gold)
        self.assets.update(stairs=True,exit=True)

    def cars(self):
        self.sliders=[]
        self.practicals=[]
        self.rail_b=empty("Vibration in the right car handrail")
        for k,x in enumerate(self.centers):
            surround=self.gold if k==0 else self.grey
            for side in (-1,1):
                box("Brushed elevator jamb",(x+side*.639,.672,1.15),(.074,.312,2.30),surround)
                box("Rubber weatherstrip",(x+side*.582,.661,1.13),(.026,.078,2.26),self.dark)
                box("Veneered car side wall",(x+side*.63,1.79,1.213),(.065,2.13,2.43),self.wood if k==0 else self.wall)
            box("Steel head track",(x,.675,2.30),(1.31,.31,.086),surround)
            box("Trailing metal floor runners",(x,.778,.024),(1.23,.342,.045),self.grey)
            for i in range(4):
                box("Threshold machined slot",(x,.682+i*.049,.048),(1.241,.009,.006),self.black,edge=0)
            box("Cabin floor",(x,1.85,-.045),(1.24,2.23,.096),self.dark)
            box("Car rear wall",(x,2.958,1.211),(1.30,.16,2.43),self.wood if k==0 else self.wall)
            box("Cabin mirror backing",(x,2.85,1.51),(1.02,.08,.911),surround)
            box("Smoked panel at the back",(x,2.801,1.54),(.946,.017,.836),self.tinted)
            box("Ceiling above car",(x,1.78,2.41),(1.25,2.17,.083),self.wall)
            pipe("Rear handrail",[(x-.53,2.73,1.10),(x-.44,2.67,1.10),(x+.44,2.67,1.10),(x+.53,2.73,1.10)],.030,surround,self.rail_b if k==1 else None)
            label("A" if k==0 else "B",(x,.495,2.474),.17,self.paper)
            root=empty("Car "+str(k)+" moving lamps and panels")
            self.practicals.append(box("Cabin light bar",(x,1.64,2.357),(.79,.18,.034),
                                    self.warm if k==0 else self.cold,root))
            leaves=[]
            for side in (-1,1):
                panel=empty("Door leaf slide",location=(x+side*.292,.737,0))
                box("Door brushed sheet",(0,0,1.139),(.583,.073,2.241),surround,panel,edge=.005)
                box("Vertical brushed grain break",(side*.272,-.039,1.139),(.011,.005,2.21),self.grey,panel,edge=.001)
                box("Door rubber inner blade",(-side*.290,.008,1.140),(.012,.087,2.235),self.dark,panel,edge=.001)
                leaves.append(panel)
            self.sliders.append(leaves)
        self.floor_mat=empty("Crushed rubber lip",(0.86,.833,.049))
        box("Corrugated rubber mat",(0,.064,.010),(.78,.32,.019),self.dark,self.floor_mat,edge=.012)
        for i in range(6):
            box("Wet channels in mat",(0,-.071+i*.042,.022),(.71,.011,.007),self.baseboard,self.floor_mat,edge=.002)
        self.assets.update(lift_a=True,lift_b=True,headers=True,mat=True,threshold=True,mirror=True,handrail=True)

    def devices(self):
        box("Rule plaque",(0,.506,1.808),(.388,.040,.237),self.gold)
        label("HOLD BUTTON",(0,.481,1.844),.055,self.paper)
        label("TO KEEP OPEN",(0,.481,1.779),.056,self.paper)
        root=empty("Call controls")
        box("Flush call panel",(0,.507,1.210),(.211,.046,.289),self.gold)
        ball("Button outer steel rim",(0,.472,1.210),(.064,.021,.065),self.grey)
        self.call_diode=ball("Green call halo",(0,.444,1.210),(.053,.014,.054),self.green,root)
        self.call=ball("Physical button cap",(0,.442,1.210),(.040,.024,.041),self.dark,root)
        self.call_recess=ball("Button when unpowered",(0,.448,1.210),(.051,.017,.052),self.black)
        label("CALL",(0,.472,1.338),.040,self.paper)
        box("Interior OPEN plate",(1.28,1.997,1.469),(.209,.069,.254),self.gold)
        self.inner_light=ball("Inner open key shines orange or green",(1.28,1.951,1.488),(.039,.025,.040),self.green,root)
        label("OPEN",(1.28,1.951,1.389),.052,self.paper)
        self.red_status=box("Cabin B emergency bar",(.861,.495,2.280),(.31,.031,.023),self.red,root)
        self.dial=empty("Mechanical floor indicator needle",(1.29,.474,2.429))
        box("Small analog readout case",(1.29,.493,2.421),(.286,.048,.265),self.dark)
        label("6",(1.29,.462,2.493),.053,self.paper)
        label("B2",(1.382,.460,2.409),.046,self.cold)
        pipe("Indicator hand",[(0,0,-.012),(0,-.004,.064)],.011,self.gold,self.dial)
        ball("Pivot",(0,-.009,0),(.018,.012,.017),self.grey,self.dial)
        self.operator=ContactArm("Resident's hand",self.sleeve,self.cuff,self.skin,upper_extension=.42)
        self.visitor=ContactArm("Partially seen passenger's hand",self.ghost,self.ghost,self.pale,upper_extension=.47)
        self.shade=empty("Cropped coat hanging high in the cab")
        part(loft,"Long coat above hinge shadow",[(0,0,.116,0),(.24,.17,.12,0),
                     (.73,.164,.13,-.01),(1.03,.11,.08,.025)],self.ghost,parent=self.shade,sides=20)
        self.assets.update(rule=True,call_panel=True,operator=True,visitor=True,dial=True,
                           inside_panel=True,indicator=True,choice_overlay=True)

    def lights(self):
        a=light("Warm ceiling of A","SPOT",(.97,.64,.31),50,(-.86,1.11,2.315),target=(-.82,2.16,.94))
        b=light("Cold ceiling of B","SPOT",(.44,.77,.89),43,(.86,1.72,2.32),target=(.87,2.23,.81))
        lobby=light("Wall and ceiling spill","POINT",(.59,.71,.72),31,(-1.02,-1.55,2.24))
        stair=light("Emergency stair practical","POINT",(.36,.68,.52),20,(1.09,-4.28,2.04))
        rim=light("Soft bounce on metal","SPOT",(.67,.75,.72),11,(.12,-.87,1.88),target=(0,.57,1.24))
        for lamp in (a,b,rim):
            lamp.data.spot_size=1.70
        self.raster_lights=[a,b,lobby,stair,rim]

    def phase(self,role,n,frame):
        """One shared state for the door pair, both buttons and cabin light."""
        if role=="hook":
            p=ease((n+.19)/.85)
            return p,max(.027,p),0.
        if frame<300:
            return 1.,1.,ease((n-.30)/.67) if role=="press" else 0.
        if role=="first_test":
            return 1.,1.-ease((n-.20)/.92),1.
        if frame<525:
            return 1.,0.,1.-ease((n-.18)/.77) if role=="release" else 1.
        if role=="second_test":
            return 1.-ease((n-.08)/.88),ease((n-.22)/.92),0.
        if frame<825:
            return 0.,1.,ease((n-.29)/.68) if role=="press_again" else 0.
        if role=="third_test":
            return ease(n/.81),1.-.91*ease((n-.22)/1.01),1.
        if role=="no_contact":
            return 1.,.09,1.-ease((n-.26)/.63)
        if role=="both_open":
            return 1.,.09+.91*ease((n-.20)/.87),0.
        if role=="grip":
            return 1.,.34+.48*ease((n-.40)/1.05),0.
        return 1.,1.,ease((n-.58)/.24) if role=="outside_button" else 0.

    def pose(self,role,frame,start):
        n=(frame-start)/30
        t=frame/30
        eye,target,lens,delta,_=COVERAGE[role]
        travel=.36*ease(n/.58)+.64*ease(n/2.5)
        retreat=ease((n-1.33)/.65) if role=="grip" else 0.
        wobble=(.008*math.sin(5.5*t)-.12*retreat,.006*math.cos(7*t)-.20*retreat,
                .009*math.sin(5*t)-.06*retreat)
        self.camera.location=tuple(a+d*travel+w for a,d,w in zip(eye,delta,wobble))
        aim(self.camera,(target[0]+.012*math.sin(4*n),target[1],target[2]+.012*math.sin(4.2*n)))
        self.camera.rotation_euler.rotate_axis("Z",.014*math.sin(t*5)-.085*retreat)
        self.camera.data.lens=lens
        self.tape_frame=float(frame)
        self.tape=(.11*retreat,.09 if role=="grip" and 48<=frame-start<=51 else 0.,
                   1. if role=="choice" else 0.,.95)
        self.raster_lamp_output=1.+.041*math.sin(t*5)
        left,right,pressed=self.phase(role,n,frame)
        for x,leaves,opened in zip(self.centers,self.sliders,(left,right)):
            for side,panel in zip((-1,1),leaves):
                panel.location.x=x+side*(.292+.585*opened)
        self.call.location.y=.442+.021*pressed
        self.call_diode.hide_render=pressed<.45
        self.dial.rotation_euler.y=1.15*ease((n-.31)/.78) if role=="dial" else 1.15 if frame>=675 else 0.
        for i,item in enumerate(self.leaves):
            item.location=(-1.95+.13*i+.085*math.sin(t*1.6+i),.13-.13*i,.018+.023*math.sin(t*3+i)**6)
            item.rotation_euler=(.026*math.sin(t*3.1),-.12*math.sin(t*6+i),t*.44+i)
        self.floor_mat.rotation_euler.x=.12+.22*math.sin(n*10)*math.exp(-n) if role=="threshold" else .0
        self.floor_mat.location.y=.676-.053*ease((n-.24)/.78) if role=="threshold" else .676
        self.rail_b.location.y=.017*math.sin(n*28)*math.exp(-n*.57) if role=="handrail" else 0.
        self.red_status.hide_render=frame<995 or math.sin(t*27)<-.48
        self.inner_light.hide_render=frame<1050
        self.operator.visible(role in {"press","release","press_again","no_contact"})
        self.operator.root.location=(.027+.096*(1-pressed),.185+.15*pressed,1.239+.026*(1-pressed))
        self.operator.root.rotation_euler=(-.23,.14,.05-.49*(1-pressed))
        if role=="no_contact":
            pull=1-pressed
            self.operator.root.location.x+=.103*pull
            self.operator.root.location.z+=.022*pull
            self.operator.root.rotation_euler=(-.20-.31*pull,.08+.11*pull,.07-.55*pull)
        self.operator.pose(grip=.46,wrist=.05,forearm=(.065,.047),thumb=.57,index_extension=.79+.17*pressed)
        self.visitor.visible(role in {"inside_button","grip"})
        self.shade.location=(1.03,2.80,1.22) if role in {"third_test","both_open","inside_button"} else (500,0,0)
        if role=="inside_button":
            reach=ease((n-.25)/.89)
            self.visitor.root.location=(1.306+.009*math.sin(n*5),1.78+.045*reach,1.54-.017*reach)
            self.visitor.root.rotation_euler=(-.39,.22,.07)
            self.visitor.root.scale=(1.06,1.11,1.10)
            self.visitor.pose(grip=.60,wrist=-.07,forearm=(.067,.31),thumb=.56,index_extension=.90)
        if role=="grip":
            reach=ease((n-.14)/.88)
            widen=ease((n-.56)/.89)
            self.visitor.root.location=(1.062+.30*widen,.895-.289*reach,1.41-.089*reach)
            self.visitor.root.rotation_euler=(.11,.24,math.pi+.27+.30*reach)
            self.visitor.root.scale=(1.10,1.18,1.14)
            self.visitor.pose(grip=.10+.58*reach,wrist=.09,forearm=(-.106,.31),thumb=.72*reach)
        a,b,lobby,stair,rim=self.raster_lights
        b.data.energy=(42+5*math.sin(t*14.8))*(.48+.52*right)
        if role=="hook":
            b.data.energy*=.2+.8*ease((n-.42)/.51)
        if role in {"both_open","grip"}:
            b.data.energy*=.76+.24*abs(math.sin(t*13))
        a.data.energy=48+3*math.sin(t*5.2)
        lobby.data.energy=36+2.6*math.cos(t*3.4)
        stair.data.energy=36+5*math.sin(t*4.25) if role=="stairs" else 15
        rim.location=self.camera.location+Vector((-.20,-.085,.25))
        aim(rim,target)
        rim.data.energy=20 if role in {"rule","press","release","press_again","no_contact","inside_button","grip"} else 12
        self.practicals[1].hide_render=role=="hook" and n<.45 or role in {"third_test","grip"} and math.sin(t*21)<-.62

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
    stage=TwinLifts()
    assert {resource for *_,required in COVERAGE.values() for resource in required}<=set(stage.assets)
    width,height=args.width,round(args.width*16/9)
    bpy.context.scene.render.resolution_x=width
    bpy.context.scene.render.resolution_y=height
    stage.pose(rows[0]["role"],0,0)
    engine=raster.Raster(stage,width,height)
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
             "-filter_threads","1","-vf",chain,"-c:v","libx264","-preset","veryfast","-crf","20",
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
            if encoder.wait():raise RuntimeError("Twin lift encoder failed")


if __name__=="__main__":
    main()
