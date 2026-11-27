"""A continuous explorer silhouette with contact-driven legs and carried equipment."""
import math
import bpy
from mathutils import Euler, Vector
from geometry import aim, attach, block, ellipsoid, empty, light, loft, material, place_segment, tube


def solve_joint(a, b, upper, lower, hint):
    a, b = Vector(a), Vector(b)
    axis = b-a
    distance = min(axis.length, upper+lower-.0001)
    direction = axis.normalized()
    normal = Vector(hint)-direction*Vector(hint).dot(direction)
    along = (upper**2-lower**2+distance**2)/(2*max(.001,distance))
    return a+direction*along+normal.normalized()*math.sqrt(max(0,upper**2-along**2))


def face_shell(name, mat, *, entity=False):
    rings = [(-.132,.020,.044,.004),(-.114,.062,.068,.006),(-.075,.087,.080,.003),
             (-.026,.098,.086,.005),(.035,.103,.089,.009),(.082,.095,.085,.012),
             (.119,.063,.066,.014),(.137,.024,.034,.011)]
    obj = loft(name,rings,mat,40,subdiv=1)
    # Shapes are modeled into the surface so the beam reveals sockets through shading.
    for vertex in obj.data.vertices:
        x,y,z=vertex.co
        if y >= -.025:
            continue
        for sx in (-.045,.045):
            socket=math.exp(-((x-sx)/.024)**2-((z-.024)/.019)**2)
            vertex.co.y += socket*(.031 if entity else .018)
        bridge=math.exp(-(x/.022)**2-((z+.014)/.034)**2)
        vertex.co.y -= bridge*(.018 if entity else .047)
        cheek=math.exp(-((abs(x)-.066)/.021)**2-((z+.015)/.028)**2)
        vertex.co.y -= cheek*.014
    return obj


class Explorer:
    def __init__(self):
        cloth=material("Waxed expedition jacket",(.275,.169,.074),texture=(5,130,.004),finish="fabric")
        seams=material("Double-stitched panels",(.088,.056,.027),texture=(10,110,.003))
        trousers=material("Heavy charcoal twill",(.061,.080,.078),texture=(7,112,.004))
        leather=material("Boot leather and headset padding",(.042,.049,.047),texture=(6,96,.004),roughness=.56)
        skin=material("Warm weathered skin",(.32,.172,.106),roughness=.59,texture=(7,110,.002))
        hardware=material("Equipment housing graphite",(.029,.041,.046),metallic=.22,roughness=.45)
        glass=material("Camcorder optical glass",(.041,.107,.113),metallic=.72,roughness=.13)
        screen=material("Camcorder LCD",(.107,.31,.23),emission=.62)
        red=material("Recording LED",(.58,.045,.023),emission=2.4)
        silver=material("Equipment fasteners",(.37,.35,.29),metallic=.64,roughness=.39)
        front=material("Floodlamp emitter",(.70,.80,.64),emission=1.4)
        self.root=empty("D-8432 · grounded actor")
        self.body=empty("Torso with shoulder and collar rig",parent=self.root)
        attach(loft("Jacket · one tailored mesh",[(.89,.146,.109,0),(.95,.164,.123,0),(1.09,.164,.113,0),
             (1.27,.196,.118,.009),(1.39,.223,.105,.011),(1.47,.139,.080,.010),(1.51,.065,.064,.002)],cloth,subdiv=1),self.body)
        attach(loft("Waist and upper trousers",[(.77,.116,.100,0),(.87,.160,.109,0),(.96,.159,.105,0),(1.0,.132,.098,0)],
                    trousers,subdiv=1),self.body)
        attach(tube("Zip and stitching",[(.005,-.116,.936),(.003,-.126,1.079),(.005,-.127,1.284),(.007,-.097,1.452)],.006,seams),self.body)
        attach(tube("Raised collar",[(-.078,-.040,1.453),(-.041,-.073,1.486),(.041,-.073,1.486),(.079,-.035,1.454)],.024,seams),self.body)
        for side in (-1,1):
            strap=[(side*.12,.15,1.048),(side*.119,.147,1.275),(side*.126,.067,1.453),
                   (side*.138,-.072,1.42),(side*.139,-.120,1.27),(side*.066,-.128,1.058)]
            attach(tube("Padded backpack strap",strap,.018,leather),self.body)
            attach(block("Adjustable shoulder buckle",(side*.124,-.137,1.251),(.042,.020,.041),silver,.003),self.body)
            attach(block("Welted jacket pocket",(side*.105,-.106,1.158),(.103,.032,.119),cloth,.014),self.body)
            attach(tube("Pocket flap",[(side*.054,-.133,1.208),(side*.143,-.132,1.209)],.006,seams),self.body)
        attach(block("Compact field backpack",(0,.159,1.234),(.305,.187,.404),seams,.045),self.body)
        attach(block("Reinforced backpack panel",(0,.25,1.209),(.234,.035,.29),cloth,.029),self.body)
        for z in (1.105,1.305):
            attach(tube("Webbing across backpack",[(-.134,.253,z),(0,.276,z),(.134,.253,z)],.006,leather),self.body)
        self.head=empty("Head and headset", (0,0,1.65), self.body)
        attach(ellipsoid("Neck",(0,.008,-.149),(.061,.058,.078),skin),self.head)
        attach(face_shell("Explorer facial geometry",skin),self.head)
        for x in (-.093,.093):
            attach(ellipsoid("Ear",(x,.003,-.013),(.015,.021,.035),skin),self.head)
        self.eyes=[]
        self.brows=[]
        for x in (-.043,.043):
            eye=material("Subdued ocular white "+str(x),(.32,.28,.23),roughness=.48)
            self.eyes.append((attach(ellipsoid("Eye",(x,-.064,.025),(.016,.009,.007),eye),self.head),.007))
            self.eyes.append((attach(ellipsoid("Iris",(x,-.072,.026),(.006,.003,.006),glass),self.head),.006))
            self.brows.append(attach(tube("Brow ridge",[(x-.020,-.077,.048),(x,-.085,.054),(x+.021,-.076,.049)],.0022,seams),self.head))
        attach(tube("Resting mouth",[(-.025,-.079,-.066),(0,-.087,-.069),(.025,-.080,-.065)],.003,seams),self.head)
        attach(ellipsoid("Close cropped hair",(0,.019,.077),(.094,.080,.060),leather),self.head)
        arch=[(.107*math.cos(i*math.pi/20),.011,.013+.145*math.sin(i*math.pi/20)) for i in range(21)]
        attach(tube("Receiver headband",arch,.012,hardware),self.head)
        for x in (-.108,.108):
            attach(ellipsoid("Headset ear cup",(x,.01,.005),(.020,.038,.048),hardware),self.head)
        attach(tube("Boom microphone",[(.113,-.008,-.010),(.103,-.071,-.047),(.055,-.103,-.054)],.005,hardware),self.head)
        attach(ellipsoid("Microphone capsule",(.053,-.103,-.054),(.013,.007,.007),leather),self.head)
        self.legs, self.arms = [], []
        glove=material("Weathered brown leather gloves",(.089,.071,.050),roughness=.68,texture=(10,120,.002),finish="fabric")
        seam=material("Glove seams",(.042,.039,.032),roughness=.82)
        self.gloves=[]
        self.fingers=[]
        self.bare_hands=[]
        for side in (-1,1):
            self.legs.append((side,
                self.limb("Tapered trouser thigh",.098,.074,trousers),
                self.limb("Tapered trouser calf",.069,.052,trousers),
                attach(ellipsoid("Trouser knee articulation",(0,0,0),(.072,.073,.080),trousers),self.root),
                attach(block("Boot toe and sole",(0,0,0),(.153,.292,.108),leather,.040),self.root)))
            grip=empty("Hand contact anchor",parent=self.root)
            bare=attach(ellipsoid("Closed bare grip",(0,0,0),(.040,.051,.043),skin),grip)
            self.bare_hands.append(bare)
            detail=[attach(ellipsoid("Stitched glove palm",(0,.004,.004),(.037,.046,.031),glove),grip)]
            for k in range(4):
                x=(k-1.5)*.015
                finger=attach(ellipsoid("Curled glove finger",(x,-.033,.004),(.010,.024,.013),glove),grip)
                detail.append(finger)
                self.fingers.append((side,k,x,finger))
                detail.append(attach(tube("Glove knuckle seam",[(x,-.031,.015),(x,-.020,.023),(x,-.004,.028)],.0016,seam),grip))
            thumb=attach(ellipsoid("Glove thumb",(-side*.038,-.018,.008),(.013,.025,.014),glove),grip)
            thumb.rotation_euler.z=-side*.38
            self.gloves.extend([*detail,thumb])
            self.arms.append((side,
                self.limb("Continuous jacket upper sleeve",.078,.061,cloth),
                self.limb("Tapered sleeve with cuff",.060,.042,cloth,cuff=True),
                attach(ellipsoid("Covered elbow",(0,0,0),(.064,.061,.068),cloth),self.root),
                grip))
        self.camcorder=empty("Handheld tape camera",parent=self.root)
        attach(block("Camcorder molded shell",(0,-.045,.029),(.125,.232,.106),hardware,.017),self.camcorder)
        attach(ellipsoid("Camcorder front lens",(0,-.169,.034),(.042,.017,.035),glass),self.camcorder)
        attach(block("Folded LCD panel",(-.067,-.052,.036),(.009,.081,.058),screen,.007),self.camcorder)
        attach(block("Camera rear viewfinder bezel",(0,.075,.050),(.079,.012,.048),hardware,.006),self.camcorder)
        attach(block("Rear viewfinder in standby",(0,.082,.050),(.059,.006,.031),screen,.004),self.camcorder)
        attach(ellipsoid("Record status light",(-.040,.078,.046),(.006,.003,.005),red),self.camcorder)
        self.lamp=empty("Handheld inspection floodlight",parent=self.root)
        attach(block("Folded floodlight housing",(0,-.052,-.035),(.195,.093,.149),hardware,.018),self.lamp)
        attach(block("Lamp lens",(0,-.104,-.032),(.151,.016,.103),front,.012),self.lamp)
        attach(tube("Rubberized lamp handle",[(-.075,-.029,.027),(-.071,-.007,.065),(.071,-.007,.065),(.075,-.027,.028)],.014,leather),self.lamp)
        for x in (-.078,.078):
            attach(ellipsoid("Lamp fixing screw",(x,-.101,-.067),(.006,.004,.006),silver),self.lamp)
        self.head_meshes=tuple(self.head.children)
        self.torso_meshes=tuple(o for o in self.body.children if o.type!="EMPTY")
        self.held_modules=tuple(self.camcorder.children)
        self.spot=light("Moving floodlight · physical spot","SPOT",(.81,.90,.82),80,(0,0,0),size=.045)

    def limb(self,name,r1,r2,mat,*,cuff=False):
        end=.94 if cuff else 1.12
        return attach(loft(name,[(-.092,r1*.72,r1*.74,0),(.018,r1,r1*.99,0),
            (.45,r1*.92,r1*.89,0),(.85,r2,r2*.94,0),(end,r2*.75,r2*.78,0)],mat,16),self.root)

    def pose(self, pos, heading, feet, *, pitch=0, turn=0, shake=0, crouch=0, arm=None,blink=0,fear=0,hand_overrides=None,brace=0):
        self.root.location=pos
        self.root.rotation_euler=(0,0,heading)
        # Pitch around the hip rather than the floor; limbs follow the same transform.
        rotation=Euler((pitch,0,0)).to_matrix()
        hip=Vector((0,0,.88))
        offset=hip-rotation@hip+Vector((0,0,-crouch))
        self.body.location=offset
        self.body.rotation_euler.x=pitch
        self.head.rotation_euler=(.10+shake*.15,shake*.13,turn)
        for eye,height in self.eyes:
            eye.scale.z=height*max(.06,1+fear*.23-blink)
        for sign,brow in zip((-1,1),self.brows):
            brow.location.z=.008*fear
            brow.rotation_euler.y=sign*.065*fear
        for index,(side,upper,lower,joint,boot) in enumerate(self.legs):
            foot=Vector(feet[index][:3])
            ankle=foot+Vector((0,.031,.091))
            hi=rotation@Vector((side*.102,.019,.883))+offset
            knee=solve_joint(hi,ankle,.440,.425,(0,-1,0))
            place_segment(upper,hi,knee)
            place_segment(lower,knee,ankle)
            joint.location=knee
            boot.location=foot+Vector((0,-.049,.055))
            boot.rotation_euler=(feet[index][3] if len(feet[index])==4 else 0,0,side*.07)
        for side,k,x,finger in self.fingers:
            opened=brace if side==-1 else 0
            finger.location=(x*(1+.3*opened),-.033-.012*opened,.004-.004*opened)
            finger.rotation_euler.z=(1.5-k)*.095*opened
        for side,upper,lower,joint,hand in self.arms:
            shoulder=rotation@Vector((side*.198,.015,1.395))+offset
            hand.location=(side*.204,-.198 if side==1 else -.165,1.19-crouch if side==1 else 1.12-crouch)
            hand.location.y+=shake*.024
            if side==1 and arm is not None:
                hand.location=arm
            if hand_overrides is not None:
                hand.location=hand_overrides[side]
                reach=hand.location-shoulder
                if reach.length>.548:
                    hand.location=shoulder+reach.normalized()*.548
            elbow=solve_joint(shoulder,hand.location,.291,.263,(side*.7,.36,-.85))
            place_segment(upper,shoulder,elbow)
            place_segment(lower,elbow,hand.location)
            joint.location=elbow
            hand.rotation_euler.x=.12
            equipment=self.lamp if side==1 else self.camcorder
            equipment.location=hand.location
            equipment.rotation_euler.x=shake*.2-.07

    def visibility(self, subjective, camcorder=True):
        for obj in (*self.head_meshes,*self.torso_meshes,*self.bare_hands):
            obj.hide_render=subjective
        for _,upper,lower,joint,boot in self.legs:
            for obj in (upper,lower,joint,boot):
                obj.hide_render=subjective
        for obj in (arm[1] for arm in self.arms):
            obj.hide_render=subjective
        for obj in self.gloves:
            obj.hide_render=not subjective
        for obj in self.held_modules:
            obj.hide_render=not camcorder

    def beam(self, target, power, cone):
        bpy_update()
        local=Vector((0,-.125,-.032))
        rotation=(Vector(target)-self.lamp.matrix_world.translation).to_track_quat("-Y","Z")
        self.lamp.rotation_euler=(self.root.matrix_world.to_quaternion().inverted()@rotation).to_euler()
        self.spot.location=self.lamp.matrix_world.translation+rotation@local
        aim(self.spot,target)
        self.spot.data.energy=power
        self.spot.data.spot_size=cone
        self.spot.data.spot_blend=.57


def bpy_update():
    # Pose changes are batched before resolving the lens origin in world coordinates.
    bpy.context.view_layer.update()


def build_presence():
    pale=material("Entity · mottled, unpigmented dermis",(.415,.446,.399),texture=(8,140,.005),roughness=.68)
    ivory=material("Entity · blind sclera",(.42,.46,.41),roughness=.49)
    rim=material("Entity · recessed eyelid",(.155,.18,.166),roughness=.76)
    entity=empty("SCP-087-1 · floating facial mesh")
    attach(face_shell("Mouthless, pupil-less face",pale,entity=True),entity)
    for x in (-.045,.045):
        attach(ellipsoid("Opaque ocular surface",(x,-.068,.028),(.019,.009,.010),ivory),entity)
        attach(tube("Thin receding lid",[(x-.019,-.071,.027),(x-.011,-.079,.037),
               (x+.007,-.079,.038),(x+.019,-.072,.030)],.0025,rim),entity)
    entity.scale=(1.20,1.20,1.26)
    return entity
