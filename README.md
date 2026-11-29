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
