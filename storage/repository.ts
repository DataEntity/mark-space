import type { Document } from "@/document/document";

export type DocumentRepository = {
  load(): Promise<Document | null>;
  save(document: Document): Promise<void>;
};
