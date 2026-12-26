"""Las pruebas no salen a la red (26-12-2026): dos de la publicación llamaban a Buffer con una clave inventada cada vez que se pasaban, también en GitHub."""
import urllib.error
import urllib.request

import pytest


@pytest.fixture(autouse=True)
def _sin_red(monkeypatch):
    real = urllib.request.urlopen

    def solo_local(req, *a, **k):
        url = str(getattr(req, "full_url", req))
        if url.startswith(("http://127.0.0.1", "http://localhost", "file:", "data:")):
            return real(req, *a, **k)
        raise urllib.error.URLError("las pruebas no salen a la red")

    monkeypatch.setattr(urllib.request, "urlopen", solo_local)
