# 步兵連大便強

成為全連最會拉屎的大兵。

第一人稱的新訓上廁所決策小遊戲。二連和三連 200 人共用 15 個馬桶，任務只有一個：順利拉出來。

## 執行

用瀏覽器直接打開 `index.html`。不需要安裝或編譯。

## 測試

需要 Node.js：

```
npm test
```

## 檔案

| 檔案 | 內容 |
|---|---|
| `index.html`、`style.css` | 頁面骨架、樣式 |
| `ui.js` | 介面流程、紀錄、每日一屎 |
| `share.js`、`sound.js` | 結算圖片、音效與震動 |
| `day.js` | 遊戲流程、作息、事件、評分、綽號 |
| `jokes.js` | 旁白與按鈕下的小字 |
| `art.js` | 所有 SVG 畫面 |
| `test/` | 自動試玩 |
| `CLAUDE.md` | 給 Claude Code 看的專案說明 |

## 開發

1. 改檔案，重新整理瀏覽器就看得到結果。
2. 改完跑 `npm test`，約需一分多鐘。
3. 推上 GitHub 後，GitHub Actions 會自動再跑一次測試（`.github/workflows/test.yml`）。

`balance` 只會印出難度數字，不會因為難度跑掉而失敗，要自己看。介面（`ui.js`、`style.css`）沒有自動測試，`art` 只檢查插畫畫不畫得出來，改完請用瀏覽器看過。
