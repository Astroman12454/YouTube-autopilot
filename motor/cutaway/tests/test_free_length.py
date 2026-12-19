from cutaway.engine import experiments, validate


def _ep(n):
    return {"format": "humor", "exp": {"length": "free"},
            "scenes": [{"narration": " ".join(["word"] * n)}]}


def test_free_length_range():
    assert experiments.word_range(_ep(40)) == (25, 500)
    assert validate.HUMOR_WORDS == (25, 500)


def test_free_is_measured_by_real_band():
    assert experiments.real_length(_ep(40)) == "short"
    assert experiments.real_length(_ep(70)) == "medium"
    assert experiments.real_length(_ep(110)) == "long"
    assert experiments.real_length(_ep(300)) == "xlong"


def test_xlong_never_planned():
    assert experiments.bank()["length"]["options"]["xlong"].get("measure_only")
