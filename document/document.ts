export type Document = {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
};

export const UNTITLED_TITLE = "未命名";

export const EMPTY_DOCUMENT: Document = {
  id: "",
  title: UNTITLED_TITLE,
  body: "",
  updatedAt: "",
};

export function titleFromBody(body: string): string {
  for (const line of body.split(/\r?\n/)) {
    if (!line.startsWith("# ")) continue;
    const text = line.slice(2).trim();
    if (text.length > 0) return text;
  }
  return UNTITLED_TITLE;
}

export function createDocument(
  body = "",
  now: () => string = () => new Date().toISOString(),
  newId: () => string = () => crypto.randomUUID(),
): Document {
  return {
    id: newId(),
    title: titleFromBody(body),
    body,
    updatedAt: now(),
  };
}

export function isDocument(value: unknown): value is Document {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    record.id.length > 0 &&
    typeof record.title === "string" &&
    typeof record.body === "string" &&
    typeof record.updatedAt === "string" &&
    record.updatedAt.length > 0
  );
}
