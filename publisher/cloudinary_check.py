#!/usr/bin/env python3
"""Cloudinary credential validation ONLY. Never uploads, edits, or lists assets."""
import base64
import json
import os
import re
import sys
import urllib.error
import urllib.request

def verify(cloud_name, api_key, api_secret):
    if not re.fullmatch(r"[a-z0-9_-]{2,100}", cloud_name):
        raise ValueError("Invalid Cloudinary cloud name")
    if not api_key or not api_secret:
        raise ValueError("Cloudinary API credentials absent")
    auth = base64.b64encode((api_key + ":" + api_secret).encode()).decode()
    url = "https://api.cloudinary.com/v1_1/" + cloud_name + "/ping"
    req = urllib.request.Request(
        url, method="GET", headers={"Authorization": "Basic " + auth,
                                   "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            result = json.load(resp)
    except urllib.error.HTTPError as exc:
        raise RuntimeError("Cloudinary authentication failed (HTTP %s)" % exc.code) from None
    except urllib.error.URLError:
        raise RuntimeError("Cloudinary unreachable") from None
    if result.get("status") != "ok":
        raise RuntimeError("Cloudinary ping did not return OK")
    return True

def main():
    values = [os.getenv(s, "") for s in ("CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET")]
    if not all(values):
        print("Missing one of CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET. NO UPLOAD.")
        return 2
    try:
        verify(*values)
    except Exception as exc:
        print("Cloudinary connection failed:", str(exc).replace(values[1], "[REDACTED]").replace(values[2], "[REDACTED]"))
        return 1
    print("Cloudinary API authenticated successfully. No files uploaded or modified.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
