"""25-12-2026: published.json se perdía si otro render movía la rama mientras se guardaba; se rehace leyendo Buffer."""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "publisher"))
import recover_published as rp   # noqa: E402

CH = {"instagram": "ig", "tiktok": "tt", "youtube": "yt"}
REL = {"instagram": {"text": "send this 📺\n\n#Animation"}, "tiktok": {"text": "off and on 🌍 #Animation"}, "youtube": {"text": "Long text", "title": "T"}}


def _post(i, ch, text, status="scheduled", due="2026-12-25T21:59:00.000Z"):
    return {"id": i, "channelId": ch, "text": text, "status": status, "dueAt": due}


def test_finds_each_network_by_channel_and_text():
    posts = {p["id"]: p for p in (
        _post("a", "ig", "otra cosa"), _post("b", "ig", "send this 📺 #Animation"), _post("c", "tt", "send this 📺 #Animation"),
        _post("d", "tt", "off and on 🌍 #Animation"), _post("e", "yt", "Long text", due="2026-12-25T22:05:32.000Z"))}
    found = rp.match(REL, CH, posts)
    assert {n: p["id"] for n, p in found.items()} == {"instagram": "b", "tiktok": "d", "youtube": "e"}
    pub = rp.rebuild("x", found, {"published": {"mode": "later", "due_at": "2026-12-25T22:00:00.000Z"}})
    assert pub["due_at"] == "2026-12-25T22:00:00.000Z" and pub["posts"]["youtube"] == {"ok": True, "via": "buffer", "post_id": "e"}
    assert rp.rebuild("x", found)["due_at"] == "2026-12-25T21:59:00.000Z"   # sin apuntar: la hora de Instagram/TikTok, no la de YouTube (se mueve por el cupo)


def test_newest_live_post_wins_and_failed_ones_do_not_count():
    posts = {p["id"]: p for p in (_post("mal", "tt", REL["tiktok"]["text"], "error"), _post("nuevo", "tt", REL["tiktok"]["text"], "sent"),
                                  _post("viejo", "tt", REL["tiktok"]["text"], "sent"))}
    assert {n: p["id"] for n, p in rp.match(REL, CH, posts).items()} == {"tiktok": "nuevo"}


def _git(cwd, *a):
    return subprocess.run(["git", *a], cwd=cwd, check=True, capture_output=True, text=True).stdout.strip()


def test_save_published_keeps_what_others_pushed(tmp_path):
    """Dos guardados seguidos desde copias distintas: ninguno pisa al otro ni al contenido que ya había."""
    origin = tmp_path / "o.git"; _git(tmp_path, "init", "-q", "--bare", str(origin)); _git(origin, "config", "uploadpack.allowFilter", "true")
    seed = tmp_path / "s"; _git(tmp_path, "init", "-q", "-b", "renders", str(seed))
    for k, v in (("user.name", "t"), ("user.email", "t@t")):
        _git(seed, "config", k, v)
    (seed / "cutaway_out" / "ep1").mkdir(parents=True); (seed / "cutaway_out" / "ep1" / "final.mp4").write_text("video")
    _git(seed, "add", "-A"); _git(seed, "commit", "-qm", "render"); _git(seed, "remote", "add", "origin", str(origin)); _git(seed, "push", "-q", "origin", "renders")
    pub = tmp_path / "p.json"; pub.write_text("{}")
    for ep in ("ep1", "ep2"):
        c = tmp_path / ep; _git(tmp_path, "init", "-q", str(c)); _git(c, "remote", "add", "origin", f"file://{origin}")
        for k, v in (("user.name", "t"), ("user.email", "t@t")):
            _git(c, "config", k, v)
        subprocess.run(["bash", str(ROOT / "scripts" / "dev" / "save_published.sh"), ep, str(pub), "prueba"], cwd=c, check=True, capture_output=True)
    assert _git(origin, "ls-tree", "-r", "--name-only", "renders").split() == ["cutaway_out/ep1/final.mp4", "cutaway_out/ep1/published.json", "cutaway_out/ep2/published.json"]


def test_both_flows_recover_before_giving_up():
    base = ROOT / ".github" / "workflows"
    base = base if (base / "auto-confirm.yml").exists() else ROOT.parent / ".github" / "workflows"
    names = ("auto-confirm.yml", "buffer-post-status.yml") if (base / "auto-confirm.yml").exists() else ("motor-auto-confirm.yml", "motor-buffer-status.yml")
    for n in names:
        wf = (base / n).read_text(encoding="utf-8")
        assert "recover_published.py" in wf and "save_published.sh" in wf, n
        assert "git fetch origin renders --depth=1" not in wf, f"{n}: baja la rama entera (más de 1 GB)"


def test_status_asks_buffer_once_for_every_video(tmp_path, monkeypatch, capsys):
    """El cupo de la API es limitado: una llamada para todos los vídeos; la subida directa a YouTube no se pregunta a Buffer."""
    import buffer_post_status as bps
    import buffer_posts
    calls = []
    monkeypatch.setattr(buffer_posts, "recent_posts", lambda key, extra="": calls.append(1) or {"a": _post("a", "ig", "x"), "b": _post("b", "tt", "x", "sent")})
    monkeypatch.setattr(bps, "status", lambda i, key: calls.append(i) or {"id": i, "status": "scheduled"})
    files = []
    for n, posts in (("v1", {"instagram": {"via": "buffer", "post_id": "a"}, "youtube": {"via": "direct", "post_id": "YT", "url": "https://youtube.com/shorts/YT"}}),
                     ("v2", {"tiktok": {"via": "buffer", "post_id": "b"}, "instagram": {"via": "buffer", "post_id": "viejo"}})):
        f = tmp_path / f"{n}.json"; f.write_text(__import__("json").dumps({"episode_id": n, "posts": posts})); files.append(str(f))
    monkeypatch.setenv("BUFFER_API_KEY", "k"); monkeypatch.setattr(sys, "argv", ["x", *files])
    bps.main()
    out = capsys.readouterr().out
    assert calls == [1, "viejo"] and "== v1" in out and "== v2" in out and "shorts/YT" in out


def test_new_files_travel_to_the_other_channel():
    if not (ROOT / "scripts" / "dev" / "install_motor.py").exists():
        return   # en ORYNAX no se exporta
    sys.path.insert(0, str(ROOT / "scripts" / "dev"))
    import export_motor
    assert {"publisher/recover_published.py", "scripts/dev/save_published.sh"} <= set(export_motor.FILES)


def _confirm_step(tmp_path, dump, pub):
    """Ejecuta el trozo de Python del flujo de confirmar (el de verdad) con una respuesta de Buffer inventada."""
    import json
    import re
    base = ROOT / ".github" / "workflows" / "auto-confirm.yml"
    wf = (base if base.exists() else ROOT.parent / ".github" / "workflows" / "motor-auto-confirm.yml").read_text(encoding="utf-8")
    code = re.search(r"<<'PY'[^\n]*\n(.*?)\n          PY\n", wf, re.S).group(1)
    code = "\n".join(x[10:] for x in code.split("\n")).replace("/tmp/bufposts.json", str(tmp_path / "dump.json"))
    (tmp_path / "dump.json").write_text(json.dumps(dump)); (tmp_path / "pub.json").write_text(json.dumps(pub)); (tmp_path / "c.py").write_text(code)
    r = subprocess.run([sys.executable, str(tmp_path / "c.py"), str(tmp_path / "pub.json"), str(tmp_path / "st.json")], cwd=ROOT, capture_output=True, text=True,
                       env={"BUFFER_API_KEY": "k", "NETS": "", "PATH": "/usr/bin:/bin", "PYTHONPATH": str(ROOT / "publisher")})
    return r.returncode, (json.loads((tmp_path / "st.json").read_text()) if (tmp_path / "st.json").exists() else None), r.stderr[-500:]


def test_expired_key_is_not_a_failed_departure(tmp_path):
    """25-12-2026: con la clave caducada cada salida de Earl se habría apuntado como fallida y Luis habría recibido seis avisos falsos."""
    pub = {"posts": {"instagram": {"via": "buffer", "post_id": "a"}, "youtube": {"via": "direct", "post_id": "YT", "url": "https://youtube.com/shorts/YT"}}}
    code, st, err = _confirm_step(tmp_path, {"ok": False, "why": "HTTP 401", "no_key": True}, pub)
    assert code == 3 and st is None, err
    code, st, err = _confirm_step(tmp_path, {"ok": True, "posts": {"a": {"id": "a", "status": "sent", "externalLink": "https://ig/x"}}}, pub)
    assert code == 0 and st["instagram"]["status"] == "sent" and st["youtube"]["externalLink"].endswith("/YT"), err
