import { describe, expect, it } from "vitest";
import { createDocument, titleFromBody, UNTITLED_TITLE } from "@/document/document";

describe("titleFromBody", () => {
  it("取第一個行首一級標題", () => {
    expect(titleFromBody("前言\n# 第一篇\n## 小節\n# 第二篇")).toBe("第一篇");
  });

  it("去掉標題前後空白", () => {
    expect(titleFromBody("#   有空白  ")).toBe("有空白");
  });

  it("略過空標題，繼續找下一個", () => {
    expect(titleFromBody("#   \n# 下一行")).toBe("下一行");
  });

  it("不把沒有空格或更深的標題當成一級標題", () => {
    expect(titleFromBody("#沒有空格\n## 二級\n # 有縮排")).toBe(UNTITLED_TITLE);
  });

  it("沒有一級標題時為未命名", () => {
    expect(titleFromBody("")).toBe(UNTITLED_TITLE);
    expect(titleFromBody("只有內文")).toBe(UNTITLED_TITLE);
  });
});

describe("createDocument", () => {
  it("建立時產生 id、標題與寫入時間", () => {
    const document = createDocument("# 筆記\n\n內文", () => "2026-12-06T00:00:00.000Z", () => "doc-1");

    expect(document).toEqual({
      id: "doc-1",
      title: "筆記",
      body: "# 筆記\n\n內文",
      updatedAt: "2026-12-06T00:00:00.000Z",
    });
  });
});
