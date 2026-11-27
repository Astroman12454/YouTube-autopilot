"""SCP-087 is modeled in metres, with walkable flights and landings."""
import math
from geometry import attach, block, empty, light, material, mesh, tube

STEP_COUNT = 13
RISE = .182
TREAD = .288
LANE = .85
LENGTH = STEP_COUNT*TREAD
DROP = STEP_COUNT*RISE
FLIGHTS = 6


def deck(flight, distance):
    return -flight*DROP - min(STEP_COUNT, max(0, int(distance/TREAD+1e-6)))*RISE


def flight_point(flight, distance):
    even = flight % 2 == 0
    return (-LANE if even else LANE, distance if even else LENGTH-distance, deck(flight,distance))


def landing_point(flight, fraction):
    a = math.pi*min(1, max(0, fraction))
    side = 1 if flight % 2 == 0 else -1
    return (-side*LANE*math.cos(a), (LENGTH if side==1 else 0)+side*LANE*math.sin(a), -(flight+1)*DROP)


def half_deck(name, y, side, height, floor):
    points = [(0,y)]+[(1.58*math.cos(i*math.pi/28),y+side*1.58*math.sin(i*math.pi/28)) for i in range(29)]
    n=len(points)
    vertices=[(x,p,z) for z in (height-.21,height) for x,p in points]
    top=tuple(range(n,2*n))
    if side<0:
        top=tuple(reversed(top))
    sides=[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh(name,vertices,[top,*sides],floor,bevel=.012)


def curved_wall(y, side, top, height, surface):
    count=49
    outer=1.81
    inner=1.62
    vertices=[(radius*math.cos(i*math.pi/(count-1)),y+side*radius*math.sin(i*math.pi/(count-1)),z)
              for radius in (inner,outer) for z in (top-height,top) for i in range(count)]
    quads=[]
    for i in range(count-1):
        quads.append((i,i+count,i+count+1,i+1))
        quads.append((2*count+i,2*count+i+1,3*count+i+1,3*count+i))
    curved_count=len(quads)
    for i in range(count-1):
        quads.append((count+i,3*count+i,3*count+i+1,count+i+1))
        quads.append((i,i+1,2*count+i+1,2*count+i))
    if side<0:
        quads=[tuple(reversed(face)) for face in quads]
    wall=mesh("Continuous curved concrete retaining wall",vertices,quads,surface)
    for polygon in wall.data.polygons:
        polygon.use_smooth=polygon.index<curved_count
    return wall


def shaft_air():
    """Bounded atmosphere so lamps reveal airborne dust without veiling the corridor."""
    mat=material("Suspended dust in the stair shaft",(.30,.34,.33))
    nodes=mat.node_tree.nodes
    output=nodes.get("Material Output")
    for link in list(output.inputs["Surface"].links):
        mat.node_tree.links.remove(link)
    scatter=nodes.new("ShaderNodeVolumeScatter")
    scatter.inputs["Color"].default_value=(.47,.52,.50,1)
    scatter.inputs["Density"].default_value=.021
    scatter.inputs["Anisotropy"].default_value=.24
    mat.node_tree.links.new(scatter.outputs["Volume"],output.inputs["Volume"])
    volume=block("Bounded shaft atmosphere",(0,1.88,-5.25),(3.14,6.81,14.95),mat)
    volume["orynax_volume"]=True
    return scatter.inputs["Density"]


def cast_wall(side, height, surface):
    """Pour panels with actual recessed form ties and narrow construction joints."""
    rows,columns=14,6
    top=2.8
    vertices=[]
    faces=[]
    for row in range(rows):
        z0=top-height+height*row/rows+.001
        z1=top-height+height*(row+1)/rows-.001
        for col in range(columns):
            y0=LENGTH*col/columns+.0012
            y1=LENGTH*(col+1)/columns-.0012
            y,z=(y0+y1)*.5,(z0+z1)*.5+.042*math.sin(row*3+col)
            radius=.018+.004*math.sin(5*row+col*2)
            rect=[(y1,z),(y1,z1),(y,z1),(y0,z1),(y0,z),(y0,z0),(y,z0),(y1,z0)]
            circle=[(y+radius*math.cos(i*math.pi/4),z+radius*math.sin(i*math.pi/4)) for i in range(8)]
            recessed=[(y+(a-y)*.66,z+(b-z)*.66) for a,b in circle]
            first=len(vertices)
            vertices.extend((side*x,a,b) for x,ring in ((1.62,rect),(1.62,circle),(1.637,recessed)) for a,b in ring)
            for i in range(8):
                j=(i+1)%8
                faces.extend(((first+i,first+j,first+8+j,first+8+i),
                              (first+8+i,first+8+j,first+16+j,first+16+i)))
            faces.append(tuple(range(first+16,first+24)))
    if side>0:
        faces=[tuple(reversed(face)) for face in faces]
    mesh("Exposed poured panels with recessed form ties",vertices,faces,surface)
    block("Concrete backing behind formwork",(side*1.735,LENGTH/2,top-height*.5),(.19,LENGTH,height),surface)


def build_stairwell():
    concrete=material("Poured concrete · damp aggregate",(.23,.25,.238),texture=(2.2,68,.025),finish="concrete")
    steps=material("Worn stair nosings",(.23,.249,.231),roughness=.82,texture=(5.1,124,.010),finish="tread")
    inserts=material("Worn inset abrasive mineral",(.105,.126,.119),roughness=.76,texture=(7,158,.007),finish="tread")
    edge=material("Galvanized steel handrails",(.17,.19,.18),roughness=.41,metallic=.65,texture=(7,49,.007),finish="metal")
    divider=material("Rough shuttered partition",(.14,.155,.155),texture=(3.4,74,.028),finish="concrete")
    height=(FLIGHTS+1)*DROP
    for side in (-1,1):
        cast_wall(side,height,concrete)
    for side in (-1,1):
        y = LENGTH if side==1 else 0
        curved_wall(y,side,2.75 if side==1 else -.41,height,concrete)
    for flight in range(FLIGHTS):
        even=flight%2==0
        side=1 if even else -1
        x,_,z=flight_point(flight,0)
        for i in range(STEP_COUNT):
            _,y,top=flight_point(flight,(i+.01)*TREAD)
            cy=y+side*TREAD*.5
            block(f"Flight {flight+1} · tread {i+1:02}",(x,cy,top-.179),(1.53,TREAD+.009,.358),steps,.009)
            # Slightly recessed abrasive inserts run close to the rounded nosing.
            for gap in (.069,.091):
                block("Mineral anti-slip inlay",(x,cy+side*gap,top+.0008),(1.43,.013,.002),inserts,.001)
            block("Rounded exposed nosing",(x,cy+side*(TREAD*.5-.010),top-.010),(1.52,.022,.022),steps,.009)
        y_end=LENGTH if even else 0
        land_z=-(flight+1)*DROP
        half_deck(f"Semicircular landing {flight+1}",y_end,side,land_z,concrete)
        block("Central load-bearing divider",(0,LENGTH/2,z-.80),(.16,LENGTH-.38,1.86),divider,.008)
        wall_x=math.copysign(1.54,x)
        rail=[(wall_x,flight_point(flight,j*TREAD)[1],z+.94-j*RISE) for j in range(STEP_COUNT+1)]
        tube("Brushed steel flight rail",rail,.028,edge)
        for i in (1,4,8,12):
            _,y,top=flight_point(flight,i*TREAD)
            tube("Rail bracket",[(wall_x,y,top+.90),(wall_x,y,top+.83),(math.copysign(1.626,x),y,top+.79)],.014,edge)
        arc=[(1.54*math.cos(i*math.pi/22),y_end+side*1.54*math.sin(i*math.pi/22),land_z+.94) for i in range(23)]
        tube("Handrail bends around landing",arc,.028,edge)
        for k in (4,11,18):
            x,y,h=arc[k]
            tube("Curved landing rail fixing",[(x,y,h),(x,y,h-.065),
                (x*1.053,y_end+(y-y_end)*1.053,h-.092)],.013,edge)
    conduit=material("Aged electrical conduit",(.088,.107,.105),metallic=.45,
                     roughness=.53,texture=(5,46,.012),finish="metal")
    for side in (-1,1):
        x=side*1.57
        for y in (.63,3.21):
            tube("Recessed service conduit",[(x,y,2.31),(x,y,-FLIGHTS*DROP+.35)],.018,conduit)
            for n in range(FLIGHTS):
                block("Conduit saddle",(x,y,-n*DROP+.27),(.062,.096,.031),edge,.007)
    block("Ceiling above service stairs",(0,LENGTH/2,2.59),(3.42,4.02,.22),concrete)
    # Top floor is open on the incoming lane and stepped on the other side.
    block("Blocked former passage",(.86,-.21,1.1),(1.49,.34,2.2),concrete,.012)
    return concrete,edge


def build_campus(concrete, steel):
    plaster=material("Campus painted brick",(.36,.365,.326),texture=(2,56,.016))
    floor=material("Old terrazzo with worn polish",(.20,.198,.174),roughness=.53,texture=(2,91,.009),finish="terrazzo")
    seam=material("Grout and door gasket",(.085,.085,.072),texture=(5,65,.008))
    leaf=material("Institution green powder coat",(.105,.161,.155),roughness=.47,metallic=.33,texture=(3,65,.012),finish="metal")
    warm=material("Corridor diffuser",(.80,.62,.34),emission=2)
    glass=material("Wire glass in corridor door",(.20,.31,.30),roughness=.23,metallic=.39)
    block("Campus corridor floor",(-.84,-3.45,-.14),(2.98,6.90,.28),floor,.006)
    block("Ceiling tile grid",(-.84,-3.55,2.82),(3.03,7.10,.16),plaster)
    for x in (-2.39,.71):
        block("Academic corridor wall",(x,-3.51,1.42),(.21,7.12,2.84),plaster)
        block("Rubber skirting",(x+(.12 if x<0 else -.12),-3.5,.072),(.04,7,.144),seam,.008)
        for y in (-6,-4.6,-3.2,-1.8,-.4):
            tube("Painted wall expansion seam",[(x+(.108 if x<0 else -.108),y,0),(x+(.108 if x<0 else -.108),y,2.73)],.006,seam)
    block("Far vestibule wall",(-.85,-6.99,1.4),(3.12,.17,2.84),plaster)
    block("Far door frame",(-.86,-6.88,1.04),(1.32,.10,2.12),seam,.022)
    block("Paired university fire doors",(-.86,-6.82,1.02),(1.22,.066,2.025),leaf,.014)
    block("Meeting stile",(-.86,-6.78,1.025),(.023,.018,2.015),steel,.003)
    for x in (-1.16,-.56):
        block("Inset wired glass",(x,-6.77,1.47),(.295,.015,.535),glass,.013)
        block("Reflected edge in wired glass",(x-.07,-6.761,1.47),(.018,.008,.49),plaster,.002)
        block("Internal crash bar",(x,-6.72,1.02),(.43,.049,.051),steel,.009)
    for y in (-5.65,-2.92):
        block("Cast vent plate",(-2.268,y,.61),(.03,.42,.24),seam,.015)
        for k in range(6):
            block("Vent louvre",(-2.246,y,.521+k*.035),(.027,.368,.013),steel,.003)
    for y in (-1.82,-3.77):
        tube("Exposed electrical conduit",[(.581,y,1.92),(.581,y,2.62),(.52,y,2.71)],.018,steel)
        block("Junction box",(.566,y,1.98),(.07,.119,.135),steel,.012)
    for i in range(13):
        y = -.52-i*.52
        block("Terrazzo control joint",(-.84,y,.0003),(2.92,.005,.0006),seam)
    block("Left stair doorway pier",(-1.95,-.12,1.39),(.90,.32,2.78),concrete)
    block("Right stair doorway pier",(.26,-.12,1.39),(1.18,.32,2.78),concrete)
    block("Upper door lintel",(-.89,-.12,2.45),(1.22,.32,.63),concrete)
    for x in (-1.48,-.30):
        block("Very heavy door jamb",(x,-.292,1.11),(.068,.16,2.22),steel,.017)
    block("Door head",(-.89,-.292,2.21),(1.24,.16,.074),steel,.015)
    hinge=empty("Steel service door · hinge at left jamb",(-1.45,-.30,.03))
    attach(block("Solid steel door",(.564,-.023,1.073),(1.128,.052,2.146),leaf,.016),hinge)
    attach(block("Pressed steel inset",(.564,-.052,1.088),(1.02,.012,2.014),leaf,.016),hinge)
    attach(block("Scratched lower kick plate",(.564,-.062,.184),(.99,.016,.242),steel,.009),hinge)
    attach(block("Aged door identification plate",(.535,-.063,1.619),(.245,.012,.097),steel,.008),hinge)
    for x in (.445,.625):
        attach(block("Plate screw",(x,-.071,1.619),(.012,.005,.012),leaf,.003),hinge)
    attach(block("Latch backing plate",(.991,-.073,1.033),(.055,.017,.18),steel,.005),hinge)
    attach(tube("Brushed steel lever",[(.99,-.080,1.06),(.99,-.134,1.06),(.89,-.134,1.06)],.016,steel),hinge)
    for z in (.23,1.08,1.86):
        attach(tube("Service door hinge",[(-.009,-.058,z),(-.009,-.058,z+.078)],.023,steel),hinge)
    for y in (-2.35,-5.30):
        block("Recessed corridor lighting",(-.85,y,2.71),(.65,1.08,.029),steel,.012)
        block("Warm practical acrylic",(-.85,y,2.689),(.52,.93,.017),warm,.009)
    block("Inner campus window",(.585,-3.4,1.68),(.035,1.50,.94),steel,.015)
    block("Wired observation glass",(.558,-3.4,1.68),(.015,1.35,.80),glass,.006)
    for i in range(11):
        y = -4.02+i*.124
        tube("Wired glass mullion",[(.547,y,1.30),(.547,y,2.05)],.002,steel)
    ceiling=light("Corridor fluorescent main","AREA",(1,.78,.52),175,(-.95,-2.26,2.65),target=(-.63,-.8,.4),size=1.08)
    light("Cool academic window bounce","AREA",(.56,.72,.83),38,(.53,-3.4,1.69),target=(-.9,-2.2,1.0),size=1)
    light("Rear corridor pool","AREA",(1,.79,.61),100,(-.84,-5.23,2.66),target=(-.85,-4.2,.2),size=.87)
    return hinge,ceiling
