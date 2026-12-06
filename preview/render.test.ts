import { describe, expect, it } from "vitest";
import { renderPreview } from "@/preview/render";

describe("renderPreview", () => {
  it("產出 GFM 構造", () => {
    const html = renderPreview(
      [
        "# 標題",
        "",
        "- 項目",
        "- [ ] 待辦",
        "- [x] 完成",
        "",
        "```js",
        "const n = 1",
        "```",
        "",
        "| 欄 |",
        "| --- |",
        "| 值 |",
        "",
        "[連結](https://example.com)",
        "",
        "[信](mailto:a@b.c)",
        "",
        "![圖](https://example.com/a.png)",
      ].join("\n"),
    );

    expect(html).toContain("<h1>標題</h1>");
    expect(html).toContain("<ul");
    expect(html).toContain("<li>項目</li>");
    expect(html).toContain('type="checkbox"');
    expect(html).toContain("disabled");
    expect(html).toContain("待辦");
    expect(html).toContain("checked");
    expect(html).toContain("<pre>");
    expect(html).toContain("<code");
    expect(html).toContain("const n = 1");
    expect(html).toContain("<table>");
    expect(html).toContain("<td>值</td>");
    expect(html).toContain('<a href="https://example.com">連結</a>');
    expect(html).toContain('<a href="mailto:a@b.c">信</a>');
    expect(html).toContain('<img src="https://example.com/a.png" alt="圖">');
  });

  it("不把原始 HTML 當成 HTML", () => {
    const html = renderPreview('<script>alert(1)</script>\n\n<div onclick="alert(1)">文字</div>\n\n段落');

    expect(html).not.toContain("<script");
    expect(html).not.toContain("<div");
    expect(html).not.toContain("onclick");
    expect(html).toContain("段落");
  });

  it("擋下 javascript: 連結", () => {
    const html = renderPreview("[點](javascript:alert(1))");

    expect(html).not.toContain("javascript:");
    expect(html).toContain("點");
  });

  it("擋下非 http(s) 圖片", () => {
    const html = renderPreview(
      [
        "![資料](data:text/html,hi)",
        "![程式](javascript:alert(1))",
        "![檔案](file:///tmp/a.png)",
        "![相對](./a.png)",
        "![協定相對](//evil.example/a.png)",
      ].join("\n\n"),
    );

    expect(html).not.toContain("data:");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("file:");
    expect(html).not.toContain("./a.png");
    expect(html).not.toContain("//evil.example");
    expect(html).not.toContain("src=");
  });

  it("空正文沒有標籤", () => {
    expect(renderPreview("").trim()).toBe("");
  });
});