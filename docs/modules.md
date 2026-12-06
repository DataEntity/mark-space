# 檔案用途與協作流

本文只描述目前倉庫裡各檔案的分工，以及打開 `/` 時它們怎麼交接。產品決策以 `docs/design.md` 為準。預覽函式已可呼叫，畫面還沒用它。

## 協作流

依賴只有一個方向。`document` 不 import React，也不 import `storage`。`storage` 只靠 `document` 的型別。`editor` 在掛載後才把兩邊接起來。

```text
app/layout.tsx
  └─ app/page.tsx
       └─ editor/editor-host.tsx
            └─ editor/editor.tsx
                 ├─ document/store.ts
                 │    └─ document/document.ts
                 ├─ storage/local-storage-repository.ts
                 │    ├─ storage/repository.ts
                 │    └─ document/document.ts
                 └─ preview/render.ts   （尚未呼叫）
```

打開頁面時的順序：

1. `app/layout.tsx` 輸出 `<html lang="zh-Hant">`、字型與 `metadata.title`（`MarkSpace`），再放入子頁面。
2. `app/page.tsx` 是 Server Component，只渲染 `EditorHost`。
3. `editor/editor-host.tsx` 是 Client Component。它用 `next/dynamic` 載入 `Editor`，並設定 `ssr: false`。伺服器因此不執行 `editor/editor.tsx`，送出的 HTML 不含正文。
4. 瀏覽器載入 `Editor`。`useState` 建立一個 `DocumentStore`，初值是 `EMPTY_DOCUMENT`（標題 `未命名`，正文空白）。`useSyncExternalStore` 訂閱它，畫出標題與 `<pre>`。
5. `useEffect` 在這次繪製之後才建立 `LocalStorageRepository(window.localStorage)`，呼叫 `load()`。
6. `load` 讀鍵 `markspace:document:v1`。沒有資料、JSON 無法解析，或欄位不符合 `Document` 時回傳 `null`。
7. 讀到文件就 `store.replace(loaded)`。回傳 `null` 或讀取拋錯時，`store.replace(createDocument(""))`，只留在記憶體，這一步不寫回 `localStorage`。
8. `replace` 通知訂閱者，畫面改成那份文件的 `title` 與 `body`。

測試不在這條執行路徑上。Vitest 直接呼叫純函數，並用帶 `getItem` / `setItem` 的記憶體物件代替 `localStorage`。

## 文件

| 檔案 | 用途 |
| --- | --- |
| `docs/design.md` | 已確定的產品決策：範圍、資料模型、預覽、目錄、實作順序。 |
| `docs/handoff.md` | 給下一個寫程式的 agent：現況、約束、下一步。 |
| `docs/modules.md` | 本文件。各檔案的用途，以及執行時的交接。 |
| `AGENTS.md` | 倉庫規則。`BEGIN:nextjs-agent-*` 區塊由 `next dev` 維護；MarkSpace 一節要求先讀 `handoff.md` 再讀 `design.md`。 |
| `README.md` | 仍是 `create-next-app` 的說明，不是本專案的接手文件。 |

## 頁面

| 檔案 | 用途 |
| --- | --- |
| `app/layout.tsx` | 根布局。設定 `lang`、Geist 字型、`metadata`。所有頁面都套這層。 |
| `app/page.tsx` | `/` 的 Server Component。不讀 `localStorage`，不建立文件，只掛 `EditorHost`。 |
| `app/globals.css` | Tailwind CSS 4 入口、Typography 外掛，以及頁面背景、前景、字型變數。 |

## 編輯器

| 檔案 | 用途 |
| --- | --- |
| `editor/editor-host.tsx` | Client Component 入口。把 `ssr: false` 放在這裡，因為 Next.js 16 不允許寫在 Server Component 的 `next/dynamic` 上。 |
| `editor/editor.tsx` | 瀏覽器裡的編輯器殼。持有 `DocumentStore`，掛載後讀儲存，把 `title` 與 `body` 畫出來。還沒有 CodeMirror、預覽畫面、工具列。 |

`editor.tsx` 裡三個掛鉤的分工：

- `useState` 在這個元件的生命週期內只建立一次 store。
- `useSyncExternalStore` 把 store 接到渲染。第三個參數是伺服器快照，固定為 `EMPTY_DOCUMENT`。
- `useEffect` 是唯一碰 `window.localStorage` 的地方。清理函式把 `active` 設為 `false`，避免卸載後還 `replace`。`startTransition` 包住這次更新。

## 文件模型

| 檔案 | 用途 |
| --- | --- |
| `document/document.ts` | `Document` 型別、空文件、`titleFromBody`、`createDocument`、`isDocument`。沒有 React。 |
| `document/store.ts` | `DocumentStore`。保住目前那一份 `Document`，`replace` 時通知訂閱者。 |
| `document/document.test.ts` | 標題推導與 `createDocument`。 |
| `document/store.test.ts` | `replace` 會通知訂閱者；取消訂閱後不再通知。 |

`document.ts` 裡各匯出的分工：

- `EMPTY_DOCUMENT` 是第一次繪製用的固定值，`id` 與 `updatedAt` 都是空字串。
- `titleFromBody` 取第一個行首 `# ` 的文字並去掉前後空白。去掉後若是空的，略過這一行。都沒有則為 `未命名`。
- `createDocument` 產生新的 `id` 與 `updatedAt`，並用正文算出 `title`。
- `isDocument` 檢查 `id`、`title`、`body`、`updatedAt` 都是字串，且 `id` 與 `updatedAt` 非空。

## 預覽

| 檔案 | 用途 |
| --- | --- |
| `preview/render.ts` | `renderPreview(body)`。不讀 `window`，不 import React。 |
| `preview/render.test.ts` | GFM 標籤、原始 HTML、`javascript:` 連結、非 http(s) 圖片。 |

管道是 `remark-parse` → `remark-gfm` → `remark-rehype`（關閉原始 HTML）→ `rehype-sanitize` → 移除不符協定的 `href` / `src` → `rehype-stringify`。

`rehype-sanitize` 以預設 schema 為底。這個版本的預設已經包含表格與工作清單的 checkbox。連結協定收成 `http`、`https`、`mailto`。圖片 `src` 維持預設的 `http`、`https`。沒有協定的相對網址與 `//` 開頭的位址在 stringify 之前刪掉。

`app/globals.css` 已載入 `@tailwindcss/typography`。預覽容器之後用 `prose`，這個 class 不寫進 `renderPreview` 的 HTML。

## 儲存

| 檔案 | 用途 |
| --- | --- |
| `storage/repository.ts` | `DocumentRepository`：`load(): Promise<Document \| null>` 與 `save(document): Promise<void>`。 |
| `storage/local-storage-repository.ts` | 第一階段的唯一實作。讀寫鍵 `markspace:document:v1`，值是整份 `Document` 的 JSON。 |
| `storage/local-storage-repository.test.ts` | 保存後能讀回、沒有資料、壞 JSON、欄位不符、寫入拋錯。 |

`LocalStorageRepository` 的建構子接收 `Pick<Storage, "getItem" | "setItem">`。瀏覽器傳入 `window.localStorage`。測試傳入自己的物件，所以這層不需要 DOM。

`load` 與 `save` 的分工：`load` 把無法使用的內容變成 `null`；`save` 不吞掉 `setItem` 的例外。畫面還沒有處理寫入失敗，那是後面的自動保存。

## 讓這條流跑起來的設定

| 檔案 | 用途 |
| --- | --- |
| `package.json` | 依賴與指令：`pnpm dev`、`pnpm lint`、`pnpm test`、`pnpm build`。 |
| `tsconfig.json` | TypeScript `strict`。路徑別名 `@/*` 指向倉庫根目錄。 |
| `next.config.ts` | Next.js 設定。目前開啟 `cacheComponents` 與 `partialPrefetching`。 |
| `vitest.config.mts` | Vitest。測試環境是 `node`，`@/*` 與 `tsconfig` 指向同一層。 |
| `eslint.config.mjs` | ESLint，使用 `eslint-config-next`。 |
