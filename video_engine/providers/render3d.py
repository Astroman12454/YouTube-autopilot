"""Proveedor procedural: renderiza cada escena con Remotion (Three.js para 3D, React/SVG para planos 2D).

- shot_type "reconstruction_3d" (por defecto) → composición Scene3D con scenes[].staging + rasgos del cast.
- shot_type "evidence_board" | "title_card" → composición Board2D con scenes[].board.
Coste 0 $. Requiere Node y `npm ci` en video_engine/render3d.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

from ..config import ENGINE_DIR
from .base import Capabilities, PollResult, ProviderError, VideoJob, VideoProvider

RENDER_DIR = ENGINE_DIR / "render3d"
BOARD_TYPES = ("evidence_board", "title_card", "document", "calendar", "map", "timeline")


def _without_actors(anim: dict | None) -> dict | None:
    if not isinstance(anim, dict):
        return anim
    return {**anim, "actions": [a for a in anim.get("actions", []) if not str(a.get("type", "")).startswith("actor_")]}


def build_props(job: VideoJob) -> tuple[str, dict]:
    scene = job.extra.get("scene", {})
    cast = {c["cast_id"]: c for c in job.extra.get("cast", [])}
    shot = scene.get("shot_type", "reconstruction_3d")
    if shot in BOARD_TYPES:
        board = dict(scene.get("board") or {})
        # Legacy board.links consists of position indices, not verified
        # historical relationships. Never draw them as red-string evidence.
        # Valid v2 relationships are already inside narrative_v2, with
        # independent claim IDs checked by evidence_scenes.py.
        board["links"] = []
        if isinstance(board.get("narrative_v2"),dict) and board["narrative_v2"].get("version")==2:
            from ..evidence_motion import evidence_typing_tracks
            board["narrative_v2"]={**board["narrative_v2"],
                "typing_tracks":evidence_typing_tracks(board["narrative_v2"],job.duration_s)}
        from ..evidence_motion import legacy_document_tracks
        legacy_typing=legacy_document_tracks(scene,job.duration_s)
        if legacy_typing:
            board["legacy_typing"]=legacy_typing
        board.update({"duration_s": job.duration_s, "shot_type": shot,
                      "lower_third": scene.get("lower_third"), "hook": bool(scene.get("_hook")),
                      "mood": job.extra.get("mood", "dread"), "hook_text": scene.get("_hook_text")})
        return "Board2D", board
    from ..kit3d import enabled as kit_enabled
    if kit_enabled():
        kit = scene.get("_kit3d")
        if not isinstance(kit, dict):
            raise ProviderError("KIT3D scene has no compiled source-backed payload")
        if kit.get("composition") in ("KitScene", "WoodlandKitPilot"):
            return kit["composition"], {**kit["props"], "duration_s": job.duration_s}
        if kit.get("composition") != "legacy" or kit.get("reason") not in ("existing_legacy_action", "existing_legacy_required_prop", "existing_legacy_catalog"):
            raise ProviderError("KIT3D unsupported composition")
        # A preselected legacy scene keeps its original assets, audio and
        # rendering path; no retry/fallback after a native render failure.
    st = scene.get("staging") or {}
    # Exportaciones 2D pre-renderizadas por Motion Canvas o DragonBones.
    # El plan de frames es determinista y se integra con Remotion, sin depender de un runtime legado.
    seq = scene.get("sequence_2d")
    if seq is not None:
        if not isinstance(seq, dict) or seq.get("source") not in ("motion-canvas", "dragonbones"):
            raise ProviderError("sequence_2d.source debe ser motion-canvas o dragonbones")
        if not isinstance(seq.get("license_note"), str) or not seq["license_note"].strip():
            raise ProviderError("sequence_2d requiere license_note de autoría o licencia")
        frames = seq.get("frames")
        if not isinstance(frames, list) or not 1 <= len(frames) <= 1800:
            raise ProviderError("sequence_2d.frames necesita 1-1800 fotogramas")
        source_fps = float(seq.get("fps", 30))
        if not 1 <= source_fps <= 120:
            raise ProviderError("sequence_2d.fps fuera de rango")
        root = ENGINE_DIR.parent.resolve()
        outputs = []
        for i, name in enumerate(frames):
            if not isinstance(name, str):
                raise ProviderError("sequence_2d.frames: cada ruta debe ser texto")
            src = (root / name).resolve()
            if root not in src.parents or src.suffix.lower() not in (".png", ".jpg", ".jpeg", ".webp") or not src.is_file():
                raise ProviderError("sequence_2d.frames solo admite imágenes locales del repositorio")
            dst = RENDER_DIR / "public" / "gen" / f"sequence_{job.scene_id}_{i:04d}{src.suffix.lower()}"
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(src, dst)
            outputs.append(f"gen/{dst.name}")
        return "FrameSequence2D", {"duration_s": job.duration_s, "frames": outputs, "source_fps": source_fps,
                 "source": seq["source"], "mood": job.extra.get("mood", "mystery"),
                 "hook": bool(scene.get("_hook")), "hook_text": scene.get("_hook_text")}
    # Lottie2D: animación previamente creada, con licencia y guardada en el repositorio.
    # No acepta URLs ni rutas que salgan del árbol del proyecto.
    if scene.get("lottie_asset"):
        if not isinstance(scene.get("lottie_license_note"), str) or not scene["lottie_license_note"].strip():
            raise ProviderError("lottie_asset requiere lottie_license_note")
        root = ENGINE_DIR.parent.resolve()
        path = (root / str(scene["lottie_asset"])).resolve()
        if (root not in path.parents or path.suffix.lower() != ".json" or not path.is_file()):
            raise ProviderError("lottie_asset debe ser un archivo JSON local dentro del repositorio")
        try:
            lottie_data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError) as err:
            raise ProviderError(f"lottie_asset JSON inválido: {err}") from err
        if any(asset.get("p") and not str(asset.get("p", "")).startswith("data:")
               for asset in lottie_data.get("assets", []) if isinstance(asset, dict)):
            raise ProviderError("lottie_asset contiene imágenes externas; integrar los assets localmente")
        dest = RENDER_DIR / "public" / "gen" / f"lottie_{job.scene_id}.json"
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, dest)
        return "Lottie2D", {"duration_s": job.duration_s, "asset": f"gen/{dest.name}",
                            "mood": job.extra.get("mood", "mystery"), "hook": bool(scene.get("_hook")),
                            "hook_text": scene.get("_hook_text")}
    img = scene.get("_image")
    # Las acciones con interacción articulada necesitan capas SVG independientes.
    # Una imagen IA ya contiene personajes/objetos y produciría duplicados al superponer la acción.
    # Solo estos planos van al compositor vectorial; el resto conserva el modo Still2D habitual.
    motion_2d = bool((scene.get("animation") or {}).get("narrative_action_2d"))
    if img and Path(img).exists() and not motion_2d:
        # ilustración IA: se copia a public/ (Remotion solo sirve archivos de ahí) y se anima con Still2D
        dest = RENDER_DIR / "public" / "gen" / f"{job.scene_id}_{Path(img).stem}_{abs(hash(img)) % 10**8}.png"
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(img, dest)
        depth = scene.get("_depth")
        depth_rel = None
        if depth and Path(depth).exists():
            ddest = dest.with_name(dest.stem + "_depth.png")
            shutil.copyfile(depth, ddest)
            depth_rel = f"gen/{ddest.name}"
        return "Still2D", {"duration_s": job.duration_s, "image": f"gen/{dest.name}", "depth": depth_rel,
                           "camera": st.get("camera", "dolly_in"),
                           "mood": job.extra.get("mood", "dread"), "hook": bool(scene.get("_hook")),
                           "hook_text": scene.get("_hook_text"), "lower_third": scene.get("lower_third"),
                           # la ilustración IA ya trae sus personajes: no se superponen actores vectoriales (dos estilos y
                           # dos personajes en el mismo plano); se conservan cámara, ambiente y efectos
                           "animation": _without_actors(scene.get("animation"))}
    figures = []
    for f in st.get("figures", []):
        c = cast.get(f.get("cast_id"), {})
        rep = c.get("representation", "generic_figure")
        if rep == "figure_with_traits":
            traits = c.get("traits", {})
        else:
            # figuras genéricas: solo vestuario de época no identificativo
            traits = {k: v for k, v in (c.get("traits") or {}).items() if k in ("hat", "build", "presentation")}
        silhouette = rep == "silhouette"
        if silhouette:
            traits = {"skin": "dark", "hair_style": "bald"}
        start = f.get("start", [0, 0])
        fig = {"id": f.get("cast_id", "x"), "x": start[0], "z": start[1],
               "color": c.get("clothing_color", "#3b4250"), "traits": traits, "silhouette": silhouette}
        if f.get("path"):
            fig["walk_to"] = f["path"][-1]
        if f.get("pose"):
            fig["pose"] = f["pose"]
        figures.append(fig)
    props = {
        "duration_s": job.duration_s,
        "setting": st.get("setting", "interior_night"),
        "camera": st.get("camera", "dolly_in"),
        "lighting": st.get("lighting", "lamp"),
        "figures": figures,
        "label": None,  # sin rótulo superior (decisión de Luis, 18/11/2026); la divulgación va en la descripción
        "lower_third": scene.get("lower_third"),
        "props": st.get("props", []),
        "hook": bool(scene.get("_hook")),
        "spec": st.get("spec"),
        "mood": job.extra.get("mood", "dread"),
        "hook_text": scene.get("_hook_text"),
        "animation": scene.get("animation"),
    }
    # guardián de escena: suelo, zona transitable, objetos sólidos, sin solapes y máx. 2 personas, en toda la animación
    from ..actor_director import SET_ANCHORS
    from ..stage_guard import constrain, constrain_figures
    props["animation"], n1 = constrain(props["animation"], props["setting"], st.get("spec"), job.scene_id, SET_ANCHORS)
    # Articulated actors already contain the complete staged cast. Do not
    # run the legacy two-person filter on invisible duplicate figures.
    if (props["animation"] or {}).get("replace_figures"):
        props["figures"], n2 = [], []
    else:
        props["figures"], n2 = constrain_figures(props["figures"], job.scene_id)
    if n1 or n2:
        props["stage_notes"] = n1 + n2
        print("[stage_guard] " + " | ".join(n1 + n2), flush=True)
    if str(props["setting"]).startswith("lib:"):
        from ..asset_library import background_info
        info = background_info(props["setting"][4:])
        props["lib_dir"] = info["dir"] if info else None
    # ambiente animado independiente (lluvia, niebla, polvo, parpadeos…) elegido por escenario, época y narración
    from ..ambience import select as select_ambience
    props["ambience"] = select_ambience(scene, job.extra.get("mood"))
    comp = "Scene2D" if (motion_2d or job.extra.get("render_style") in ("illustrated_2d", "ai_illustrated", "painted_2d", "noir_2d", "graphic_novel_2d", "stylized_retro_2d", "pixelart_2d", "stickman_2d")) else "Scene3D"
    if job.extra.get("render_style") == "stickman_2d":
        props["stickman"] = True
        profile = job.extra.get("stickman_profile", "clean")
        props["stickman_profile"] = profile if profile in ("clean", "crime_noir", "documentary", "intense") else "clean"
    if comp == "Scene2D":
        from ..camera_intent import fit_actor_camera, stickman_camera
        if props.get("stickman") and not st.get("actor_camera"):
            props["animation"] = stickman_camera(props["animation"], job.duration_s)
        props["animation"] = fit_actor_camera(props["animation"], job.duration_s, props["hook"])
    return comp, props


RIG_ACTIONS = ("figures_cross", "raft_launch", "grate_stuck", "painting_lift", "painting_hide", "figure_walk",
               "actor_idle", "actor_walk", "actor_talk", "actor_phone", "actor_point", "actor_read", "actor_take", "actor_stash",
               "actor_write", "actor_work", "actor_run", "actor_look", "actor_sit", "actor_door", "actor_window", "actor_examine")


def strip_av3(anim: dict) -> dict:
    """Plan v2 equivalente: sin atmósfera WebGL ni figuras articuladas (las figuras y piezas originales vuelven)."""
    a = {k: v for k, v in anim.items() if k not in ("av3", "atmos", "hide_items", "replace_figures")}
    a["actions"] = [x for x in anim.get("actions", []) if x.get("type") not in RIG_ACTIONS]
    a["sfx"] = [e for e in anim.get("sfx", []) if not e.get("av3")]
    return a


class Render3DProvider(VideoProvider):
    name = "render3d"

    def __init__(self, cfg: dict):
        pcfg = cfg["providers"][self.name]
        self.capabilities = Capabilities(durations=pcfg["durations"], native_audio=False, flexible_durations=True)
        self.timeout = pcfg.get("timeout_s", 1200)
        self.workdir = Path(tempfile.mkdtemp(prefix="render3d_"))
        self._jobs: dict[str, VideoJob] = {}
        self.av3_fallbacks: list[str] = []   # planos que volvieron al plan v2 por fallo del render AV3
        if not (RENDER_DIR / "node_modules").exists():
            raise ProviderError("faltan dependencias de render3d: ejecuta `npm ci` en video_engine/render3d")

    def estimate_cost(self, duration_s: float, resolution: str) -> float:
        return 0.0

    def submit(self, job: VideoJob) -> str:
        op = f"r3d-{job.scene_id}-{job.attempt}"
        self._jobs[op] = job
        return op

    def poll(self, operation: str) -> PollResult:
        job = self._jobs[operation]
        comp, props = build_props(job)
        from ..editorial_pacing import cut_frames
        props["editorial_cuts"] = cut_frames(job.duration_s, 30)
        res = self._render(operation, comp, props)
        anim = props.get("animation") or {}
        if res.error and anim.get("av3"):
            # red de seguridad AV3: si el plano con atmósfera WebGL / figuras articuladas falla, se repite con el plan v2
            props = {**props, "animation": strip_av3(anim)}
            res = self._render(f"{operation}-v2", comp, props)
            if not res.error:
                self.av3_fallbacks.append(job.scene_id)
        return res

    def _render(self, name: str, comp: str, props: dict) -> PollResult:
        props_path = self.workdir / f"{name}.json"
        props_path.write_text(json.dumps(props, ensure_ascii=False), encoding="utf-8")
        out = self.workdir / f"{name}.mp4"
        entry = "src/index.ts"
        bundle = os.environ.get("ORYNAX_KIT3D_BUNDLE")
        if bundle and comp in ("KitScene", "WoodlandKitPilot", "KitShotSequence"):
            root = Path(bundle).resolve()
            if not (root / "index.html").is_file():
                raise ProviderError("Compiled KIT3D bundle missing")
            entry = str(root)
        cmd = ["npx", "remotion", "render", entry, comp, str(out), f"--props={props_path}",
               "--log=error", "--concurrency=2"]
        # Low-cost owner-review mode: 75%-scale Remotion frames are
        # normalized back into the existing 1080x1920 final container.
        # Publishing/master workflows never set this private-only option.
        private_scale = os.environ.get("ORYNAX_PRIVATE_PREVIEW_SCALE")
        if private_scale:
            if os.environ.get("ORYNAX_PUBLISH_ENABLED", "NO") != "NO":
                raise ProviderError("Preview scale cannot be used in publishing.")
            try:
                scale = float(private_scale)
            except ValueError as exc:
                raise ProviderError("Invalid private preview scale.") from exc
            if not 0.5 <= scale <= 1.0:
                raise ProviderError("Private preview scale must be between 0.5 and 1.0.")
            cmd.append(f"--scale={scale:.4f}")
        if comp in ("Scene3D", "KitScene", "WoodlandKitPilot", "KitShotSequence") or props.get("depth") or (props.get("animation") or {}).get("atmos") or (props.get("animation") or {}).get("pixi_fx"):  # 3D y atmósfera AV3 usan WebGL (CPU)
            cmd.append("--gl=swangle")
        browser = os.environ.get("REMOTION_BROWSER_EXECUTABLE")
        if browser:
            cmd.append(f"--browser-executable={browser}")
        try:
            proc = subprocess.run(cmd, cwd=RENDER_DIR, capture_output=True, text=True, timeout=self.timeout)
        except subprocess.TimeoutExpired:
            return PollResult(done=True, error=f"render3d: tiempo agotado ({self.timeout}s)")
        if proc.returncode != 0 or not out.exists():
            return PollResult(done=True, error=f"render3d falló: {(proc.stderr or proc.stdout)[-600:]}")
        return PollResult(done=True, video_uri=str(out))

    def download(self, result: PollResult, dest: Path) -> Path:
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(result.video_uri, dest)
        return dest


def _snap(self, wanted: float) -> float:
    return round(max(2.0, min(float(wanted), 15.0)), 2)


Render3DProvider.snap_duration = _snap  # duraciones libres: no se ajustan a una lista
