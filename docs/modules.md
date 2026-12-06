# 檔案用途與協作流

本文只描述目前倉庫裡各檔案的分工，以及打開 `/` 時它們怎麼交接。產品決策以 `docs/design.md` 為準。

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
                 └─ preview/render.ts
```

打開頁面時的順序：

1. `app/layout.tsx` 輸出 `<html lang="zh-Hant">`、字型與 `metadata.title`（`MarkSpace`），再放入子頁面。
2. `app/page.tsx` 是 Server Component，只渲染 `EditorHost`。
3. `editor/editor-host.tsx` 是 Client Component。它用 `next/dynamic` 載入 `Editor`，並設定 `ssr: false`。伺服器因此不執行 `editor/editor.tsx`，送出的 HTML 不含正文。
4. 瀏覽器載入 `Editor`。`useState` 建立一個 `DocumentStore`，初值是 `EMPTY_DOCUMENT`。左欄建立 CodeMirror，右欄用 `renderPreview(body)` 畫預覽。正文是空的時，預覽空白。
5. 另一個 `useEffect` 在繪製之後才建立 `LocalStorageRepository(window.localStorage)`，呼叫 `load()`。
6. `load` 讀鍵 `markspace:document:v1`。沒有資料、JSON 無法解析，或欄位不符合 `Document` 時回傳 `null`。
7. 若此時正文仍是空的，讀到文件就 `store.replace(loaded)`；沒有文件就 `createDocument("")`。正文已經有內容時不覆蓋。這一步不寫回 `localStorage`。
8. `replace` 通知 CodeMirror。編輯器內容與 store 的 `body` 不同才寫入編輯器。
9. 在 CodeMirror 輸入時，`setBody` 更新 store 的正文與標題。預覽跟著這份 `body` 重算。`id` 只在占位文件第一次輸入時產生。`updatedAt` 留到準備寫入時才改。

測試不在這條執行路徑上。Vitest 直接呼叫純函數，並用帶 `getItem` / `setItem` 的記憶體物件代替 `localStorage`。

## 文件

| 檔案 | 用途 |
| --- | --- |
| `docs/design.md` | 已確定的產品決策：範圍、資料模型、預覽、目錄、實作順序。 |
| `docs/handoff.md` | 給下一個寫程式的 agent：現況、約束、下一步。 |
| `docs/modules.md` | 本文件。各檔案的用途，以及執行時的交接。 |
| `AGENTS.md` | 倉庫規則。`BEGIN:nextjs-agent-*` 區塊由 `next dev` 維護；MarkSpace 一節要求先讀 `handoff.md` 再讀 `design.md`。 |
| `README.md` | 專案簡述。接手時以 `docs/handoff.md` 與 `docs/design.md` 為準。 |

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
| `editor/editor.tsx` | 工具列、三種版面、CodeMirror、預覽、自動保存、匯入與下載。持有 `DocumentStore`，掛載後讀儲存。 |
| `editor/toolbar.tsx` | 格式按鈕、版面按鈕、已保存／未保存、匯入與下載。版面只切換顯示。 |
| `editor/commands.ts` | 粗體、斜體、標題、連結、行內程式碼、清單，以及對應快捷鍵。透過 CodeMirror transaction 改選區。 |
| `editor/commands.test.ts` | 這些指令對選區的文字與游標。 |

`editor.tsx` 裡的分工：

- `useState` 在這個元件的生命週期內只建立一次 store。
- `useSyncExternalStore` 把 store 接到預覽。第三個參數是伺服器快照，固定為 `EMPTY_DOCUMENT`。
- 第一個 `useEffect` 在掛載後 `load`。讀取完成前不自動保存。清理函式把 `active` 設為 `false`，避免卸載後還 `replace`。若那時正文已經有內容，不覆蓋。沒有可用存檔時，用 `DEFAULT_BODY` 建立文件。
- 第二個 `useEffect` 建立 CodeMirror，卸載時 `destroy`。輸入經 `setBody` 寫入 store；store 從外面被 `replace` 時，才把正文寫回編輯器。格式指令走同一個 transaction。
- 版面是 `edit`、`split` 或 `preview`，預設 `split`。切換不改 `body`。只預覽時格式按鈕停用，編輯器仍留在 DOM，避免銷毀選區與復原紀錄。
- 讀取完成後，正文與上次成功保存不同就在 500ms 後 `save`。成功才把 `updatedAt` 寫進 store，並顯示已保存。上次成功的正文記在 ref 裡，避免還原後多寫一次。`setItem` 拋錯時維持未保存，正文留在 store。
- 匯入用檔案選擇器讀文字，再 `setBody`。`id` 不變。相對上次成功保存有修改時先 `confirm`。下載用目前 `body` 產生本機檔案，檔名來自 `title`。

## 文件模型

| 檔案 | 用途 |
| --- | --- |
| `document/document.ts` | `Document` 型別、空文件、`titleFromBody`、`createDocument`、`isDocument`。沒有 React。 |
| `document/default-body.ts` | 本機沒有存檔時使用的介紹與使用說明。沒有 React。 |
| `document/default-body.test.ts` | 這份說明的標題與預覽文字。 |
| `document/transfer.ts` | `prepareForSave`、`hasUnsavedChanges`、`downloadFilename`、`isMarkdownFile`。沒有 React。 |
| `document/transfer.test.ts` | 寫入前的文件、未保存判斷、下載檔名、可匯入的檔案。 |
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
| `preview/render.ts` | `renderPreview(body)`。不讀 `window`，不 import React。編輯器每次繪製用目前的 `body` 呼叫它。 |
| `preview/render.test.ts` | GFM 標籤、原始 HTML、`javascript:` 連結、非 http(s) 圖片。 |

管道是 `remark-parse` → `remark-gfm` → `remark-rehype`（關閉原始 HTML）→ `rehype-sanitize` → 移除不符協定的 `href` / `src` → `rehype-stringify`。

`rehype-sanitize` 以預設 schema 為底。這個版本的預設已經包含表格與工作清單的 checkbox。連結協定收成 `http`、`https`、`mailto`。圖片 `src` 維持預設的 `http`、`https`。沒有協定的相對網址與 `//` 開頭的位址在 stringify 之前刪掉。

`app/globals.css` 已載入 `@tailwindcss/typography`。右欄容器使用 `prose`，這個 class 不寫進 `renderPreview` 的 HTML。

## 儲存

| 檔案 | 用途 |
| --- | --- |
| `storage/repository.ts` | `DocumentRepository`：`load(): Promise<Document \| null>` 與 `save(document): Promise<void>`。 |
| `storage/local-storage-repository.ts` | 第一階段的唯一實作。讀寫鍵 `markspace:document:v1`，值是整份 `Document` 的 JSON。 |
| `storage/local-storage-repository.test.ts` | 保存後能讀回、沒有資料、壞 JSON、欄位不符、寫入拋錯。 |

`LocalStorageRepository` 的建構子接收 `Pick<Storage, "getItem" | "setItem">`。瀏覽器傳入 `window.localStorage`。測試傳入自己的物件，所以這層不需要 DOM。

`load` 與 `save` 的分工：`load` 把無法使用的內容變成 `null`；`save` 不吞掉 `setItem` 的例外。編輯器在 `save` 失敗時顯示未保存，並把正文留在 store。

## 讓這條流跑起來的設定

| 檔案 | 用途 |
| --- | --- |
| `package.json` | 依賴與指令：`pnpm dev`、`pnpm lint`、`pnpm test`、`pnpm build`。 |
| `tsconfig.json` | TypeScript `strict`。路徑別名 `@/*` 指向倉庫根目錄。 |
| `next.config.ts` | Next.js 設定。目前開啟 `cacheComponents` 與 `partialPrefetching`。 |
| `vitest.config.mts` | Vitest。測試環境是 `node`，`@/*` 與 `tsconfig` 指向同一層。 |
| `eslint.config.mjs` | ESLint，使用 `eslint-config-next`。 |
