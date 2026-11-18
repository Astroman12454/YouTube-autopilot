"""Proveedor Veo 3.1 Lite a través de la Gemini API (REST, operaciones de larga duración).

Endpoints según el cookbook oficial (google-gemini/cookbook, Get_started_Veo_REST):
  POST {BASE}/models/{model}:predictLongRunning  -> {"name": "<operación>"}
  GET  {BASE}/{operación}                         -> {"done": true, "response": {"generateVideoResponse": {...}}}
  GET  {video.uri}                                -> MP4 (con la clave)

ESTADO: escrito, NO probado contra la API real (requiere facturación de pago).
"""
from __future__ import annotations

import base64
import json
import mimetypes
import time
import urllib.error
import urllib.request
from pathlib import Path

from ..config import secret
from .base import Capabilities, PolicyRejected, PollResult, ProviderError, VideoJob, VideoProvider

BASE_URL = "https://generativelanguage.googleapis.com/v1beta"
TRANSIENT = {408, 429, 500, 502, 503, 504}
POLICY_HINTS = ("safety", "policy", "blocked", "prohibited", "responsible ai", "raiMediaFiltered", "filtered")


class VeoProvider(VideoProvider):
    name = "veo-3.1-lite"

    def __init__(self, cfg: dict):
        pcfg = cfg["providers"][self.name]
        self.model = pcfg["model"]
        self.prices = pcfg["price_per_second"]
        self.capabilities = Capabilities(
            durations=pcfg["durations"],
            supports_first_frame=pcfg.get("supports_first_frame", False),
            last_frame_durations=pcfg.get("supports_last_frame_durations", []),
            native_audio=True,
        )
        self.http_attempts = cfg["retries"]["http_attempts"]
        self.backoff = cfg["retries"]["backoff_base_s"]
        self.api_key = secret("GEMINI_API_KEY")

    # --- utilidades HTTP -------------------------------------------------
    def _request(self, url: str, body: dict | None = None, raw: bool = False):
        data = json.dumps(body).encode() if body is not None else None
        last = None
        for attempt in range(1, self.http_attempts + 1):
            req = urllib.request.Request(
                url, data=data, method="POST" if data else "GET",
                headers={"x-goog-api-key": self.api_key, "Content-Type": "application/json"},
            )
            try:
                with urllib.request.urlopen(req, timeout=120) as resp:
                    payload = resp.read()
                    return payload if raw else json.loads(payload)
            except urllib.error.HTTPError as err:
                text = err.read().decode("utf-8", "replace")
                if any(h.lower() in text.lower() for h in POLICY_HINTS) and err.code == 400:
                    raise PolicyRejected(text[:500])
                if err.code not in TRANSIENT:
                    raise ProviderError(f"HTTP {err.code}: {text[:500]}")
                last = f"HTTP {err.code}"
                retry_after = err.headers.get("Retry-After")
                wait = float(retry_after) if retry_after and retry_after.isdigit() else self.backoff * 2 ** (attempt - 1)
            except urllib.error.URLError as err:
                last, wait = str(err), self.backoff * 2 ** (attempt - 1)
            time.sleep(min(wait, 60))
        raise ProviderError(f"agotados los reintentos: {last}")

    @staticmethod
    def _image(path: Path) -> dict:
        mime = mimetypes.guess_type(str(path))[0] or "image/png"
        return {"bytesBase64Encoded": base64.b64encode(Path(path).read_bytes()).decode(), "mimeType": mime}

    # --- interfaz ---------------------------------------------------------
    def estimate_cost(self, duration_s: float, resolution: str) -> float:
        return round(duration_s * self.prices[resolution], 4)

    def submit(self, job: VideoJob) -> str:
        if job.duration_s not in self.capabilities.durations:
            raise ProviderError(f"duración {job.duration_s}s no admitida por {self.name}")
        instance: dict = {"prompt": job.prompt}
        if job.first_frame:
            instance["image"] = self._image(job.first_frame)
        if job.last_frame:
            if job.duration_s not in self.capabilities.last_frame_durations:
                raise ProviderError("fotograma final solo admitido en clips de 8 s")
            instance["lastFrame"] = self._image(job.last_frame)
        params = {
            "aspectRatio": job.aspect_ratio,
            "resolution": job.resolution,
            "durationSeconds": job.duration_s,
            "sampleCount": 1,
        }
        if job.negative_prompt:
            params["negativePrompt"] = job.negative_prompt
        resp = self._request(f"{BASE_URL}/models/{self.model}:predictLongRunning",
                             {"instances": [instance], "parameters": params})
        if "name" not in resp:
            raise ProviderError(f"respuesta inesperada: {str(resp)[:300]}")
        return resp["name"]

    def poll(self, operation: str) -> PollResult:
        resp = self._request(f"{BASE_URL}/{operation}")
        if not resp.get("done"):
            return PollResult(done=False)
        if "error" in resp:
            msg = json.dumps(resp["error"])[:500]
            return PollResult(done=True, error=msg, policy_rejected=any(h.lower() in msg.lower() for h in POLICY_HINTS))
        gvr = resp.get("response", {}).get("generateVideoResponse", {})
        samples = gvr.get("generatedSamples") or []
        if not samples:
            reasons = json.dumps(gvr)[:500]
            return PollResult(done=True, error=f"sin vídeo: {reasons}",
                              policy_rejected=any(h.lower() in reasons.lower() for h in POLICY_HINTS))
        return PollResult(done=True, video_uri=samples[0]["video"]["uri"])

    def download(self, result: PollResult, dest: Path) -> Path:
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(self._request(result.video_uri, raw=True))
        return dest
