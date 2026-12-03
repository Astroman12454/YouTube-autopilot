"""Original underpass bed. Muted impacts take the place of the booth drone."""
import numpy as np
from scipy.io.wavfile import write

RATE = 48000


def score(path, duration):
    t = np.arange(round(duration * RATE)) / RATE
    bent = 2*np.pi*52.7*t + .42*np.sin(.23*t)
    foundation = (.041*np.sin(bent) + .022*np.sin(2.011*bent) +
                  .013*np.sin(5.58*bent + .18*np.sin(t)))
    left = foundation.copy()
    right = foundation.copy()
    # Hollow tuned concrete knocks, accelerating as the stair lights go out.
    for beat, onset in enumerate((.1, 3.6, 8.5, 12.8, 16.9, 20.0, 24.7,
                                 28.7, 32., 34.7, 36., 37.7, 39., 40.1, 42.5, 46.0, 48.5)):
        at = round(onset*RATE)
        phase = t[:len(t)-at]
        f = 126 if beat % 3 else 157
        pulse = .095*(1-np.exp(-55*phase))*np.exp(-5.4*phase)
        ring = pulse*(np.sin(2*np.pi*f*phase)+.27*np.sin(2*np.pi*f*2.37*phase))
        left[at:] += ring*(.84 if beat % 2 else .98)
        right[at:] += ring*(.98 if beat % 2 else .82)
    envelope = (1-np.exp(-40*t))*np.minimum(1, (duration-t)/.10)
    envelope *= 1 + .26*np.exp(-((t-39)/6.7)**2) - .30*np.exp(-((t-44.7)/.55)**2)
    pcm = (np.column_stack((left,right))*envelope[:,None]*32767).astype("<i2")
    write(path,RATE,pcm)
