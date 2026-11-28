# ORYNAX native 3D renderer

Blender 4.3 or compatible, FFmpeg and Python 3.11+ are required. The native backend uses metres, manually authored camera coverage driven by the measured sentence clock, procedural PBR materials and real mesh occlusion. It shares Gemini narration and the existing mix bus with the rest of ORYNAX. SCP-087 is the first episode supported by this backend. Other episode catalogs still use their current providers.

The registry also supports **SCP-970 · The Recursive Room**. Select `scp-970` in the private narration and native production workflows, or pass its measured Gemini plan to the same CLI. The stage is authored for `--view pov` and includes repeated records rooms, three flashlight states, and the double behind the wired inspection window. The release filename is `ORYNAX-SCP-970-The-Recursive-Room-POV.mp4`.

**One Too Many** is an original first-person trailer story inspired by [Anansi's Goatman Story](https://creepypasta.fandom.com/wiki/Anansi%27s_Goatman_Story). It uses the same recording inside and outside the door, with spatial treatment for the exterior copy. To recreate its measured WAV, install `kokoro-onnx==0.5.0` and supply the matching [Kokoro v1.0 compact model and voice bundle](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0).

```sh
python3 -m video_engine.render3d.blender.goatman_voice \
  preproduction/goatman-voice-request.json voice-goatman kokoro-v1.0.int8.onnx voices-v1.0.bin
python3 -m video_engine.render3d.blender.produce \
  voice-goatman/measured.json voice-goatman/voice.wav output/goatman --confirm INICIAR
```

**The Weight at the Foot** uses the same Kokoro bundle and the generic `local_voice` command. Its mattress and quilt have matching pressure shapes, including their cast shadows in the raster backend.

```sh
python3 -m video_engine.render3d.blender.local_voice \
  preproduction/weight-at-the-foot-voice-request.json voice-weight kokoro-v1.0.int8.onnx voices-v1.0.bin
python3 -m video_engine.render3d.blender.produce \
  voice-weight/measured.json voice-weight/voice.wav output/weight --confirm INICIAR
```

## Private production

On a machine with a graphics-capable Blender install, run from the repository root.

```sh
python3 -m video_engine.render3d.blender.produce \
  voice/measured.json voice/voice.wav output/scp087-3d --confirm INICIAR
```

The command verifies the WAV against the authored script and the measured timeline, then renders at 1080 × 1920 and 30 FPS, mixes the original audio and checks the encoded streams. The optional `--stills` flag renders representative frames without encoding a full episode. The matching GitHub Actions job is private and needs a Linux runner labeled `orynax-gpu` with Blender, Python and FFmpeg. Supply a successful run ID from the existing private Gemini workflow to reuse narration.

First-person framing is the default for this episode. Use `--view cinematic` for the earlier framing. The POV stages use the explorer’s eye position, a shared clock for stair contacts and Foley, a glove that follows the door lever’s arc, and a turn into the final run. The spatial audio mix uses stereo timing differences and short reflections for the shaft and passage. The measured Gemini voice track stays centred in both views.

On stairs, the same tread contacts drive both Foley and camera weight transfer. The climb anticipates the upper landing and the descent follows the next few treads. The two boot sounds emphasize different parts of the sole. Cast form ties and lift joints are part of the wall geometry, and the handrail meets the curve at matching endpoints.

The first-person audio timeline adds continuous, changing rounds of breathing with a brief hold at the apparition. The voice stays dry and near. Exterior cues use the reflections of the corridor or concrete shaft. The ambient bed stays present during the gaps in the score.

To review the mix without rendering picture, first generate the timeline with `render.py --check --view pov`, then reuse the production mixer.

```sh
python3 -m video_engine.illustrated2d.finish --audio-only \
  --voice voice/voice.wav --events check/events.json --output audio/scp087-preview.wav
```

Use `--stills --frame 185 --frame 1205` with `render.py` to inspect a specific pose or transition without generating a video. The private workflow also exposes the view choice.

For offline checks or short hardware profiling, use the Blender entry point.

```sh
python3 video_engine/render3d/blender/render.py preproduction/scp-087-voice-request.json /tmp/scp087-check --check
blender -b -t 2 --python-exit-code 1 -P video_engine/render3d/blender/render.py -- \
  voice/measured.json /tmp/scp087-frame --stills --shots reveal --preview --backend cycles
```

Eevee is the default. Cycles is available for CPU reference frames or ray-traced production on a suitable machine. Use `--denoise` with a Cycles build that includes Open Image Denoise. The `--range START STOP` debug option uses zero-based, half-open frame offsets. Each range is still driven by the original episode clock.

## CPU-only production

On a Linux machine with Mesa EGL, install `moderngl==5.12.0` for the Python version reported by Blender and make it available on `PYTHONPATH`. The production command accepts `--backend raster` and uses the same Blender meshes, stage clock, camera and lights. The raster path streams native 1080p frames directly to FFmpeg and uses separate depth maps for the torch and the corridor light. It has its own film curve and approximates the Blender materials, so the grade differs from Eevee.

Use `--assemble-visual PATH` to mix a previously completed native raster without rendering it again. Assembly checks the exact expected frame count, resolution and frame rate before mixing audio.

[SCP-087 and source credits](../../../preproduction/scp-087-exploration-credits.md)
