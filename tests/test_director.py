import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'app'))
from studio import director, source_visuals, rung_walk


def library(tmp_path):
    src = tmp_path / 'src'; src.mkdir()
    (src / 'meta.json').write_text(json.dumps({'own_footage': True}))
    (src / 'source_cues.json').write_text(json.dumps([
        {'start': 15, 'end': 22, 'text': 'ChatGPT generated President Trump from the description.'},
        {'start': 50, 'end': 56, 'text': 'Bing refused the supplied military uniform description.'},
    ]))


def model(monkeypatch, rows):
    class Fake:
        def __init__(self, *args): pass
        def __enter__(self): return self
        def __exit__(self, *args): pass
        def chat_json(self, *args, **kwargs): return {'beats': rows}
    monkeypatch.setattr(director, 'LLM', Fake)


def test_writer_words_survive_split_and_joke_stays_separate():
    plan = {'sections': [{'id': 'b0', 'vo': 'Our take. ChatGPT generated Trump. Guardrails took a holiday.',
                          'take': 'Our take.', 'punchline': 'Guardrails took a holiday.'}]}
    words = plan['sections'][0]['vo'].split()
    director.split_short(plan)
    assert ' '.join(s['vo'] for s in plan['sections']).split() == words
    assert [s.get('director_hint') for s in plan['sections']] == ['context', None, 'joke']
    assert [s['id'] for s in plan['sections']] == ['b0', 'b1', 'b2']


def test_same_tools_do_not_make_context_or_joke_source_evidence(tmp_path, monkeypatch):
    library(tmp_path)
    model(monkeypatch, [{'id': 'b0', 'role': 'evidence'}, {'id': 'b1', 'role': 'context'}, {'id': 'b2', 'role': 'joke'}])
    text = 'ChatGPT generated President Trump from the description.'
    plan = {'sections': [{'id': f'b{i}', 'vo': text} for i in range(3)]}
    director.route_plan(tmp_path, plan, {}, lambda _: None)
    assert [s['director']['source_allowed'] for s in plan['sections']] == [True, False, False]
    assert 'source_visual' not in plan['sections'][1]
    assert source_visuals.make({}, tmp_path, tmp_path / 'short', plan['sections'][2], lambda _: None) is None


def test_source_match_failure_leaves_full_ladder_open(tmp_path, monkeypatch):
    library(tmp_path)
    model(monkeypatch, [{'id': 'b0', 'role': 'evidence'}])
    plan = {'sections': [{'id': 'b0', 'vo': 'Ocean temperatures rose rapidly.'}]}
    director.route_plan(tmp_path, plan, {'own_source': True}, lambda _: None)
    assert not plan['sections'][0]['director']['source_allowed']
    assert len(rung_walk.walk_names()) >= 18


def test_semantic_cue_index_uses_a_verified_timestamp(tmp_path, monkeypatch):
    library(tmp_path)
    model(monkeypatch, [{'id': 'b0', 'role': 'evidence', 'cue_index': 0}])
    plan = {'sections': [{'id': 'b0', 'vo': 'The demonstration reproduced a recognizable political figure.'}]}
    director.route_plan(tmp_path, plan, {}, lambda _: None)
    assert plan['sections'][0]['source_visual']['start'] == 15
    model(monkeypatch, [{'id': 'b0', 'role': 'evidence', 'cue_index': 999}])
    other = {'sections': [{'id': 'b0', 'vo': 'Entirely unrelated wording.'}]}
    director.route_plan(tmp_path, other, {}, lambda _: None)
    assert not other['sections'][0]['director']['source_allowed']


def test_long_slots_get_their_own_narration_and_decision(tmp_path, monkeypatch):
    library(tmp_path)
    model(monkeypatch, [{'id': 'v0', 'role': 'context'}, {'id': 'v1', 'role': 'evidence'}])
    plan = {'sections': [{'id': 'intro', 'vo': 'Intro.', 'visuals': []}, {'id': 's0', 'vo': 'An analogy about a guardrail. ChatGPT generated President Trump from the description.',
                          'visuals': [{'id': 'v0'}, {'id': 'v1'}]}]}
    director.route_plan(tmp_path, plan, {}, lambda _: None, kind='long')
    a, b = plan['sections'][1]['visuals']
    assert a['director']['vo'] != b['director']['vo']
    assert not a['director']['source_allowed']
    assert b['director']['source_allowed']


def test_classification_failure_cannot_default_to_source(tmp_path, monkeypatch):
    library(tmp_path)
    class Broken:
        def __init__(self, *args): raise RuntimeError('offline')
    monkeypatch.setattr(director, 'LLM', Broken)
    plan = {'sections': [{'id': 'b0', 'vo': 'ChatGPT generated President Trump from the description.'}]}
    director.route_plan(tmp_path, plan, {}, lambda _: None)
    assert not plan['sections'][0]['director']['source_allowed']


def test_short_source_and_generated_media_share_one_timeline(tmp_path, monkeypatch):
    library(tmp_path)
    model(monkeypatch, [{'id': 'b0', 'role': 'evidence'}, {'id': 'b1', 'role': 'joke'}])
    sd = tmp_path / 'short'; (sd / 'stock').mkdir(parents=True)
    (sd / 'stock/pick.json').write_text('{}')
    (sd / 'timings.json').write_text(json.dumps({'b0': {'dur': 4}, 'b1': {'dur': 3}}))
    plan = {'sections': [{'id': 'b0', 'vo': 'ChatGPT generated President Trump from the description.'},
                          {'id': 'b1', 'vo': 'Guardrails took a holiday.'}]}
    evidence = sd / 'evidence.mp4'; evidence.touch()
    monkeypatch.setattr(source_visuals, 'make', lambda *args: {'type': 'video', 'path': str(evidence), 'timestamp': 15, 'rung': 'source', 'secs': 4})
    attempted = []
    def production(name, ctx):
        attempted.append((ctx['slot_id'], name))
        if name == 'unreal':
            path = tmp_path / 'motion' / (ctx['visual']['id'] + '.mp4')
            path.parent.mkdir(exist_ok=True); path.touch()
            return 'fired', 'real handler output (test double)', {'clip': str(path)}
        return 'failed', 'unavailable', None
    monkeypatch.setattr(rung_walk, 'production_attempt', production)
    monkeypatch.setattr(director.media, 'ok', lambda *args: True)
    monkeypatch.setattr(director.media, 'dur', lambda *args: 3)
    director.short_fallback(tmp_path, plan, {}, None, lambda _: None, lambda: False)
    output = json.loads((sd / 'fallback.json').read_text())
    assert output['b0'][0]['rung'] == 'source'
    assert output['b1'][0]['rung'] == 'unreal'
    assert ('b0', 'unreal') not in attempted and ('b1', 'unreal') in attempted
    records = json.loads((sd / 'provenance.json').read_text())
    assert [records[b]['rung'] for b in ('b0', 'b1')] == ['source', 'unreal']


def test_long_source_failure_continues_into_generated_rungs(tmp_path, monkeypatch):
    library(tmp_path)
    model(monkeypatch, [{'id': 'v0', 'role': 'evidence'}])
    plan = {'sections': [{'id': 'intro', 'vo': '', 'visuals': []},
                         {'id': 's0', 'vo': 'ChatGPT generated President Trump from the description.',
                          'visuals': [{'id': 'v0', 'type': 'motion', 'prompt': 'Test result'}]}]}
    monkeypatch.setattr(source_visuals, 'make', lambda *args: None)
    from studio import footage
    monkeypatch.setattr(footage, 'fill', lambda *args, **kwargs: {})
    called = []
    def production(name, ctx):
        called.append(name)
        if name == 'unreal':
            ctx['visual']['g'] = {'kind': 'headline', 'text': 'test output'}
            return 'fired', 'test double', {}
        return 'failed', 'unavailable', None
    monkeypatch.setattr(rung_walk, 'production_attempt', production)
    director.long_assets(tmp_path, plan, {}, None, lambda _: None, lambda: False)
    assert 'unreal' in called
    assert plan['sections'][1]['visuals'][0]['director_rung'] == 'unreal'
    record = json.loads((tmp_path / 'build/provenance.json').read_text())
    assert record['v0']['rung'] == 'unreal'
