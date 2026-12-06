# MarkSpace 接手說明

給之後在這個倉庫裡寫程式的 agent。產品決策以 `docs/design.md` 為準。本文只說明現況、約束和開工方式。

## 先讀

1. 本文件。
2. `docs/design.md`。範圍、資料模型、預覽管道、目錄都在那裡。
3. `docs/modules.md`。目前每個檔案的用途，以及打開頁面時的交接。
4. 要改 Next.js API 時，先讀 `node_modules/next/dist/docs/` 裡對應的說明。這個專案是 Next.js 16.5.0，和舊版 App Router 不完全相同。

根目錄 `AGENTS.md` 裡 `BEGIN:nextjs-agent-*` 到 `END:nextjs-agent-*` 的區塊由 `next dev` 維護。不要刪除或改寫那些區塊。

## 現況

文件模型、本機還原、預覽管道、CodeMirror、工具列、三種版面、自動保存、寫入失敗提示、匯入與下載已接上。預設是左右分割。`docs/design.md` 實作順序裡的五步都已完成。

- `app/page.tsx` 是 Server Component，只掛 `editor/editor-host.tsx`。Next.js 16 不允許在 Server Component 裡設定 `ssr: false`，所以這個 Client Component 再用 `next/dynamic` 載入 `editor/editor.tsx`。
- 第一次渲染是空文件。掛載後才讀 `markspace:document:v1`。若那時正文已經有內容，不覆蓋。沒有可用存檔時，填入 `document/default-body.ts` 的介紹與使用說明。
- 依賴包含 `codemirror`、`@codemirror/lang-markdown`、`@codemirror/theme-one-dark`，以及 remark / rehype / `unified`。devDependency 有 `vitest` 與 `@tailwindcss/typography`。
- 路徑別名 `@/*` 指向倉庫根目錄。已有 `editor/`、`document/`、`storage/`、`preview/`。
- 套件管理用 pnpm。指令是 `pnpm dev`、`pnpm lint`、`pnpm test`、`pnpm build`。
- `app/layout.tsx` 的 `lang` 是 `zh-Hant`，`metadata.title` 是 `MarkSpace`。

## 下一件工作

`docs/design.md` 實作順序裡的五步都已完成。還沒排期的是多文件、雲端同步，以及分享頁的伺服器渲染。做這些之前先把對應行為寫進 `docs/design.md`。

## 實作時守住這些邊界

- 正文只有一份 Markdown 字串。預覽函數只接收 `body`。
- CodeMirror 放在 Client Component，用 `next/dynamic` 載入並設定 `ssr: false`。
- 第一次渲染用空文件。`localStorage` 在掛載之後才讀寫。
- 預覽必須經過 `rehype-sanitize`。第一階段不渲染原始 HTML。連結只允許 `http`、`https`、`mailto`。圖片 `src` 只允許 `http`、`https`。
- 介面用已經裝好的 Tailwind CSS 4。預覽區用 `@tailwindcss/typography` 的 `prose`，外框樣式不寫進預覽 HTML。
- 介面文案用繁體中文。`lang` 用 `zh-Hant`。
- 第一階段不要加帳號、雲端同步、協作、多文件、資料庫、Route Handler、Server Action、檔案上傳。
- 使用者沒有明確要求時，不要建立 git commit。

## 怎樣算做完一步

純邏輯（預覽管道、repository）用 Vitest 覆蓋 `docs/design.md` 列出的案例。改到畫面時，在瀏覽器裡走一遍該步涉及的操作：編輯、預覽、重新整理後還原、寫入失敗時的未保存提示、匯入與下載。只看得到畫面還不夠。

## 設計沒寫到的時候

先對照 `docs/design.md`。文件沒有的行為不要自行加功能。缺的預設先補進該文件，再寫程式。
