"use client";

import { startTransition, useEffect, useState, useSyncExternalStore } from "react";
import { createDocument, EMPTY_DOCUMENT } from "@/document/document";
import { DocumentStore } from "@/document/store";
import { LocalStorageRepository } from "@/storage/local-storage-repository";

export function Editor() {
  const [store] = useState(() => new DocumentStore(EMPTY_DOCUMENT));
  
  const document = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    () => EMPTY_DOCUMENT,
  );

  useEffect(() => {
    const repository = new LocalStorageRepository(window.localStorage);
    let active = true;

    repository
      .load()
      .then((loaded) => {
        if (!active) return;
        startTransition(() => {
          store.replace(loaded ?? createDocument(""));
        });
      })
      .catch(() => {
        if (!active) return;
        startTransition(() => {
          store.replace(createDocument(""));
        });
      });

    return () => {
      active = false;
    };
  }, [store]);

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <h1 className="text-xl font-semibold">{document.title}</h1>
      <pre className="font-mono text-sm whitespace-pre-wrap">{document.body}</pre>
    </main>
  );
}
