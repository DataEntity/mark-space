import { titleFromBody, UNTITLED_TITLE, type Document } from "@/document/document";

const FORBIDDEN_FILENAME = /[\\/:*?"<>|\u0000-\u001f]/g;

export function prepareForSave(document: Document, now: string): Document {
  return {
    ...document,
    title: titleFromBody(document.body),
    updatedAt: now,
  };
}

export function hasUnsavedChanges(body: string, savedBody: string | null): boolean {
  if (savedBody === null) return body !== "";
  return body !== savedBody;
}

export function downloadFilename(title: string): string {
  const cleaned = title.replace(FORBIDDEN_FILENAME, "").trim().replace(/[. ]+$/g, "");
  const base = cleaned.length > 0 ? cleaned : UNTITLED_TITLE;
  return `${base}.md`;
}

export function isMarkdownFile(name: string, type: string): boolean {
  const lower = name.toLowerCase();
  return lower.endsWith(".md") || lower.endsWith(".markdown") || type === "text/markdown";
}
