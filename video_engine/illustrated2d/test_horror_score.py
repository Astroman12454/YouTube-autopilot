import tempfile
import unittest
import wave
from array import array
from pathlib import Path
from video_engine.illustrated2d.horror_score import RATE, render_score


class HorrorScoreTest(unittest.TestCase):
    def test_measured_silence_sting_and_seed(self):
        frames_per_sample = RATE // 30
        score = [
            {"from": 0, "to": 18, "kind": "dread", "energy": .61},
            {"from": 26, "to": 42, "kind": "sting", "energy": .85},
            {"from": 42, "to": 60, "kind": "release", "energy": .40},
        ]
        timeline = {"fps": 30, "frames": 60, "id": "different-room", "score": score}
        with tempfile.TemporaryDirectory() as tmp:
            output = Path(tmp) / "score.wav"
            render_score(timeline, output)
            original = output.read_bytes()
            render_score(timeline, output)
            self.assertEqual(output.read_bytes(), original)
            render_score({**timeline, "id": "other-door"}, output)
            self.assertNotEqual(output.read_bytes(), original)
            render_score(timeline, output)
            with wave.open(str(output), "rb") as stream:
                self.assertEqual((stream.getnchannels(), stream.getnframes()), (2, 2 * RATE))
                pcm = array("h")
                pcm.frombytes(stream.readframes(2 * RATE))
        self.assertFalse(any(pcm[18 * frames_per_sample * 2:26 * frames_per_sample * 2]))
        self.assertTrue(any(pcm[26 * frames_per_sample * 2:27 * frames_per_sample * 2]))
        self.assertLess(max(abs(sample) for sample in pcm), .4 * 32767)
