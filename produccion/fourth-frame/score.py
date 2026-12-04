"""Dark bowed harmony punctuated by a rising, decaying three-note pattern."""
import numpy as np
from scipy.io.wavfile import write

RATE = 48000


def score(path, duration):
    t = np.arange(round(duration * RATE)) / RATE
    f = 58.2
    base = .035*np.sin(2*np.pi*f*t+.22*np.sin(t*.61))
    bow = (.021*np.sin(2*np.pi*f*1.497*t)+.014*np.sin(2*np.pi*f*4.18*t))
    texture = (.70+.30*np.sin(t*.23)**2)*bow
    left = base + texture
    right = base + .79*texture
    for i, onset in enumerate((.20,5.6,10.8,15.2,20.0,25.25,29.3,34.9,37.5,42.1,45.1)):
        at = round(onset * RATE)
        age = t[:len(t)-at]
        tone = 184.99 * (1.,1.122,1.414)[i%3]
        tune = (.047*np.sin(2*np.pi*tone*age)+.012*np.sin(4*np.pi*tone*age))
        tune *= (1-np.exp(-18*age))*np.exp(-2.2*age)
        left[at:] += tune*(.88 if i%2 else 1.04)
        right[at:] += tune*(1.04 if i%2 else .88)
    volume = (1-np.exp(-34*t))*np.minimum(1, (duration-t)/.11)
    volume *= 1 + .26*np.exp(-((t-42)/5)**2) - .42*np.exp(-((t-37.6)/.60)**2)
    write(path,RATE,(np.column_stack((left,right))*volume[:,None]*32767).astype("<i2"))
