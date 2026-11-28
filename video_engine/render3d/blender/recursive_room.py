"""SCP-970's physically modeled repeating records room and first-person camera."""
import math
import bpy
from mathutils import Quaternion, Vector

from character import Explorer
from geometry import aim, attach, block, ellipsoid, empty, light, loft, material, place_segment, tube
from pov import ramp
from recursive_hand import PlacementArm
from recursive_performance import lamp_output, marker_pose
from sets import shaft_air

LENGTH=5.45
DESK=(-.93,-2.49,.85)


def furniture(origin,m):
    x,y,z=origin
    block("Dented writing desk",(x,y,z),(.90,1.36,.076),m["wood"],.028)
    for dx in (-.36,.36):
        for dy in (-.52,.52):
            block("Steel desk leg",(x+dx,y+dy,.40),(.049,.049,.80),m["frame"],.008)
    block("Drawer apron",(x+.26,y,.70),(.205,1.24,.22),m["metal"],.017)
    for side in (-1,1):
        tube("Drawer hardware",[(x+.367,y+side*.32-.07,.70),(x+.396,y+side*.32,.70),
             (x+.367,y+side*.32+.07,.70)],.014,m["frame"])
    stem=Vector((x-.24,y+.35,z+.039))
    block("Desk lamp base",stem+Vector((0,0,.024)),(.27,.26,.048),m["wire"],.026)
    tube("Bent lamp arm",[stem+Vector((0,0,.032)),stem+Vector((0,0,.33)),
         stem+Vector((.03,.03,.49)),stem+Vector((.17,.026,.47))],.025,m["frame"])
    block("Bakelite lamp hood",stem+Vector((.22,.027,.461)),(.33,.21,.117),m["wire"],.042)
    block("Warm lamp diffuser",stem+Vector((.23,.027,.404)),(.244,.156,.012),m["warm"],.011)
    for k,(dx,dy) in enumerate(((.22,.16),(.20,.18),(.16,.12))):
        tape=block("Dog-eared logbook",(x+dx,y+dy,z+.048+k*.010),(.23,.33,.009),m["paper"],.004)
        tape.rotation_euler.z=(k-1)*.17
    tube("Lamp power lead",[stem,stem+Vector((-.24,.01,-.018)),stem+Vector((-.31,-.08,-.33)),
        stem+Vector((-.33,-.10,-.81)),stem+Vector((-.15,-.61,-.85))],.008,m["wire"])


def chair(y,m):
    rig=empty("Chair that changes direction",(.87,y,.0))
    for x in (-.19,.19):
        for dy in (-.18,.17):
            attach(block("Chair steel leg",(x,dy,.225),(.033,.033,.45),m["frame"],.004),rig)
    attach(block("Worn chair seat",(0,0,.466),(.445,.40,.065),m["wood"],.034),rig)
    for x in (-.18,.18):
        attach(tube("Chair back upright",[(x,.16,.342),(x,.185,.62),(x,.21,.89)],.017,m["frame"]),rig)
    attach(block("Chair back panel",(0,.211,.806),(.425,.045,.204),m["wood"],.030),rig)
    return rig


def red_marker(name,m):
    rig=empty(name)
    attach(block("Red inspection torch shell",(0,0,.09),(.067,.079,.18),m["red"],.016),rig)
    attach(block("Reinforced flashlight lens",(0,0,.181),(.077,.084,.020),m["frame"],.012),rig)
    attach(block("Clouded lens glass",(.001,0,.192),(.051,.061,.005),m["trim"],.005),rig)
    for z in (.024,.044,.063):
        attach(block("Black grip insert",(0,.040,z),(.050,.013,.010),m["wire"],.004),rig)
    return rig


def fire_door(y,m):
    for x in (-1.175,1.175):
        block("Steel frame masonry return",(x,y,1.28),(.72,.18,2.56),m["wall"])
    for x in (-.72,.72):
        block("Door frame stop",(x,y,1.14),(.094,.25,2.28),m["frame"],.012)
    block("Heavy frame lintel",(0,y,2.24),(1.55,.26,.11),m["frame"],.013)
    block("Above door",(0,y,2.43),(1.60,.19,.27),m["wall"])
    block("Worn steel sill",(0,y,.015),(1.44,.29,.030),m["trim"],.008)
    hinge=empty("Fire door hinge",(-.68,y,.028))
    def leaf(name,pos,size,finish,bevel=.012):
        attach(block(name,pos,size,m[finish],bevel),hinge)
    leaf("Lower door sheet",(.68,0,.642),(1.36,.075,1.284),"metal")
    leaf("Upper door sheet",(.68,0,1.97),(1.36,.075,.42),"metal")
    for x in (.20,1.16):
        leaf("Steel pillar beside inspection glass",(x,0,1.529),(.40,.075,.49),"metal")
    for x in (.399,.96):
        leaf("Inspection window glazing edge",(x,0,1.53),(.026,.085,.49),"trim",.004)
    for z in (1.278,1.779):
        leaf("Inspection window glazing edge",(.68,0,z),(.592,.086,.024),"trim",.004)
    # Fine safety bars give the aperture a readable silhouette in the CPU renderer.
    for i in range(1,6):
        x=.40+(i/6)*.56
        attach(tube("Safety wire",[(x,0,1.30),(x,0,1.76)],.0035,m["frame"]),hinge)
    lever=empty("Lever spindle",(1.19,0,1.05),hinge)
    for side in (-1,1):
        attach(block("Push plate",(1.19,side*.042,1.04),(.140,.013,.17),m["frame"],.013),hinge)
        attach(tube("Lever with satin finish",[(0,side*.048,0),(0,side*.103,0),(-.105,side*.103,0)],.016,m["trim"]),lever)
    leaf("Basal scrape plate",(.68,.046,.102),(1.15,.018,.141),"trim",.012)
    return hinge,lever


def room_set():
    m={
        "wall":material("Damp records room plaster",(.239,.261,.233),texture=(4,93,.014),finish="concrete"),
        "lower":material("Worn painted waist rail",(.105,.151,.134),texture=(6,110,.010),finish="concrete"),
        "floor":material("Polished grit in old linoleum",(.161,.154,.136),texture=(6,144,.009),finish="terrazzo",roughness=.63),
        "ceiling":material("Brown ceiling board",(.157,.154,.139),texture=(3,55,.007)),
        "trim":material("Brushed door trim",(.22,.231,.199),roughness=.43,metallic=.53,texture=(6,73,.006),finish="metal"),
        "frame":material("Dark powder lacquer",(.063,.082,.072),roughness=.52,metallic=.32,texture=(5,65,.007),finish="metal"),
        "metal":material("Faded institutional olive",(.131,.201,.167),roughness=.49,metallic=.27,texture=(6,140,.009),finish="metal"),
        "wood":material("Dark walnut veneer and scuffs",(.179,.101,.058),roughness=.69,texture=(5.1,93,.009)),
        "wire":material("Black rubber and Bakelite",(.031,.039,.039),roughness=.68,texture=(8,150,.004)),
        "warm":material("Small amber desk light",(.93,.583,.28),emission=1.4,finish="lamp"),
        "cold":material("Opal fluorescent tube",(.68,.81,.70),emission=.48),
        "paper":material("Worn cream record folder",(.438,.398,.282),texture=(6,79,.004)),
        "red":material("Chipped deep red torch body",(.52,.048,.036),texture=(8,135,.004),roughness=.33,finish="metal"),
    }
    chairs,doors,markers=[],[],[]
    for i in range(4):
        y=-i*LENGTH
        block("Original tile slab",(0,y-LENGTH/2,-.14),(3.16,LENGTH,.28),m["floor"])
        for k in range(1,8):
            block("Flush floor tile seam",(0,y-LENGTH*k/8,.0003),(3.12,.005,.0005),m["frame"])
        block("Acoustic tile ceiling",(0,y-LENGTH/2,2.58),(3.25,LENGTH,.16),m["ceiling"])
        for side in (-1,1):
            x=side*1.57
            block("Load-bearing side wall",(x,y-LENGTH/2,1.27),(.19,LENGTH,2.58),m["wall"])
            block("Olive painted kickboard",(x-side*.104,y-LENGTH/2,.34),(.016,LENGTH,.68),m["lower"])
            tube("Edge of old wall paint",[(x-side*.12,y,.68),(x-side*.12,y-LENGTH,.68)],.007,m["trim"])
        block("Obsolete fluorescent ballast",(0,y-LENGTH*.50,2.478),(.40,1.04,.074),m["frame"],.022)
        for x in (-.11,.11):
            tube("Fluorescent lamp tube",[(x,y-LENGTH*.5-.422,2.426),(x,y-LENGTH*.5+.422,2.426)],.016,m["cold"])
        dx,dy,dz=DESK
        furniture((dx,y+dy,dz),m)
        chairs.append(chair(y-2.69,m))
        markers.append(red_marker(f"Distinct marker in loop {i}",m))
        doors.append(fire_door(y,m))
        for k in range(4):
            z=.34+k*.415
            block("Records shelving right wall",(1.401,y-3.71,z),(.161,1.19,.047),m["metal"],.008)
            for n in range(4):
                yy=y-4.18+n*.226
                block("Archived file box",(1.405,yy,z+.126),(.172,.192,.206),m["paper"],.008)
                block("File pull",(1.313,yy,z+.149),(.013,.079,.037),m["frame"],.005)
    doors.append(fire_door(-4*LENGTH,m))
    return m,chairs,doors,markers


def build_double(m):
    presence=empty("Second explorer behind wired glass")
    jacket=material("Duplicate waxed expedition jacket",(.275,.169,.074),texture=(5,130,.004),finish="fabric")
    shade=material("Duplicate obscured hair and skin",(.048,.045,.048),texture=(6,110,.002))
    bag=material("Duplicate field backpack",(.088,.056,.027),texture=(6,86,.006))
    attach(loft("Familiar silhouette in the window",[(.86,.132,.095,0),(.94,.163,.106,0),
           (1.21,.177,.106,0),(1.38,.233,.095,0),(1.46,.184,.078,0),(1.50,.069,.057,0)],jacket,24,subdiv=1),presence)
    for side in (-1,1):
        attach(tube("Familiar shoulder harness",[(side*.111,.11,1.01),(side*.126,.103,1.30),
               (side*.14,0,1.47),(side*.153,-.114,1.37),(side*.139,-.12,1.11)],.017,bag),presence)
        attach(block("Recognizable metal buckle",(side*.127,-.130,1.24),(.035,.013,.037),m["trim"],.005),presence)
    head=empty("Unnaturally still head and neck",(-.014,.009,1.61),presence)
    skull=attach(loft("Tapered head with obscured features",[
        (-.111,.027,.052,-.021),(-.074,.060,.063,-.010),(-.017,.083,.078,-.007),
        (.058,.092,.081,.005),(.121,.076,.070,.012),(.155,.018,.034,.016)],
        shade,28,subdiv=1),head)
    skull.rotation_euler.y=.10

    attach(ellipsoid("Neck",(0,.006,1.49),(.060,.048,.057),shade),presence)
    attach(block("Dark work trousers",(0,0,.502),(.264,.182,.72),m["wire"],.056),presence)
    arm=[]
    for name,a,b in (("Predatory sleeve",.083,.063),("Raised cuff",.063,.048)):
        arm.append(attach(loft(name,[(0,a,a,0),(.09,a,a,0),(.86,b,b,0),(1,b,b,0)],jacket,20),presence))
    marker=red_marker("The double's inspection torch",m)
    marker.parent=presence
    return presence,head,arm,marker


def ease(u):
    return ramp(u,0,1)


def mix(a,b,k):
    return a+(b-a)*k


class Stage:
    raster_interior=True

    def __init__(self,view="pov"):
        if view!="pov":
            raise ValueError("SCP-970 is staged in first person")
        m,self.chairs,self.doors,self.markers=room_set()
        self.double,self.double_head,self.arm,self.double_marker=build_double(m)
        self.placement=PlacementArm()
        self.desk_emitter=m["warm"].node_tree.nodes.get("Principled BSDF").inputs["Emission Strength"]
        self.raster_exposure=1.04
        self.raster_lamp_output=1.0
        self.explorer=Explorer()
        self.explorer.visibility(True,False)
        # Only the close-range placement rig enters the frame.
        for item in self.explorer.root.children_recursive:
            if item.type in {"MESH","CURVE"}:
                item.hide_render=True
                item["orynax_raster_exclude"]=True
        self.air=shaft_air()
        self.air.default_value=0
        self.hall_light=light("Overhead fluorescent", "AREA",(.65,.82,.78),128,(0,-2.67,2.40),
                              target=(0,-2.67,0),size=.77)
        self.cool=light("Cool academic window bounce", "AREA",(.51,.71,.74),42,(.85,-.46,2.28),
                        target=(-.84,-3.04,1),size=.38)
        self.rear=light("Rear corridor pool", "AREA",(.53,.67,.73),32,(0,-4.64,2.34),
                        target=(0,-3,1.06),size=.52)
        self.arch_light=light("Desk lamp", "POINT",(1.,.56,.31),17,(-1.04,-2.14,1.24),size=.22)
        data=bpy.data.cameras.new("Explorer's eye line")
        self.camera=bpy.data.objects.new("Native POV camera",data)
        bpy.context.collection.objects.link(self.camera)
        bpy.context.scene.camera=self.camera
        data.sensor_fit="VERTICAL"
        data.sensor_height=27
        data.clip_start=.035
        data.clip_end=40

    def frame(self,role,u,f):
        time=f/30
        zone=0
        x,y,yaw,lens=0.,-4.34,0.,19.
        motion=0.
        look=None
        if role=="through":
            y=mix(-4.33,-6.64,ease(u))
            motion=.9
            self.doors[1][0].rotation_euler.z=-1.53*ramp(u,.13,.44)
            if u>.55: zone=1
        elif role=="same_room":
            zone=1; y=-LENGTH-mix(1.19,1.42,ease(u))
            look=(-.95,-LENGTH-2.28,1.06)
        elif role=="place_marker":
            zone=1; x=-.27; y=-LENGTH-1.99
            look=(-.84,-LENGTH-2.33,.94)
            yaw=.76
            lens=18.5
        elif role in {"second_crossing","run_through"}:
            zone=1 if role=="second_crossing" else 2
            y=-zone*LENGTH-mix(3.04,6.46,ease(u))
            self.doors[zone+1][0].rotation_euler.z=-1.53*ramp(u,.15,.54)
            motion=1.2 if role=="run_through" else .75
            if u>.69: zone+=1
        else:
            zone=3 if role in {"missing_marker","echo_walk","stop"} else 2
            y=-zone*LENGTH-1.64
            if role in {"upright_marker","missing_marker"}:
                x=mix(-.06,-.25,ease(u))
                y-=.32*ease(u)
                look=(-.91,-zone*LENGTH-2.47,.92)
            elif role=="turned_chair":
                look=(.87,-zone*LENGTH-2.67,.57)
                x=.04
            elif role=="knocks_ahead":
                y-=.55*ease(u)
                look=(.012,-(zone+1)*LENGTH,1.51)
            elif role=="knocks_behind":
                y-=.54
                yaw=math.pi*.68*ramp(u,.48,.96)
            elif role in {"turn_back","window","back_away","double_raises"}:
                x=.0
                y=-zone*LENGTH-1.16-(.39*ease(u) if role=="back_away" else .40 if role=="double_raises" else 0)
                yaw=math.pi*(.68+.32*ease(u)) if role=="turn_back" else math.pi
                if role!="turn_back":
                    look=(.008,-zone*LENGTH+.04,1.55)
                    if role=="double_raises":
                        look=(.051,-zone*LENGTH+.04,1.54+.07*ramp(u,.49,.77))
                    lens=26 if role=="window" else 23
                if role=="turn_back":
                    self.doors[2][1].rotation_euler.y=.20*ramp(u,.46,.73)
            elif role in {"echo_walk","stop"}:
                y-=.19*ease(u)
                look=(1.43,-zone*LENGTH-2.81,.93) if role=="echo_walk" else (1.43,-zone*LENGTH-2.40,1.11)
                yaw=-.68

        for i,(door,lever) in enumerate(self.doors):
            active=(role=="through" and i==1) or (role=="second_crossing" and i==2) or (role=="run_through" and i==3)
            if not active:
                door.rotation_euler.z=0
            if role!="turn_back" or i!=2:
                lever.rotation_euler.y=0
        self.chairs[2].rotation_euler.z=math.pi*.66
        for i,marker in enumerate(self.markers):
            for child in marker.children:
                child.hide_render=not ((i==1 and role in {"place_marker","second_crossing"})
                                     or (i==2 and role not in {"through","same_room","place_marker"}))
            marker.location=(-.88,-i*LENGTH-2.43,.889 if i==2 else .928)
            marker.rotation_euler=(0 if i==2 else math.pi*.5,0,.17)
        body=Vector((x,y,0))
        orient=Quaternion((0,0,1),yaw)
        walking=motion*math.sin(math.tau*(f/17))
        self.explorer.pose(body,yaw,[(-.1,0,0),(.1,0,0)],pitch=.025+motion*.024)
        bpy.context.view_layer.update()
        resting=Vector((-.88,-LENGTH-2.43,.928))
        if role=="place_marker":
            travel,hand,opening=marker_pose(u)
            self.markers[1].location=resting+Vector(travel)
            self.placement.pose(resting+Vector(hand),opening,True)
        else:
            self.placement.pose(resting,0,False)
        drift=.0
        tilt=0.
        if role=="window":
            drift=.17*ramp(u,.45,.84)
            tilt=.13*ramp(u,.52,.90)
        elif role=="back_away":
            drift=.17
            tilt=.13
        elif role=="double_raises":
            drift=.17+.38*ramp(u,.61,.78)
            tilt=.13+.31*ramp(u,.65,.80)
        self.double.location=(-.36+drift*.77,-2*LENGTH+.92-drift,0)
        self.double.rotation_euler.z=.23-.18*ramp(drift,0,.55)
        self.double_head.rotation_euler=(.14+.36*tilt,-tilt,.11-tilt*.70)
        show=role in {"window","back_away","double_raises"}
        for child in self.double.children_recursive:
            if child.type in {"MESH","CURVE"}:
                child.hide_render=not show
        lift=ramp(u,.24,.60) if role=="double_raises" else 0
        shoulder=Vector((-.193,-.015,1.385))
        elbow=Vector((-.239,-.03-.143*lift,1.115+.041*lift))
        grip=Vector((-.212,-.19-.264*lift,.935+.520*lift))
        place_segment(self.arm[0],shoulder,elbow)
        place_segment(self.arm[1],elbow,grip)
        self.double_marker.location=grip
        self.double_marker.rotation_euler=(.34+.78*lift,0,-.04)

        center=-zone*LENGTH
        self.hall_light.location=(0,center-2.67,2.40)
        aim(self.hall_light,(.045,center-2.67,.45))
        flicker=lamp_output(u) if role=="same_room" else 1.
        self.raster_lamp_output=flicker
        self.desk_emitter.default_value=1.4*flicker
        self.hall_light.data.energy=43 if show or role in {"turn_back","stop"} else 69
        self.cool.location=(.85,center-.46,2.28); aim(self.cool,(-.70,center-2.81,.91))
        self.cool.data.energy=11
        if show:
            self.rear.location=(.35,-2*LENGTH+1.02,2.28)
            aim(self.rear,(-.17,-2*LENGTH+.35,1.56))
            self.rear.data.energy=42 if role=="double_raises" else 30
        else:
            self.rear.location=(-.19,center-4.64,2.34)
            aim(self.rear,(.14,center-3,1.06))
            self.rear.data.energy=14
        self.arch_light.location=(-.96,center-2.11,1.269)
        self.arch_light.data.energy=(13 if role in {"place_marker","upright_marker","missing_marker"} else 10)*flicker
        self.explorer.beam((0,center-4,1.2),0,.56)
        eye=self.explorer.head.matrix_world@Vector((0,-.087,.031))
        if role=="double_raises":
            recoil=ramp(u,.63,.78)
            eye.y-=.051*recoil
            eye.z+=.028*recoil
        eye.x+=.015*walking
        eye.z+=.020*walking+.004*math.sin(time*2.6)
        if look is None:
            look=eye+orient@Vector((0,-2.24,-.21))
        self.camera.location=eye
        self.camera.data.lens=lens
        aim(self.camera,look)
        self.camera.rotation_euler.rotate_axis("Z",.012*walking)
