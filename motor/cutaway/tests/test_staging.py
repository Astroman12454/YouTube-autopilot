"""El gesto de la primera frase tiene que poder representarse con el modelo disponible."""
from cutaway.engine import testlane, validate


def test_new_openings_cannot_claim_a_pose_under_furniture():
    beat = {"head": "RUN", "graphic": {"type": "mascot", "pose":"panic","look":"3d"}}
    sc = {"visual":{"kind":"info", "bg":"toon_coffee", "beats":[beat]}}
    ep = {"format":"humor", "episode_id":"2026-12-17-sample-01-en", "scenes":[sc]}
    for line in ["I’m currently hiding under our diner table.", "POV: You're crawling beneath a desk!"]:
        sc["narration"] = line
        assert "bajo un mueble" in validate._opening_errors(ep)[0]
        old = {**ep, "episode_id":"2026-12-14-sample-01-en"}
        assert not validate._opening_errors(old)
        assert validate.opening_staging(old)
    for line in ["You're hiding under pressure.", "I was hiding under our table.",
                 "Your donut is hiding under a table.", "I'm pointing at the table."]:
        sc["narration"] = line
        assert not validate._opening_errors(ep)
    assert "pose, el decorado y el objeto" in testlane._comedy_guide({})
