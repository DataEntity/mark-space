import { isDocument, type Document } from "@/document/document";
import type { DocumentRepository } from "@/storage/repository";

export const DOCUMENT_STORAGE_KEY = "markspace:document:v1";

export class LocalStorageRepository implements DocumentRepository {
  constructor(
    private readonly storage: Pick<Storage, "getItem" | "setItem">,
    private readonly key = DOCUMENT_STORAGE_KEY,
  ) {}

  async load(): Promise<Document | null> {
    const raw = this.storage.getItem(this.key);
    if (raw === null) return null;

    try {
      const parsed: unknown = JSON.parse(raw);
      if (!isDocument(parsed)) return null;
      return {
        id: parsed.id,
        title: parsed.title,
        body: parsed.body,
        updatedAt: parsed.updatedAt,
      };
    } catch {
      return null;
    }
  }

  async save(document: Document): Promise<void> {
    this.storage.setItem(this.key, JSON.stringify(document));
  }
}
