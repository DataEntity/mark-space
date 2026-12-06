"use client";

import dynamic from "next/dynamic";

const Editor = dynamic(() => import("@/editor/editor").then((mod) => mod.Editor), {
  ssr: false,
});

export function EditorHost() {
  return <Editor />;
}
