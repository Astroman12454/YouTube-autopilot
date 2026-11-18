"""Lista los modelos de la Gemini API disponibles para la clave (solo nombres, nunca la clave).

Uso: python -m video_engine.diagnose
"""
from __future__ import annotations

import json
import urllib.parse
import urllib.request

from .config import secret

BASE_URL = "https://generativelanguage.googleapis.com/v1beta"
KEYWORDS = ("tts", "veo", "image", "imagen")


def list_models() -> list[dict]:
    key = secret("GEMINI_API_KEY")
    models, token = [], None
    while True:
        url = f"{BASE_URL}/models?pageSize=1000" + (f"&pageToken={urllib.parse.quote(token)}" if token else "")
        req = urllib.request.Request(url, headers={"x-goog-api-key": key})
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = json.load(resp)
        models += data.get("models", [])
        token = data.get("nextPageToken")
        if not token:
            return models


def find_models(keyword: str) -> list[str]:
    return [m["name"].removeprefix("models/") for m in list_models() if keyword in m["name"]]


def main() -> None:
    for m in list_models():
        name = m["name"].removeprefix("models/")
        if any(k in name for k in KEYWORDS):
            print(f"{name}\t{','.join(m.get('supportedGenerationMethods', []))}")


if __name__ == "__main__":
    main()
