import { describe, expect, it } from "vitest";
import { EMPTY_DOCUMENT, type Document } from "@/document/document";
import { DocumentStore } from "@/document/store";

const nextDocument: Document = {
  id: "doc-1",
  title: "筆記",
  body: "內文",
  updatedAt: "2026-12-06T00:00:00.000Z",
};

describe("DocumentStore", () => {
  it("replace 換成新文件並通知訂閱者", () => {
    const store = new DocumentStore(EMPTY_DOCUMENT);
    const seen: Document[] = [];
    const unsubscribe = store.subscribe(() => {
      seen.push(store.getSnapshot());
    });

    store.replace(nextDocument);

    expect(store.getSnapshot()).toEqual(nextDocument);
    expect(seen).toEqual([nextDocument]);

    unsubscribe();
    store.replace(EMPTY_DOCUMENT);
    expect(seen).toEqual([nextDocument]);
  });

  it("setBody 更新正文與標題，並保留 id 與寫入時間", () => {
    const store = new DocumentStore(nextDocument);
    const seen: string[] = [];
    store.subscribe(() => seen.push(store.getSnapshot().body));

    store.setBody("# 新標題\n\n改過");
    store.setBody("# 新標題\n\n改過");

    expect(store.getSnapshot()).toEqual({
      id: "doc-1",
      title: "新標題",
      body: "# 新標題\n\n改過",
      updatedAt: "2026-12-06T00:00:00.000Z",
    });
    expect(seen).toEqual(["# 新標題\n\n改過"]);
  });

  it("占位文件在第一次輸入時補上 id", () => {
    const store = new DocumentStore(EMPTY_DOCUMENT);

    store.setBody("內文");

    const snapshot = store.getSnapshot();
    expect(snapshot.id).not.toBe("");
    expect(snapshot.title).toBe("未命名");
    expect(snapshot.body).toBe("內文");
    expect(snapshot.updatedAt).toBe("");
  });
});
