#!/usr/bin/env python3
"""Upload a vetted ORYNAX MP4 to Cloudinary. NEVER creates social-media posts.

Signed Cloudinary upload, deterministic public_id, no overwrite, explicit API gate.
Usage: python publisher/cloudinary_upload.py --video PATH --episode-id ID --output PATH --execute
Without --execute, prints safe, secret-free dry-run JSON and does not contact Cloudinary.
"""
import argparse
import hashlib
import json
import mimetypes
import os
from pathlib import Path
import re
import secrets
import sys
import time
import urllib.error
import urllib.request
from urllib.parse import urlsplit

MAX_BYTES = 92 * 1000 * 1000   # Cloudinary admite 100 MB por vídeo; el control de calidad deja pasar hasta 90 (qa.MAX_FILE_MB). Con 80 MiB, un vídeo de 107 s aprobado no se podía subir (28-12-2026)

def validate_episode(episode_id):
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{4,100}-en", episode_id):
        raise ValueError("Invalid English episode ID")
    return episode_id

def validate_local_video(path):
    file = Path(path)
    if not file.is_file() or file.suffix.lower() != ".mp4":
        raise ValueError("Missing MP4")
    size = file.stat().st_size
    if size < 100_000 or size > MAX_BYTES:
        raise ValueError("MP4 outside configured size limits")
    return file, size, hashlib.sha256(file.read_bytes()).hexdigest()

def deterministic_id(episode_id, digest, prefix="orynax"):
    validate_episode(episode_id)
    return prefix + "/episodes/" + episode_id + "/" + digest[:20]

def signed_params(params, api_secret):
    base = "&".join(f"{key}={params[key]}" for key in sorted(params))
    return hashlib.sha1((base + api_secret).encode("utf-8")).hexdigest()

def multipart(fields, field_name, filename, binary):
    boundary = "orynax" + secrets.token_hex(16)
    buf = bytearray()
    for name, value in fields.items():
        buf.extend((f"--{boundary}\r\nContent-Disposition: form-data; name=\"{name}\"\r\n\r\n{value}\r\n").encode())
    buf.extend((f"--{boundary}\r\nContent-Disposition: form-data; name=\"{field_name}\"; filename=\"{filename}\"\r\nContent-Type: video/mp4\r\n\r\n").encode())
    buf.extend(binary)
    buf.extend((f"\r\n--{boundary}--\r\n").encode())
    return bytes(buf), f"multipart/form-data; boundary={boundary}"

def check_hosted_video(url, cloud_name):
    u = urlsplit(url)
    if u.scheme != "https" or u.hostname != "res.cloudinary.com" or u.username or u.password:
        raise ValueError("Untrusted Cloudinary delivery host")
    if not u.path.startswith(f"/{cloud_name}/video/upload/") or not u.path.endswith(".mp4"):
        raise ValueError("Invalid Cloudinary public video path")
    if u.query or u.fragment:
        raise ValueError("Unexpected signed/expiring query on MP4")
    # Buffer media ingestion requires unauthenticated video access.
    req = urllib.request.Request(url, headers={"Range": "bytes=0-1", "User-Agent": "ORYNAX-Publisher/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        ct = resp.headers.get("Content-Type", "")
        if resp.status not in (200, 206) or not (ct.startswith("video/") or ct.startswith("application/octet-stream")):
            raise RuntimeError("Delivery URL is not publicly readable as video")

def upload(path, episode_id, cloud_name, api_key, api_secret, execute=False, verify_url=True, prefix="orynax"):
    validate_episode(episode_id)
    file, size, digest = validate_local_video(path)
    public_id = deterministic_id(episode_id, digest, prefix)
    result = {"episode_id": episode_id, "sha256": digest, "size_bytes": size,
              "public_id": public_id, "uploaded": False}
    if not execute:
        return result
    if not re.fullmatch(r"[a-z0-9_-]{2,100}", cloud_name) or not api_key or not api_secret:
        raise ValueError("Cloudinary credentials missing")
    params = {"public_id": public_id, "timestamp": str(int(time.time())),
              "overwrite": "false", "unique_filename": "false", "type": "upload"}
    signature = signed_params(params, api_secret)
    fields = dict(params, api_key=api_key, signature=signature)
    content, content_type = multipart(fields, "file", file.name, file.read_bytes())
    req = urllib.request.Request(
        f"https://api.cloudinary.com/v1_1/{cloud_name}/video/upload",
        data=content, headers={"Content-Type": content_type, "Accept": "application/json"},
        method="POST")
    try:
        with urllib.request.urlopen(req, timeout=150) as response:
            asset = json.load(response)
    except urllib.error.HTTPError as exc:
        # no response body, which may contain account metadata.
        raise RuntimeError(f"Cloudinary upload HTTP {exc.code}") from None
    except urllib.error.URLError:
        raise RuntimeError("Cloudinary upload connection failed") from None
    url = asset.get("secure_url", "")
    if asset.get("resource_type") != "video" or asset.get("public_id") != public_id or asset.get("bytes") != size:
        raise RuntimeError("Cloudinary upload response does not match submitted file")
    if verify_url:
        check_hosted_video(url, cloud_name)
    result.update({"uploaded": True, "secure_url": url,
                   "asset_version": asset.get("version"),
                   "public_access_verified": bool(verify_url)})
    return result

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--video", required=True)
    parser.add_argument("--episode-id", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--execute", action="store_true")
    args = parser.parse_args()
    if args.execute and os.environ.get("CLOUDINARY_UPLOAD_ENABLED") != "YES":
        parser.error("Actual upload blocked: CLOUDINARY_UPLOAD_ENABLED=YES required")
    result = upload(args.video, args.episode_id, 
        os.getenv("CLOUDINARY_CLOUD_NAME", ""),
        os.getenv("CLOUDINARY_API_KEY", ""),
        os.getenv("CLOUDINARY_API_SECRET", ""), args.execute)
    Path(args.output).write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print("Cloudinary transfer:", "uploaded and checked" if result["uploaded"] else "DRY RUN; no upload")

if __name__ == "__main__":
    sys.exit(main())
