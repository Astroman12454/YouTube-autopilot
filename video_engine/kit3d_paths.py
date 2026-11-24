"""World-space walking choreography for ORYNAX's authored 2.5D sets.

Route around actual furniture before rendering. Positions, gait and footstep
timing consume the same path. This is movement generation, not a render gate.
"""
from __future__ import annotations
import heapq
import math

# X/Z half-extents matching the corresponding unscaled kit3d model.
HALF = {
    "bed":(.55,1.06),"hospital_bed":(.55,1.06),"armchair":(.45,.40),
    "sofa":(.89,.35),"diner_booth":(.89,.35),"cinema_seats":(.89,.35),
    "church_pew":(.89,.35),"bench":(.76,.24),"waiting_seats":(.76,.24),
    "bookshelf":(.75,.24),"filing_cabinet":(.34,.25),"file_boxes":(.49,.24),
    "crate":(.34,.26),"rustic_chest":(.48,.29),"warehouse_rack":(.73,.34),
    "counter":(.99,.38),"garage_workbench":(.99,.38),"kitchen_sink":(.99,.38),
    "podium":(.39,.38),"chess_table":(.43,.43),"privacy_screen":(.67,.14),
    "hay_bale":(.54,.35),"rock":(.52,.38),"bush":(.77,.56),
    "tree":(.22,.22),"pine":(.22,.22),"fence":(.90,.10),
    "farmhouse":(2.05,1.40),"wood_cabin":(2.05,1.40),"period_shopfront":(2.05,1.80),
    "train_carriage":(4.15,1.01),"city_bus":(3.15,1.01),
    "tent":(1.13,.85),"early_public_call_box":(.55,.50),
    "streetlamp":(.12,.12),"gas_streetlamp":(.12,.12),
    "luggage_trolley":(.56,.32),"hotel_luggage_cart":(.56,.32),
}
def _rect(pos,hx,hz,pad):
    x,_,z=pos
    return (x-hx-pad,z-hz-pad,x+hx+pad,z+hz+pad)

def obstacles(layout,authored,actor_id,radius=.24):
    out=[]
    for d in layout.get("desks",[]):
        s=d["spec"];out.append(_rect(s["position"],s.get("width",1.6)/2,s.get("depth",.75)/2,radius))
    for c in layout.get("chairs",[]):
        # A seated actor may move off their own chair, not other chairs.
        if c.get("actorId")!=actor_id:
            out.append(_rect(c["spec"]["position"],.27,.27,radius))
    for v in layout.get("vehicles",[]):
        if any(o.get("actorId")==actor_id for o in v.get("occupants",[])):continue
        angle=v.get("heading",0);c,s=abs(math.cos(angle)),abs(math.sin(angle))
        out.append(_rect(v["position"],.95*c+2.4*s,.95*s+2.4*c,radius))
    for p in (authored or {}).get("pieces",[]):
        size=HALF.get(p["kind"])
        if size and abs(p["position"][1])<.4:
            scale=p.get("scale",1);out.append(_rect(p["position"],size[0]*scale,size[1]*scale,radius))
    return out

def inside(p,r):
    return r[0]+1e-7<p[0]<r[2]-1e-7 and r[1]+1e-7<p[1]<r[3]-1e-7

def segment_clear(a,b,rects):
    # Slab intersection with slightly inset edges: touching a padded corner
    # is permissible but entering the interior is not.
    for r in rects:
        lo,hi=0.,1.
        for j in (0,1):
            mn,mx=r[j]+1e-6,r[j+2]-1e-6
            d=b[j]-a[j]
            if abs(d)<1e-10:
                if not mn<a[j]<mx:lo,hi=1.,0.;break
                continue
            l,h=sorted(((mn-a[j])/d,(mx-a[j])/d))
            lo,hi=max(lo,l),min(hi,h)
            if lo>hi:break
        if lo<=hi:return False
    return True

def _shortest(a,b,rects,bounds):
    if any(not (bounds[0]<=p[0]<=bounds[2] and bounds[1]<=p[1]<=bounds[3]) for p in (a,b)):return None
    if any(inside(a,r) or inside(b,r) for r in rects):return None
    if segment_clear(a,b,rects):return [a,b]
    nodes=[a,b]
    for l,bot,r,top in rects:
        for p in ((l-.035,bot-.035),(l-.035,top+.035),(r+.035,bot-.035),(r+.035,top+.035)):
            if bounds[0]<=p[0]<=bounds[2] and bounds[1]<=p[1]<=bounds[3] and not any(inside(p,q) for q in rects):nodes.append(p)
    q=[(0.,0)];cost={0:0.};prev={}
    while q:
        d,i=heapq.heappop(q)
        if d>cost[i]+1e-8:continue
        if i==1:
            path=[b]
            while i!=0:i=prev[i];path.append(nodes[i])
            return path[::-1]
        for j,p in enumerate(nodes):
            if i==j or not segment_clear(nodes[i],p,rects):continue
            nd=d+math.dist(nodes[i],p)
            if nd<cost.get(j,math.inf):cost[j]=nd;prev[j]=i;heapq.heappush(q,(nd,j))
    return None

def distance(points):
    return sum(math.hypot(b[0]-a[0],b[2]-a[2]) for a,b in zip(points,points[1:]))

def position(start,action,t):
    if not action.get("to"):return start
    points=[start,*action.get("via",[]),action["to"]]
    u=max(0.,min(1.,(t-action["at"])/max(.01,action["duration"])))
    left=distance(points)*u*u*u*(u*(u*6-15)+10)
    for a,b in zip(points,points[1:]):
        length=distance([a,b])
        if length>1e-8 and left<=length:return [x+(y-x)*left/length for x,y in zip(a,b)]
        left-=length
    return points[-1]

def actor_position(card,t):
    origin=card["start"];previous=None
    for a in card.get("track") or [card["action"]]:
        if a["at"]>t:break
        if previous:origin=position(origin,previous,a["at"])
        previous=a
    return position(origin,previous,t) if previous else origin

def choreograph(cast,layout,authored):
    exterior=bool((authored or {}).get("exterior"))
    bounds=(-8.,-10.,8.,7.) if exterior else (-4.6,-3.1,4.6,5.2)
    done=[]
    def moves(card):
        return any(a.get("to") for a in card.get("track") or [card["action"]])
    # Stationary actors reserve their positions first regardless of cast order.
    for card in sorted(cast,key=moves):
        origin=card["start"]
        rects=obstacles(layout,authored,card["id"],.24*card["look"].get("size",1))
        for a in card.get("track") or [card["action"]]:
            if a["type"] not in ("walk","run","carry") or not a.get("to"):continue
            start=(origin[0],origin[2]);end=(a["to"][0],a["to"][2])
            # Sample already-choreographed participants at the same time,
            # not their entire swept path. Try nearby lanes if needed.
            candidates=[]
            direct=_shortest(start,end,rects,bounds)
            if direct:candidates.append(direct)
            for dz in (-.65,.65,-1.25,1.25,-1.9,1.9):
                mid=((start[0]+end[0])/2,(start[1]+end[1])/2+dz)
                if not (bounds[0]<=mid[0]<=bounds[2] and bounds[1]<=mid[1]<=bounds[3]):continue
                first=_shortest(start,mid,rects,bounds);last=_shortest(mid,end,rects,bounds)
                if first and last:candidates.append(first+last[1:])
            best=None
            for path in sorted(candidates,key=lambda p:sum(math.dist(x,y) for x,y in zip(p,p[1:]))):
                trial={**a,"via":[[x,origin[1],z] for x,z in path[1:-1]]}
                collision=False
                for n in range(25):
                    t=a["at"]+a["duration"]*n/24
                    p=position(origin,trial,t)
                    for other in done:
                        q=actor_position(other,t)
                        if math.hypot(p[0]-q[0],p[2]-q[2])<.43:
                            collision=True;break
                    if collision:break
                if not collision:best=trial;break
            if best is None:
                raise ValueError(f"{card['id']}: no clear walking path to authored destination")
            a.update(best);origin=a["to"]
        done.append(card)
