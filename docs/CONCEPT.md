# The idea: the fear of being heard

> A CCTV camera prevents crime mostly by being seen, not by being watched. Birbal does the same for spoken deals: when the other side knows the deal is being heard and checked, a vague number gets harder to say.

This page explains the idea behind Birbal in plain terms, how the earbuds fit in, what it is meant to change, and where it stops. For how to run the app, see the [README](../README.md); for the product rules the code enforces, see [CLAUDE.md](../CLAUDE.md).

## 1. The problem is that nobody is listening

A loan in India is often agreed in one sentence: "bees hazaar, teen rupaye sainkda." No paper, no witness, no yearly figure. "Teen rupaye sainkda" sounds small; it is **36% a year**. The borrower decides in seconds, with nobody beside them who can do the maths.

Moneylending on a spoken promise works because the terms stay **unrecorded and unchecked**. Nothing is wrong with saying them; the weak point is that nobody can later say what was said, and nobody checks the number while it is still being said.

## 2. Why a camera works, and what we borrow from it

Closed-circuit cameras reduce crime less through the footage than through the **expectation of being seen and caught**. Nobody needs to watch every second. A camera, or just its sign, changes what people are willing to do, because the cost of getting caught is now real.

Birbal applies that to a different act: **saying a number out loud in a deal.**

| CCTV | Birbal |
|---|---|
| The fear of being **watched and caught** | The fear of being **heard and checked** |
| The sign says "you are on camera" | Birbal says aloud that it is listening or recording (`notice`, `recNotice`) |
| It works because people know the camera is there | It works because the lender knows the borrower has a listener |
| Deters the act | Deters the vague, hidden or changing term |
| Footage is evidence afterwards | The spoken receipt and its fingerprint are a record afterwards |

What a lender can expect once they know Birbal is in the conversation:

- **A number said loosely is turned into the real yearly cost** and shown to the borrower immediately (36% a year, ₹7,200 over 12 months).
- **A wrong figure is caught while it is being said.** "Har saal 60,000 dena padega" gets the question "Poochho: ₹60,000 kaise?" (`graph.claim_check`).
- **A term can't quietly change.** The deal is read back and confirmed (the spoken receipt), and a later claim is compared with what was agreed (`check_claim`).
- **The borrower can ask for a better term with a fair number behind it** ("Bolo: 2 rupaye sainkda").

The deterrent is the possibility, not the surveillance. That is why the **announcement matters**: a hidden camera catches crime, but only a visible one prevents it.

## 3. Why earbuds

The whisper has to reach the borrower **without the lender hearing it**, and without a phone held up in the middle of a conversation. Earbuds do that, and most people already own a pair.

- **Private.** The cost and the line to say back are heard only by the borrower. Nothing on a screen for the other person to read.
- **Hands-free.** A double-tap on the earbud starts listening, and a triple-tap is the borrower's final yes to the receipt (the earbud media buttons: `frontend/src/lib/earbud.js`; see [EARBUD_CONTROL.md](EARBUD_CONTROL.md)). The mic opens only when the person taps.
- **Natural.** Someone with an earbud in a market or a field looks like someone listening to music or taking a call.
- **A quiet signal to the other side.** The borrower can say "Birbal sun raha hai" (Birbal is listening). Birbal itself says aloud when it starts a receipt ("Main yeh deal record kar raha hoon") or a recording.

The two halves work together: the **whisper is private** (the borrower is armed), the **announcement is public** (the lender knows).

## 4. What this is not

We keep the claim honest. The idea is a design hypothesis, and **we have not measured whether it changes lender behaviour**; that would take a field study (README, *What is real and what is simulated*).

- **It is not surveillance of people.** Nobody at Birbal listens. The server never receives or stores audio. Speech goes to a speech service only to be turned into text. A camera is operated by a third party who watches; Birbal is the borrower's own tool, used inside a conversation they are already part of.
- **It does not record without saying so.** Recording a deal is off unless the borrower switches it on for that deal, and Birbal announces it first. The file stays on the phone or in the browser tab until the borrower saves, shares or deletes it. The server keeps only a fingerprint.
- **It is not legal proof.** The receipt is a record of what both people agreed, never a legal contract; the recording's fingerprint shows a file is unchanged, nothing more.
- **It is not advice.** Birbal gives the real cost, comparisons and questions. It never says "take it" or "refuse it", with the two exceptions in CLAUDE.md (15% a month or more with a lender who won't come down; and a direct question from the person).
- **It is not against the lender.** A lender who states fair terms clearly meets no pushback: Birbal tells the borrower the rate is below the bank's 7% and helps make the receipt, like any other deal.

## 5. Where it goes next (Round 3)

- **A verified signature** for the lender, so a receipt is signed on both sides (the QR signing is built; stronger identity is not).
- **A repayment record** the borrower owns, which a self-help group or a bank can look at only if the borrower chooses to share it.
- **Field testing with a self-help group or a vendor union**, to measure the one thing this page can only argue: whether knowing that a deal is heard changes what is said.

## 6. One line for the deck

*"A CCTV camera works because people fear being watched. Birbal works because a lender fears being heard: the real cost is said aloud before the borrower says haan."*
