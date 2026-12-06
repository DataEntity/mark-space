"use client";

import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import type { StateCommand } from "@codemirror/state";
import { oneDark } from "@codemirror/theme-one-dark";
import { EditorView, basicSetup } from "codemirror";
import { startTransition, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { DEFAULT_BODY } from "@/document/default-body";
import { createDocument, EMPTY_DOCUMENT } from "@/document/document";
import { DocumentStore } from "@/document/store";
import { downloadFilename, hasUnsavedChanges, isMarkdownFile, prepareForSave } from "@/document/transfer";
import { formatKeymap } from "@/editor/commands";
import { Toolbar, type Layout } from "@/editor/toolbar";
import { renderPreview } from "@/preview/render";
import { LocalStorageRepository } from "@/storage/local-storage-repository";

export function Editor() {
  const [store] = useState(() => new DocumentStore(EMPTY_DOCUMENT));
  const [layout, setLayout] = useState<Layout>("split");
  const [ready, setReady] = useState(false);
  const [savedBody, setSavedBody] = useState<string | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const savedBodyRef = useRef<string | null>(null);
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, () => EMPTY_DOCUMENT);

  useEffect(() => {
    const repository = new LocalStorageRepository(window.localStorage);
    let active = true;

    repository
      .load()
      .then((loaded) => {
        if (!active) return;
        if (store.getSnapshot().body === "") {
          if (loaded) {
            savedBodyRef.current = loaded.body;
            store.replace(loaded);
          } else {
            store.replace(createDocument(DEFAULT_BODY));
          }
        }
        startTransition(() => {
          setSavedBody(savedBodyRef.current);
          setReady(true);
        });
      })
      .catch(() => {
        if (!active) return;
        startTransition(() => {
          if (store.getSnapshot().body === "") store.replace(createDocument(DEFAULT_BODY));
          setReady(true);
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

  useEffect(() => {
    if (!ready || savedBodyRef.current === snapshot.body) return;

    const repository = new LocalStorageRepository(window.localStorage);
    const bodyAtSchedule = snapshot.body;
    let active = true;
    const timer = window.setTimeout(() => {
      const latest = store.getSnapshot();
      if (!active || latest.body !== bodyAtSchedule) return;
      const toSave = prepareForSave(latest, new Date().toISOString());
      repository
        .save(toSave)
        .then(() => {
          if (!active || store.getSnapshot().body !== toSave.body) return;
          const present = store.getSnapshot();
          if (present.updatedAt !== toSave.updatedAt || present.title !== toSave.title) {
            store.replace({ ...present, title: toSave.title, updatedAt: toSave.updatedAt });
          }
          savedBodyRef.current = toSave.body;
          setSavedBody(toSave.body);
        })
        .catch(() => {
          // 寫入失敗時內容留在 store，狀態維持未保存。
        });
    }, 500);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [ready, savedBody, snapshot.body, store]);

  function runCommand(command: StateCommand) {
    const view = viewRef.current;
    if (!view) return;
    command({
      state: view.state,
      dispatch: (transaction) => view.dispatch(transaction),
    });
    view.focus();
  }

  function download() {
    const current = store.getSnapshot();
    const url = URL.createObjectURL(new Blob([current.body], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = downloadFilename(current.title);
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importFile(file: File) {
    if (!isMarkdownFile(file.name, file.type)) return;
    if (hasUnsavedChanges(store.getSnapshot().body, savedBody)) {
      const confirmed = window.confirm("有尚未保存的修改，確定要匯入並取代目前正文嗎？");
      if (!confirmed) return;
    }
    store.setBody(await file.text());
  }

  const html = renderPreview(snapshot.body);
  const showEditor = layout !== "preview";
  const showPreview = layout !== "edit";

  return (
    <main className="flex min-h-0 w-full flex-1 flex-col">
      <Toolbar
        layout={layout}
        status={ready ? (savedBody === snapshot.body ? "saved" : "unsaved") : null}
        onLayout={setLayout}
        onCommand={runCommand}
        onImport={() => fileRef.current?.click()}
        onDownload={download}
      />
      <input
        ref={fileRef}
        type="file"
        accept=".md,.markdown,text/markdown"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void importFile(file);
        }}
      />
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
