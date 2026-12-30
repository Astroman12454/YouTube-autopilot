"""LA COLA DE TOMAS (29-12-2026): la máquina que acaba antes ayuda a las demás y ninguna toma se dibuja dos veces."""
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor

import pytest

from cutaway.engine import pool as Q
from cutaway.engine import takes as T


@pytest.fixture
def repos(tmp_path):
    g = lambda *a, cwd=None: subprocess.run(["git", *a], cwd=cwd, check=True, capture_output=True)
    g("init", "-q", "--bare", str(tmp_path / "o.git")); out = []
    for k in range(4):
        d = tmp_path / f"m{k}"; g("clone", "-q", str(tmp_path / "o.git"), str(d)); out.append(d)
    return out


def test_cada_toma_tiene_un_solo_dueno(repos):
    P = [Q.Pool("55", d, f"m{k}") for k, d in enumerate(repos)]
    with ThreadPoolExecutor(4) as ex:   # las cuatro a la vez a por la misma
        assert sorted(ex.map(lambda p: p.claim("s1.1-2"), P)) == [False, False, False, True]
    assert set(P[0].taken()) == {"refs/cola/55/s1_1-2"} and Q.Pool("56", repos[0]).taken() == {}   # otra ejecución no la ve


def test_si_la_respuesta_se_pierde_la_toma_no_se_queda_sin_nadie(repos, monkeypatch):
    """El apunte llega a GitHub pero a la máquina le dice que ha fallado: es suya. Si la daba por ajena, no la dibujaba nadie hasta el final, y ahí, en una sola máquina."""
    git = Q._git
    def flaky(*a, **k):
        r = git(*a, **k)
        if a[0] == "push":
            r.returncode = 1
        return r
    a, b = Q.Pool("8", repos[0], "a"), Q.Pool("8", repos[1], "b"); assert b.claim("s2.1"); monkeypatch.setattr(Q, "_git", flaky)
    assert a.claim("s1.1") is True and a.claim("s2.1") is False


def test_primero_lo_suyo_y_luego_lo_ultimo_de_quien_mas_tiene(repos):
    a, b = Q.Pool("7", repos[0], "a"), Q.Pool("7", repos[1], "b"); A, B, C = ["a1", "a2"], ["b1", "b2", "b3", "b4"], ["c1", "c2"]
    assert b.next(B, [A, C]) == "b1" and [a.next(A, [B, C]) for _ in range(4)] == ["a1", "a2", "b4", "b3"]
    rest = [a.next(A, [B, C]) for _ in range(4)]; assert sorted(x for x in rest if x) == ["b2", "c1", "c2"] and rest[-1] is None and b.next(B, [A, C]) is None
    assert Q.Pool("999999999999", repos[2]).clear() == 8 and a.taken() == {}   # las de hace días se quitan solas


def test_sin_cola_cada_una_hace_lo_suyo(tmp_path, monkeypatch):
    """Si la cola no responde, nadie se queda parado: cada máquina dibuja lo que tenía asignado."""
    P = [{"key": k, "shot": k, "a": i * 30, "b": i * 30 + 29, "seed": i * 30, "how": "draw"} for i, k in enumerate("abcd")]; (tmp_path / "plan.json").write_text(json.dumps({"pieces": P})); (tmp_path / "parts.json").write_text(json.dumps([["a", "b"], ["c", "d"]]))
    drawn = []; monkeypatch.setattr(T, "bundled", lambda d, *a: d); monkeypatch.setattr(T, "draw", lambda out, keys, log, bundle: drawn.extend(keys) or {})
    monkeypatch.setattr(Q.Pool, "taken", lambda s: None); T.work(tmp_path, ["a", "b"]); assert drawn == ["a", "b"]
    drawn.clear(); left = ["a", "b", "d"]; monkeypatch.setattr(Q.Pool, "next", lambda s, mine, others: left.pop(0) if left else None); monkeypatch.setenv("GITHUB_RUN_ID", "1"); T.work(tmp_path, ["a", "b"]); assert drawn == ["a", "b", "d"]   # y con cola, también lo de otra
