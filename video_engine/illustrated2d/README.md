# ORYNAX illustrated 2D production
This independent production route uses original editable vector art and a CPU Canvas compositor, not the previous Three.js renderer. It is not yet the default scheduled production engine. The owner reference is a quality target, not a claim of matching its visual fidelity.
## Authoring a new film
Create a directed plan JSON based on best-friend.plan.json: id, cast mapping to original designs, ordered beats with integer frame durations, persistent location, stage, actors, actions and expressions, props, timed effects, sound cues, and optional camera directions. Use the same location identifier to preserve actor positions across cuts; explicit movement is needed to move between slots. Use multiple shots per beat where necessary. Five cast designs, six reusable stage layouts and ten prop illustrations are provided. The compiler creates all 146 original vector parts, plus episode-specific document art when requested. Unsupported assets, stages, expressions or actions are reported before export; arbitrary new artwork and automated narrative-to-plan interpretation are not implemented.
## Produce
1. From repo root: node video_engine/illustrated2d/prepare.mjs video_engine/illustrated2d/best-friend.plan.json /tmp/film
2. Recover or generate aligned English narration and music before rendering, with voice at approximately 3 words/s.
3. Install dependency in illustrated2d via npm install --no-audit --no-fund. Run node --test there.
4. With owner approval: node video_engine/illustrated2d/render.mjs /tmp/film/project.json /tmp/film/visual.mp4 INICIAR
5. python -m video_engine.illustrated2d.finish --visual /tmp/film/visual.mp4 --voice /path/narration.wav --music /path/music.wav --events /tmp/film/events.json --output /tmp/film/final.mp4
The private workflow pins the prior voice/music for the 44.4-second reference episode. Foley is synthesized deterministically at the authored frame; it is basic, not a sound library of recorded effects. No burned captions or automatic publishing. Rendering progress every 90 frames; actual performance and visual quality must be reviewed.
