"""Original ORYNAX archive and photocopier, rendered by the native raster."""
import argparse
import json
import math
from pathlib import Path
import subprocess
import sys
from types import SimpleNamespace

import bpy
from mathutils import Quaternion, Vector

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


def show(parent,visible):
    for obj in parent.children_recursive:
        if obj.type in ("MESH","CURVE"):
            obj.hide_render=not visible


class Archive:
    raster_interior=True
    raster_hall_mask=0.
    raster_exposure=1.03
    found_footage=True

    def __init__(self):
        bpy.ops.object.select_all(action="SELECT")
        bpy.ops.object.delete()
        camera=bpy.data.cameras.new("Archivist eyeline")
        camera.sensor_fit="VERTICAL"
        self.camera=bpy.data.objects.new("Archive POV",camera)
        bpy.context.collection.objects.link(self.camera)
        bpy.context.scene.camera=self.camera
        self.air=SimpleNamespace(default_value=.14)
        self.assets={}
        self.materials()
        self.room()
        self.print_shop()
        self.props()
        self.lights()

    def materials(self):
        def mat(name,color,rough=.75,metal=0.,finish="concrete",e=0.):
            return material(name,color,roughness=rough,metallic=metal,texture=(5,136,.006),finish=finish,emission=e)
        self.paint=mat("Old cool plaster",(.253,.276,.218))
        self.olive=mat("Drab institutional trim",(.118,.192,.172),.53)
        self.floor=mat("Cold terrazzo, worn traffic lanes",(.139,.175,.162),.52,finish="terrazzo")
        self.rubber=mat("Black plastic machine inserts",(.035,.045,.045),.52)
        self.wood=mat("Dirty oiled desktop veneer",(.286,.186,.113),.62,finish="fabric")
        self.steel=mat("Scuffed rail steel",(.262,.312,.291),.31,.53,"metal")
        self.cream=mat("Off-white copier cabinet",(.393,.427,.349),.41)
        self.paper=mat("Matte copy stock",(.608,.625,.541),.81,finish="uniform")
        self.print_bg=mat("Halftone backdrop",(.221,.253,.227),.74,finish="uniform")
        self.print_floor=mat("Floor rendered in toner",(.309,.324,.283),.75,finish="uniform")
        self.print_dark=mat("Deep toner under shelves",(.064,.090,.079),.74,finish="uniform")
        self.print_midtone=mat("Grey suit in toner",(.148,.187,.170),.74,finish="uniform")
        self.black=mat("Dense black toner",(.021,.034,.031),.74,finish="uniform")
        self.white=mat("Pale handset labeling",(.64,.77,.71),.61,finish="uniform",e=.42)
        self.hot=mat("Warm receipt and reading diode",(.68,.35,.105),.47,finish="lamp",e=.83)
        self.cold=mat("Cool scanner bar",(.26,.64,.59),.34,finish="lamp",e=1.36)
        self.red=mat("Red tamper-evident tape",(.473,.047,.027),.57,finish="fabric")
        self.screen=mat("Blue holding screen",(.039,.126,.159),.31,finish="uniform",e=.62)
        self.tag=mat("Laminated blue ID",(.056,.139,.243),.43)
        self.ink=mat("Blue-black printed ink",(.019,.032,.029),.71,finish="uniform")
        self.skin=mat("Bare fingertips in cold light",(.342,.202,.143),.57)
        self.suit=mat("Faded charcoal uniform sleeve",(.103,.133,.125),.83,finish="fabric")
        self.navy=mat("Sam's canvas uniform",(.063,.122,.191),.83,finish="fabric")
        self.pale=mat("Grey tactile skin",(.141,.203,.182),.41)
        self.shadow=mat("Faint shadow behind the scanner lid",(.035,.061,.055),.79,finish="fabric")
        self.foldermat=mat("Age-darkened folder stock",(.39,.297,.133),.8,finish="fabric")

    def room(self):
        room=empty("Office and record stacks")
        box("Floor shared by archive and aisles",(0,3.8,-.091),(4.34,13.83,.18),self.floor)
        box("Continuous acoustic ceiling tiles",(0,3.8,2.78),(4.31,13.75,.121),self.paint)
        for side in (-1,1):
            x=2.15*side
            box("Plaster wall", (x,3.81,1.34),(.13,13.83,2.66),self.paint)
            box("Dark cove molding", (x-.087*side,3.8,.093),(.04,13.8,.18),self.olive)
        box("Rear wall of records",(0,10.64,1.34),(4.33,.16,2.65),self.olive)
        box("Wall behind the night desk",(0,-3.04,1.34),(4.33,.14,2.65),self.paint)
        for i in range(25):
            box("Floor seams",(0,-2.80+i*.55,.004),(4.26,.012,.006),self.olive,edge=0)
        box("Upper lintel of the archive",(0,1.23,2.43),(4.32,.19,.59),self.paint)
        box("Low base of wired view window",(-.75,1.23,.42),(1.72,.19,.84),self.olive)
        for x in (-1.65,-.27,1.25):
            box("Full-height jamb", (x,1.23,1.41),(.088,.15,1.95),self.steel)
        box("Wall to both sides of the entry",(1.699,1.23,1.34),(.88,.16,2.63),self.paint)
        self.door=empty("Only exit from the archive",(.516,1.235,0))
        box("Metal office door",(0,0,1.076),(1.46,.11,2.153),self.olive,self.door)
        box("Alarmed door push plate",(.095,-.061,1.097),(.294,.029,.126),self.steel,self.door)
        label("KEEP CLOSED",(0,-.061,1.775),.09,self.white,self.door)
        self.handle=empty("Return spring of handle",(.072,-.079,1.105),self.door)
        ball("Thumb cylinder",(0,-.018,.0),(.049,.029,.041),self.rubber,self.handle)
        pipe("Lever on spindle",[(0,-.023,0),(.015,-.069,-.013),(.158,-.074,-.021)],.022,self.steel,self.handle)
        self.seal=empty("Red evidence seal across gate edge",(1.242,1.150,1.51))
        box("Frayed paper security strip",(0,-.009,0),(.218,.012,.072),self.red,self.seal)
        for j in range(5):
            mark=box("Diagonal on seal",(-.078+j*.038,-.017,.002),(.010,.004,.058),self.paper,self.seal,edge=0)
            mark.rotation_euler.y=-.31
        self.assets.update(archive=room,door=self.door,red_tape=self.seal,handle=self.handle)
        shelving=empty("Steel stacks in depth")
        for side in (-1,1):
            for cy in (3.0,5.86,8.52):
                x=side*1.52
                for y in (cy-.99,cy+.99):
                    box("Vertical book stack post",(x-side*.29,y,1.19),(.072,.073,2.35),self.steel)
                for z in (.30,.78,1.24,1.73,2.18):
                    box("Shelf depth",(x,cy,z),(.66,2.07,.049),self.olive)
                    for i in range(8):
                        issue=(i*17+round(z*100)+round(cy*10))%11
                        if issue<2:
                            continue
                        oy=cy-.857+i*.235
                        height=.25+.012*issue
                        mat=(self.foldermat,self.tag,self.paper,self.rubber)[issue%4]
                        box("Lean records cartons",(x-side*.045,oy,z+height/2+.033),(.45,.169,height),mat,edge=.005)
        box("Fire-rated door at the end of the aisle",(-.25,10.53,1.105),(1.155,.13,2.211),self.rubber)
        label("STAIR",(-.25,10.455,1.807),.118,self.white)
        self.assets.update(shelves=shelving,far_door=room)
        self.lamps=[]
        for y in (2.18,4.35,6.81,9.12):
            root=empty("Fluorescent mount",(0,y,2.63))
            box("Housing",(0,0,0),(1.28,.177,.067),self.rubber,root)
            self.lamps.append(box("Strip diffuser",(0,0,-.052),(1.176,.108,.031),self.cold,root))
        self.assets["aisle_lights"]=self.lamps
        # The same triangular chipped profile appears on the printed copies.
        self.notch=mesh("Triangular chip in shelf paint",[(1.158,3.961,1.239),(1.156,4.040,1.24),(1.155,4.023,1.291)],
                        [(0,1,2)],self.cream)
        self.folder=empty("Shelf folder sliding by itself",(1.196,3.911,1.399))
        box("Thick archive folder",(0,0,0),(.299,.211,.255),self.foldermat,self.folder,edge=.013)
        box("File folder lifted tab",(-.105,.056,.129),(.112,.094,.035),self.foldermat,self.folder,edge=.008)
        label("FILE",(-.052,-.109,.047),.044,self.ink,self.folder)
        self.assets.update(folder=self.folder,notch=self.notch)

    def picture_on(self, page, number):
        def shape(name,coords,material,z=.006):
            return attach(mesh(name,[(x,y,z) for x,y in coords],[tuple(range(len(coords)))],material),page)
        x0,y0=-.096,-.033
        shape("Toner field",[(x0,y0),(.096,y0),(.096,.126),(x0,.126)],self.print_bg)
        shape("Floor in the printed aisle",[(-.091,-.029),(.091,-.029),(.026,.085),(-.025,.085)],self.print_floor,.007)
        for side in (-1,1):
            shape("Printed stack shadow",[(side*.091,-.025),(side*.078,.058),(side*.026,.105),(side*.024,.083)],
                  self.print_dark,.008)
        shape("Rectangular door on the far wall",[(-.023,.077),(.013,.077),(.016,.120),(-.021,.120)],self.print_dark,.009)
        shape("Little triangular chip on shelf",[(-.063,.044),(-.052,.044),(-.053,.052)],self.paper,.009)
        shape("Warm reading lamp in the print",[(.056,.089),(.081,.089),(.081,.102),(.056,.102)],self.hot,.009)
        if number in (4,3,2,1,-1):
            origin={4:(.036,.075,.026),3:(.046,.043,.039),2:(.044,.013,.055),1:(.056,-.010,.084),-1:(.043,-.021,.091)}[number]
            x,y,h=origin
            w=h*.22
            shape("Long shoulder and bowed head in toner",
                  [(x-w,y),(x-w*.83,y+h*.63),(x-w*.38,y+h*.80),(x-w*.53,y+h*.94),
                   (x-w*.15,y+h),(x+w*.21,y+h*.91),(x+w*.16,y+h*.79),
                   (x+w*.60,y+h*.68),(x+w*.77,y)],self.black,.010)
            if number in (2,1,-1):
                shape("One forearm bends toward the camera",
                      [(x-w*.55,y+h*.64),(x-w*1.49,y+h*.28),(x-w*2.39,y+h*.19),
                       (x-w*2.59,y+h*.33),(x-w*1.47,y+h*.43),(x-w*.70,y+h*.72)],self.black,.011)
        # The back of the archivist appears in every picture, near the desk.
        shape("Printed back and shoulders of the archivist",
              [(-.071,-.033),(-.068,-.014),(-.047,.001),(-.030,.005),(-.025,.016),(-.022,.028),
               (-.011,.036),(.004,.036),(.014,.028),(.015,.016),(.011,.005),(.043,-.006),
               (.057,-.020),(.062,-.033)],self.print_midtone,.014)
        shape("Printed work jacket seam",
              [(-.054,-.031),(-.058,-.019),(-.040,-.004),(-.031,-.003),(-.041,-.012),(-.051,-.027)],
              self.print_floor,.016)
        title={0:"ARCHIVE COPY",4:"PAGE 4",3:"PAGE 3",2:"PAGE 2",1:"PAGE 1",-1:"LAST PAGE"}[number]
        label(title,(0,-.086,.008),.028,self.ink,page,flat=True)

    def print_shop(self):
        self.copier=empty("Old office copier",(-.96,-.671,0))
        p=self.copier
        box("Copier foot and wheels",(0,0,.071),(.666,.536,.139),self.rubber,p,edge=.030)
        box("Off-white continuous machine housing",(0,0,.568),(.692,.653,.867),self.cream,p,edge=.035)
        for j in range(3):
            z=.29+j*.171
            box("Pull-out paper cassette front",(0,-.336,z),(.594,.039,.127),self.cream,p,edge=.013)
            box("Recess in pull-out cassette",(0,-.357,z+.012),(.246,.013,.028),self.olive,p)
        box("Privacy output bay",(0,-.343,.884),(.525,.147,.162),self.rubber,p,edge=.018)
        box("Scanner deck",(0,0,1.130),(.722,.659,.099),self.steel,p,edge=.024)
        box("Dark scanner glass",(-.060,.056,1.184),(.558,.418,.012),self.screen,p)
        box("Paper output tray",(.0,-.436,.966),(.513,.328,.016),self.rubber,p,edge=.023)
        box("Tray lip",(.0,-.591,.974),(.499,.021,.036),self.olive,p)
        collar=empty("Open copying lid with strut",(0,.280,1.190),p)
        inner=box("Wide cracked lid",(0,-.102,.242),(.680,.078,.561),self.cream,collar,edge=.019)
        inner.rotation_euler.x=.37
        pipe("Gas-strut supporting the lid",[(.306,-.196,.008),(.312,-.112,.158),(.303,-.047,.327)],.018,self.steel,collar)
        self.head_led=box("Green moving scanner strip",(0,-.062,1.196),(.478,.021,.006),self.cold,p)
        label("COPY",(.228,-.344,1.142),.053,self.white,p)
        self.assets.update(copier=p,lid=collar)
        self.pages={}
        for number,slug in ((0,"page_hook"),(4,"page_4"),(3,"page_3"),(2,"page_2"),(1,"page_1"),(-1,"page_final")):
            root=empty("Toner print "+str(number))
            box("Thin copy paper",(0,0,0),(.222,.291,.004),self.paper,root,edge=.005)
            self.picture_on(root,number)
            self.pages[number]=root
            self.assets[slug]=root

    def props(self):
        self.sam=ContactArm("Sam with a continuous canvas sleeve",self.navy,self.olive,self.skin,
                            side=-1,upper_extension=.13)
        self.pov=ContactArm("Archivist's connected hand and sleeve",self.suit,self.olive,self.skin,upper_extension=.085)
        self.figure=ContactArm("Arm reaching from beneath the copier lid",self.shadow,self.shadow,self.pale,
                               upper_extension=.86)
        self.figure.root.scale=(1.37,2.20,1.45)
        self.assets.update(sam=self.sam,pov_hand=self.pov,figure=self.figure)
        desk=empty("Night archive desk",(.82,-.663,0))
        box("Wood veneer desktop",(0,0,.945),(.858,1.41,.101),self.wood,desk,edge=.023)
        box("Cabinet pedestal",(.265,.131,.423),(.345,1.12,.84),self.olive,desk,edge=.026)
        box("Ribbed pencil tray",(-.074,-.185,1.007),(.266,.244,.029),self.rubber,desk,edge=.017)
        self.clock=empty("Red display in the archive",(.541,-.104,1.108))
        box("Clock housing",(0,0,0),(.348,.128,.126),self.rubber,self.clock,edge=.020)
        label("2:06 AM",(0,-.073,.003),.063,self.hot,self.clock)
        box("Lamp's weighted base",(.879,-.30,1.008),(.312,.279,.055),self.olive)
        pipe("Desk lamp gooseneck",[(.892,-.261,1.022),(.882,-.275,1.553),(.857,-.421,1.677)],.025,self.steel)
        box("Shade of archive light",(.855,-.448,1.677),(.362,.234,.082),self.hot,edge=.043)
        self.chain=empty("Loose chain on the lamp",(.979,-.423,1.639))
        pipe("Short beaded pull",[(0,0,0),(.006,0,-.214),(.003,.003,-.310)],.006,self.steel,self.chain)
        ball("Weighted knob",(.003,.003,-.311),(.013,.012,.019),self.steel,self.chain)
        self.chair=empty("Empty swivel chair",(1.196,.139,0))
        ball("Seat with vinyl scuffs",(0,0,.516),(.247,.225,.064),self.olive,self.chair)
        box("Rounded back support",(0,.179,.831),(.418,.080,.328),self.navy,self.chair,edge=.039)
        pipe("Chair post",[(0,0,.121),(0,0,.514),(0,.148,.820)],.036,self.steel,self.chair)
        for j in range(4):
            a=math.tau*j/4
            pipe("Four caster arms",[(0,0,.125),(.21*math.cos(a),.21*math.sin(a),.069)],.025,self.steel,self.chair)
        self.assets.update(desk=desk,clock=self.clock,chain=self.chain,chair=self.chair)
        self.badge=empty("Sam's named photocopy-room badge")
        box("Blue rectangular badge",(0,0,0),(.116,.175,.012),self.tag,self.badge,edge=.009)
        box("White plastic identifier",(0,-.009,.008),(.102,.067,.006),self.paper,self.badge,edge=.004)
        label("SAM",(0,-.008,.012),.040,self.ink,self.badge,flat=True)
        label("ARCHIVE",(0,.046,.008),.024,self.white,self.badge,flat=True)
        box("Thin spring clip",(0,.077,.009),(.049,.038,.010),self.steel,self.badge)
        self.assets["card"]=self.badge
        speaker=empty("Archive wall speaker",(1.351,1.190,2.045))
        box("Painted square speaker box",(0,0,0),(.292,.114,.263),self.rubber,speaker,edge=.025)
        for i in range(7):
            box("Fine line in grille",(-.011,-.062,-.053+i*.018),(.208,.007,.006),self.steel,speaker)
        self.speaker_led=ball("Speaker's voice-activated diode",(.108,-.063,.078),(.014,.008,.015),self.hot,speaker)
        self.assets.update(speaker=speaker,speaker_led=self.speaker_led)
        self.mobile=empty("Archivist's phone")
        box("Rim of phone",(0,0,0),(.164,.033,.308),self.rubber,self.mobile,edge=.014)
        box("Blue phone glass",(0,-.018,0),(.151,.009,.273),self.screen,self.mobile)
        grip=ContactArm("Left hand holding archive phone",self.suit,self.olive,self.skin,side=-1,parent=self.mobile)
        grip.root.location=(.092,.006,-.107)
        grip.root.rotation_mode="QUATERNION"
        grip.root.rotation_quaternion=Quaternion((1,0,0),math.pi/2) @ Quaternion((0,1,0),math.pi)
        grip.pose(grip=.45,wrist=.14,forearm=(.025,.11),thumb=.93)
        self.hall_feed=empty("Hall monitor panel",parent=self.mobile)
        label("HALL CAM",(0,-.025,.103),.020,self.white,self.hall_feed)
        box("Subdued camera frame",(0,-.024,.006),(.126,.009,.113),self.olive,self.hall_feed,edge=.004)
        for side in (-1,1):
            pipe("Converging rails in empty feed",[(side*.050,-.033,-.048),(side*.014,-.033,.046)],.0024,self.white,self.hall_feed)
        self.live=label("LIVE",(0,-.024,-.091),.017,self.white,self.hall_feed)
        self.msg=empty("Incoming message panel",parent=self.mobile)
        for text,z,size in (("SAM",.092,.024),("I'M OUTSIDE.",.052,.018),("STAY THERE.",.005,.017)):
            label(text,(0,-.029,z),size,self.white,self.msg)
        self.assets.update(mobile=self.mobile,hall_cam=self.hall_feed,message=self.msg,choice_overlay=bpy.context.scene)

    def lights(self):
        key=light("Motivated POV fill","SPOT",(.69,.85,.82),21,(-.63,-1.47,2.20),target=(-.51,-.66,1.08))
        key.data.spot_size=1.69
        hall=light("Practical above the stacks","SPOT",(.39,.66,.72),31,(.21,6.0,2.58),target=(0,5.2,.46))
        cool=light("Spill from copier display","SPOT",(.50,.75,.66),27,(-1.54,-.58,2.37),target=(-.75,-.98,1.05))
        desk=light("Amber desk reading lamp","SPOT",(.89,.59,.30),25,(.85,-.45,1.64),target=(.62,-1.21,.93))
        low=light("Subdued bounce in room center","POINT",(.36,.60,.59),14,(.38,-.31,2.12))
        self.raster_lights=[key,hall,cool,desk,low]

    def pose(self,role,frame,start):
        n=(frame-start)/30
        t=frame/30
        eye,target,lens,delta,_=COVERAGE[role]
        jump=.051*math.sin((n-.46)*24)*math.exp((.46-n)*4.8) if role=="copy_tray_grab" and n>.46 else 0.
        travel=.59*ease(n/.75)+.41*ease(n/2.5)
        wobble=(.008*math.sin(t*7),.007*math.cos(t*7.7),.01*math.sin(t*5)+jump)
        self.camera.location=tuple(a+d*travel+w for a,d,w in zip(eye,delta,wobble))
        aim(self.camera,(target[0]+math.sin(n*4)*.009,target[1],target[2]+.012*math.sin(n*4.2)+jump))
        self.camera.rotation_euler.rotate_axis("Z",.010*math.sin(t*5)+jump*.25)
        self.camera.data.lens=lens
        self.tape_frame=float(frame)
        self.tape=(.14*(1-ease((n-.40)/.55)) if role=="copy_tray_grab" else 0.,
                   .17 if role=="hall_feed" and 11<=frame-start<=13 else 0.,1. if role=="choice" else 0.,
                   .88 if role=="copy_tray_grab" else .97)
        self.raster_lamp_output=.86+.13*math.sin(t*3)+.052*math.sin(t*13)
        key,hall,cool,desk,low=self.raster_lights
        key.location=self.camera.location+Vector((-.20,-.08,.22))
        aim(key,target)
        key.data.energy=19 if role.startswith("page") else 24
        if role=="empty_aisle":
            key.data.energy=38
            hall.data.energy=48
        else:
            hall.data.energy=32+6*math.sin(t*4.6)
        if role=="copy_tray_grab":
            key.data.energy=23
            cool.data.energy=35
            cool.data.color=(.81,.44,.28)
        else:
            cool.data.energy=25
            cool.data.color=(.50,.75,.66)
        desk.data.energy=29 if role in {"badge_slide","badge_in_hand","archive_overview","empty_chair"} else 18
        self.chain.rotation_euler.x=.11*math.sin(n*6)*math.exp(-n*.37)
        for i,lamp in enumerate(self.lamps):
            lamp.hide_render=(role=="empty_aisle" and i==3 and math.sin(n*19)>.25)
        self.chair.rotation_euler.z=.52+1.79*ease(n/2.45) if role=="empty_chair" else .45
        self.folder.location.x=1.196-.125*ease((n-.52)/.76) if role=="sliding_folder" else 1.196
        self.folder.rotation_euler.y=.17*ease((n-.52)/.76) if role=="sliding_folder" else .0
        self.door.rotation_euler.z=.009*math.sin(n*24)*math.exp(-abs(n-.77)*4.4) if role=="door_handle" else 0.
        self.handle.rotation_euler.y=.54*ease((n-.33)/.54)-.42*ease((n-.94)/.52) if role=="door_handle" else 0.
        self.seal.rotation_euler.y=(.04*math.sin(n*14)+.13*ease((n-.58)/.63)) if role in {"sealed_door","seal_return"} else 0.
        self.speaker_led.hide_render=role!="speaker" or math.sin(n*29)<-.6
        page_id={"opening_copy":0,"sam_rule":0,"page_4":4,"page_3":3,"page_2":2,"page_1":1,
                 "last_page":-1,"copy_tray_grab":-1}.get(role)
        self.head_led.location.y=-.065+.18*ease(n/.90)
        self.head_led.hide_render=page_id is None or math.sin(n*20)<-.50
        for number,page in self.pages.items():
            show(page,number==page_id)
            slide=.152*ease((n-.20)/.73)
            if role=="opening_copy":
                slide=.060+.118*ease(n/.76)
            if role=="sam_rule":
                slide=.153
            if role in {"last_page","copy_tray_grab"}:
                slide=.130*ease((n-.19)/1.21)
            page.location=(-.952,-.924-slide,1.001+.004*math.sin(n*8)*math.exp(-n*.8))
            page.rotation_euler=(.11+.06*math.sin(n*8)*math.exp(-n*.7),.01,(number%3-1)*.063)
        self.badge.location=(.634,-1.213,.998)
        self.badge.rotation_euler=(0,0,-.16)
        self.sam.visible(role in {"sam_rule","badge_slide"})
        self.pov.visible(role in {"badge_in_hand","last_page"})
        if role=="sam_rule":
            progress=ease((n-.24)/.76)
            self.sam.root.location=(-.482-.149*progress,-.820-.156*progress,1.158-.012*progress)
            self.sam.root.rotation_euler=(.27,-.11,2.18)
            self.sam.pose(grip=.48,wrist=.10,forearm=(.089,.075),thumb=.67,index_extension=.82*progress)
        elif role=="badge_slide":
            slide=ease((n-.20)/.67)
            away=ease((n-.95)/.76)
            self.badge.location=(.634,-1.073-.14*slide,.998)
            self.sam.root.location=(.621+.136*away,-.961-.14*slide+.213*away,1.037+.06*away)
            self.sam.root.rotation_euler=(.10,.14,math.pi+.10)
            self.sam.pose(grip=.29+.18*slide-.30*away,wrist=-.101+.16*away,forearm=(.052,.081),thumb=.68)
        elif role=="badge_in_hand":
            self.pov.root.location=(.715+.012*math.sin(n*7),-1.221,1.194+.019*math.sin(n*4))
            self.pov.root.rotation_euler=(.59,.18+.27*ease(n/.86),-.34)
            self.pov.pose(grip=.66,wrist=.025,forearm=(-.067,.136),thumb=.96)
            grip=self.pov.root.rotation_euler.to_matrix()
            self.badge.location=self.pov.root.location+grip@Vector((-.014,.090,-.013))
            self.badge.rotation_euler=self.pov.root.rotation_euler
        elif role=="last_page":
            reach=ease((n-.22)/.82)
            self.pov.root.location=(-.62-.115*reach,-1.39+.114*reach,1.05+.035*reach)
            self.pov.root.rotation_euler=(.04,.23,.88)
            self.pov.pose(grip=.54,wrist=-.11+.16*reach,forearm=(.07,.063),thumb=.55,index_extension=.92*reach)
        show(self.badge,role in {"badge_slide","badge_in_hand","empty_chair"})
        phone_role=role in {"hall_feed","sam_message"}
        self.mobile.location=(-.071+.011*math.sin(n*6),-1.491+.013*math.sin(n*4.2),1.448+.01*math.sin(n*5))
        self.mobile.rotation_euler=(.071,-.068+.029*math.sin(n*5.2),.021*math.sin(n*4.7))
        show(self.mobile,phone_role)
        show(self.hall_feed,role=="hall_feed")
        show(self.msg,role=="sam_message")
        self.live.hide_render=role!="hall_feed" or math.sin(n*11)<-.53
        self.msg.location.z=-.029*(1-ease((n-.20)/.44))
        self.figure.visible(role=="copy_tray_grab")
        if role=="copy_tray_grab":
            grab=ease((n-.45)/.45)
            self.figure.root.location=(-.809+.015*math.sin(n*3),-.753-.207*grab,1.373-.126*grab)
            self.figure.root.rotation_euler=(-.49+.15*grab,.13,math.pi+.071*grab)
            self.figure.pose(grip=.074+.49*grab,wrist=-.10+.14*grab,forearm=(-.062,.34),thumb=.22+.59*grab)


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
    stage=Archive()
    assert {resource for *_,required in COVERAGE.values() for resource in required}<=set(stage.assets)
    width,height=args.width,round(args.width*16/9)
    bpy.context.scene.render.resolution_x=width
    bpy.context.scene.render.resolution_y=height
    stage.pose(rows[0]["role"],0,0)
    engine=raster.Raster(stage,width,height)
    start,stop=args.range or (0,1575)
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
             "-maxrate","4M","-bufsize","6M","-threads","2","-pix_fmt","yuv420p","-color_primaries","bt709",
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
                print(f"{i+1}/21 {role}",flush=True)
    finally:
        if encoder:
            encoder.stdin.close()
            if encoder.wait():raise RuntimeError("Archive encoder failed")


if __name__=="__main__":
    main()
