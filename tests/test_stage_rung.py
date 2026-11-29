"""The Blender rung's STAGE scene maker as fill-in templates (owner, 2026-11-29): style cards, the content block is
validated and repaired against the template, one try per slot, a clean None, never raises."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "app"))
from studio import stage_rung as sr


def test_style_cards_pick_by_the_beat():
    assert sr.pick_style("money flows through the payment network") == "glass-and-light"
    assert sr.pick_style("first the farm, then the factory, finally the shop") == "paper-popup"
    assert sr.pick_style("a quiet moment") == sr.DEFAULT_STYLE
    assert sr.pick_style("first then finally", {"stage_style": "glass-and-light"}) == "glass-and-light"


def test_each_style_has_its_template():
    assert sr.template_for("paper-popup") == "paper-beat"
    assert sr.template_for("glass-and-light") == "glass-beat"
    assert sr.template_for("no-such-style") == "paper-beat"


def test_glass_content_is_repaired():
    c = sr.clean_glass({"kicker": "ai", "title": ["Noise", "becomes art"], "jar": {"label": "the model"},
                        "pours": [{"label": "noise", "color": "mud"}, {"label": "prompt", "color": "blue"}, {"label": "x"}],
                        "mix": 1, "result": {"label": "image", "color": "plaid"}}, 6.0)
    assert c["title"] == "Noise becomes art" and c["jar"]["label"] == "THE MODEL"
    assert [p["color"] for p in c["pours"]] == ["amber", "blue"] and len(c["pours"]) == 2
    assert c["mix"] is True and c["result"] == {"label": "IMAGE", "color": "teal"}
    import pytest
    with pytest.raises(ValueError):
        sr.clean_glass({"pours": []}, 6.0)


def test_the_template_lists_its_icons():
    names = sr.icons("paper-beat")
    assert {"noise", "picture", "person", "factory", "coin"} <= set(names) and len(names) >= 30


def test_content_is_repaired_not_failed():
    names = sr.icons("paper-beat")
    c = sr.clean({"kicker": "image generation " * 3, "title": "Static clears", "backdrop": "lava",
                  "pieces": [{"icon": "noise", "label": "static noise here", "color": "pink", "at": [0, 2.5], "slot": 0},
                             {"icon": "unicorn", "label": "X"},
                             {"icon": "picture", "label": "image", "at": [3.0, 5.8], "slot": 0}]}, names, 6.0)
    assert c["kicker"] == "IMAGE GENERATION IMAGE GEN"[:24].strip() or len(c["kicker"]) <= 24
    assert c["title"] == ["Static clears"] and c["backdrop"] == "plain"
    assert [p["icon"] for p in c["pieces"]] == ["noise", "picture"]           # the unknown icon is dropped
    assert c["pieces"][0]["color"] in sr.COLORS and c["pieces"][0]["at"][0] >= 0.2
    assert c["pieces"][1]["at"][1] == 99                                       # "folds at 5.8 of 6 s" = stays
    assert c["pieces"][0]["label"] == "STATIC NOISE"


def test_nothing_drawable_fails_cleanly():
    import pytest
    with pytest.raises(ValueError):
        sr.clean({"pieces": [{"icon": "unicorn"}]}, sr.icons("paper-beat"), 6.0)


def test_off_and_missing_node_return_none_fast(tmp_path, monkeypatch):
    logs = []
    assert sr.render({"stage_on": False}, "p", "n", tmp_path / "x.mp4", log=logs.append) is None
    monkeypatch.setattr(sr.shutil, "which", lambda n: None)
    assert sr.render({}, "p", "n", tmp_path / "x.mp4", log=logs.append, slot="s1") is None
    assert any("unavailable" in m for m in logs)


def test_a_failed_slot_is_never_tried_again(tmp_path, monkeypatch):
    monkeypatch.setattr(sr.shutil, "which", lambda n: "node")
    calls = []

    class Boom:
        def __init__(self, *a, **k): pass
        def __enter__(self): return self
        def __exit__(self, *a): pass
        def chat(self, *a, **k): calls.append(1); raise RuntimeError("DeepSeek down")
    import studio.llm
    monkeypatch.setattr(studio.llm, "LLM", Boom)
    logs = []
    out = tmp_path / "beat.mp4"
    assert sr.render({}, "money flows", "money flows", out, log=logs.append, slot="s2", work=tmp_path) is None
    assert sr.render({}, "money flows", "money flows", out, log=logs.append, slot="s2", work=tmp_path) is None
    assert len(calls) == 1 and any("already failed" in m for m in logs)


def test_each_slot_ends_on_its_latest_piece():
    c = sr.clean({"pieces": [{"icon": "shop", "at": [0.6, 2.0], "slot": 0}, {"icon": "bank", "at": [1.6, 3.0], "slot": 1},
                             {"icon": "noise", "at": [0.6, 99], "slot": 2}, {"icon": "picture", "at": [2.5, 99], "slot": 2}]},
                 sr.icons("paper-beat"), 6.0)
    ends = {p["icon"]: p["at"][1] for p in c["pieces"]}
    assert ends["shop"] == ends["bank"] == ends["picture"] == 99   # nothing in a sequence folds away
    assert ends["noise"] == 2.35                                    # the old piece in a slot folds as the new one rises



def test_text_is_cut_at_a_word_boundary():
    assert sr.cut("Flydubai FZ1073 descended toward Tabuk along the published flight path", 56) == "Flydubai FZ1073 descended toward Tabuk along the"
    assert sr.cut("short", 56) == "short" and sr.cut("Supercalifragilistic", 5) == "Super"


def test_a_flight_descent_gets_the_published_profile_chart():
    from studio import flight_path
    p = flight_path.profile_for("Flydubai FZ1073 descended sharply and diverted to Tabuk")
    alts = [pt["alt"] for pt in p["points"]]
    assert alts[0] == 34000 and alts[-1] == 2551
    labels = {pt.get("label") for pt in p["points"]}
    assert {"DIVE BEGAN", "LOWEST IN DIVE", "LANDED TABUK"} <= labels
    low = next(pt for pt in p["points"] if pt.get("label") == "LOWEST IN DIVE")
    assert low["alt"] == 16600
    assert p["spans"][0]["label"] == "-14,300 FT IN 37 S"
    assert flight_path.profile_for("A cooking video about bread") is None
    assert (sr.KIT / "templates" / "profile-beat.js").exists()
