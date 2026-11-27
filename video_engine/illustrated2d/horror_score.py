"""Render an original, deterministic score from the picture timeline."""
from array import array
import hashlib
import math
import wave

RATE = 24000
PROFILES = {"unease", "dread", "pressure", "release", "sting"}
ROOTS = (48.999, 51.913, 55.0, 58.270, 61.735, 65.406)
INTERVALS = (1.059463, 1.189207, 1.334840, 1.414214)


def render_score(data, destination):
    fps, frames = data["fps"], data["frames"]
    size = round(frames * RATE / fps)
    pcm = array("h", [0]) * (2 * size)
    seed = hashlib.blake2s(str(data.get("id", "orynax")).encode(), digest_size=4).digest()
    root = ROOTS[seed[0] % len(ROOTS)]
    interval = INTERVALS[seed[1] % len(INTERVALS)]
    tempo = 1.22 + (seed[2] % 8) * .085
    finish = 0
    for part in data.get("score", []):
        a, b = part["from"], part["to"]
        kind, energy = part["kind"], part["energy"]
        if not isinstance(a, int) or not isinstance(b, int) or not finish <= a < b <= frames:
            raise ValueError("Invalid score clock")
        if kind not in PROFILES or not math.isfinite(energy) or not 0 <= energy <= 1:
            raise ValueError("Unknown score profile or energy")
        first, last = round(a * RATE / fps), round(b * RATE / fps)
        count = last - first
        if count < 1:
            raise ValueError("Score span needs at least one sample")
        sting = kind == "sting"
        attack = max(1, min(count // 3, round(RATE * (.010 if sting else .19))))
        release = max(1, min(count // 3, round(RATE * (.22 if sting else .15))))
        for j in range(count):
            now = (first + j) / RATE
            elapsed = j / RATE
            u = j / count
            env = min(1., j / attack, (count - 1 - j) / release)
            if sting:
                # Slight downward bend on the bass and upper scraping partials.
                ring = math.exp(-elapsed * 5.8)
                bend = math.tau * (root * elapsed + 15 * (1 - math.exp(-elapsed * 9)) / 9)
                left = .17 * math.sin(bend) + ring * (.11 * math.sin(bend * 3.03) + .07 * math.sin(bend * 5.52))
                right = left + .032 * ring * math.sin(bend * 5.45 + .35)
                env *= math.exp(-elapsed * 4.0)
            else:
                center = math.tau * root * now
                wobble = .24 * math.sin(now * 1.19 + seed[3] / 73)
                low = .098 * math.sin(center) + .061 * math.sin(center * 2 + wobble)
                bow = math.sin(center * 3 * interval + 1.12 * math.sin(now * 1.77))
                metal = math.sin(center * 4.03 + .82 * math.sin(now * .91))
                swell = .48 + .52 * math.sin(math.tau * tempo * now / 4.3) ** 2
                if kind == "pressure":
                    pulse = (max(0., math.cos(math.tau * tempo * now)) ** 4) * (.39 + .61 * u)
                    left = (low * .61 + .081 * bow + .042 * metal) * (.77 + pulse * .56)
                    right = left + .043 * pulse * math.sin(center * 2.02)
                elif kind == "release":
                    left = (.76 * low + .052 * math.sin(center * 3 / 2)) * (1 - .57 * u)
                    right = left + .022 * math.sin(center * 2.01 - wobble)
                else:
                    color = .095 if kind == "dread" else .058
                    left = .75 * low + swell * (color * bow + .025 * metal)
                    right = left + .036 * swell * math.sin(center * 3.012 * interval - wobble)
            idx = 2 * (first + j)
            pcm[idx] = round(32767 * max(-.85, min(.85, left * env * energy)))
            pcm[idx + 1] = round(32767 * max(-.85, min(.85, right * env * energy)))
        finish = b
    with wave.open(str(destination), "wb") as output:
        output.setnchannels(2)
        output.setsampwidth(2)
        output.setframerate(RATE)
        output.writeframes(pcm.tobytes())
