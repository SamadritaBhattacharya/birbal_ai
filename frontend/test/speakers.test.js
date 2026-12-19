// Run: npm test (in frontend/)
import { test } from "node:test";
import assert from "node:assert/strict";
import { SpeakerTracker, mainSpeaker } from "../src/lib/speakers.js";

const said = (...ids) => ids.map((id, i) => ({ text: `w${i}`, type: "word", speaker_id: id }));

test("the speaker of a phrase is the one who said most of its words", () => {
  assert.equal(mainSpeaker(said("speaker_1", "speaker_0", "speaker_1")), "speaker_1");
  assert.equal(mainSpeaker([{ text: " ", type: "spacing", speaker_id: "speaker_0" }, ...said("speaker_2")]),
    "speaker_2");
  assert.equal(mainSpeaker(said(null, null)), null);
  assert.equal(mainSpeaker(undefined), null);
});

test("the first labelled phrase after Start is the person who pressed it", () => {
  const s = new SpeakerTracker();
  assert.equal(s.roleOf(said("speaker_0"), { claim: true }), "user");
  assert.equal(s.roleOf(said("speaker_1"), { claim: true }), "other");
  assert.equal(s.roleOf(said("speaker_0"), { claim: true }), "user");
});

test("a phrase without a label is unknown and claims nothing", () => {
  const s = new SpeakerTracker();
  assert.equal(s.roleOf(said(null), { claim: true }), null);
  assert.equal(s.roleOf(said("speaker_3"), { claim: true }), "user");
});

test("on a new connection the replayed voice says which label is the person", () => {
  const s = new SpeakerTracker();
  s.roleOf(said("speaker_0"), { claim: true });
  s.newConnection();
  // Before the replay is labelled, nobody is known, and nothing may claim the person's voice.
  assert.equal(s.roleOf(said("speaker_0"), { claim: false }), null);
  s.anchored(said("speaker_1"));
  assert.equal(s.roleOf(said("speaker_1"), { claim: false }), "user");
  assert.equal(s.roleOf(said("speaker_0"), { claim: false }), "other");
});

test("merged labels follow the person", () => {
  const s = new SpeakerTracker();
  s.roleOf(said("speaker_2"), { claim: true });
  s.merge("speaker_2", "speaker_0");
  assert.equal(s.roleOf(said("speaker_0"), { claim: true }), "user");
  s.merge("speaker_1", "speaker_0");
  assert.equal(s.roleOf(said("speaker_1"), { claim: true }), "user");
});
