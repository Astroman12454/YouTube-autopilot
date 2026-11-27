"""Deterministic, original POV breathing and distant vocal effects."""
import math
import random


def smooth(x):
    x=max(0.,min(1.,x))
    return x*x*(3-2*x)


def close_breath(rate, seconds, effort, seed, gasp=False):
    """Shape aspiration from a voiced tract and turbulence, with a rest in between."""
    rng=random.Random(seed)
    count=max(1,round(seconds*rate))
    inhale=.44-.16*effort
    release=inhale+.062-.026*effort
    delay=0.22 if gasp else release
    fast=slow=rumble=phase=0.
    resonance=rng.uniform(610,775)
    drive=rng.uniform(.92,1.08)
    for j in range(count):
        t=j/rate
        u=j/count
        noise=rng.uniform(-1,1)
        fast+=.155*(noise-fast)
        slow+=.054*(noise-slow)
        rumble+=.012*(noise-rumble)
        intake=smooth(u/.055)*(1-smooth((u-inhale*.59)/(inhale*.41)))
        out=smooth((u-delay)/.09)*(1-smooth((u-.69)/.31))
        flutter=1+.16*math.sin(math.tau*(11.6+effort*4)*t+.8)
        phase+=math.tau*(resonance-130*u+30*math.sin(t*13))/rate
        airway=(fast-slow)*.84+(slow-rumble)*.91+(noise-fast)*(.095+.07*effort)
        hiss=(fast-slow)*.39+(noise-fast)*.07
        tone=math.sin(phase)*(fast-slow)
        gain=(.17+.075*effort)*(1.5 if gasp else 1.)
        yield gain*drive*((airway+.24*tone)*intake*(1+.8*gasp)+
                         (hiss+(slow-rumble)*.62)*out*flutter)


def sob_below(rate, seed):
    """A wavering, voiced cry at its source. Distance and echoes are applied by the mixer."""
    rng=random.Random(seed)
    f0=rng.uniform(465,525)
    air=low=0.
    for delay,duration,offset,power in ((.06,.54,0,1),(.16,.39,-56,.70),(.21,.71,15,.79)):
        for _ in range(round(delay*rate)):
            yield 0.
        phase=0.
        length=round(duration*rate)
        for i in range(length):
            t=i/rate
            u=i/length
            noise=rng.uniform(-1,1)
            air+=.16*(noise-air)
            low+=.032*(noise-low)
            f=f0+offset+108*math.sin(math.pi*u)-114*u+14*math.sin(math.tau*6.4*t)+(air-low)*28
            phase+=math.tau*f/rate
            voiced=(.56*math.sin(phase)+.25*math.sin(2*phase+.1)+
                    .20*math.sin(3*phase)+.13*math.sin(5*phase+.45))
            airiness=(air-low)*.34+(noise-air)*.055
            broken=(.80+.20*math.sin(math.tau*9.2*t))
            env=smooth(u/.11)*smooth((1-u)/.22)
            yield (voiced*broken+airiness)*env*power*.15
