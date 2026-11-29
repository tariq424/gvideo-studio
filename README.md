# GVideo Studio

## Verified Windows smoke test

Job `20261128_185230` finished on 2026-11-28 using installed Chrome with
`--gl=angle --chrome-mode=chrome-for-testing`. All five visual clips came from
the uploaded source. The final H.264/AAC MP4 is 1080 x 1920, 869 frames,
28.971 seconds (narration: 28.95 seconds). This verifies that smoke run;
long-form rendering and visual framing still need separate review.

ANGLE is the default renderer backend. Browser fallback keeps that default;
`remotion_gl` remains an explicit configuration option. We no longer rewrite
Remotion's installed JavaScript or force a software GL backend for a browser.
The headless-shell alternative has not been validated by this successful run.

## Local transcription

Install `faster-whisper` into the Python environment used to launch the server:
`python -m pip install faster-whisper`.
On this Windows PC, CUDA transcription failed because `cublas64_12.dll` could
not be loaded. Keep the existing CPU/int8 fallback enabled: it successfully
transcribed the 285.733-second source, although it is slower. Installing
`faster-whisper` alone does not resolve this machine's CUDA runtime issue.

## Start the local test server

From the repository root in PowerShell:

```powershell
$env:PORT = '42021'
python -m app.server
```

Use `POST /api/jobs` to submit a job and `GET /api/jobs/<id>` to inspect it.
Wait for `status=finished` / `stage=done`, then verify the final MP4; a POST
response alone does not prove rendering succeeded.

## Writer and Director

DeepSeek writes narration and jokes. The pipeline's `studio/director.py` makes
visual decisions afterwards; source timestamps are not requested from the writer.
For Shorts, written takes and punchlines become separate sequential beats before
narration is voiced. Splitting verifies that every spoken word stays in order.
For Explainers, each visual is classified against its own narration slice.

The Director classifies evidence/reaction versus context, fact-checks, and jokes.
Only an evidence/reaction decision with a matching verified source cue makes a
source excerpt eligible. Ownership removes attribution restrictions; it does not
disable writing, select all footage, or switch off generation. A missing source
asset continues through the complete shared rung registry. Context and jokes
walk that registry independently, even when they mention the source's subjects.
The existing stock/provider switches still apply; a rung logs skipped, failed,
or fired. This allows source and newly generated media in the same timeline.

Per-job records:

- `short/director_routes.json` and `build/director_routes.json`: decisions,
  narration, and reasons; cached by narration and source-cue fingerprint.
- `short/provenance.json` and `build/provenance.json`: selected rungs and assets.
- `log.txt`: `Director ...` decisions and `PROVENANCE ...` selection records.

No mix is fabricated or guaranteed by a quota: failed generators remain failed.
Check the provenance and final timeline to verify the actual result. Engine and
provider availability can cause a beat to continue to lower rungs.

## Blender rung: STAGE scenes (fill-in templates)

When the Blender MCP scene (Media Routes r11) has nothing for a beat, the Blender rung makes a STAGE scene for it:
`app/studio/stage_rung.py` with the kit in `app/studio/stage_kit/` (three.js, rendered by headless Chrome; merged from the
paper-popup POC, 2026-11-29). Used by the Director (`director.template_clip`), Shorts (`short.py`) and QC repair /
the ladder smoke (`qc_repair._rung_blender`).

- A **style card** picks the template from the beat's words: `paper-beat` (a pop-up book: caption + 1-4 pop-up cards
  from a 43-icon library; steps, stories, places) or `glass-beat` (back-lit glassware: 1-2 bottles pour into a jar, an
  optional shake turns it milky, it clears into a result; flows, processing, technology). `stage_style` forces one.
- A flight's descent (`flight_path.profile_for`, e.g. Flydubai FZ1073) skips the style card and the AI: `profile-beat`
  draws the published altitude readings in order on a paper chart board, a plane riding the line, with the readings the
  press named (dive began, lowest in dive, landed) and the one published span (-14,300 ft in 37 s). Data only.
- The template owns the look, the camera and the framing for **16:9 and 9:16**. DeepSeek only writes a small content
  block; `clean()` / `clean_glass()` repair it (known icons and colours only, short text cut at word boundaries, each
  card slot ends on its latest card) instead of failing.
- Guards: one try per slot (`<work>/stage/<key>.failed`), 2 stills checked before the full render, a hard timeout
  (`stage_timeout_s`, 600), the shared GPU lock, a clean `None` on any error so the ladder climbs.
- Settings: `stage_on` (true), `stage_style` (""), `stage_samples` (24), `stage_timeout_s` (600).
- `stage_kit/styles/` holds the full reference styles; `stage_kit/atlas/` the Style Atlas reference prompt (not used by
  the rung). A beat renders in about 25-40 s on the RTX 5060 Ti.

The Blender MCP commercial workflow (merged from `F:\code\blender-mcp-poc`) is in `blender_studio/mcp_poc/` (not a rung).
