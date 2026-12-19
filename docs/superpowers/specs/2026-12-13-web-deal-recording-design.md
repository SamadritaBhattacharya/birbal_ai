# Deal recording in the web app: design

Approved by the user on 13 Dec 2026. Branch `web-recording` (from `speaker-labels`). Ports the
Android feature (`2026-12-11-deal-recording-design.md`) to the browser; the server side already exists.

## Why

The person wants to keep the conversation as proof of what the lender said and send it on WhatsApp
or keep it on the device, from the web app as well as the Android app. Birbal must not become the
keeper of the audio.

## Approaches

1. **The browser's MediaRecorder on Scribe's mic stream (chosen).** The stream `mic.js` already
   opens for Scribe also feeds a `MediaRecorder`; the compressed audio (WebM/Opus in Chrome, MP4 in
   Safari) stays in the tab's memory. No new dependency, no encoder of our own.
2. Our own encoder from the PCM chunks: no browser API gives AAC/Opus from PCM without a library.
3. A second mic stream for every engine (browser speech too): on Android Chrome a second mic stream
   often breaks the browser's own recognizer. Recording stays Scribe-only, like Android.

## Design

- "Record this deal" switch on the live screen, off by default, usable only when ElevenLabs Scribe
  is the engine ("Recording needs ElevenLabs Scribe" otherwise). Recording runs from Start to Stop,
  one recording per deal, at most 60 minutes; it also ends at New deal or when Scribe fails.
- On start Birbal says "This conversation is being recorded." in the reply language (browser voice);
  muted, the screen asks the person to say it. A red "Recording" mark with a timer shows meanwhile.
- When it ends: SHA-256 of the exact file bytes (`crypto.subtle`), and a card with length, short
  fingerprint and three buttons: Save (downloads `birbal-deal-<date>-<time>.webm|m4a`), Share (the
  Web Share sheet with the file; where a browser can't share files it downloads and says to attach
  it in WhatsApp as a document), Delete. Only Save counts as kept, as on Android.
- The fingerprint goes over `/ws` as `{"type": "recording", "id", "sha256", "seconds"}` and is
  resent after `ready` until answered (`saved`, `waiting`, `refused`); New deal sends what is
  pending before the reset, then forgets it.
- New deal with an unkept recording asks first; closing the tab warns while one is unkept or running.
- My deals: "Check a recording" on a deal with a fingerprint hashes a picked file in the browser and
  says whether it matches. The file never leaves the device.
- Never written to the server, logs or disk by Birbal; never called legal proof.

## Left to the builder

Placement and look of the switch and card in the poster style.
