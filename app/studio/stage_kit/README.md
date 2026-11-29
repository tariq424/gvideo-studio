# Pop-Up Explainer kit (our own)

3D explainer clips built entirely in code with three.js, rendered to MP4 with headless
Chrome and ffmpeg. No Blender, models, textures or sound files, and no npm packages.

| Path | What it is |
|---|---|
| `lib/stage.js` | Rendering kit: averages many passes per frame for depth of field, motion blur, soft shadows and anti-aliasing, then a filmic finish (tone map, grade, vignette, grain). Card and texture helpers. |
| `lib/sound.js` | Synthesised sound kit: paper flip, page landing, card pop, snaps, rustle, whoosh, music box, chime, room tone and lamp hum. Live playback plus offline WAV render. |
| `styles/paper-popup.js` | Paper Pop-Up style. Sample story: "From bean to cup" (3 spreads, 10.8 s). |
| `player.html?style=paper-popup` | Live player with play/pause, scrub and sound. Needs to be served over http, so use the renderer or any static server. |
| `tools/render.mjs` | `node tools/render.mjs --style paper-popup --video out/x.mp4` or `--stills 1,4,8 --out out/stills` |
| `PROMPT_TEMPLATE.md` | Our prompt for making a new clip in a style. |

Speed on the RTX 5060 Ti: about 0.1 s per frame at 32 samples, so a 10.8 s clip renders
in about 45 s, including sound.

`prompt.txt` and `tools/atlas_prompt.py` are the earlier Futurepedia reference.
Nothing here uses them.
