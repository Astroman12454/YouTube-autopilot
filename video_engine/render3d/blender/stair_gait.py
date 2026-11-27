"""Shared normalized stair stride. Staging and sound use the same contact clock."""
import math

FIRST_STEP = .38
STANDARD_TRAVEL = 11.88
RETREAT_TRAVEL = 8.30
STAIR_SHOTS = ("thirteen_steps","deeper_steps","retreat")


def travel_for(name, subjective):
    return RETREAT_TRAVEL if subjective and name=="retreat" else STANDARD_TRAVEL


def smooth(t):
    t=max(0.,min(1.,t))
    return t*t*(3-2*t)


def progress(u, travel):
    # A small cadence variation keeps the climb human without shifting the edit.
    u=max(0.,min(1.,u))
    a=math.tau*u
    return FIRST_STEP+travel*(u+.050*math.sin(a)/math.tau-.028*math.sin(2*a)/(2*math.tau))


def contacts(travel):
    for index in range(1,int(FIRST_STEP+travel)+1):
        lo,hi=0.,1.
        for _ in range(25):
            mid=(lo+hi)*.5
            if progress(mid,travel)<index:
                lo=mid
            else:
                hi=mid
        yield index,(lo+hi)*.5


def transfer(phase, ascending):
    # The foot lands at 0, then accepts weight before the other leg swings.
    sink=math.sin(math.pi*phase/.40)**2 if phase<.40 else 0.
    rise=math.sin(math.pi*phase)**2
    return (.012 if ascending else .017)*rise-(.015 if ascending else .025)*sink


def head_response(name, u):
    step=progress(u,travel_for(name,True))
    index=math.floor(step)
    phase=step-index
    climb=name=="retreat"
    ease=smooth(u/.08)*smooth((1-u)/.09)
    lateral=.016*math.sin(math.pi*step)
    vertical=transfer(phase,climb)
    fore=(.017 if climb else .010)*math.sin(math.tau*(phase-.07))
    roll=.016*math.sin(math.pi*step)
    return lateral*ease,fore*ease,vertical*ease,roll*ease
