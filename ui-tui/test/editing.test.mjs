import test from "node:test";
import assert from "node:assert/strict";

import { editComposer, removeLastCodePoint } from "../dist/editing.mjs";

test("backspacing an emoji removes the whole character", () => {
  assert.equal(removeLastCodePoint("hi 👋"), "hi ");
  assert.equal(removeLastCodePoint("👋"), "");
  assert.equal(removeLastCodePoint("a𝄞b"), "a𝄞");
});

test("plain ASCII and empty strings behave as before", () => {
  assert.equal(removeLastCodePoint("hello"), "hell");
  assert.equal(removeLastCodePoint("x"), "");
  assert.equal(removeLastCodePoint(""), "");
});

test("accented and Arabic text loses one code point", () => {
  assert.equal(removeLastCodePoint("café"), "caf");
  assert.equal(removeLastCodePoint("مرحبا"), "مرحب");
});

test("typing at the cursor inserts without overwriting the suffix", () => {
  const start = { text: "helo", cursor: 4 };
  const left = editComposer(start, "left");
  assert.deepEqual(left, { text: "helo", cursor: 3 });
  const fixed = editComposer(left, { insert: "l" });
  assert.deepEqual(fixed, { text: "hello", cursor: 4 });
  assert.deepEqual(editComposer(fixed, "right"), { text: "hello", cursor: 5 });
  assert.deepEqual(editComposer(left, { insert: "\n" }), { text: "hel\no", cursor: 4 });
});

test("movement and deletion stop at their respective ends", () => {
  const start = { text: "ab", cursor: 0 };
  const end = { text: "ab", cursor: 2 };
  assert.deepEqual(editComposer(start, "left"), start);
  assert.deepEqual(editComposer(start, "backspace"), start);
  assert.deepEqual(editComposer(end, "right"), end);
  assert.deepEqual(editComposer(end, "delete"), end);
  assert.deepEqual(editComposer(start, "delete"), { text: "b", cursor: 0 });
  assert.deepEqual(editComposer(end, "backspace"), { text: "a", cursor: 1 });
  assert.deepEqual(editComposer(start, { insert: "hi" }), { text: "hiab", cursor: 2 });
  assert.deepEqual(editComposer(end, { insert: "!" }), { text: "ab!", cursor: 3 });
});

test("movement, backspace and forward delete preserve Unicode code points", () => {
  const before = { text: "a👋b", cursor: 1 };
  const after = { text: "a👋b", cursor: 3 };
  assert.deepEqual(editComposer(before, "right"), after);
  assert.deepEqual(editComposer(after, "left"), before);
  assert.deepEqual(editComposer(before, "delete"), { text: "ab", cursor: 1 });
  assert.deepEqual(editComposer(after, "backspace"), { text: "ab", cursor: 1 });
});

test("word deletion keeps the suffix and replacements reset the cursor", () => {
  const mid = { text: "one two!", cursor: 7 };
  assert.deepEqual(editComposer(mid, "deleteWord"), { text: "one!", cursor: 3 });
  assert.deepEqual(editComposer(mid, { replace: "/help " }), { text: "/help ", cursor: 6 });
  assert.deepEqual(editComposer(mid, { replace: "" }), { text: "", cursor: 0 });
});
