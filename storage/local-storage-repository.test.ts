import { describe, expect, it } from "vitest";
import type { Document } from "@/document/document";
import {
  DOCUMENT_STORAGE_KEY,
  LocalStorageRepository,
} from "@/storage/local-storage-repository";

const document: Document = {
  id: "doc-1",
  title: "筆記",
  body: "# 筆記\n\n內文",
  updatedAt: "2026-12-06T00:00:00.000Z",
};

function memoryStorage(): Pick<Storage, "getItem" | "setItem"> & {
  get(key: string): string | undefined;
} {
  const data = new Map<string, string>();
  return {
    getItem(key) {
      return data.get(key) ?? null;
    },
    setItem(key, value) {
      data.set(key, value);
    },
    get(key) {
      return data.get(key);
    },
  };
}

describe("LocalStorageRepository", () => {
  it("保存後能讀回同一份文件", async () => {
    const storage = memoryStorage();
    const repository = new LocalStorageRepository(storage);

    await repository.save(document);

    await expect(repository.load()).resolves.toEqual(document);
    expect(storage.get(DOCUMENT_STORAGE_KEY)).toBe(JSON.stringify(document));
  });

  it("沒有儲存時回傳 null", async () => {
    const repository = new LocalStorageRepository(memoryStorage());

    await expect(repository.load()).resolves.toBeNull();
  });

  it("壞掉的 JSON 視為沒有文件", async () => {
    const storage = memoryStorage();
    storage.setItem(DOCUMENT_STORAGE_KEY, "{");
    const repository = new LocalStorageRepository(storage);

    await expect(repository.load()).resolves.toBeNull();
  });

  it("欄位不符合 Document 時視為沒有文件", async () => {
    const storage = memoryStorage();
    storage.setItem(DOCUMENT_STORAGE_KEY, JSON.stringify({ id: "", title: "筆記" }));
    const repository = new LocalStorageRepository(storage);

    await expect(repository.load()).resolves.toBeNull();
  });

  it("寫入失敗時拒絕", async () => {
    const repository = new LocalStorageRepository({
      getItem: () => null,
      setItem() {
        throw new Error("quota");
      },
    });

    await expect(repository.save(document)).rejects.toThrow("quota");
  });
});
