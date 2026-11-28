"""Shared animation and cue timing for the SCP-970 practicals."""
import math

CONTACT=.56
LAMP_DIPS=(.26,.67)


def smooth(x):
    x=max(0.,min(1.,x))
    return x*x*(3-2*x)


def ease(u,start,end):
    return smooth((u-start)/(end-start))


def lamp_output(u):
    value=1.
    for center in LAMP_DIPS:
        dip=ease(u,center-.067,center-.025)*(1-ease(u,center+.018,center+.10))
        value*=1-.88*dip
    return value


def marker_pose(u):
    """Offsets from the resting torch, plus wrist withdrawal and finger opening."""
    reach=ease(u,.08,CONTACT)
    # The moving object eases down parallel to the writing surface.
    marker=(.39*(1-reach),.36*(1-reach),.205*(1-reach))
    withdraw=ease(u,CONTACT+.065,.93)
    finger_open=ease(u,CONTACT,CONTACT+.14)
    hand=(marker[0]+.028+.34*withdraw,marker[1]+.073+.26*withdraw,
          marker[2]+.028+.105*withdraw+.018*math.sin(math.pi*withdraw))
    return marker,hand,finger_open
