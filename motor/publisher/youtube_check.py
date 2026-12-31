"""Comprobación de SOLO LECTURA de la subida directa a YouTube (sin Buffer): qué credenciales hay en los secretos de Actions y,
si están completas, a qué canal dan acceso y con qué permisos. No sube ni cambia nada. Nunca imprime los valores."""
import json, os, urllib.parse, urllib.request

NAMES = {"client_id": ["YT_OAUTH_CLIENT_ID", "YOUTUBE_CLIENT_ID"], "client_secret": ["YT_OAUTH_CLIENT_SECRET", "YOUTUBE_CLIENT_SECRET"],
         "refresh_token": ["YT_OAUTH_REFRESH_TOKEN", "YOUTUBE_REFRESH_TOKEN"], "api_key": ["YOUTUBE_API_KEY", "YT_API_KEY"]}


def pick(keys):
    for k in keys:
        v = (os.getenv(k) or "").strip()
        if v:
            return k, v
    return None, ""


def http(url, data=None, token=None):
    req = urllib.request.Request(url, data=urllib.parse.urlencode(data).encode() if data else None)
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"{}")


def main():
    found = {k: pick(v) for k, v in NAMES.items()}
    for k, (name, val) in found.items():
        print(f"{k}: {'SÍ (' + name + ')' if val else 'NO'}")
    cid, cs, rt = found["client_id"][1], found["client_secret"][1], found["refresh_token"][1]
    if not (cid and cs and rt):
        print("RESULTADO: faltan credenciales OAuth (client id, client secret y refresh token). Una clave de API sola no sirve para subir vídeos.")
        return
    st, tok = http("https://oauth2.googleapis.com/token", {"client_id": cid, "client_secret": cs, "refresh_token": rt, "grant_type": "refresh_token"})
    if st != 200:
        print(f"RESULTADO: el refresh token no funciona ({st}: {tok.get('error')}). Hay que volver a autorizar.")
        return
    at = tok["access_token"]
    print("permisos:", tok.get("scope"))
    st, ch = http("https://www.googleapis.com/youtube/v3/channels?part=snippet,status&mine=true", token=at)
    items = ch.get("items") or []
    print("canal:", items[0]["snippet"]["title"] if items else f"ninguno ({st})")
    ids = [i for i in (os.getenv("VIDEO_IDS") or "").replace(",", " ").split() if i]   # 31-12-2026: ¿sigue puesto un vídeo programado?
    if ids:
        st, vs = http("https://www.googleapis.com/youtube/v3/videos?part=status&id=" + urllib.parse.quote(",".join(ids)), token=at)
        if st != 200:
            print(f"vídeos: no se han podido leer ({st})")
        else:
            got = {v["id"]: v["status"] for v in vs.get("items") or []}
            for i in ids:
                print("vídeo", i, f"{got[i].get('privacyStatus')} sale={got[i].get('publishAt')}" if i in got else "NO EXISTE")
    print("RESULTADO:", "listo para subir" if items and "youtube.upload" in (tok.get("scope") or "") else "falta el permiso youtube.upload o el canal")


if __name__ == "__main__":
    main()
