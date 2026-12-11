"""Alineación forzada: Viterbi y reparto de palabras con emisiones sintéticas (sin descargar el modelo)."""
import numpy as np

from cutaway.engine import force_align as fa

VOCAB = {"<pad>": 0, "|": 1, "A": 2, "B": 3, "C": 4, "'": 5}


def _emissions(seq: list[int], T_per: int = 5, V: int = 6) -> np.ndarray:
    rows = []
    for tok in seq:
        for _ in range(T_per):
            r = np.full(V, 0.01); r[tok] = 0.95; rows.append(r / r.sum())
    return np.log(np.array(rows))


def test_viterbi_orders_tokens():
    seq = [0, 2, 0, 3, 3, 0, 4, 0]
    path = fa.viterbi(_emissions(seq), [2, 3, 4])
    assert [p[0] for p in path] == [0, 1, 2]
    assert path[0][1] < path[1][1] < path[2][1]
    assert path[1][1] == 15 and path[1][2] == 25         # B ocupa los frames 15–24


def test_align_words_times_and_match():
    # "AB C" + silencio; la cifra «2018» no tiene letras y se coloca entre vecinas
    seq = [0, 2, 3, 1, 0, 4, 0]
    logp = _emissions(seq)
    out, match = fa.align_emissions(["Ab,", "2018", "c."], logp, VOCAB, 0.02, len(seq) * 5 * 0.02)
    assert [w for _, _, w in out] == ["Ab,", "2018", "c."]
    assert out[0][0] < out[0][1] <= out[1][0] <= out[1][1] <= out[2][0] < out[2][1]
    assert match == round(2 / 3, 3)
    assert abs(out[2][0] - 25 * 0.02) < 1e-6


def test_tokens_for():
    assert fa.tokens_for("there's") == "THERE'S"
    assert fa.tokens_for("twenty-four,") == "TWENTYFOUR"
    assert fa.tokens_for("2018") == ""
