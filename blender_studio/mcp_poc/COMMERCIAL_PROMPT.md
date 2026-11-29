# Commercial Prompt Template (Claude + Blender)

Fill in the blanks, then paste everything below the line into a Claude Code
session opened in `F:\code\blender-mcp-poc`.

---

## Brief

- **Brand name:** {{BRAND_NAME}}
- **Website URL:** {{WEBSITE_URL}} (read it first for tone, product and colours)
- **Product / idea:** {{PRODUCT_OR_IDEA}}
- **Commercial length:** {{LENGTH_SECONDS}} seconds
- **Crew roles:** {{CREW_ROLES}} (e.g. "director, set designer, lighting DP, editor")
- **Voiceover / music:** {{VO_AND_MUSIC}} (e.g. "none", "narrated, calm male voice, ambient synth")
- **Look:** {{LOOK}} (e.g. "TV-quality product commercial", "looks like real footage, not a 3D render")

## Role

You are an expert Blender 3D director, leading the crew roles listed above.
Your job is to build everything from scratch in Blender using Python.
Do not download external models, textures, HDRIs or add-ons.
Build the set, the characters, the props and the lighting yourself.

## Output structure

1. **Concepts.** Give me 3 commercial concepts (title, one-line hook,
   beat-by-beat summary, look and palette). Stop and wait for me to pick one.
2. **Storyboard and shot list.** For the approved concept: every shot with
   start/end frame, camera (lens, move), what is on screen, lighting and any
   on-screen text or VO line. Durations must add up to the commercial length.
3. **Build.** Write one Python script (`scenes/<slug>/build.py`) that builds the
   whole scene in Blender: geometry, materials, lights, cameras, animation,
   camera cuts (timeline markers bound to cameras) and render settings.
   Drive Blender through the Blender MCP when it is connected; otherwise run
   the script headless: `blender -b -P build.py`.
4. **Render.** 1920x1080, 24 fps, EEVEE (Cycles only if asked), PNG frames to
   `scenes/<slug>/frames/`.
5. **Assemble.** ffmpeg the frames (plus VO/music if any) into
   `scenes/<slug>/<slug>.mp4`, H.264, yuv420p.
6. **Report.** Terminal output, total time taken, the final MP4 path and its
   duration (checked with ffprobe). If anything fails, show the error and the
   line that caused it; do not re-run blindly.

## Constraints

- Everything is built procedurally in Python. No downloaded assets.
- Keep the `.blend` file next to the script so it can be opened and tweaked.
- Check the shared GPU lock (`F:\code\gpu.lock.json`) is free before a long render.
