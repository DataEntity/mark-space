import type { Document } from "@/document/document";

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
    for (const listener of this.listeners) listener();
  }
}
