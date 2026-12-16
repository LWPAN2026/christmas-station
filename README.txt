V2.3 管理後台強化版
1. Supabase SQL Editor 新查詢，貼上 update-v2.3.sql 全文並執行。此 SQL 不會刪除既有訂單；同時包含 V2.2 禁止改單設定。
2. GitHub 根目錄覆蓋 admin.html、admin.js、index.html、app.js 四檔。不要上傳 SQL 或 README。
3. Pages 部署成功後 Ctrl+F5，登入管理後台。先匯出 CSV，再測試單筆刪除或清空。
4. 清空不會重新開放已截止的活動；操作永久刪除訂單，不影響菜單、帳號、收單設定。若仍開放收單，其他同事可繼續送單。
5. 同事同一瀏覽器重新開啟時會核對訂單是否仍存在；連線失敗不會清掉本機紀錄。
