"""Settings stored in <studio>/settings.json (local only)."""
import json, os, re
from pathlib import Path
APP = Path(__file__).resolve().parent.parent
ROOT = APP.parent
CFG = ROOT / "settings.json"
DEFAULTS = {
    "source_visuals": True,           # opt-in per beat via a timestamp + original commentary purpose
    "source_visual_max_uses": 6,      # real source clips per output (owner, 2026-11-07: was 2); editorial, not a legal safe harbor
    "source_clip_secs": 8,            # seconds of real source footage per clip (was a fixed 2.5 s)
    "speaker_inset": True,            # a beat naming a person shows the real source frame as an inset over its other shots (people.py)
    "editorial_attempts": 5,          # editorial review (our analysis + a joke per beat): regenerate with feedback up to this many times
    "source_clips_auto": True,        # Source Clip rung: when the script asked for none, match the beat to a caption cue (2.5 s clip)
    "flow_on": False,                 # Google Flow (stills r14, clips r8 / flow.py): OFF - Google flags automated use of Flow and it puts
                                      # the account at risk (owner, 2026-11-17). Stays in the ladder, always skipped; Flow assets are made
                                      # by hand in the Flow video factory, never by automation here.
    "flow_profile": "",               # Chrome profile for Flow ("" = <jobs_dir parent>\flow_profile)
    "flow_url": "https://labs.google/fx/tools/flow",
    "flow_timeout": 480,              # seconds to wait for one generated clip (Flow queues at busy times)
    "action_video_first": False,      # OFF (owner, 2026-11-07: cheapest rungs first, never jump to Meta/Flow). On: an action beat (no stock/source/physics
                                      # shows it) goes to video first (Meta free -> Flow) instead of a still
    "flow_max_per_video": 1,          # Flow clips per output: Google account + credits, only when everything else failed
    "flow_headless": False,
    "flow_auto_approve": True,        # click Flow's "Approve" (spend the quoted credits) for each clip; never "Always approve"
    # image generator (imagegen.py, rung 3): Gemini describes the source screenshot, writes a prompt, generates the image;
    # then rembg parallax (rung 4). Uses the Google-signed-in Flow profile unless gemini_profile is set.
    "imagegen_on": True,
    "gemini_profile": "",
    "gemini_url": "https://gemini.google.com/app",
    "imagegen_timeout": 240,
    "imagegen_max_per_video": 0,      # 0 = no cap (owner, 2026-11-08: as many AI pictures as needed; a failure moves to the next rung)
    "imagegen_per_beat": 1,           # 1 AI image per beat (2026-10-21: protect the accounts); parallax/zoom add the variety
    "imagegen_cooldown_hours": 6,     # after a usage-limit message
    "imagegen_headless": True,        # no visible Chrome window for Gemini (2026-10-21)
    "imagegen_delay_secs": [15, 30],  # human pacing: a random 15-30 s between requests to the same service
    # fixed priority, every beat (2026-10-22): Hugging Face (free) -> ChatGPT -> Bing -> Gemini only when all three fail,
    # to keep automation away from Tariq's main Google account. imagegen_rotate: true brings back the per-video rotation.
    # 2026-11-06: Cloudflare Workers AI (FLUX.1-schnell, cheapest, ~5 s) first; Meta (meta.ai, via the media routes) before Gemini.
    "imagegen_providers": ["cloudflare", "hf", "flow", "chatgpt", "bing", "meta", "gemini"],   # flow: 0-credit stills (route r14)
    "cloudflare_account_id": "",
    "cloudflare_api_token": "",       # a permanent Cloudflare API token (Account > Workers AI); kept in the Windows vault
    "sketchfab_api_token": "",        # optional (sketchfab.com > Settings > API): CC0 / CC-BY models for the 3D studio; Windows vault
    # media routes (2026-11-06): studio/routelib (moved in from the media-poc setup page) runs on this app's Python; signed-in browser
    # profiles + route outputs live here. "" = <jobs_dir parent>\media_routes. Sign in to a site: scripts\media-login.ps1 <site>
    "media_routes_data": "",
    "media_routes_timeout": 900,      # seconds per route call (Blender renders, Flow queues)
    "yt_gemini_on": True,             # YouTube jobs: Gemini watches the link -> summary, comment verdict + top quotes, commentary (ytanalysis.py)
    "yt_gemini_timeout": 300,         # seconds per Gemini answer
    "yt_gemini_model": "Pro",         # Gemini model for watching the video (Flash-Lite declines YouTube links)
    "meta_chain_on": True,            # rung 3a: source snapshot -> Copilot describes -> Meta image -> Meta animates it (never a known person)
    "meta_chain_named_people": True,  # the snapshot -> Meta chain may run on beats about named public figures (clip tagged GENERATED;
                                      # the Publisher declares YouTube "Altered content"). False = skip those beats (old behaviour)
    "meta_chain_max_per_video": 3,    # snapshot -> Meta clips per output (~6 min each)
    "meta_video_max_per_video": 3,    # Meta video clips per output
    "meta_video_on": True,            # rung 5a: meta.ai video (free) for a beat nothing above filled, before Flow
    "flow_via_routes": True,          # rung 5b: Flow through the proven route (flow.google.com) instead of flow.py (old labs.google URL)
    "unreal_on": True,                # rung immediately ahead of Blender: UE 5.8 Movie Render Queue (shared RUNGS registry)
    "ue_install_roots": "",           # extra editor search roots (';'-separated). Env UE_INSTALL_ROOTS is read too. D:\Epic Games is built in.
    "blender_on": True,               # rung 3b: Blender scene (MCP) for a subject-locked beat the image services missed; complete scenes only
    "blender_quality": "preview",
    "imagegen_rotate": False,
    "imagegen_first": "hf",   # one service per video, rotating; the others are the fallback
    "source_snapshot_max_uses": 6,    # source screenshots taken just for describing (rung-2 clips/screenshots are reused free)
    # WanGP memory policy (wangp.py): never started with the job; launched for a generation, stopped right after
    "wangp_on_demand": True,   # owner: last resort only; stopped after each use, idle copies stopped by wangp-watchdog.ps1
    "wangp_start_timeout": 300,
    "script_provider": "deepseek",
    "qa_provider": "off",
    "hf_token": "",
    "anthropic_api_key": "",
    "zai_api_key": "",
    "zai_base_url": "https://api.z.ai/api/anthropic",
    "zai_model": "glm-5.2",
    "zai_openai_url": "https://api.z.ai/api/coding/paas/v4",
    "zai_vision_model": "glm-4.6v-flash",
    "deepseek_api_key": "",
    "deepseek_base_url": "https://api.deepseek.com/anthropic",
    "deepseek_model": "deepseek-v4-pro",
    "ollama_url": "http://127.0.0.1:11434",
    "ollama_model": "qwen3:14b",
    "script_model": "claude-opus-5-5",
    "qa_model": "claude-sonnet-5",
    "wangp_mcp": "",                 # blank = find WanGP automatically (Pinokio picks its MCP port at start-up)
    "wangp_dir": "C:/pinokio/api/wan.git",
    "ffmpeg_dir": "C:/pinokio/api/wan.git/app/ffmpeg_bins",
    "jobs_dir": r"F:\videos\video_studio\jobs",   # outputs stay on F:\videos
    "vet_provider": "local",          # stock-clip vetting: local (Ollama vision) | zai | claude | off
    "vet_model": "qwen2.5vl:7b",
    "camera_moves": "framed",
    # how a GENERATED picture shows a real, named person: "photo" (owner, 2026-11-17) or "sketch" (courtroom drawing, 2026-11-07)
    "people_style": "photo",         # stills: "framed" = big sharp pre-rendered moves (push/pan/dolly/spin, dissolves; studio/camera_moves.py),
    "skip_faceless_source": True,     # Shorts: a source clip with people but no face in it (hands / torsos) gives way to a picture (owner, 2026-11-17)
    "research_commentary": True,      # before each joke: a little web research on the topic (Wikipedia, DuckDuckGo) -> tidbit + opinion (owner, 2026-11-18)
                                      # "legacy" = the old small CSS zoom/parallax in Remotion (owner made framed the default, 2026-11-16).
    "short_concurrency": "auto",      # Remotion workers: auto = render_workers_auto; a number overrides (studio/short.py)
    "youtube_main_on": True,   # main-channel auto-save (youtube_main.py); owner paused it 2026-11-22 while it blocked the publisher
    "youtube_main_visibility": "Unlisted",   # main-channel saves (youtube_main.py): Unlisted so end screens work; "Private" to hide
    "owner_name": "Tariq Hasnain",    # never said in narration; a source from this channel counts as the owner's own video
    "auto_target_min": 15,            # Auto length: about this many minutes, longer only when essential (writer.length_target)
    "render_parallel": 3,             # long videos render as this many chunks at once (1 = one piece); falls back to one piece on failure (one Chrome per render is serial; explainer.py)
    "job_warn_hours": 3,              # a job running longer gets a warning on its page and in its log (pipeline._slow_job_watcher)
    "render_workers_auto": 4,         # best measured on this PC (2026-11-19: 4 workers 178 frames/min; 2 -> 90, 6 -> 120, 8 -> 133)
    "render_frame_cache_gb": 2,       # Remotion OffthreadVideo cache cap (uncapped it grows into free RAM: +8.5 GB seen)
    "render_min_free_gb": 6,          # below this free RAM at render start: LOW RESOURCES warning on the job page
    "render_floor_free_gb": 3,        # below this: 2 workers
    "remotion_headless_shell": True,  # render in Remotion's headless Chrome (2x faster, Nov 8); the installed Chrome is the fallback
    "visual_review_default": "never",  # jobs that don't say: never pause for unsure beats, decide on my own (auto | every | never)
    "pause_on_questions": False,     # skip review by default; True = pause only when the fact-check raised questions
    "long_broll": True,               # long videos: use real stock footage first, AI stills/motion only where nothing fits
    "voice_ref_wav": str(ROOT / "assets" / "voice_ref_baritone.wav"),
    "voice_ref_text": "Every few months, someone announces that artificial intelligence is about to change everything. Some say it will end work as we know it. Others say it is mostly hype. Stanford economist Chad Jones has spent years building models to answer a simpler question.",
    "music_on": True,                 # music under Shorts/explainers from your own folder (music_dir\hook, music_dir\bed); none there = none
    "music_dir": "",                  # "" = <jobs folder parent>\music
    "music_hook_db": -4, "music_bed_db": -6, "music_long": True,   # level in the pauses, dB under the narration; dips ~10 dB under speech
    "music_duck_threshold": 0.015, "music_duck_ratio": 20, "music_duck_boost": 4,   # under speech the music sits ~18 dB below the voice (was 0.05 / 6 / 1: ~7 dB, too loud; measured 2026-11-06)
    "music_under_voice_db": -18, "music_fade_up": 1.2, "music_fade_down": 1.0, "music_pause_min": 1.0,   # music follows the word timings: this low under speech, smooth fades in/out of every pause
    "breathers": True, "breather_hook_secs": 3.0, "breather_secs": 3.0, "breather_every": 1,   # Shorts: a 3 s pause after every beat; the music fades up and back down
    "explainer_pause_secs": 3.5,      # explainer: a pause after every section (the last picture holds, the music fades up)
    "narration_gap_secs": 0.9,        # explainer: silence between narration chunks (~every 85 words; was 0.25 s)
    "music_in_smoke": False,          # smoke-test Shorts get music (and breathers) too
    "music_generate": True, "music_generate_per_day": 0,   # a new Gemini track when no library track fits the mood (0 = no daily cap)
    "story_qc_on": True,              # QC: every background shot of the finished video checked against the narration (another country, flag, unrelated)
    "story_qc_max_shots": 40,
    "short_fit_3min": False,          # True = drop beats / speed up so a Short stays under 3:00; False = a long Short just runs long
    "story_subject_guard": True,
    "hold_previous_max_secs": 3.5,    # fallback: a beat this short that only got a text card holds the previous beat's picture (0 = off)
    "clip_check_v2": True,           # clip check: reject only for a contradiction (main subject missing, other kind, other place, mood)      # every vehicle/aircraft/product shot must be the story's make (closer look); wrong-side interiors dropped
    "jokes_per_beat": [0.5, 0.3, 0.2],  # Shorts: chance of 1, 2 or 3 jokes in a beat (picked at random per beat; the 3:00 limit wins)
    "talking_head": "hf",             # Shorts with "presenter" ticked: lip-synced presenter over the hook (hf = Hugging Face Spaces, off).
                                      # NOT wangp: owner rejected WanGP talking heads (no lip sync, stutter, freezes) and WanGP in general
    "talking_head_spaces": [],        # Spaces to try in order ([] = talkinghead.SPACES); scripts/talking_head_probe.py finds working ones
    "talking_head_max_secs": 10,
    "presenter_image": str(ROOT / "assets" / "presenter.jpg"),
    "presenter_prompt": "A documentary TV presenter in his mid 40s is talking to the camera, speaking clearly and animatedly, his mouth opening and closing with every word, lips and teeth visible as he talks, natural head nods and eyebrow movement, modern studio, static camera",
    "wpm": 155,
    "voice_wpm": 155,                 # real speaking pace of the cloned narrator, measured over 16 Shorts (146-165, median ~155); sizes Shorts to their target length
    "seconds_per_visual": 7,
    "motion_share": 0.10,
    "still_model": "flux2_klein_9b",
    "long_renderer": "remotion",      # explainer: remotion (one timeline, the Short's captions) | ffmpeg (old stitcher; used when the presenter is on)
    "cloud_on": True,                 # visual ladder: cloud stills before WanGP (only if a provider is listed below)
    "cloud_providers": [],            # provider names from cloudgen.PROVIDERS, tried in order; [] = none (straight to WanGP)
    "cloud_timeout": 60,              # seconds per provider attempt
    "cloud_max_per_job": 8,           # cap on cloud attempts per video (expected use: 2-5)
    "video_model": "ltx2_distilled",
    "channel_name": "",
    "smoke_source": "https://youtu.be/xcQ7MhOMLrg",   # "smoke test" with no link: this video (its transcript is cached, so YouTube isn't contacted)
    "make_model": "phi4-mini",          # /make: the small local model that reads your description (Ollama)
    "make_model_fallback": "gemma3:4b",              # shown on the Short's 9:16 thumbnail when set
    "short_i2v": True,                # Short visual ladder step 3: animate the AI still with WanGP image-to-video
    "short_i2v_model": "ltx2_distilled",
    "short_i2v_steps": 8,
    "short_i2v_frames": 169,          # ~7 s at 24 fps
    "tts_model": "qwen3_tts_base",
    "tts_engine": "kokoro",           # narration: kokoro (preset voice, seconds; studio/tts.py) | wanGP (cloned voice, ~10-15 min per job)
    "tts_fallback": True,             # Kokoro unavailable or failing -> narrate with WanGP instead of stopping the job
    "kokoro_voice": "am_michael",     # Kokoro preset voice (only used when tts_engine is kokoro)
    "own_clips": False,
    "post_edit_v2": True,             # ON (owner, 2026-11-18: with it off a Remotion explainer could never be opened). Timeline editor: Remotion explainers editable slot by slot, Short/Explainer switch, open a job by ID,
                                      # chat "supply" / "card" actions (studio/edit.py); off = the editor as before               # job form "Provide clips": your footage matched to beats (studio/clips.py)
    "audience": "informed",           # informed (default) | common | beginner (more explanation) | expert (writer.AUDIENCE)
    "kokoro_speed": 1.0,
    "kokoro_wpm": 140,                # Kokoro's pace for sizing Shorts (am_michael at speed 1.0: 139.5-139.7 wpm, measured 2026-10-12)
    "kokoro_online": False,           # False: the worker runs with HF_HUB_OFFLINE=1 (model cached by install_kokoro.js)
    "kokoro_python": "",              # "" = app/kenv (pinokio/install_kokoro.js)
    "kokoro_device": "",              # "" = cuda when available
    "image_qa": True,
    # ---- visual ladder v2 (Oct 2026). Everything below is OFF by default: with ladder_v2 False the old ladder runs unchanged.
    # v2 order: 1 stock -> 2 real photos -> 3 cloud still -> 4 WanGP still (atmospheric only) -> 5 Remotion graphics (GRAPHICS)
    # -> 6 physics module (SIMULATION) -> 7 CapCut (CAPCUT) -> 8 parallax -> 9 illustration / silhouette -> 10 headline card.
    # The 3D reconstruction rung (incl. the generic "object" spinning top) is not part of v2.
    "storyboard_rung": False,         # Shorts rung 3 in storyboard mode (storyboard.py): beats with no stock / source clip that need 2+ pictures
    "storyboard_max_shots": 6,        # pictures per storyboarded beat (one per ~4 s of narration)
    "voice_by_subject": True,         # Kokoro narrator picked per job to suit the subject (tts.VOICE_MENU)
    "ladder_v2": True,                # owner, 2026-11-29: ON everywhere. master switch for the v2 order (Shorts: short.do_fallback; explainers: render.do_stills / do_motion)
    "graphics_secs": 8,               # length of a rendered GRAPHICS clip (6-10 s)
    "studio3d_on": True,              # owner 2026-11-13: a real 3D model in a studio (Blender) ahead of the drawn graphics
    "studio3d_models_dir": r"F:\videos\models",   # the owner's model library (<name>/model.json) + download cache
    "coded_model_on": "auto",         # 3D model written in code: "auto" = only when Claude writes it (anthropic key); True / False
    "studio3d_samples": 32, "studio3d_fps": 24, "studio3d_max_secs": 10, "studio3d_timeout": 1500,
    "republish_watch": True,   # owner, 2026-11-19: a finished video changed outside the editor still replaces its published / staged copies
    "newsroom_staging": "F:/videos/newsroom/staging",   # where Newsroom keeps its staged copies (compared with the job's files)
    "threejs_on": True,   # owner, 2026-11-21: our own Three.js 3D diorama rung, just before the card in both ladders (60 s cap)
    "hyperframes_on": True,   # owner, 2026-11-18: HyperFrames motion graphic rung (local render only), after motion, before the card
    "motion_rung": True, "motion_look": "paper",   # owner, 2026-11-12: drawn animation = last resort before the card; paper | whiteboard
    "graphics_claude": True,          # v2: when no template fits, Claude writes a Remotion composition for the beat
    "graphics_claude_model": "",      # "" = script_model with the Anthropic key; falls back to the script provider without one
    "graphics_claude_max_per_video": 3,   # cost cap: Claude-written compositions per video (one write + one repair each)
    "graphics_timeout": 300,          # seconds per GRAPHICS render before it counts as a hard failure
    "physics_auto": True,             # v2: physics modules join the ladder (only when the beat's subject matches a module)
    "capcut_fallback": False,         # rung 7: CapCut assembles the failed beats (needs VectCutAPI + computer use); separate switch
    "capcut_api_url": "http://127.0.0.1:9001",   # VectCutAPI server (github.com/sun-guannan/VectCutAPI)
    "capcut_api_dir": "",             # VectCutAPI's folder (where it writes dfd_<id> draft folders)
    "capcut_drafts_dir": "",          # CapCut's draft folder; "" = %LOCALAPPDATA%/CapCut/User Data/Projects/com.lveditor.draft
    "capcut_exe": "",                 # "" = %LOCALAPPDATA%/CapCut/Apps/CapCut.exe
    "capcut_cu_model": "claude-sonnet-5",   # model that drives the CapCut Export clicks (computer use, Anthropic key)
    "capcut_cu_tool": "computer_20250124",   # computer-use tool version / beta header for that model
    "capcut_cu_beta": "computer-use-2025-01-24",
    "capcut_max_actions": 30,         # computer-use budget per video (screenshots + clicks)
    "capcut_timeout": 600,            # seconds for the whole CapCut session (draft + export)
    "aisstream_api_key": "",          # optional (aisstream.io, free): live AIS position for ship_route when the narration gives an MMSI
}

SECRETS = ("anthropic_api_key", "zai_api_key", "deepseek_api_key", "aisstream_api_key", "hf_token", "cloudflare_api_token",
           "sketchfab_api_token")

VAULT = "ExplainerStudio"   # shared with Explainer Studio so saved keys carry over

def _kr():
    try:
        import keyring; return keyring
    except Exception: return None

def _vault_get(name):
    kr = _kr()
    try: return (kr.get_password(VAULT, name) or "") if kr else ""
    except Exception: return ""

def _vault_set(name, value):
    kr = _kr()
    if not kr: raise RuntimeError("Windows Credential Manager not available (keyring missing)")
    if value: kr.set_password(VAULT, name, value)
    else:
        try: kr.delete_password(VAULT, name)
        except Exception: pass

def _raw():
    if CFG.exists():
        try: return json.loads(CFG.read_text(encoding="utf-8"))
        except Exception: pass
    return {}

def _atomic_write(path, text):
    import os, tempfile
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix=path.name + ".", suffix=".tmp", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(text)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, path)
    except Exception:
        try: os.unlink(tmp)
        except OSError: pass
        raise

def _store_verified(name, value):
    try:
        _vault_set(name, value)
        if _vault_get(name) != value:
            raise RuntimeError("vault verification failed")
    except Exception:
        raise RuntimeError("Credential Manager write failed for " + name) from None

def _migrate():
    """Move plaintext secrets into the OS vault.

    Vault writes are verified before settings.json is rewritten. The rewrite is
    atomic and keeps no plaintext backup. Returns the number of settings keys moved.
    """
    raw = _raw()
    new_raw = dict(raw)
    migrated = 0
    for k in SECRETS:
        v = raw.get(k, "")
        if v and v != "vault":
            if k == "hf_token":
                kr = _kr()
                if kr is None:
                    raise RuntimeError("Windows Credential Manager unavailable; refusing to migrate hf_token")
            _store_verified(k, v)
            new_raw[k] = "vault"
            migrated += 1
    if migrated:
        _atomic_write(CFG, json.dumps(new_raw, indent=1))
    return migrated

def migrate_secrets():
    """Safe local entry point for moving plaintext secrets into the OS vault."""
    return _migrate()

def disk_path(raw):
    """A Windows drive path is absolute. Never join it onto the process cwd.

    On Windows, F:\\videos\\video_studio\\jobs stays that path. On any other OS the
    drive letter is the first directory (/F/videos/video_studio/jobs), so the same
    setting does not land inside the app folder.
    """
    text = str(raw or "").strip().strip('"')
    m = re.match(r"^([A-Za-z]):[\\/](.*)$", text)
    if not m or os.name == "nt":
        return Path(text)
    rest = m.group(2).replace("\\", "/").lstrip("/")
    return Path("/") / m.group(1).upper() / rest


def load():
    d = dict(DEFAULTS)
    try: _migrate()
    except Exception: pass
    raw = _raw(); d.update(raw)
    import os
    for k in SECRETS:   # Windows vault, else a plain value in the config file (hf_token: vault or VS_HF_TOKEN only)
        plain = raw.get(k) if raw.get(k) not in (None, "", "vault") else ""
        if k == "hf_token":
            d[k] = _vault_get(k) or os.environ.get("VS_HF_TOKEN", "")
        else:
            d[k] = _vault_get(k) or plain
    return d

def save(upd):
    raw = _raw()
    for k, v in upd.items():
        if k in DEFAULTS and v is not None:
            if k in SECRETS:
                v = v.strip()
                if v == "" or v.startswith("••"): continue
                if v == "delete": v = ""
                _store_verified(k, v); raw[k] = "vault" if v else ""
            else: raw[k] = v
    _atomic_write(CFG, json.dumps(raw, indent=1))
    return load()

def public(d=None):
    d = dict(d or load())
    for s in SECRETS:
        k = d.get(s, ""); d[s] = ("••••" + k[-4:]) if k else ""
    return d
