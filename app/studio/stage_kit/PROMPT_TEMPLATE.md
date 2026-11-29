# Pop-Up Explainer: prompt template

Our own prompt for 3D explainer clips built in code (three.js). Fill in the two
blanks, then paste everything below the line into Claude Code opened in
`F:\code\paper-popup-test`.

- **{{TOPIC}}**: what the clip explains, or the full script.
- **{{STYLE}}**: a style in `styles/` (today: `paper-popup`).

---

Make a short 3D explainer clip in the **{{STYLE}}** style about:

> {{TOPIC}}

## What you have in this folder

- `lib/stage.js`: our rendering kit (`window.K`). `K.run(canvas, style)` renders each
  frame many times and averages them, so depth of field, motion blur, soft shadows and
  anti-aliasing come for free. It also has `K.card()` for die-cut card pieces, `K.canvas()`
  for printed textures, and the easing and timing helpers (`K.seg`, `K.ease`, `K.back`,
  `K.rng`).
- `lib/sound.js`: our synthesised sound kit (`window.SOUND`). Score it with
  `k.play/k.bed/k.melody`. There are no sample files.
- `styles/{{STYLE}}.js`: the reference style. Read it fully before you start: it
  shows the look, not the story.
- `player.html?style=<name>`: plays any style live, with scrub and sound.
- `tools/render.mjs`: headless Chrome to stills or MP4 (`--stills t1,t2 --out dir`,
  or `--video out/<name>.mp4`).

## How to work

1. **Storyboard first, then stop.** Write `styles/<slug>.js` as a copy of the reference
   with a new content block: 3 to 6 beats that tell the topic. Use block-out pieces for
   now, in the style's real materials, light and camera. Render one still per beat with
   `node tools/render.mjs --style <slug> --stills ... --out out/<slug>/storyboard`.
   Then show me the stills with, for each beat: the time range, the exact on-screen text,
   what moves, what the camera does and the key sounds. Also list any facts or numbers
   you assumed. **Wait for my OK.**
2. **Build.** After my OK, finish the pieces and motion. Keep the storyboard's
   timing and code.
3. **Render and check.** Render the MP4. Look at at least 4 frames, including one
   mid-transition. Fix anything cut off, too dark, unreadable or clipping before
   you report.
4. **Report.** Give the MP4 path, its duration (checked with ffprobe), the
   render time and the loudness.

## Rules for the look

- Change the story, the objects and the words. Keep the reference's materials,
  lighting, camera language, grade and the way things move.
- Tell it with things happening to objects across beats that follow from each
  other. Words are captions and labels, never the subject of a shot. End on the
  result, not on a slogan.
- Stay in one world. A new beat moves the camera or turns a page; there are no
  hard cuts.
- `update(t)` sets the whole scene for time `t`, because it is called many times per
  frame. Don't let anything build up between calls. Don't use `Math.random`, `Date`
  or timers; use `K.rng(seed)`.
- Build everything in code: no downloaded models, images, HDRIs or textures.
- Use simple, well-lit forms rather than complicated ones that look wrong. Get the
  subject right, and double-check every fact or number shown.
- It will be watched on phones. Every word must be large, sharp and on screen long
  enough to read. The subject fills most of the frame and stays inside it for the
  whole camera move. The first frame must already look good, and the last second
  holds.
- Sound starts on the exact frame its event appears, driven from the same timing.
  Effects go in front, the room bed and music sit underneath, and leave small
  silences so the big moments land. Loudness is about −15 LUFS, peaks below −1 dB.
- Clip length: 7 to 12 seconds, unless the topic needs more.
