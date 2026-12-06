"use client";

import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import type { StateCommand } from "@codemirror/state";
import { oneDark } from "@codemirror/theme-one-dark";
import { EditorView, basicSetup } from "codemirror";
import { startTransition, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createDocument, EMPTY_DOCUMENT } from "@/document/document";
import { DocumentStore } from "@/document/store";
import { formatKeymap } from "@/editor/commands";
import { Toolbar, type Layout } from "@/editor/toolbar";
import { renderPreview } from "@/preview/render";
import { LocalStorageRepository } from "@/storage/local-storage-repository";

export function Editor() {
  const [store] = useState(() => new DocumentStore(EMPTY_DOCUMENT));
  const [layout, setLayout] = useState<Layout>("split");
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, () => EMPTY_DOCUMENT);

  useEffect(() => {
    const repository = new LocalStorageRepository(window.localStorage);
    let active = true;

    repository
      .load()
      .then((loaded) => {
        if (!active || store.getSnapshot().body !== "") return;
        startTransition(() => {
          store.replace(loaded ?? createDocument(""));
        });
      })
      .catch(() => {
        if (!active || store.getSnapshot().body !== "") return;
        startTransition(() => {
          store.replace(createDocument(""));
        });
      });

    return () => {
      active = false;
    };
  }, [store]);

  useEffect(() => {
    const parent = hostRef.current;
    if (!parent) return;

    const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const view = new EditorView({
      parent,
      doc: store.getSnapshot().body,
      extensions: [
        basicSetup,
        markdown({ base: markdownLanguage }),
        EditorView.lineWrapping,
        formatKeymap,
        EditorView.contentAttributes.of({ "aria-label": "正文" }),
        ...(dark ? [oneDark] : []),
        EditorView.theme({
          "&": { height: "100%" },
          ".cm-scroller": {
            fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
          },
        }),
        EditorView.updateListener.of((update) => {
          if (!update.docChanged) return;
          store.setBody(update.state.doc.toString());
        }),
      ],
    });

    viewRef.current = view;

    const unsubscribe = store.subscribe(() => {
      const next = store.getSnapshot().body;
      if (next === view.state.doc.toString()) return;
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: next },
      });
    });

    return () => {
      unsubscribe();
      view.destroy();
      viewRef.current = null;
    };
  }, [store]);

  useEffect(() => {
    viewRef.current?.requestMeasure();
  }, [layout]);

  function runCommand(command: StateCommand) {
    const view = viewRef.current;
    if (!view) return;
    command({
      state: view.state,
      dispatch: (transaction) => view.dispatch(transaction),
    });
    view.focus();
  }

  const html = renderPreview(snapshot.body);
  const showEditor = layout !== "preview";
  const showPreview = layout !== "edit";

  return (
    <main className="flex min-h-0 w-full flex-1 flex-col">
      <Toolbar layout={layout} onLayout={setLayout} onCommand={runCommand} />
      <div className="flex min-h-0 flex-1">
        <div
          ref={hostRef}
          className={
            showEditor
              ? `h-full min-h-0 min-w-0 flex-1 overflow-hidden${showPreview ? " border-r border-neutral-200 dark:border-neutral-800" : ""}`
              : "hidden"
          }
        />
        <section
          aria-label="預覽"
          className={showPreview ? "h-full min-h-0 min-w-0 flex-1 overflow-auto px-6 py-6" : "hidden"}
        >
          {html.trim() ? (
            <article className="prose max-w-none dark:prose-invert" dangerouslySetInnerHTML={{ __html: html }} />
          ) : null}
        </section>
      </div>
    </main>
  );
}
