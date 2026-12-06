import { titleFromBody, type Document } from "@/document/document";

type Listener = () => void;

export class DocumentStore {
  private current: Document;
  private readonly listeners = new Set<Listener>();

  constructor(document: Document) {
    this.current = document;
  }

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): Document => {
    return this.current;
  };

  replace(document: Document): void {
    this.current = document;
    this.emit();
  }

  setBody(body: string): void {
    if (body === this.current.body) return;
    this.current = {
      id: this.current.id === "" ? crypto.randomUUID() : this.current.id,
      title: titleFromBody(body),
      body,
      updatedAt: this.current.updatedAt,
    };
    this.emit();
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}
