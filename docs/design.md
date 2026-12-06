# MarkSpace 規劃設計

在線 Markdown 編輯器。本文只記錄目前已確定的決策，以及對齊現有專案骨架後的實作預設。第一階段只做單人、單文件、本機保存。

狀態：可依此實作。文件、本機還原、預覽、CodeMirror、工具列、三種版面、自動保存、失敗提示、匯入與下載已接上。實作順序裡的五步都已完成。

## 已確定的決策

| 項目 | 決定 |
| --- | --- |
| 產品階段 | 第一階段只做基礎編輯與預覽 |
| 框架 | Next.js App Router（專案已是 16.5.0） |
| 介面 | React 19（專案已是 19.3.1） |
| 語言 | TypeScript，`strict` 已開啟 |
| 套件管理 | pnpm（`packageManager`: pnpm 12.26.0） |
| 編輯器 | CodeMirror 6，`@codemirror/lang-markdown` |
| Markdown | `remark-parse` → `remark-gfm` → `remark-rehype` → `rehype-sanitize` → `rehype-stringify` |
| 內容模型 | 唯一正文是 Markdown 字串；預覽是該字串的純函數 |
| 狀態 | `DocumentStore` 在 React 之外 |
| 持久化 | `DocumentRepository`；第一階段實作 `LocalStorageRepository` |
| 頁面 | 只有 `/`，不做多文件路由 |
| 伺服器能力 | 第一階段沒有 Route Handler、Server Action、資料庫 |
| 部署 | 一般 Next.js 服務，方便之後在同一專案加伺服器路由 |

樣式沿用骨架裡已裝好的 Tailwind CSS 4，不再另起 CSS Modules。預覽區用獨立容器承接 Markdown 排版，編輯器外框的樣式不寫進預覽 HTML。

## 第一階段做什麼

- 三種版面：只編輯、左右分割、只預覽。預設為分割。
- GFM：標題、清單、工作清單、程式碼區塊、表格、連結、圖片。
- 工具列：粗體、斜體、標題、連結、行內程式碼、清單。作用在 CodeMirror 的選區。
- 輸入時更新預覽。
- 自動保存到 `localStorage`，重新開啟後還原。
- 匯入與下載 `.md`。
- 圖片位址只接受 `http` 與 `https`。
- 本機沒有存檔時，放入一份介紹與使用說明。已有存檔的人不看到這份說明。

第一階段不做：帳號、雲端同步、協作、多文件庫、資料夾、數學式、Mermaid、主題市集、所見即所得、外掛、檔案上傳、獨立的標題編輯欄。

## 架構

`app/page.tsx` 保持 Server Component，只掛載編輯器入口。Next.js 16 不允許在 Server Component 裡對 `next/dynamic` 設定 `ssr: false`，所以入口是 Client Component，在那裡載入編輯器並設定 `ssr: false`。CodeMirror 需要 DOM，不能在伺服器上初始化。

預覽管道不讀 `window`，在瀏覽器裡對目前的 `body` 即時運算。以後若要在伺服器渲染分享頁，呼叫同一個函數。

依賴只有一個方向：

```text
app/page.tsx → editor → document → storage
                 ↘ preview(body)
```

`preview` 不 import 編輯器。`document` 不 import React。

第一次繪製使用空文件，掛載後再從 `localStorage` 讀回。伺服器輸出的 HTML 與客戶端第一次渲染因此一致。`load` 回傳 `null` 或讀取失敗，且當時正文仍是空的，才改用內建說明建立文件。

## 目錄

路徑別名 `@/*` 指向專案根目錄。功能模組與 `app/` 並列，路由檔只負責把畫面掛上。

```text
app/
  layout.tsx          # 字型、全域樣式、metadata
  page.tsx            # 掛載編輯器
  globals.css
editor/               # "use client"：版面、工具列、CodeMirror
preview/              # markdown → 安全 HTML
document/             # Document 型別與 DocumentStore
storage/              # DocumentRepository、LocalStorageRepository
```

## 資料模型

```ts
type Document = {
  id: string;
  title: string;
  body: string;
  updatedAt: string; // ISO 8601
};
```

- `id` 在文件第一次建立時以 `crypto.randomUUID()` 產生，之後保持不變。
- `title` 由正文推導：第一個 ATX 一級標題（行首 `# `）的文字，去掉前後空白。去掉後若是空的，略過這一行繼續找。沒有則為 `未命名`。第一階段沒有單獨的重新命名欄位。
- `updatedAt` 在每次準備寫入時更新。

儲存鍵使用 `markspace:document:v1`，值是整份 `Document` 的 JSON。第一階段只有這一份文件。

## 編輯器

- CodeMirror 6 是正文的編輯表面。工具列與快捷鍵透過編輯器 transaction 修改選區，不另維護一份平行字串。按下工具列按鈕時不把焦點移出編輯器。
- `DocumentStore.body` 與編輯器內容保持同一份文字。store 是自動保存與預覽的來源。
- 還原完成前若正文已有內容，保留記憶體裡的那份，不用讀到的文件覆蓋。
- 版面狀態（只編輯 / 分割 / 只預覽）只影響顯示，不影響文件內容。預設為分割。只預覽時，格式按鈕停用。
- 工具列：粗體、斜體、標題、連結、行內程式碼、清單。
- 快捷鍵：`Mod-b` 粗體、`Mod-i` 斜體、`Mod-Alt-1` 標題、`Mod-k` 連結、`Mod-e` 行內程式碼、`Mod-Shift-l` 清單。`Mod` 在 macOS 是 Command，在其他系統是 Ctrl。
- 粗體用 `**`，斜體用 `*`，行內程式碼用 `` ` ``。選區已被同一個記號包住時再按一次會去掉。沒有選取文字時插入記號，游標放在中間。斜體不把 `**` 當成一層斜體。
- 標題作用在選區碰到的每一行：都已是行首 `# ` 時去掉這兩個字元，否則改成一級標題。
- 清單作用在選區碰到的每一行：都已是 `- ` 時去掉，否則補上。
- 連結把選區包成 `[文字](https://)`，並選中 `https://`。沒有選取文字時，文字是 `連結`。

## 預覽與安全

管道固定為：

```text
remark-parse → remark-gfm → remark-rehype → rehype-sanitize → rehype-stringify
```

- 第一階段關閉原始 HTML。使用者寫進 Markdown 的 HTML 標籤不當作 HTML 渲染。
- 消毒以 `rehype-sanitize` 的預設 schema 為底，再加上 GFM 需要的標籤與屬性（表格，以及工作清單的 checkbox）。
- 連結的 `href` 只允許 `http`、`https`、`mailto`。
- 圖片的 `src` 只允許 `http`、`https`。
- `rehype-sanitize` 會放行沒有協定的相對網址，以及 `//` 開頭的位址。`rehype-stringify` 之前移除不符合上兩條的 `href` 與 `src`。
- 預覽容器使用 Tailwind Typography（`@tailwindcss/typography`）的 `prose`。外框樣式不寫進預覽 HTML。

## 持久化

`DocumentRepository`：

```ts
type DocumentRepository = {
  load(): Promise<Document | null>;
  save(document: Document): Promise<void>;
};
```

`LocalStorageRepository` 是第一階段的唯一實作。

- 自動保存 debounce 500ms。掛載後的第一次 `load` 完成前不寫入，避免空文件蓋掉存檔。
- 寫入失敗時，介面標示未保存。失敗的內容留在記憶體裡的 store，不靜默丟棄。
- `load` 與 `save` 只在瀏覽器、元件掛載之後呼叫。
- 無法解析的 JSON，或欄位不符合 `Document` 的值，`load` 回傳 `null`。`id` 與 `updatedAt` 必須是非空字串。
- 上次成功保存指最近一次 `save` 成功時的 `body`。目前 `body` 與它不同就是未保存。debounce 期間與寫入進行中也顯示未保存。

儲存狀態在畫面上顯示為已保存或未保存。寫入進行中不必做獨立的動畫。

## 匯入與下載

- 下載檔名取自目前的 `title`，去掉 `\ / : * ? " < > |` 與控制字元，再去掉首尾空白和結尾的句點或空白。去掉後若是空的，用 `未命名`。副檔名 `.md`。
- 匯入接受 `.md`、`.markdown` 與 `text/markdown`。匯入取代目前的 `body`，`id` 維持不變，`title` 依新正文重算。
- 若目前 `body` 與上次成功保存不同，匯入前先確認。還沒成功保存過、且正文不是空的，也要確認。正文是空的且尚未保存過，直接匯入。

## 介面文案

介面使用繁體中文。`app/layout.tsx` 的 `lang` 改為 `zh-Hant`。`metadata.title` 改為 `MarkSpace`。骨架已載入的 Geist 字型繼續沿用。

第一次繪製的 `body` 仍是空字串。本機沒有可用的存檔時，掛載後的正文是內建的介紹與使用說明。使用者把正文刪掉之後，不會再把說明填回去；那時預覽區顯示空白。

## 測試

加入 Vitest，覆蓋兩塊純邏輯：

- 預覽管道：GFM 構造能產出預期標籤；原始 HTML、`javascript:` 連結、非 http(s) 圖片被擋下。
- `LocalStorageRepository`：保存後能讀回；壞掉的 JSON 視為沒有文件。

畫面互動留到編輯器可操作之後再補。

## 實作順序

1. `Document`、`DocumentStore`、`LocalStorageRepository`，以及掛載後還原。
2. 預覽管道與 Vitest。
3. CodeMirror 編輯區，接上 store 與即時預覽。
4. 工具列指令與三種版面。
5. 自動保存、失敗提示、匯入與下載。

## 之後可以接上的邊界

這些還沒有排期。現在的形狀是為了讓它們不必重寫編輯器：

- 多文件：同一 `Document` 型別加一個列表與路由。
- 雲端同步：換一個 `DocumentRepository` 實作，並在那時才加入 Route Handler 或 Server Action。
- 分享頁的伺服器渲染：呼叫現有的預覽函數。
