"""Original stereo score, with a motif in the two channels that comes apart."""
import numpy as np
from scipy.io.wavfile import write

RATE = 48000


def score(path, duration):
    t = np.arange(round(duration * RATE)) / RATE
    bass = .041*np.sin(2*np.pi*62*t+.24*np.sin(.39*t))
    carrier = 2*np.pi*124*t
    pulse = .38+.62*np.sin(np.pi*t/1.53)**6
    left = bass + pulse*(.027*np.sin(carrier)+.011*np.sin(carrier*3.47))
    right = bass + pulse*(.025*np.sin(carrier+.24*np.sin(.43*t))+.012*np.sin(carrier*3.48))
    for i, onset in enumerate((.05, 2.8, 8.5, 10.1, 15.1, 17.55, 24.9, 27.6,
                                31.7, 32.55, 37.6, 40.1, 43.5, 45.4)):
        at = round(onset*RATE)
        phase = t[:len(t)-at]
        f = (186,248,203)[i%3]
        note = .056*(1-np.exp(-43*phase))*np.exp(-3.2*phase)
        note *= np.sin(2*np.pi*f*phase) + .18*np.sin(2*np.pi*f*2.013*phase)
        left[at:] += note*(1.02 if i%2 else .72)
        right[at:] += note*(.72 if i%2 else 1.02)
    gain=(1-np.exp(-33*t))*np.minimum(1,(duration-t)/.10)
    gain*=1+.24*np.exp(-((t-40)/5)**2)-.43*np.exp(-((t-41.94)/.60)**2)
    write(path,RATE,(np.column_stack((left,right))*gain[:,None]*32767).astype("<i2"))
