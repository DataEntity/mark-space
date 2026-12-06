import {
  EditorSelection,
  Prec,
  type EditorState,
  type StateCommand,
} from "@codemirror/state";
import { keymap } from "@codemirror/view";

function selectedLineNumbers(state: EditorState): number[] {
  const numbers = new Set<number>();
  for (const range of state.selection.ranges) {
    const start = state.doc.lineAt(range.from).number;
    let endPos = range.to;
    if (range.to > range.from && state.doc.lineAt(range.to).from === range.to) {
      endPos = range.to - 1;
    }
    const end = state.doc.lineAt(endPos).number;
    for (let number = start; number <= end; number += 1) numbers.add(number);
  }
  return [...numbers].sort((left, right) => left - right);
}

function toggleLines(edit: (text: string, everyLineMatches: boolean) => { remove: number; insert: string } | null, matches: (text: string) => boolean): StateCommand {
  return ({ state, dispatch }) => {
    const numbers = selectedLineNumbers(state);
    const texts = numbers.map((number) => state.doc.line(number).text);
    const everyLineMatches = texts.every(matches);
    const changes = numbers.flatMap((number) => {
      const line = state.doc.line(number);
      const next = edit(line.text, everyLineMatches);
      if (!next) return [];
      return [{ from: line.from, to: line.from + next.remove, insert: next.insert }];
    });
    if (changes.length === 0) return true;
    dispatch(state.update({ changes }));
    return true;
  };
}

export const toggleHeading: StateCommand = toggleLines(
  (text, everyLineIsHeading) => {
    if (everyLineIsHeading) return { remove: 2, insert: "" };
    const match = /^(#{1,6}) /.exec(text);
    if (match) return match[0] === "# " ? null : { remove: match[0].length, insert: "# " };
    return { remove: 0, insert: "# " };
  },
  (text) => text.startsWith("# "),
);

export const toggleList: StateCommand = toggleLines(
  (text, everyLineIsList) => {
    if (everyLineIsList) return { remove: 2, insert: "" };
    if (text.startsWith("- ")) return null;
    return { remove: 0, insert: "- " };
  },
  (text) => text.startsWith("- "),
);

function wrapped(state: EditorState, from: number, to: number, marker: string): boolean {
  if (state.sliceDoc(from - marker.length, from) !== marker) return false;
  if (state.sliceDoc(to, to + marker.length) !== marker) return false;
  if (marker !== "*") return true;
  return state.sliceDoc(from - marker.length - 1, from - marker.length) !== "*" && state.sliceDoc(to + marker.length, to + marker.length + 1) !== "*";
}

function toggleWrap(marker: string): StateCommand {
  return ({ state, dispatch }) => {
    const edits: { from: number; to: number; insert: string; selectFrom: number; selectTo: number }[] = [];
    let delta = 0;

    for (const range of state.selection.ranges) {
      const selected = state.sliceDoc(range.from, range.to);
      const around = wrapped(state, range.from, range.to, marker);
      const inside =
        selected.length >= marker.length * 2 && selected.startsWith(marker) && selected.endsWith(marker) && (marker !== "*" || !selected.startsWith("**"));

      if (around) {
        edits.push({
          from: range.from - marker.length,
          to: range.to + marker.length,
          insert: selected,
          selectFrom: range.from - marker.length + delta,
          selectTo: range.to - marker.length + delta,
        });
        delta -= marker.length * 2;
      } else if (inside) {
        const inner = selected.slice(marker.length, selected.length - marker.length);
        edits.push({
          from: range.from,
          to: range.to,
          insert: inner,
          selectFrom: range.from + delta,
          selectTo: range.from + inner.length + delta,
        });
        delta -= marker.length * 2;
      } else {
        edits.push({
          from: range.from,
          to: range.to,
          insert: marker + selected + marker,
          selectFrom: range.from + marker.length + delta,
          selectTo: range.to + marker.length + delta,
        });
        delta += marker.length * 2;
      }
    }

    dispatch(
      state.update({
        changes: edits.map((edit) => ({ from: edit.from, to: edit.to, insert: edit.insert })),
        selection: EditorSelection.create(edits.map((edit) => EditorSelection.range(edit.selectFrom, edit.selectTo))),
      }),
    );
    return true;
  };
}

export const toggleBold = toggleWrap("**");
export const toggleItalic = toggleWrap("*");
export const toggleInlineCode = toggleWrap("`");

export const insertLink: StateCommand = ({ state, dispatch }) => {
  const edits: { from: number; to: number; insert: string; selectFrom: number; selectTo: number }[] = [];
  let delta = 0;

  for (const range of state.selection.ranges) {
    const selected = state.sliceDoc(range.from, range.to);
    const label = selected.length > 0 ? selected : "連結";
    const url = "https://";
    const insert = `[${label}](${url})`;
    const selectFrom = range.from + delta + label.length + 3;
    edits.push({
      from: range.from,
      to: range.to,
      insert,
      selectFrom,
      selectTo: selectFrom + url.length,
    });
    delta += insert.length - (range.to - range.from);
  }

  dispatch(
    state.update({
      changes: edits.map((edit) => ({ from: edit.from, to: edit.to, insert: edit.insert })),
      selection: EditorSelection.create(edits.map((edit) => EditorSelection.range(edit.selectFrom, edit.selectTo))),
    }),
  );
  return true;
};

export const formatKeymap = Prec.high(
  keymap.of([
    { key: "Mod-b", run: toggleBold },
    { key: "Mod-i", run: toggleItalic },
    { key: "Mod-Alt-1", run: toggleHeading },
    { key: "Mod-k", run: insertLink },
    { key: "Mod-e", run: toggleInlineCode },
    { key: "Mod-Shift-l", run: toggleList },
  ]),
);
