import test from "node:test";
import assert from "node:assert/strict";

import {
  bufferOutput,
  flushSink,
  markHardStop,
  resetSink,
  setNoticeTrailer,
} from "../dist/src/output-sink.js";

function fakeStream() {
  const chunks = [];
  return {
    write(chunk) {
      chunks.push(String(chunk));
    },
    text() {
      return chunks.join("");
    },
  };
}

test("flushSink writes the ordered buffer and trailing notice exactly once", () => {
  resetSink();
  bufferOutput("a\n");
  bufferOutput("b\n");
  setNoticeTrailer("update available");
  const out = fakeStream();
  flushSink(out, false);
  flushSink(out, false);
  assert.equal(out.text(), "a\nb\nupdate available\n");
});

test("a swallowed hard stop keeps the first message and trailing notice", () => {
  resetSink();
  bufferOutput("visiting\n");
  markHardStop("HARD STOP MESSAGE");
  markHardStop("a later re-report that must be ignored");
  setNoticeTrailer("update available\n");
  const out = fakeStream();
  flushSink(out, false);
  assert.equal(out.text(), "HARD STOP MESSAGE\nupdate available\n");
});

test("a message that already ends in a newline is not double-terminated", () => {
  resetSink();
  markHardStop("already terminated\n");
  const out = fakeStream();
  flushSink(out, false);
  assert.equal(out.text(), "already terminated\n");
});
