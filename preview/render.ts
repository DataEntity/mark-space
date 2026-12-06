import type { Schema } from "hast-util-sanitize";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

const protocols = defaultSchema.protocols ?? {};

const previewSchema: Schema = {
  ...defaultSchema,
  protocols: {
    ...protocols,
    href: ["http", "https", "mailto"],
  },
};

type HastNode = {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

function isAllowedHref(value: string): boolean {
  return (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("mailto:")
  );
}

function isAllowedSrc(value: string): boolean {
  return value.startsWith("http://") || value.startsWith("https://");
}

function dropDisallowedUrls() {
  return (tree: HastNode) => {
    walk(tree);
  };
}

function walk(node: HastNode): void {
  if (node.type === "element" && node.properties) {
    if (node.tagName === "a") {
      const href = node.properties.href;
      if (typeof href !== "string" || !isAllowedHref(href)) {
        delete node.properties.href;
      }
    }
    if (node.tagName === "img") {
      const src = node.properties.src;
      if (typeof src !== "string" || !isAllowedSrc(src)) {
        delete node.properties.src;
      }
    }
  }

  if (!node.children) return;
  for (const child of node.children) walk(child);
}

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype, { allowDangerousHtml: false })
  .use(rehypeSanitize, previewSchema)
  .use(dropDisallowedUrls)
  .use(rehypeStringify);

export function renderPreview(body: string): string {
  return String(processor.processSync(body));
}
