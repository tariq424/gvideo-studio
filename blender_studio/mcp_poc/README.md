# Blender MCP POC (merged from F:\code\blender-mcp-poc, 2026-11-29)

A stand-alone way to make a short 3D commercial entirely in Blender with Python, either driven live through the Blender
MCP or run headless. Not a ladder rung: the ladder's Blender rung renders STAGE scenes (`app/studio/stage_rung.py`)
and, for subject-locked Shorts beats, the Media Routes r11 Blender scene.

| Path | What |
|---|---|
| `COMMERCIAL_PROMPT.md` | the prompt: brief -> 3 concepts -> storyboard -> one `build.py` -> render -> assemble |
| `scenes/aura_mug/build.py` | the worked example: a 10 s product commercial (AURA mug), 3 shots, EEVEE, 1920x1080 24 fps |
| `tools/start_mcp_9877.py` | starts the "MCP for Blender" addon bridge on port 9877 for one Blender session (no saved prefs) |
| `mcp.example.json` | the MCP client config (`uvx mcp-for-blender==2.3.0`, `BLENDER_PORT=9877`, telemetry off) |

Run the example headless: `blender -b -P scenes/aura_mug/build.py` (frames, `.blend` and the MP4 are written next to it
and are not kept in git).
