"""Speaker labels (ELEVENLABS_STT_DIARIZE): Scribe tells the voices apart, the app sends
`speaker: user | other` with each phrase, and the rules and the AI know who spoke.
The person who pressed Start is "user" (the borrower in a loan); "other" is the lender.
No real key is used: Scribe is faked."""

import pytest
from fastapi.testclient import TestClient

from backend import agent, main, obs
from backend.adapters import stt_elevenlabs
from backend.graph import run_live
from backend.main import app


# --- the setting ------------------------------------------------------------------------

class FakeRes:
    status_code = 200

    @staticmethod
    def json():
        return {"token": "tok"}


class FakeClient:
    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False

    def post(self, *a, **k):
        return FakeRes()


@pytest.mark.parametrize("flag,model,on", [
    ("on", "scribe_v3_live", True),
    ("", "scribe_v3_live", False),
    ("on", "scribe_v2_realtime", False),  # ElevenLabs labels speakers only on scribe_v3_live
])
def test_the_token_says_whether_to_label_speakers(monkeypatch, flag, model, on):
    monkeypatch.setenv("ELEVENLABS_API_KEY", "k")
    monkeypatch.setenv("ELEVENLABS_STT_MODEL", model)
    monkeypatch.setenv("ELEVENLABS_STT_DIARIZE", flag)
    monkeypatch.setattr(stt_elevenlabs, "_new_client", FakeClient)
    assert stt_elevenlabs.issue_token()["diarize"] is on


# --- the rules ----------------------------------------------------------------------------

LOAN = {"principal": 40000, "rate_value": 15, "rate_basis": "percent", "rate_period": "year"}


def session(speaker=None, deal=None, lang="hi"):
    return {"id": "sess-1", "lang": lang, "deal": dict(deal or {}), "speaker": speaker}


def test_the_borrowers_ask_does_not_change_the_lenders_rate():
    s = session("user", LOAN)
    run_live(s, "नहीं, 13% में दो।")
    assert s["deal"]["rate_value"] == 15 and s["deal"]["rate_period"] == "year"


def test_the_lender_saying_the_same_does_change_it():
    s = session("other", LOAN)
    run_live(s, "ठीक है, 13% में दे दूंगा।")
    assert s["deal"]["rate_value"] == 13


def test_the_borrower_can_still_say_what_nobody_said_yet():
    s = session("user")
    run_live(s, "मुझे 40,000 चाहिए।")
    assert s["deal"]["principal"] == 40000


def test_the_borrower_can_answer_the_period_question():
    s = session("user", {**LOAN, "rate_period": "unknown"})
    run_live(s, "साल का")
    assert s["deal"]["rate_period"] == "year"


def test_the_rules_log_who_spoke_and_what_was_held(monkeypatch):
    got = []
    monkeypatch.setattr(obs, "event", lambda name, text=None, **f: got.append((name, f)))
    run_live(session("user", LOAN), "नहीं, 13% में दो।")
    line = [f for n, f in got if n == "rules.heard"][-1]
    assert line["who"] == "user" and "rate_value" in line["held"]


# --- the phrase over /ws ------------------------------------------------------------------

def talk(lines):
    with TestClient(app) as client, client.websocket_connect("/ws") as ws:
        ws.send_json({"type": "hello", "lang": "hi-Latn"})
        ws.receive_json()
        out = []
        for i, (text, speaker) in enumerate(lines, start=1):
            msg = {"type": "utterance", "id": i, "text": text}
            if speaker is not None:
                msg["speaker"] = speaker
            ws.send_json(msg)
            out.append(ws.receive_json())
        return out


def test_a_figure_from_the_borrower_is_not_called_wrong():
    *_, reply = talk([("40,000 chahiye, 13 percent saal ka", "other"),
                      ("har saal 60,000 dena padega?", "user")])
    assert (reply.get("whisper") or {}).get("event") != "mismatch"


def test_a_figure_from_the_lender_still_is():
    *_, reply = talk([("40,000 chahiye, 13 percent saal ka", "other"),
                      ("Har saal I think tumko 60,000 dena padega.", "other")])
    assert reply["whisper"]["event"] == "mismatch"


def test_an_unknown_speaker_value_is_ignored(monkeypatch):
    seen = []
    real = main.run_live
    monkeypatch.setattr(main, "run_live", lambda s, t: (seen.append(s.get("speaker")), real(s, t))[1])
    talk([("bees hazaar chahiye", "lender; drop table")])
    assert seen == [None]


# --- the AI -------------------------------------------------------------------------------

def test_each_phrase_reaches_the_ai_with_who_said_it():
    assert agent.with_speaker("13% में दो", "user") == "Person you coach: 13% में दो"
    assert agent.with_speaker("15% लगेगा", "other") == "Other side: 15% लगेगा"
    assert agent.with_speaker("15% लगेगा", None) == "15% लगेगा"


def test_grouped_phrases_each_keep_their_speaker():
    group = [{"text": "15% लगेगा", "speaker": "other", "_key": "a"},
             {"text": "13% में दो", "speaker": "user", "_key": "b"}]
    _, text, _ = main.plan_group(group, None)
    assert text == "Other side: 15% लगेगा … Person you coach: 13% में दो"


def test_the_prompt_explains_the_labels_once_they_are_in_use():
    s = {"id": "s", "lang": "hi", "deal": {}, "memory": {}}
    assert "Person you coach:" not in agent.system_prompt(s)
    s["speaker_labels"] = True
    assert "Person you coach:" in agent.system_prompt(s) and "Other side:" in agent.system_prompt(s)


def test_the_borrowers_voice_never_makes_the_lenders_offer(fresh_store):
    s = {"id": "s", "owner": "o", "lang": "hi", "memory": {}, "speaker": "user", "deal": dict(LOAN)}
    got = []
    tools = {t.name: t for t in agent.make_tools(s, fresh_store, {}, {}, lambda tool, **a: got.append((tool, a)),
                                                  phrase="नहीं, 13% में दो।")}
    tools["record_terms"].invoke({"rate_value": 13, "said_by": "other"})
    assert s["deal"]["rate_value"] == 15
    who = [a for t, a in got if t == "record_terms.who"][-1]
    assert who["said_by"] == "user" and who["voice"] == "user"


def test_agreement_in_the_borrowers_voice_still_counts(fresh_store):
    s = {"id": "s", "owner": "o", "lang": "hi", "memory": {}, "speaker": "user",
         "deal": {"principal": 40000}}
    tools = {t.name: t for t in agent.make_tools(s, fresh_store, {}, {}, phrase="ठीक है, 13% साल का पक्का।")}
    tools["record_terms"].invoke({"rate_value": 13, "rate_period": "year", "period_said": "साल का",
                                  "said_by": "both"})
    assert s["deal"]["rate_value"] == 13
