"""Logs that show who Birbal took a phrase to be from, and why it asked for the period,
so a wrong guess can be followed in `docker compose up` output. Term names and
decisions only: what was said is logged only with LOG_TRANSCRIPTS=1."""

import pytest

from backend import agent, obs
from backend.graph import run_live


@pytest.fixture
def events(monkeypatch):
    got = []
    monkeypatch.setattr(obs, "event", lambda name, text=None, **f: got.append((name, f)))
    return got


def last(events, name):
    return [f for n, f in events if n == name][-1]


def test_rules_log_that_they_cannot_tell_who_spoke(events):
    s = {"id": "sess-1", "lang": "hi", "deal": {}}
    run_live(s, "40,000 चाहिए, 15% साल का।")
    line = last(events, "rules.heard")
    assert line["who"] == "unknown"
    assert line["terms"] == ["principal", "rate_basis", "rate_period", "rate_value"]
    assert line["period"] == "-->year" and line["why"] == "said"


def test_rules_log_why_a_known_period_was_reset_and_asked_again(events):
    s = {"id": "sess-1", "lang": "hi", "deal": {}}
    run_live(s, "40,000 चाहिए, 15% साल का।")
    run_live(s, "नहीं, 13% में दो।")
    line = last(events, "rules.heard")
    assert line["period"] == "year->unknown"
    assert line["why"] == "new_rate_no_period_word"
    assert line["asked"] == "period"


@pytest.mark.parametrize("first,second,why", [
    ("15% साल का", "15% लगेगा", "kept"),  # the same rate again
    ("15% लगेगा", "साल का", "answered"),  # a lone period answers the question
    ("बीस हज़ार चाहिए", "15% लगेगा", "not_said"),
])
def test_rules_log_each_period_decision(events, first, second, why):
    s = {"id": "sess-1", "lang": "hi", "deal": {}}
    run_live(s, first)
    run_live(s, second)
    assert last(events, "rules.heard")["why"] == why


def test_rules_log_holds_no_words_or_numbers(events):
    s = {"id": "sess-1", "lang": "hi-Latn", "deal": {}}
    run_live(s, "Ramesh bees hazaar dega, teen rupaye sainkda")
    line = last(events, "rules.heard")
    assert "Ramesh" not in repr(line) and "20000" not in repr(line)


def tools(session, store, phrase, log):
    return {t.name: t for t in agent.make_tools(session, store, {}, {}, log, phrase=phrase)}


def test_ai_logs_who_said_it_and_what_the_users_ask_held_back(fresh_store):
    session = {"id": "s", "owner": "o", "lang": "hi", "memory": {},
               "deal": {"principal": 40000, "rate_value": 15, "rate_basis": "percent", "rate_period": "year"}}
    got = []
    tools(session, fresh_store, "नहीं, 13% में दो।", lambda tool, **a: got.append((tool, a)))["record_terms"].invoke(
        {"rate_value": 13, "said_by": "user"})
    who = [a for t, a in got if t == "record_terms.who"][-1]
    assert who == {"said_by": "user", "held": ["rate_value", "rate_period"]}  # its unknown period too
    assert session["deal"]["rate_value"] == 15


def test_ai_logs_when_it_did_not_say_who_spoke(fresh_store):
    session = {"id": "s", "owner": "o", "lang": "hi-Latn", "memory": {}, "deal": {}}
    got = []
    tools(session, fresh_store, "bees hazaar", lambda tool, **a: got.append((tool, a)))["record_terms"].invoke(
        {"principal": 20000})
    assert [a for t, a in got if t == "record_terms.who"][-1] == {"said_by": "not_given", "held": []}


@pytest.mark.parametrize("period_said,phrase,quote", [
    ("", "3% lagega", "missing"),
    ("mahine ka", "3% lagega", "not_heard"),
    ("mahine ka", "3% mahine ka lagega", "ok"),
])
def test_ai_logs_why_a_period_was_kept_or_dropped(fresh_store, period_said, phrase, quote):
    session = {"id": "s", "owner": "o", "lang": "hi-Latn", "memory": {}, "deal": {"principal": 20000}}
    got = []
    tools(session, fresh_store, phrase, lambda tool, **a: got.append((tool, a)))["record_terms"].invoke(
        {"rate_value": 3, "rate_period": "month", "period_said": period_said})
    line = [a for t, a in got if t == "record_terms.period"][-1]
    assert line["asked"] == "month" and line["quote"] == quote
    assert line["saved"] == ("month" if quote == "ok" else "unknown")
