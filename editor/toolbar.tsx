"use client";

import type { StateCommand } from "@codemirror/state";
import { insertLink, toggleBold, toggleHeading, toggleInlineCode, toggleItalic, toggleList } from "@/editor/commands";

export type Layout = "edit" | "split" | "preview";

const formats: { label: string; shortcuts: string; command: StateCommand }[] = [
  { label: "粗體", shortcuts: "Meta+B Control+B", command: toggleBold },
  { label: "斜體", shortcuts: "Meta+I Control+I", command: toggleItalic },
  { label: "標題", shortcuts: "Meta+Alt+1 Control+Alt+1", command: toggleHeading },
  { label: "連結", shortcuts: "Meta+K Control+K", command: insertLink },
  { label: "行內程式碼", shortcuts: "Meta+E Control+E", command: toggleInlineCode },
  { label: "清單", shortcuts: "Meta+Shift+L Control+Shift+L", command: toggleList },
];

const layouts: { label: string; value: Layout }[] = [
  { label: "只編輯", value: "edit" },
  { label: "分割", value: "split" },
  { label: "只預覽", value: "preview" },
];

export function Toolbar({
  layout,
  status,
  onLayout,
  onCommand,
  onImport,
  onDownload,
}: {
  layout: Layout;
  status: "saved" | "unsaved" | null;
  onLayout: (layout: Layout) => void;
  onCommand: (command: StateCommand) => void;
  onImport: () => void;
  onDownload: () => void;
}) {
  const formatsDisabled = layout === "preview";
  const filesDisabled = status === null;

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-neutral-200 px-2 py-1 dark:border-neutral-800">
      <div role="toolbar" aria-label="格式" className="flex flex-wrap gap-1">
        {formats.map((item) => (
          <button
            key={item.label}
            type="button"
            className="rounded px-2 py-1 text-sm enabled:hover:bg-neutral-100 disabled:opacity-40 dark:enabled:hover:bg-neutral-800"
            aria-keyshortcuts={item.shortcuts}
            disabled={formatsDisabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onCommand(item.command)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="ml-auto flex flex-wrap items-center gap-1">
        <span aria-live="polite" className="px-2 text-sm">
          {status === "saved" ? "已保存" : status === "unsaved" ? "未保存" : ""}
        </span>
        <button
          type="button"
          className="rounded px-2 py-1 text-sm enabled:hover:bg-neutral-100 disabled:opacity-40 dark:enabled:hover:bg-neutral-800"
          disabled={filesDisabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={onImport}
        >
          匯入
        </button>
        <button
          type="button"
          className="rounded px-2 py-1 text-sm enabled:hover:bg-neutral-100 disabled:opacity-40 dark:enabled:hover:bg-neutral-800"
          disabled={filesDisabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={onDownload}
        >
          下載
        </button>
        <div role="toolbar" aria-label="版面" className="flex gap-1">
        {layouts.map((item) => (
          <button
            key={item.value}
            type="button"
            className="rounded px-2 py-1 text-sm aria-pressed:bg-neutral-200 hover:bg-neutral-100 dark:aria-pressed:bg-neutral-700 dark:hover:bg-neutral-800"
            aria-pressed={layout === item.value}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onLayout(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>
      </div>
    </div>
  );
}
