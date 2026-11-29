"""The Blender rung's scene maker, on the STAGE kit, as FILL-IN TEMPLATES (owner, 2026-11-29).

A style is a template (stage_kit/templates/<template>.js) that owns the look AND the framing for 16:9 and 9:16: book,
table, lamp, card, camera, grade, sound. The script AI only fills in a small content block for the beat (a caption,
1-4 pieces from the template's icon library, when each rises and folds away). Python validates and repairs that block,
so a slightly off answer is fixed, not failed, and the scene always looks like the style.

    beat -> style card -> template -> DeepSeek writes STAGE_CONTENT (JSON) -> validated -> 2 stills checked -> MP4

Guards (as for the Unreal rung, after the 2026-11-25 broll stall): ONE try per slot (a failure is remembered in
<work>/stage/<key>.failed and never retried), a hard wall-clock timeout (stage_timeout_s, 600), a clean None on any error
so the ladder climbs at once, and the shared GPU lock while Chrome renders.
Settings: stage_on (true), stage_style ("" = pick by card), stage_samples (24).

(2026-11-28 first version: the AI rewrote a whole 300-line style per beat. It changed the objects but never the camera:
subjects small and cut by the frame, the reference's own story left in, portrait framed like landscape, ~40% code errors.)
"""
import hashlib
import json
import re
import shutil
import subprocess
import time
from pathlib import Path

KIT = Path(__file__).resolve().parent / "stage_kit"

CARDS = {
    "glass-and-light": {
        "template": "glass-beat",
        "best_for": "flows, transformations and mixing: data or money moving, chemistry, energy, how a system processes something, technology",
        "words": r"\b(data|flow|pour|mix|layer|liquid|chemical|energy|money|signal|process(es|ing)?|pipeline|network|ai|model|code|system|cloud|chip|power|fuel|blood|water)\b",
    },
    "paper-popup": {
        "template": "paper-beat",
        "best_for": "steps and stories: how something is made, a sequence of stages, history, places, everyday things",
        "words": r"\b(step|stage|first|then|finally|history|journey|made|grow|build|recipe|story|map|city|farm|factory|book|year|century)\b",
    },
}
DEFAULT_STYLE = "paper-popup"
FALLBACK_TEMPLATE = "paper-beat"
COLORS = ["ink", "red", "green", "dgreen", "sun", "orange", "teal", "brick", "cream", "blue", "brown", "burlap", "grey", "purple"]
BACKDROPS = ["plain", "field", "tiles", "sky", "grid"]


def template_for(style):
    t = CARDS.get(style, {}).get("template", FALLBACK_TEMPLATE)
    return t if (KIT / "templates" / f"{t}.js").exists() else FALLBACK_TEMPLATE


def pick_style(prompt, cfg=None):
    """The setting stage_style if set, else the card whose words match the beat most (default paper-popup)."""
    want = str((cfg or {}).get("stage_style") or "").strip()
    if want in CARDS:
        return want
    scores = {k: len(re.findall(c["words"], prompt or "", re.I)) for k, c in CARDS.items()}
    best = max(scores, key=lambda k: (scores[k], k == DEFAULT_STYLE))
    return best if scores[best] else DEFAULT_STYLE


def icons(template):
    """The icon names a template can draw (its ICONS table)."""
    src = (KIT / "templates" / f"{template}.js").read_text(encoding="utf-8")
    return re.findall(r"^    (\w+): \(g, s\) =>", src, re.M)


def _system(icon_names, duration):
    return f"""You fill in ONE beat of an explainer video for a fixed animated scene: a pop-up book where die-cut cards rise
from the page. The look, camera and layout are fixed; you only choose the words and the cards. Reply with ONLY JSON:
{{"kicker": "<2-4 words, the topic, max 24 chars>",
  "title": ["<line 1, max 14 chars>", "<optional line 2, max 14 chars>"],
  "line": "<one short sentence, max 48 chars>",
  "backdrop": one of {BACKDROPS},
  "pieces": [{{"icon": <one of the icons>, "label": "<1-2 words, max 12 chars>", "color": <one of the colors>,
              "at": [<seconds it rises>, <seconds it folds away, or 99 to stay>], "slot": <0-3>}}],
  "flow": <true to draw arrows between neighbouring slots, for a sequence>}}
Icons: {", ".join(icon_names)}
Colors: {", ".join(COLORS)}
Rules:
- Use 2 to 4 pieces: one per thing or step the narration names (a single piece only when it is about one object).
- The beat lasts {duration:.1f} s. Pieces: the first rises by 0.6 s; by {max(1.0, duration - 1.5):.1f} s everything
  that stays is up; leave the last second still.
- Show what the narration says with things happening: a sequence (slots 0,1,2 with flow), or a change (two pieces in the
  SAME slot: the first folds away as the second rises a moment later), or a comparison.
- Pick icons that literally show the narration's things. Words come only from the narration: no new facts or numbers.
- Titles and labels are short and plain, for a phone screen."""


GLASS_COLORS = ["amber", "blue", "teal", "red", "green", "violet", "pink", "gold", "cyan", "grey"]


def _glass_system(duration):
    return f"""You fill in ONE beat of an explainer video for a fixed animated scene: back-lit glassware on a dark table.
A big jar stands in the middle; 1 or 2 labelled bottles pour coloured liquids into it, in order; optionally a lid goes on
and it is shaken so the layers turn milky; optionally it then clears into a result colour and the jar's label changes to
the result. The look, camera and timing are fixed; you only choose the words, labels and colours. Reply with ONLY JSON:
{{"kicker": "<2-4 words, the topic, max 24 chars>", "title": "<max 34 chars>", "line": "<one short sentence, max 52 chars>",
  "jar": {{"label": "<what does the work, max 12 chars>"}},
  "pours": [{{"label": "<an input, max 12 chars>", "color": <a color>}}],
  "mix": <true when the inputs are combined or processed>,
  "result": {{"label": "<the output, max 12 chars>", "color": <a color>}} or null}}
Colors: {", ".join(GLASS_COLORS)}
Rules: the beat lasts {duration:.1f} s. Use it as a metaphor: the inputs the narration names are the bottles, what
processes them is the jar, what comes out is the result. Words come only from the narration: no new facts or numbers.
Labels are 1-2 plain words for a phone screen."""


def clean_glass(content, duration):
    c = content if isinstance(content, dict) else {}
    s = cut
    pours = [{"label": s(p.get("label"), 12).upper(), "color": p.get("color") if p.get("color") in GLASS_COLORS else ["amber", "blue"][i]}
             for i, p in enumerate((c.get("pours") or [])[:2]) if isinstance(p, dict)]
    if not pours:
        raise ValueError("nothing to pour")
    res = c.get("result") if isinstance(c.get("result"), dict) else None
    title = c.get("title"); title = " ".join(title) if isinstance(title, list) else title
    return {"kicker": s(c.get("kicker"), 24).upper(), "title": s(title, 40), "line": s(c.get("line"), 60),
            "jar": {"label": s((c.get("jar") or {}).get("label") if isinstance(c.get("jar"), dict) else "", 12).upper()},
            "pours": pours, "mix": bool(c.get("mix")),
            "result": {"label": s(res.get("label"), 12).upper(), "color": res.get("color") if res.get("color") in GLASS_COLORS else "teal"} if res else None}


def cut(v, n):
    """Text at most n characters, cut at a word boundary (never mid-word: "along the publish")."""
    t = " ".join(str(v or "").split())
    if len(t) <= n:
        return t
    head = t[:n + 1].rsplit(" ", 1)[0] if " " in t[:n + 1] else t[:n]
    return head.rstrip(",;:-–—")


def parse_json(t):
    t = re.sub(r"^```(?:json)?|```$", "", str(t).strip(), flags=re.M).strip()
    i, j = t.find("{"), t.rfind("}")
    return json.loads(t[i:j + 1] if i >= 0 else t)


def clean(content, icon_names, duration):
    """Repair the AI's block into one the template can always draw. Raises only when there is nothing to show."""
    c = content if isinstance(content, dict) else {}
    s = cut
    title = c.get("title") if isinstance(c.get("title"), list) else [c.get("title")]
    out = {"kicker": s(c.get("kicker"), 24).upper(), "title": [s(t, 16) for t in title if s(t, 16)][:2] or ["—"],
           "line": s(c.get("line"), 56), "backdrop": c.get("backdrop") if c.get("backdrop") in BACKDROPS else "plain",
           "flow": bool(c.get("flow")), "pieces": []}
    for i, p in enumerate((c.get("pieces") or [])[:4]):
        if not isinstance(p, dict):
            continue
        icon = p.get("icon") if p.get("icon") in icon_names else None
        if not icon:
            continue   # an icon the template can't draw: drop the piece rather than draw a wrong thing
        at = p.get("at") if isinstance(p.get("at"), list) and len(p.get("at")) == 2 else [0.4 + i * 0.8, 99]
        a0 = min(max(0.2, float(at[0] or 0)), max(0.4, duration - 1.6))
        a1 = float(at[1] or 99)
        a1 = 99 if a1 >= duration - 0.6 else max(a0 + 0.8, a1)
        slot = p.get("slot") if isinstance(p.get("slot"), int) and 0 <= p.get("slot") <= 3 else i
        out["pieces"].append({"icon": icon, "label": s(p.get("label"), 12).upper(),
                              "color": p.get("color") if p.get("color") in COLORS else ["blue", "red", "green", "teal"][i % 4],
                              "at": [round(a0, 2), round(a1, 2)], "slot": slot})
    if not out["pieces"]:
        raise ValueError("no piece the template can draw")
    # each slot shows its latest piece: an earlier piece in a slot folds as the next one rises, and the last one stays up,
    # so arrows never point at an empty spot and the beat ends on something (2026-11-29: a payment beat ended on one card)
    for sl in {p["slot"] for p in out["pieces"]}:
        row = sorted((p for p in out["pieces"] if p["slot"] == sl), key=lambda p: p["at"][0])
        for a, b in zip(row, row[1:]):
            a["at"][1] = round(max(a["at"][0] + 0.6, b["at"][0] - 0.15), 2)
        row[-1]["at"][1] = 99
    return out


def _blank(img_or_mp4, ffmpeg="ffmpeg"):
    """True when a still / clip is (nearly) one dark flat colour: a scene that failed to draw."""
    try:
        r = subprocess.run([ffmpeg, "-v", "error", "-i", str(img_or_mp4), "-vf", "fps=1,scale=64:-1,signalstats,metadata=print:key=lavfi.signalstats.YAVG",
                            "-f", "null", "-"], capture_output=True, text=True, timeout=120)
        ys = [float(x) for x in re.findall(r"YAVG=([\d.]+)", r.stderr + r.stdout)]
        return bool(ys) and max(ys) < 8
    except Exception:
        return False


def render(cfg, prompt, narration, out_mp4, width=1920, height=1080, duration=6.0, log=print, slot="beat", work=None):
    """-> out_mp4 (Path) or None. Never raises."""
    t0 = time.time(); failed = None; gen = None
    try:
        if not cfg.get("stage_on", True):
            return None
        node = shutil.which("node")
        if not node or not (KIT / "tools" / "render.mjs").exists():
            log(f"  {slot}: STAGE kit unavailable (Node or the kit is missing)"); return None
        duration = round(max(3.0, min(12.0, float(duration or 6.0))), 1)
        from . import flight_path   # a flight's descent: the chart of its published readings, no AI writing (owner, 2026-11-29)
        profile = flight_path.profile_for(f"{prompt}\n{narration}")
        style = pick_style(f"{prompt}\n{narration}", cfg); tpl = "profile-beat" if profile else template_for(style)
        key = hashlib.sha256(json.dumps([tpl, prompt, narration, width, height, duration], sort_keys=True).encode()).hexdigest()[:12]
        wd = Path(work or Path(out_mp4).parent) / "stage"; wd.mkdir(parents=True, exist_ok=True)
        out_mp4 = Path(out_mp4)
        if out_mp4.exists() and out_mp4.stat().st_size > 10000:
            return out_mp4
        failed = wd / f"{key}.failed"
        if failed.exists():   # one try per slot: a remembered failure climbs at once
            log(f"  {slot}: STAGE scene already failed for this beat ({failed.read_text(encoding='utf-8')[:100]}); next rung"); return None
        if profile:
            content = dict(profile)
        else:
            from .llm import LLM
            user = f"Visual idea: {prompt}\nNarration heard over it: {narration}"
            with LLM(cfg, log) as llm:
                if tpl == "glass-beat":
                    content = clean_glass(parse_json(llm.chat(_glass_system(duration), user, max_tokens=1200)), duration)
                else:
                    names = icons(tpl)
                    content = clean(parse_json(llm.chat(_system(names, duration), user, max_tokens=1500)), names, duration)
        slug = f"_gen_{key}"
        content.update(name=slug, duration=duration, width=int(width), height=int(height))
        src = "window.STAGE_CONTENT = " + json.dumps(content, ensure_ascii=False) + ";\n" + (KIT / "templates" / f"{tpl}.js").read_text(encoding="utf-8")
        (wd / f"{slug}.json").write_text(json.dumps(content, indent=1, ensure_ascii=False), encoding="utf-8")   # kept for review
        gen = KIT / "styles" / f"{slug}.js"; gen.write_text(src, encoding="utf-8")
        timeout = int(cfg.get("stage_timeout_s", 600))
        from . import gpu_lock
        with gpu_lock.holder(f"STAGE scene {slot}"):
            # picture check first: two stills (mid-beat, end) must draw something before the full render is spent
            sd = wd / f"{slug}_stills"
            r = subprocess.run([node, "tools/render.mjs", "--style", slug, "--stills", f"{duration * 0.5:.2f},{duration - 0.3:.2f}",
                                "--out", str(sd)], cwd=str(KIT), capture_output=True, text=True, timeout=min(180, timeout))
            stills = sorted(sd.glob("*.jpg")) if sd.exists() else []
            if r.returncode != 0 or len(stills) < 2:
                raise RuntimeError("stills failed: " + " ".join(((r.stdout or "") + (r.stderr or "")).split()[-30:])[:240])
            if any(_blank(p) for p in stills):
                raise RuntimeError("the stills are blank")
            left = timeout - (time.time() - t0)
            if left < 60:
                raise subprocess.TimeoutExpired("render.mjs", timeout)
            r = subprocess.run([node, "tools/render.mjs", "--style", slug, "--video", str(out_mp4.resolve()),
                                "--samples", str(int(cfg.get("stage_samples", 24)))],
                               cwd=str(KIT), capture_output=True, text=True, timeout=left)
        if r.returncode != 0 or not out_mp4.exists():
            raise RuntimeError("render failed: " + " ".join(((r.stdout or "") + (r.stderr or "")).split()[-30:])[:240])
        from . import media
        got = media.dur(out_mp4)
        if got < duration - 0.5:
            raise RuntimeError(f"the clip is {got:.1f}s, wanted {duration:.1f}s")
        what = f"{len(content['points'])} published readings" if "points" in content else f"{len(content['pieces'])} piece(s)" if "pieces" in content else f"{len(content['pours'])} pour(s)" + (", mix" if content.get("mix") else "") + (" -> " + content["result"]["label"] if content.get("result") else "")
        log(f"  {slot}: STAGE scene ({tpl}: {what}) rendered {got:.1f}s in {time.time() - t0:.0f}s")
        return out_mp4
    except subprocess.TimeoutExpired:
        why = f"timed out after {int(time.time() - t0)}s"
    except Exception as e:
        why = f"{type(e).__name__}: {' '.join(str(e).split())[:240]}"
    finally:
        if gen is not None:
            gen.unlink(missing_ok=True)
    try:
        Path(out_mp4).unlink(missing_ok=True)
        if failed is not None:
            failed.write_text(why, encoding="utf-8")
    except Exception:
        pass
    log(f"  {slot}: STAGE scene failed ({why}); next rung")
    return None
