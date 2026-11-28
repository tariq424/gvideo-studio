"""One short video that walks the shared ladder in order.

Each rung gets a few seconds. A rung that produces a clip is shown with its name.
A rung that does not produces a card with its name and the reason. The last card
lists pass or fail for every rung. The subject is the published FZ1073 descent,
so Unreal is asked for T_DataWall and nothing else has to invent a route.

This does not write into an existing job directory.
"""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

from . import media
from .rungs import SHARED_RUNG_NAMES

SUBJECT = "Flydubai FZ1073 descended toward Tabuk along the published flight path."
SEG_S = 3.0
SUMMARY_S = 6.0
SIZE = (1080, 1920)
TIMEOUTS = {
    "stock": 180, "meta_chain": 90, "ai_image": 180, "chatgpt_chain": 180,
    "unreal": 960, "blender": 240, "video": 180, "cloud": 180, "marble": 45,
    "local_i2v_own_frame": 45, "wangp": 300, "static_image": 45,
    "studio3d": 240, "physics": 180, "motion": 240, "hyperframes": 180,
    "threejs": 120, "card": 90,
}


def ladder_names():
    return list(SHARED_RUNG_NAMES)


def summary_lines(rows):
    """One line per rung: index, name, pass or fail, and a short reason when it failed."""
    lines = []
    for i, row in enumerate(rows, 1):
        mark = "PASS" if row.get("ok") else "FAIL"
        why = "" if row.get("ok") else "  " + _short(row.get("why") or "no result", 28)
        lines.append(f"{i:02d}  {row['name']:<22}{mark}{why}")
    passed = sum(1 for r in rows if r.get("ok"))
    lines.append(f"{passed} passed, {len(rows) - passed} failed, of {len(rows)}")
    return lines


def _short(text, n):
    text = " ".join(str(text or "").split())
    return text if len(text) <= n else text[:n - 1] + "…"


def _font(size, bold=False):
    from PIL import ImageFont
    names = ("C:/Windows/Fonts/arialbd.ttf", "C:/Windows/Fonts/arial.ttf") if bold else ("C:/Windows/Fonts/arial.ttf",)
    for f in names:
        try:
            return ImageFont.truetype(f, size)
        except Exception:
            continue
    return ImageFont.load_default()


def _wrap(draw, text, font, width):
    words, lines, cur = str(text or "").split(), [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if cur and draw.textlength(trial, font=font) > width:
            lines.append(cur)
            cur = w
        else:
            cur = trial
    if cur:
        lines.append(cur)
    return lines or [""]


def _encode_png(png, out, secs, size):
    W, H = size
    media.ff("-loop", "1", "-i", png, "-t", f"{secs:.2f}", "-vf", f"scale={W}:{H},format=yuv420p,fps=30",
             "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", out, timeout=180)
    return Path(out)


def fail_card(name, why, index, total, out, secs=SEG_S, size=SIZE):
    """A full-frame card: this rung's name and why it produced nothing."""
    from PIL import Image, ImageDraw
    W, H = size
    im = Image.new("RGB", (W, H), (22, 18, 24))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W, 16), fill=(196, 64, 64))
    kicker = _font(42, True)
    title = _font(92, True)
    body = _font(40)
    d.text((64, 80), f"RUNG {index} OF {total}", font=kicker, fill=(255, 196, 120))
    d.text((64, 160), name, font=title, fill=(255, 255, 255))
    d.text((64, 290), "FAIL", font=kicker, fill=(255, 120, 120))
    y = 380
    for line in _wrap(d, why or "no result", body, W - 128)[:12]:
        d.text((64, y), line, font=body, fill=(230, 226, 220))
        y += 56
    png = Path(out).with_suffix(".png")
    png.parent.mkdir(parents=True, exist_ok=True)
    im.save(png)
    return _encode_png(png, out, secs, size)


def summary_card(rows, out, secs=SUMMARY_S, size=SIZE):
    """The last card: every rung, in order, pass or fail."""
    from PIL import Image, ImageDraw
    W, H = size
    im = Image.new("RGB", (W, H), (14, 18, 28))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W, 16), fill=(255, 200, 61))
    d.text((48, 48), "Shared ladder", font=_font(64, True), fill=(255, 255, 255))
    y = 150
    row_font = _font(30, True)
    for line in summary_lines(rows):
        color = (150, 220, 160) if " PASS" in line else (255, 170, 150) if " FAIL" in line else (255, 220, 140)
        d.text((40, y), line, font=row_font, fill=color)
        y += 88
    png = Path(out).with_suffix(".png")
    png.parent.mkdir(parents=True, exist_ok=True)
    im.save(png)
    return _encode_png(png, out, secs, size)


def label_rendition(src, name, index, total, out, secs=SEG_S, size=SIZE):
    """The rung's own picture, fitted whole (not cropped), with its name on screen."""
    from PIL import Image, ImageDraw
    W, H = size
    bar = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(bar)
    d.rectangle((0, 0, W, 150), fill=(10, 12, 18, 210))
    d.text((40, 36), f"{index} / {total}   {name}", font=_font(54, True), fill=(255, 255, 255, 255))
    banner = Path(out).with_suffix(".banner.png")
    banner.parent.mkdir(parents=True, exist_ok=True)
    bar.save(banner)
    media.ff(
        "-i", src, "-loop", "1", "-i", banner, "-filter_complex",
        f"[0:v]scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2:black,"
        f"setsar=1,fps=30,tpad=stop_mode=clone:stop_duration={secs:.2f},format=yuv420p[v];[v][1:v]overlay=0:0",
        "-t", f"{secs:.2f}", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
        out, timeout=180)
    return Path(out)


def assemble(parts, out):
    """Parts are already the same size and rate. Copy them into one file."""
    out = Path(out)
    listing = out.with_suffix(".concat.txt")
    listing.write_text("".join(f"file '{Path(p).as_posix()}'\n" for p in parts), encoding="utf-8")
    media.ff("-f", "concat", "-safe", "0", "-i", listing, "-c", "copy", out, timeout=180)
    return out


def _ctx(work, cfg):
    work = Path(work)
    work.mkdir(parents=True, exist_ok=True)
    lines = []
    return {
        "cfg": cfg, "log": lines.append, "vo": SUBJECT, "job": work, "work": work,
        "mp4": work / "none.mp4", "vert": True, "W": SIZE[0], "H": SIZE[1],
        "a": 0.0, "b": SEG_S, "need": SEG_S, "key": work.name, "images": [], "_lines": lines,
    }


def attempt_rung(name, work, cfg=None):
    """Try one shared rung. A clip is a pass. The frame checker is not the smoke."""
    from . import config, qc_repair
    qc_repair.clip_ok = lambda *a, **k: (True, "")
    ctx = _ctx(work, cfg or config.load())
    fn = dict(qc_repair.RUNGS).get(name)
    if fn is None:
        return {"name": name, "ok": False, "why": "not on the shared ladder", "clip": None, "log": []}
    try:
        clip, _img, why = fn(ctx)
    except Exception as e:
        clip, why = None, f"{type(e).__name__}: {str(e)[:180]}"
    path = Path(clip) if clip else None
    ok = bool(path and path.exists() and media.ok(path, 0.4))
    if not ok:
        tail = [ln for ln in ctx["_lines"] if ln][-4:]
        if tail and (not why or why in ("Unreal MRQ produced nothing", "nothing produced")):
            why = tail[-1]
        why = why or "nothing produced"
    return {"name": name, "ok": ok, "why": str(why)[:300], "clip": str(path) if ok else None, "log": ctx["_lines"][-12:]}


def _python():
    return sys.executable


def _kill_tree(pid):
    subprocess.run(["taskkill", "/F", "/T", "/PID", str(pid)], capture_output=True, text=True)


def _attempt_subprocess(name, work, result, log):
    app = Path(__file__).resolve().parents[1]
    env = os.environ.copy()
    env["PYTHONPATH"] = str(app) + os.pathsep + env.get("PYTHONPATH", "")
    cmd = [_python(), "-m", "studio.rung_smoke", "attempt", name, str(work), str(result)]
    timeout = TIMEOUTS.get(name, 120)
    log(f"  {name}: trying ({timeout}s cap)")
    proc = subprocess.Popen(cmd, cwd=str(app), env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    try:
        out, _ = proc.communicate(timeout=timeout)
    except subprocess.TimeoutExpired:
        _kill_tree(proc.pid)
        try:
            proc.wait(15)
        except Exception:
            pass
        return {"name": name, "ok": False, "why": f"timed out after {timeout}s", "clip": None, "log": []}
    if result.exists():
        try:
            return json.loads(result.read_text(encoding="utf-8"))
        except Exception as e:
            return {"name": name, "ok": False, "why": f"result unreadable ({e})", "clip": None, "log": []}
    tail = " ".join((out or "").split())[-180:]
    return {"name": name, "ok": False, "why": tail or f"attempt exited {proc.returncode}", "clip": None, "log": []}


def run(out_dir, log=print):
    """Walk every shared rung and write ladder.mp4. Refuses to replace an existing video."""
    out_dir = Path(out_dir)
    dest = out_dir / "ladder.mp4"
    if dest.exists():
        raise FileExistsError(f"{dest} already exists")
    out_dir.mkdir(parents=True, exist_ok=True)
    names = ladder_names()
    rows, parts = [], []
    t0 = time.time()
    for i, name in enumerate(names, 1):
        work = out_dir / "rungs" / name
        row = _attempt_subprocess(name, work, work / "result.json", log)
        row["name"] = name
        rows.append(row)
        seg = out_dir / "segments" / f"{i:02d}_{name}.mp4"
        piece = _segment(row, i, len(names), seg, log)
        if piece:
            parts.append(piece)
        (out_dir / "results.json").write_text(json.dumps(rows, indent=1), encoding="utf-8")
    summary = out_dir / "segments" / "99_summary.mp4"
    piece = _safe_card("summary", "", len(names), len(names), summary, log, draw=lambda: summary_card(rows, summary))
    if piece:
        parts.append(piece)
    stitch_error = ""
    try:
        if not parts:
            raise RuntimeError("no segments to stitch")
        assemble(parts, dest)
    except Exception as e:
        stitch_error = f"{type(e).__name__}: {e}"
        log(f"ffmpeg stitch failed: {stitch_error}")
        _safe_card("stitch", stitch_error, len(names), len(names), dest, log)
    payload = {
        "mp4": str(dest) if dest.exists() else "",
        "card": str(dest.with_suffix(".png")) if dest.with_suffix(".png").exists() else "",
        "seconds": round(time.time() - t0, 1),
        "passed": sum(1 for r in rows if r.get("ok")),
        "stitch_error": stitch_error,
        "rows": rows,
    }
    (out_dir / "results.json").write_text(json.dumps(payload, indent=1), encoding="utf-8")
    if stitch_error and not dest.exists() and not dest.with_suffix(".png").exists():
        raise RuntimeError(stitch_error)
    log(f"wrote {dest if dest.exists() else dest.with_suffix('.png')}")
    return dest if dest.exists() else dest.with_suffix(".png")


def _segment(row, index, total, seg, log):
    """One rung's picture or its failure card. A ffmpeg crash still leaves the card."""
    name = row.get("name") or "rung"
    try:
        if row.get("ok") and row.get("clip"):
            label_rendition(row["clip"], name, index, total, seg)
            log(f"  {name}: pass ({str(row.get('why', ''))[:80]})")
        else:
            fail_card(name, row.get("why"), index, total, seg)
            log(f"  {name}: fail ({_short(row.get('why'), 120)})")
        return seg if Path(seg).exists() else None
    except Exception as e:
        why = f"ffmpeg stitch failed: {type(e).__name__}: {e}"
        row["ok"] = False
        row["why"] = why
        log(f"  {name}: {why}")
        return _safe_card(name, why, index, total, seg, log)


def _safe_card(name, why, index, total, out, log, draw=None):
    """Write the failure card. If ffmpeg dies while encoding it, the PNG card is the output."""
    out = Path(out)
    try:
        if draw:
            draw()
        else:
            fail_card(name, why, index, total, out)
    except Exception as e:
        log(f"  {name}: failure-card encode failed ({type(e).__name__}: {e})")
    png = out.with_suffix(".png")
    if out.exists() and out.suffix == ".mp4":
        return out
    if png.exists():
        log(f"  {name}: failure card {png}")
        return png
    return None


def main(argv):
    if len(argv) >= 5 and argv[1] == "attempt":
        name, work, result = argv[2], Path(argv[3]), Path(argv[4])
        row = attempt_rung(name, work)
        result.parent.mkdir(parents=True, exist_ok=True)
        result.write_text(json.dumps(row, indent=1), encoding="utf-8")
        print(json.dumps({"name": name, "ok": row["ok"], "why": row["why"][:160]}))
        return 0
    if len(argv) >= 3 and argv[1] == "run":
        run(argv[2])
        return 0
    print("usage: python -m studio.rung_smoke run <out-dir>", file=sys.stderr)
    return 2


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
