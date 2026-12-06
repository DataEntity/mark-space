import { EditorState, type StateCommand } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { insertLink, toggleBold, toggleHeading, toggleInlineCode, toggleItalic, toggleList } from "@/editor/commands";

function apply(doc: string, from: number, to: number, command: StateCommand) {
  let state = EditorState.create({
    doc,
    selection: { anchor: from, head: to },
  });
  command({
    state,
    dispatch(transaction) {
      state = transaction.state;
    },
  });
  return {
    doc: state.doc.toString(),
    from: state.selection.main.from,
    to: state.selection.main.to,
  };
}

describe("格式指令", () => {
  it("用星號包住選區，再按一次去掉", () => {
    const wrapped = apply("你好", 0, 2, toggleBold);
    expect(wrapped).toEqual({ doc: "**你好**", from: 2, to: 4 });

    const unwrapped = apply(wrapped.doc, wrapped.from, wrapped.to, toggleBold);
    expect(unwrapped.doc).toBe("你好");
  });

  it("沒有選取文字時把游標放在粗體記號中間", () => {
    expect(apply("你好", 2, 2, toggleBold)).toEqual({ doc: "你好****", from: 4, to: 4 });
  });

  it("斜體使用單星號，不拆開粗體", () => {
    const wrapped = apply("詞", 0, 1, toggleItalic);
    expect(wrapped.doc).toBe("*詞*");

    const bold = apply("**詞**", 2, 3, toggleItalic);
    expect(bold.doc).toBe("***詞***");
  });

  it("行內程式碼用反引號包住", () => {
    expect(apply("name", 0, 4, toggleInlineCode).doc).toBe("`name`");
  });

  it("標題把碰到的行改成一級標題，再按一次去掉", () => {
    expect(apply("## 小標\n本文", 0, 5, toggleHeading).doc).toBe("# 小標\n本文");
    expect(apply("# 小標", 2, 4, toggleHeading).doc).toBe("小標");
    expect(apply("本文", 0, 2, toggleHeading).doc).toBe("# 本文");
  });

  it("清單為每一行加上減號，都已是清單時去掉", () => {
    expect(apply("甲\n乙", 0, 3, toggleList).doc).toBe("- 甲\n- 乙");
    expect(apply("- 甲\n- 乙", 0, 7, toggleList).doc).toBe("甲\n乙");
  });

  it("連結用選區當文字並選中網址", () => {
    expect(apply("文件", 0, 2, insertLink)).toEqual({
      doc: "[文件](https://)",
      from: 5,
      to: 13,
    });
  });

  it("沒有選取文字時連結文字是連結", () => {
    expect(apply("", 0, 0, insertLink)).toEqual({
      doc: "[連結](https://)",
      from: 5,
      to: 13,
    });
  });
});
