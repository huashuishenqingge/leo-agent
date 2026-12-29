/**
 * Pure text-editing helpers for the TUI inputs, tested without Ink.
 *
 * JavaScript strings are UTF-16, so `slice(0, -1)` removes one code unit,
 * not one character: backspacing an emoji (a surrogate pair) would leave
 * half of it behind as a lone surrogate. Removing the last code point
 * keeps backspace behaving the way the person typing expects.
 */

/** The text with its last Unicode code point removed ("" stays ""). */
export function removeLastCodePoint(text: string): string {
  const points = Array.from(text);
  points.pop();
  return points.join("");
}

interface Composer {
  text: string;
  /** UTF-16 offset, always at a code point boundary. */
  cursor: number;
}

type Edit =
  | "left"
  | "right"
  | "backspace"
  | "delete"
  | "deleteWord"
  | { insert: string }
  | { replace: string };

export function editComposer({ text, cursor }: Composer, edit: Edit): Composer {
  if (typeof edit === "object" && "replace" in edit) {
    return { text: edit.replace, cursor: edit.replace.length };
  }

  const before = text.slice(0, cursor);
  const after = text.slice(cursor);
  if (typeof edit === "object") {
    return { text: before + edit.insert + after, cursor: cursor + edit.insert.length };
  }

  if (edit === "right" || edit === "delete") {
    const next = after.replace(/^./su, "");
    return edit === "right"
      ? { text, cursor: text.length - next.length }
      : { text: before + next, cursor };
  }

  const prefix = edit === "deleteWord"
    ? before.replace(/\s*\S+\s*$/, "")
    : removeLastCodePoint(before);
  return { text: edit === "left" ? text : prefix + after, cursor: prefix.length };
}
