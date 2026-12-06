import { describe, expect, it } from "vitest";
import { titleFromBody, UNTITLED_TITLE } from "@/document/document";
import { DEFAULT_BODY } from "@/document/default-body";
import { renderPreview } from "@/preview/render";

describe("DEFAULT_BODY", () => {
  it("沒有一級標題時標題為未命名", () => {
    expect(titleFromBody(DEFAULT_BODY)).toBe(UNTITLED_TITLE);
    expect(DEFAULT_BODY).toContain("一個在線GFM編輯器");
  });

  it("預覽保留這段說明", () => {
    expect(renderPreview(DEFAULT_BODY)).toContain("一個在線GFM編輯器");
  });
});
