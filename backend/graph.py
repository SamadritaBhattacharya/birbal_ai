"""The live path: a LangGraph StateGraph of plain Python nodes. No LLM, no network.

normalize -> detect_intent --(deal memory: receipt, payment, balance, claim)--> deal_memory -> END
                           --(live)--> extract_terms -> merge_into_deal_state -> confidence_gate
   confidence_gate --(sure)--------> compute -> compose_whisper -> END
   confidence_gate --(unsure)------> compose_question -> END
   confidence_gate --(nothing new)-> END
"""

from __future__ import annotations

import time
from collections.abc import Callable
from typing import TypedDict

from langgraph.graph import END, START, StateGraph

from . import calculator, memory, obs, whispers
from .parser.text import normalize
from .parser import lexicon as lx
from .parser.terms import mentions, parse_terms

TERM_KEYS_FIRST = ("rate_value", "rate_basis")  # merge these before rate_period
_FLAG_KEYS = {"rate": "rate_value", "principal": "principal",
              "instalment_count": "instalment_count", "deduction": "deduction"}


class LiveState(TypedDict, total=False):
    session_id: str
    owner: str                 # anonymous browser id: whose deals
    memory: dict               # receipt flow, pending payment, active deal
    channel: str               # "screen" or "phone": how the borrower says yes
    speaker: str | None        # who said it, from the voice: "user", "other", or None (unknown)
    intent: str | None         # a deal-memory intent, or None for the live path
    lang: str
    mode: str                  # "live" | "ask" | "memory"
    transcript: str
    normalized: str
    terms: dict                # parsed from this utterance
    deal: dict                 # running terms for this session
    new_keys: list[str]
    held: list[str]            # terms the user asked for that would have changed the deal
    newly_confirmed: list[str] # implausible values the lender has now restated
    missing: list[str]
    confidence: str            # "sure" | "unsure" | "nothing" | "unsupported" | "memory"
    result: dict | None
    whisper: dict | None
    timings: dict[str, float]  # ms per node


# --- pure helpers (tested directly) ------------------------------------------


def merge_terms(deal: dict, terms: dict) -> tuple[dict, list[str]]:
    """Merge one utterance's terms into the running deal. Returns (deal, changed keys).

    A deal is heard over several utterances. Later values replace earlier ones,
    except that a known rate period is not wiped by a restated rate that omits it.
    Restating a value marks it as confirmed (used for implausible values).
    """
    new = {k: v for k, v in deal.items()}
    new["confirmed"] = list(deal.get("confirmed", []))
    changed: list[str] = []
    keys = [k for k in TERM_KEYS_FIRST if k in terms] + [
        k for k in terms if k not in TERM_KEYS_FIRST and k != "source_spans"
    ]
    for key in keys:
        value = terms[key]
        if key == "rate_period":
            known = new.get("rate_period") not in (None, "unknown")
            if "rate_value" not in terms:  # a lone "mahine ka": answers the period question
                if known:
                    continue
            elif value == "unknown" and known and (
                "rate_value" not in deal or deal["rate_value"] == terms["rate_value"]
            ):
                continue
        if new.get(key) == value:
            if key not in new["confirmed"]:
                new["confirmed"].append(key)
            continue
        new[key] = value
        changed.append(key)
        if key in new["confirmed"]:
            new["confirmed"].remove(key)

    if {"deduction", "deduction_percent"} & set(changed):
        new.pop("deduction_mentioned", None)
    if terms.get("source_spans"):
        spans = {**deal.get("source_spans", {}), **terms["source_spans"]}
        # "teen rupaye sainkda" then later "mahine ka": show the rate as heard in full.
        if "rate_period" in changed and "rate_value" not in terms and "rate" in spans:
            spans["rate"] = f'{spans["rate"]} {terms["source_spans"].get("rate_period", "")}'.strip()
        new["source_spans"] = spans
    return new, changed


def missing_terms(deal: dict) -> list[str]:
    """What to ask before computing, most important first."""
    confirmed = set(deal.get("confirmed", []))
    missing = [
        f"confirm_{flag}"
        for flag in calculator.implausible(deal)
        if _FLAG_KEYS[flag] not in confirmed
    ]
    if "rate_value" in deal and deal.get("rate_period", "unknown") == "unknown":
        missing.append("period")
    if deal.get("deduction_mentioned") and not {"deduction", "deduction_percent"} & deal.keys():
        missing.append("deduction")
    if "price_per_gram" in deal and "grams" not in deal and "principal" not in deal:
        missing.append("grams")
    if "instalment" in deal:
        if deal.get("instalment_period", "unknown") == "unknown":
            missing.append("instalment_period")
        elif calculator.instalment_count_of(deal) is None:
            missing.append("count")
    return missing


def whisper_for_deal(deal: dict, lang: str) -> dict | None:
    """The whisper or question for the deal as it stands (after the AI recorded terms)."""
    missing = missing_terms(deal)
    if missing:
        return whispers.compose_question(missing[0], deal, lang)
    result = compute_result(deal)
    if not result:
        return None
    card = whispers.compose_whisper(result, deal, lang)
    if "counter_annual" in card:  # the one counter-offer for this deal: keep it
        deal["counter_annual"] = card.pop("counter_annual")
    return card


def compute_result(deal: dict) -> dict | None:
    result = calculator.deal_cost(deal)
    if result is None and deal.get("rate_period") in calculator.PERIODS_PER_YEAR \
            and "rate_value" in deal:
        result = {
            "kind": "rate_only",
            "annual_rate": calculator.annual_rate(deal["rate_value"], deal["rate_period"]),
        }
    return result


# --- nodes ----------------------------------------------------------------------


def _timed(name: str, fn: Callable[[LiveState], dict]) -> Callable[[LiveState], dict]:
    def node(state: LiveState) -> dict:
        start = time.perf_counter()
        update = fn(state)
        ms = (time.perf_counter() - start) * 1000
        update["timings"] = {**state.get("timings", {}), name: round(ms, 3)}
        return update

    return node


def _normalize(state: LiveState) -> dict:
    return {"normalized": normalize(state["transcript"])}


def _detect_intent(state: LiveState) -> dict:
    live = any(k in (state.get("deal") or {}) for k in ("principal", "rate_value", "instalment"))
    return {"intent": memory.detect_intent(state["transcript"], state["lang"], state["memory"], live)}


def _memory(state: LiveState) -> dict:
    from .store import get_store

    session = {"owner": state["owner"], "lang": state["lang"],
               "deal": dict(state.get("deal") or {}), "memory": dict(state["memory"]),
               "channel": state.get("channel", "screen")}
    card = memory.handle(state["intent"], state["transcript"], session, get_store())
    return {"whisper": card, "deal": session["deal"], "memory": session["memory"],
            "confidence": "memory"}


def _route_intent(state: LiveState) -> str:
    return "memory" if state.get("intent") else "live"


def _extract_terms(state: LiveState) -> dict:
    terms = parse_terms(state["transcript"], state["lang"])
    if terms is None:  # Tier 2/3 language: only the AI path (with a key) understands it
        return {"terms": {}, "confidence": "unsupported"}
    return {"terms": terms}


def _merge(state: LiveState) -> dict:
    old = state.get("deal") or {}
    terms = dict(state.get("terms", {}))
    if memory.is_refusal(state["transcript"], state["lang"]) and memory.refused_counter(terms.get("rate_value"), old):
        # "2% pe nahi maan raha": Birbal's counter-offer was refused; the deal keeps its rate.
        for key in ("rate_value", "rate_basis", "rate_period"):
            terms.pop(key, None)
    held = held_terms(old, terms) if state.get("speaker") == "user" else []
    for key in held:
        terms.pop(key, None)
    deal, changed = merge_terms(old, terms)
    flagged = {_FLAG_KEYS[f] for f in calculator.implausible(old)}
    newly = [k for k in deal["confirmed"] if k not in old.get("confirmed", []) and k in flagged]
    return {"deal": deal, "new_keys": changed, "newly_confirmed": newly, "held": held}


def held_terms(old: dict, terms: dict) -> list[str]:
    """The user's own voice asking for a term ("13% में दो") isn't the deal: it may fill a
    term not heard yet (or a period still unknown), never change one the other side gave.
    A held rate holds its basis and period with it."""
    known = lambda v: v not in (None, "unknown")  # noqa: E731
    held = [k for k, v in terms.items()
            if k != "source_spans" and known(old.get(k)) and v != old[k]]
    if "rate_value" in held:
        held += [k for k in ("rate_basis", "rate_period") if k in terms and k not in held]
    return held


def _gate(state: LiveState) -> dict:
    if state.get("confidence") == "unsupported":
        return {"confidence": "unsupported", "missing": ["language"]}
    if not state.get("new_keys") and not state.get("newly_confirmed"):
        return {"confidence": "nothing", "missing": []}
    deal = state["deal"]
    missing = missing_terms(deal)
    if missing:
        return {"confidence": "unsure", "missing": missing}
    if compute_result(deal) is None:
        return {"confidence": "nothing", "missing": []}
    return {"confidence": "sure", "missing": []}


def _compute(state: LiveState) -> dict:
    return {"result": compute_result(state["deal"])}


def _compose_whisper(state: LiveState) -> dict:
    card = whispers.compose_whisper(state["result"], state["deal"], state["lang"])
    deal = state["deal"]
    if "counter_annual" in card:  # the one counter-offer for this deal: keep it
        deal = {**deal, "counter_annual": card.pop("counter_annual")}
    return {"whisper": card, "deal": deal}


def _compose_question(state: LiveState) -> dict:
    return {"whisper": whispers.compose_question(state["missing"][0], state["deal"], state["lang"])}


def _route(state: LiveState) -> str:
    return state["confidence"]


def build_live_graph():
    g = StateGraph(LiveState)
    for name, fn in [
        ("normalize", _normalize),
        ("detect_intent", _detect_intent),
        ("deal_memory", _memory),
        ("extract_terms", _extract_terms),
        ("merge_into_deal_state", _merge),
        ("confidence_gate", _gate),
        ("compute", _compute),
        ("compose_whisper", _compose_whisper),
        ("compose_question", _compose_question),
    ]:
        g.add_node(name, _timed(name, fn))
    g.add_edge(START, "normalize")
    g.add_edge("normalize", "detect_intent")
    g.add_conditional_edges("detect_intent", _route_intent,
                            {"memory": "deal_memory", "live": "extract_terms"})
    g.add_edge("deal_memory", END)
    g.add_edge("extract_terms", "merge_into_deal_state")
    g.add_edge("merge_into_deal_state", "confidence_gate")
    g.add_conditional_edges(
        "confidence_gate",
        _route,
        {"sure": "compute", "unsure": "compose_question",
         "unsupported": "compose_question", "nothing": END},
    )
    g.add_edge("compute", "compose_whisper")
    g.add_edge("compose_whisper", END)
    g.add_edge("compose_question", END)
    return g.compile()


LIVE_GRAPH = build_live_graph()


def run_live(session: dict, text: str) -> dict:
    """Run one final utterance through the live graph and update the session's deal."""
    start = time.perf_counter()
    session.setdefault("memory", {})
    session.setdefault("owner", session["id"])
    period_before = (session.get("deal") or {}).get("rate_period")
    state = LIVE_GRAPH.invoke({
        "session_id": session["id"],
        "owner": session["owner"],
        "memory": session["memory"],
        "channel": session.get("channel", "screen"),
        "speaker": session.get("speaker"),
        "lang": session["lang"],
        "mode": "live",
        "transcript": text,
        "intent": None,
        "deal": session.get("deal", {}),
        "whisper": None,
        "result": None,
        "timings": {},
    })
    session["deal"] = state.get("deal", session.get("deal", {}))
    if state.get("intent"):
        session["memory"] = state.get("memory", session["memory"])
    else:
        session["memory"].pop("pending_payment", None)  # the lender's reply didn't come
    terms = state.get("terms", {})
    whisper, confidence = state.get("whisper"), state.get("confidence")
    if whisper is None and not state.get("intent"):
        card = caution_for(session["deal"], text, session["lang"])
        if card:
            whisper, confidence = card, "sure"
    period_after = session["deal"].get("rate_period")
    why = period_why(terms, period_before, period_after)
    # The rules can't tell who spoke: every term heard is taken as the deal's. Term names
    # and decisions only, never values or words.
    # Who spoke comes from the voice when speaker labels are on; otherwise the rules can't
    # tell, and every term heard is taken as the deal's.
    obs.event("rules.heard", s=obs.short(session["id"]), who=session.get("speaker") or "unknown",
              held=state.get("held") or [],
              terms=sorted(k for k in terms if k != "source_spans"),
              period=f"{period_before or '-'}->{period_after or '-'}" if why else None, why=why,
              asked=(whisper or {}).get("missing"), intent=state.get("intent"))
    return {
        "type": "result",
        "transcript": text,
        "highlights": highlight_words(terms),
        "deal": public_deal(session["deal"]),
        "heard": whispers.heard_summary(session["deal"], session["lang"]),
        "confidence": confidence,
        "whisper": whisper,
        "timings": state.get("timings", {}),
        "server_ms": round((time.perf_counter() - start) * 1000, 2),
    }


def period_why(heard: dict, before: str | None, after: str | None) -> str | None:
    """Why the deal's rate period is what it is after a phrase, for the logs: said (the
    phrase gave it), answered (a lone "saal ka"), kept (the same rate again), not_said,
    or new_rate_no_period_word (a new rate without a period resets a known one, so Birbal
    asks again). None when the phrase said nothing about the rate."""
    known = lambda p: p not in (None, "unknown")  # noqa: E731
    if "rate_value" not in heard:
        if not known(heard.get("rate_period")):
            return None
        return "answered" if after == heard["rate_period"] else "ignored"
    if known(heard.get("rate_period")):
        return "said"
    if known(after):
        return "kept"
    return "new_rate_no_period_word" if known(before) else "not_said"


def caution_for(deal: dict, text: str, lang: str) -> dict | None:
    """At 15% a month or more, when the lender won't come down ("kam nahi karega"),
    the card that says plainly to avoid the loan if possible. None otherwise."""
    if not memory.is_refusal(text, lang) or missing_terms(deal):
        return None
    result = compute_result(deal)
    annual = result and (result.get("effective_annual_rate") or result.get("annual_rate"))
    if not annual or annual < calculator.CAUTION_ANNUAL_RATE:
        return None
    return whispers.compose_caution(result, deal, lang)


def claim_check(deal: dict, text: str, lang: str) -> dict | None:
    """The other side states a payment per period ("har saal 60,000 dena padega") that
    can't come from the terms heard: the mismatch card with their figure, the interest our
    code works out for that period, and the question to ask. The deal is not changed.
    None when the figure fits, or there is nothing to check it against (decided 13 Dec 2026).

    It fits when it is the interest for the period; with a duration, also when it is an
    equal share of the amount plus all the interest; without one, anything from the
    interest up to the whole amount plus one period's interest (paying it back). A figure
    called interest ("byaaj") must be the interest."""
    terms = parse_terms(text, lang) or {}
    period = terms.get("instalment_period")
    claimed = terms.get("instalment")
    if not claimed or period not in calculator.PERIODS_PER_YEAR:
        return None
    if any(k in terms for k in ("principal", "rate_value", "total_repayable")):
        return None  # a new offer, not a figure about this one
    principal, rate_value, rate_period = deal.get("principal"), deal.get("rate_value"), deal.get("rate_period")
    if not principal or not rate_value or rate_period not in calculator.PERIODS_PER_YEAR:
        return None
    from .agent import is_loan_kind

    if deal.get("kind") and not is_loan_kind(deal["kind"]):
        return None

    def close(a: float, b: float) -> bool:
        return abs(a - b) <= max(1.0, 0.02 * b)

    if deal.get("instalment") and close(claimed, deal["instalment"]):
        return None  # the instalment already agreed
    annual = calculator.annual_rate(rate_value, rate_period)
    interest = principal * annual / 100 / calculator.PERIODS_PER_YEAR[period]
    months = deal.get("duration_months")
    if mentions(text, lang, lx.INTEREST):
        fits = close(claimed, interest)
    elif months:
        payments = months / calculator.MONTHS_PER_PERIOD[period]
        share = (principal + principal * annual / 100 * months / 12) / payments if payments else 0
        fits = close(claimed, interest) or close(claimed, share)
    else:
        fits = interest - max(1.0, 0.02 * interest) <= claimed <= principal + interest + 1
    if fits:
        return None
    tl = whispers.template_lang(lang)
    money = {"claimed": claimed, "expected": calculator.round_rupees(interest), "principal": principal}
    display, spoken = whispers.memory_line("claim_off", lang, money, annual=whispers.fmt_num(annual),
                                           per=whispers.PER_PERIOD[tl][period])
    return {"type": "memory", "event": "mismatch", "lang": tl, "headline": display, "lines": [],
            "say": None, "speak": spoken, "bars": None, "unit": "amount",
            "theirs": whispers.format_inr(claimed), "yours": whispers.format_inr(money["expected"])}


def highlight_words(terms: dict) -> list[str]:
    """Normalised words that produced terms, for underlining in the transcript."""
    words: list[str] = []
    for span in terms.get("source_spans", {}).values():
        words.extend(span.replace("per_hundred", "").split())
    return sorted(set(w for w in words if w))


def interim_highlights(text: str, lang: str) -> list[str]:
    terms = parse_terms(text, lang)
    return highlight_words(terms) if terms else []


def public_deal(deal: dict) -> dict:
    return {k: v for k, v in deal.items() if k not in ("confirmed",)}
