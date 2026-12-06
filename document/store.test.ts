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
});
