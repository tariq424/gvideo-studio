"""The ladder smoke walks the shared rungs in order and ends on a pass/fail card."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "app"))
from studio import flight_path, media, rung_smoke  # noqa: E402
from studio.rung_smoke import SUBJECT, fail_card, ladder_names, summary_card, summary_lines  # noqa: E402
from studio.rungs import SHARED_RUNG_NAMES  # noqa: E402


def test_the_smoke_walks_the_shared_ladder_and_the_route_is_published():
    assert ladder_names() == list(SHARED_RUNG_NAMES)
    assert ladder_names().index("unreal") < ladder_names().index("motion")
    path = flight_path.for_narration(SUBJECT)
    assert path[-1]["lat"] == flight_path.TABUK["lat"]
    assert any(p.get("alt_ft") == 34000 for p in path)


def test_the_summary_names_every_rung_pass_or_fail():
    rows = [{"name": n, "ok": n == "card", "why": "headline card" if n == "card" else "timed out"} for n in ladder_names()]
    lines = summary_lines(rows)
    assert len(lines) == len(SHARED_RUNG_NAMES) + 1
    assert lines[0].startswith("01  stock") and "FAIL" in lines[0]
    assert "PASS" in lines[ladder_names().index("card")]
    assert lines[-1] == "1 passed, 17 failed, of 18"


def test_a_failure_card_and_the_summary_are_a_few_seconds(tmp_path):
    rows = [{"name": n, "ok": False, "why": "stub"} for n in ladder_names()]
    fail = fail_card("unreal", "Unreal MRQ produced nothing", 5, 18, tmp_path / "fail.mp4")
    summary = summary_card(rows, tmp_path / "summary.mp4")
    assert media.dur(fail) == 3 or abs(media.dur(fail) - 3) < 0.2
    assert abs(media.dur(summary) - 6) < 0.2


def test_a_ffmpeg_stitch_crash_writes_a_failure_card(tmp_path, monkeypatch):
    monkeypatch.setattr(rung_smoke, "ladder_names", lambda: ["card"])
    monkeypatch.setattr(rung_smoke, "_attempt_subprocess", lambda *a, **k: {"name": "card", "ok": False, "why": "no clip", "clip": None})

    def write_card(name, why, index, total, out, secs=3.0, size=(1080, 1920)):
        Path(out).parent.mkdir(parents=True, exist_ok=True)
        Path(out).write_bytes(b"card")
        return Path(out)

    monkeypatch.setattr(rung_smoke, "fail_card", write_card)
    monkeypatch.setattr(rung_smoke, "summary_card", lambda rows, out, secs=6.0, size=(1080, 1920): Path(out).write_bytes(b"summary"))

    def crash(parts, out):
        raise RuntimeError("concat failed")

    monkeypatch.setattr(rung_smoke, "assemble", crash)
    produced = rung_smoke.run(tmp_path, log=lambda *_: None)
    assert produced == tmp_path / "ladder.mp4"
    assert produced.read_bytes() == b"card"
    saved = json.loads((tmp_path / "results.json").read_text(encoding="utf-8"))
    assert "concat failed" in saved["stitch_error"]
