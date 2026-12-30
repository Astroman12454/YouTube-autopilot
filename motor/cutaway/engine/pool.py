"""LA COLA DE TOMAS (29-12-2026). Las máquinas de GitHub no son iguales: con el trabajo repartido de antemano, la más lenta tardó 800 s en lo que las rápidas hacían en 390, y el vídeo esperándola. Ahora, quien acaba lo
suyo coge lo que a otra le queda por empezar. Para que dos no dibujen lo mismo, cada toma se apunta antes con una referencia de git (`refs/cola/<ejecución>/<toma>`): solo la primera que la crea se la queda.
Va por git y no por la API, que tiene un cupo por hora para todo el repo. Si algo falla (`None`), cada máquina hace lo que tenía asignado, como antes; repetir una toma no estropea nada.
"""
from __future__ import annotations

import os
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OLD = 400_000_000   # las ejecuciones de GitHub se numeran seguidas: esto son unos dos días


def _git(*a: str, **k) -> subprocess.CompletedProcess:
    env = {**os.environ, "GIT_TERMINAL_PROMPT": "0"}
    for q in ("AUTHOR", "COMMITTER"):
        env.setdefault(f"GIT_{q}_NAME", "cola"); env.setdefault(f"GIT_{q}_EMAIL", "cola@localhost")
    return subprocess.run(["git", *a], cwd=k.pop("cwd", ROOT), capture_output=True, text=True, timeout=k.pop("timeout", 90), env=env)


class Pool:
    def __init__(self, run: str | None = None, cwd: Path = ROOT, who: str = ""):
        self.run = run if run is not None else os.environ.get("GITHUB_RUN_ID", "") + ("-" + os.environ["GITHUB_RUN_ATTEMPT"] if os.environ.get("GITHUB_RUN_ATTEMPT", "1") != "1" else ""); self.cwd = cwd; self.who = who or os.environ.get("RUNNER_NAME", str(os.getpid())); self.mark = ""

    def _ref(self, key: str) -> str:
        return f"refs/cola/{self.run}/{re.sub(r'[^A-Za-z0-9_-]', '_', key)}"

    def taken(self) -> dict[str, str] | None:
        """Las que ya tienen dueño: {su referencia: la marca de quien la tiene}. `None`: no se puede saber."""
        if not self.run:
            return None
        try:
            r = _git("ls-remote", "origin", f"refs/cola/{self.run}/*", cwd=self.cwd)
        except (subprocess.TimeoutExpired, OSError):
            return None
        return {(w := q.split("\t"))[1]: w[0] for q in r.stdout.splitlines() if "\t" in q} if r.returncode == 0 else None

    def claim(self, key: str) -> bool | None:
        """`True`: es mía. `False`: otra se ha adelantado. `None`: no se puede apuntar."""
        try:
            if not self.mark:   # un commit vacío y propio: si dos apuntaran el mismo, git diría a las dos que sí
                tree = _git("hash-object", "-t", "tree", "-w", os.devnull, cwd=self.cwd).stdout.strip(); self.mark = _git("commit-tree", tree, "-m", f"cola {self.run} {self.who} {os.urandom(6).hex()}", cwd=self.cwd).stdout.strip()
            if not self.mark:
                return None
            ref = self._ref(key); r = _git("push", "-q", f"--force-with-lease={ref}:", "origin", f"{self.mark}:{ref}", cwd=self.cwd)
            if r.returncode == 0:
                return True
            T = self.taken(); return None if T is None or ref not in T else T[ref] == self.mark   # el apunte pudo llegar aunque la respuesta se perdiera: entonces es mía
        except (subprocess.TimeoutExpired, OSError):
            return None

    def next(self, mine: list[str], others: list[list[str]]) -> str | None:
        """La siguiente toma para esta máquina, ya apuntada: primero las suyas, por orden; después, la última sin empezar de la que más tenga pendiente. `None`: no queda ninguna. Lanza `RuntimeError` si la cola no funciona."""
        while True:
            T = self.taken()
            if T is None:
                raise RuntimeError("la cola no responde")
            free = lambda L: [k for k in L if self._ref(k) not in T]
            own = free(mine); rest = max((free(L) for L in others), key=len, default=[]); k = own[0] if own else rest[-1] if rest else None
            if k is None:
                return None
            got = self.claim(k)
            if got is None:
                raise RuntimeError("no se puede apuntar en la cola")
            if got:
                return k

    def clear(self) -> int:
        """Al unir el vídeo: fuera las marcas de esta ejecución y las que quedaran de ejecuciones de hace días."""
        try:
            r = _git("ls-remote", "origin", "refs/cola/*", cwd=self.cwd); now = int(re.match(r"\d+", self.run)[0]) if re.match(r"\d+", self.run or "") else 0
            L = [q.split("\t")[1] for q in r.stdout.splitlines() if "\t" in q]; L = [q for q in L if q.split("/")[2] == self.run or (m := re.match(r"\d+", q.split("/")[2])) and now and int(m[0]) < now - OLD]
            for i in range(0, len(L), 100):
                _git("push", "-q", "origin", *[f":{q}" for q in L[i:i + 100]], cwd=self.cwd)
            return len(L)
        except (subprocess.TimeoutExpired, OSError, IndexError):
            return 0
