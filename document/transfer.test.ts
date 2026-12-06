import { describe, expect, it } from "vitest";
import type { Document } from "@/document/document";
import { downloadFilename, hasUnsavedChanges, isMarkdownFile, prepareForSave } from "@/document/transfer";

const document: Document = {
  id: "doc-1",
  title: "舊標題",
  body: "# 新標題\n\n內文",
  updatedAt: "2026-12-06T00:00:00.000Z",
};

describe("prepareForSave", () => {
  it("準備寫入時更新標題與時間，id 與正文不變", () => {
    expect(prepareForSave(document, "2026-12-06T01:00:00.000Z")).toEqual({
      id: "doc-1",
      title: "新標題",
      body: "# 新標題\n\n內文",
      updatedAt: "2026-12-06T01:00:00.000Z",
    });
  });
});

describe("hasUnsavedChanges", () => {
  it("與上次成功保存的正文不同才算未保存", () => {
    expect(hasUnsavedChanges("內文", "內文")).toBe(false);
    expect(hasUnsavedChanges("改過", "內文")).toBe(true);
    expect(hasUnsavedChanges("", null)).toBe(false);
    expect(hasUnsavedChanges("草稿", null)).toBe(true);
  });
});

describe("downloadFilename", () => {
  it("用標題當檔名並去掉不適合的字元", () => {
    expect(downloadFilename("筆記")).toBe("筆記.md");
    expect(downloadFilename("筆記/一:二")).toBe("筆記一二.md");
    expect(downloadFilename("  ...  ")).toBe("未命名.md");
    expect(downloadFilename("")).toBe("未命名.md");
  });
});

describe("isMarkdownFile", () => {
  it("接受 md、markdown 與 text/markdown", () => {
    expect(isMarkdownFile("筆記.md", "")).toBe(true);
    expect(isMarkdownFile("筆記.markdown", "")).toBe(true);
    expect(isMarkdownFile("筆記.txt", "text/markdown")).toBe(true);
    expect(isMarkdownFile("筆記.txt", "text/plain")).toBe(false);
  });
});
