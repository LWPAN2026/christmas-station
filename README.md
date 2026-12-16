# 聖誕補給站 V2.0｜GitHub Pages + Supabase

不使用 Google 表單、試算表或 Apps Script。保留 V1 的首頁、43 款菜單及點餐介面。12/23 17:00 截止，12/24 下午送達（台灣時間）。

## 1. 建立免費 Supabase 專案
1. 到 https://supabase.com/dashboard/sign-in 使用 GitHub 登入。
2. New project，選免費方案、專案名稱（例如 christmas-station），設定資料庫密碼並自行安全保存。選鄰近區域。不要把資料庫密碼貼給任何人。
3. 確認 Data API 啟用，public schema 可供 API 使用；不要公開 christmas_private schema。

## 2. 建立資料庫
在專案的 SQL Editor → New query，開啟本套件的 setup.sql，以文字編輯器全選複製，貼上並 Run。SQL 會建立專用私有 schema、43 款菜單、收單函式和權限。重跑不會清空既有訂單。

## 3. 建立你自己的主揪登入
Authentication → Users → Add user → Create new user，填自己的 Email 及獨立強密碼，確認該使用者已驗證（Auto Confirm User，若介面有此選項）。這是網站後台的帳密，不是 GitHub 密碼或資料庫密碼。複製新使用者的 UUID，在 SQL Editor 執行（把 UUID 替換成你的實際 UUID）：

```sql
insert into christmas_private.admins(uid)
values ('你的使用者UUID'::uuid)
on conflict do nothing;
```

在 Authentication 的 sign-up 設定關閉公開註冊（本網站不需要同事帳號）。僅允許上述 UUID 使用管理功能。不要將管理密碼寫入程式。

## 4. 修改 config.js（本套件已設定完成，直接跳至第5步）
在 Dashboard 的 Connect 或 Settings → API Keys 取得 Project URL 與 Publishable key（sb_publishable_ 開頭；也支援舊 anon JWT）。

```js
const SUPABASE_URL = 'https://你的專案代碼.supabase.co';
const SUPABASE_KEY = 'sb_publishable_你的公開金鑰';
```

只有這兩項可以放前端。絕對不要使用 secret key、service_role key、資料庫密碼。官方說明：https://supabase.com/docs/guides/getting-started/api-keys

## 5. 上傳 GitHub Pages
建立 GitHub repository，例如 christmas-station。將 ZIP 解壓後資料夾內的 index.html、admin.html、config.js、api.js、app.js、admin.js、menu.js、style.css、shop.svg、menu-original.png 上傳至 repository 根目錄。setup.sql 與 README 可保留在本機，不必上傳。
Settings → Pages → Deploy from a branch → main / (root) → Save。使用 GitHub 顯示的 HTTPS 網址。主揪入口為網站網址加 admin.html，首頁也有連結。

## 6. 分享前驗收（請實際操作）
- 用手機與電腦各送一筆測試單；必須看到成功頁和修改碼才算收單成功。
- 後台登入，確認兩筆訂單、金額、加料與合併文字正確。
- 用原修改碼重送，確認是修改而非新增；錯誤修改碼應失敗。
- 登出後無法看明細；其他 Auth 帳號不應有主揪權限。匿名直接讀資料表應被拒絕。
- 試用截止與重新開放，確認前台不可送單、後台仍可查看。過了 12/23 17:00 不可重新開放。
- CSV 用 Excel 開啟檢查中文；確認店家訂購文字。
- 測試完在 SQL Editor 以明確條件刪除測試單，例如 `delete from christmas_private.orders where person = '測試專用姓名';`，勿誤刪正式資料。

## 安全與限制
- 公開點餐免登入，無法證明姓名身分，也無法完全防止惡意送單。只將網址分享給同事；公開 API 仍可被直接呼叫。內建 500 筆技術防濫用上限（非每人杯數限制），正式活動可視需要增加 CAPTCHA 或邀請驗證。若有惡意訂單請立即截止。
- 修改碼等同單筆訂單的秘密憑證，請勿分享；同一提交重試沿用同一碼。頁面不顯示其他同事的姓名。
- 資料庫端驗證品項、價格、甜冰、加料與截止時間；私有表啟用 RLS 且不直接授權匿名或一般登入者。管理函式另外核對 UUID。
- 後台 access token 僅留在頁面記憶體；重新載入需重新登入，憑證逾期亦須登入。每 15 秒自動刷新，非 WebSocket 即時推播。
- 菜單延用 V1 圖片轉錄，店家價格、季節供應及甜冰規則尚未重新向店家驗證。匯出為 UTF-8 CSV（Excel 可開啟），非 XLSX。
- 目前尚未連線你的真實專案測試，請完成上面驗收。免費方案有配額及暫停條件。先確認機關允許使用外部服務儲存姓名；活動後建議刪除訂單。
