# macreach 技術文件（中文精簡版）

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand/logo-dark.png"><img src="../assets/brand/logo.png" width="128" alt="macreach logo"></picture></p>

[完整中英文說明 / Full bilingual README](TECHNICAL.md)

遠端操作 Mac 很卡，是 Mac 慢，還是路線繞遠了？macreach 檢查 [Tailscale](https://github.com/tailscale/tailscale)＋[RustDesk](https://github.com/rustdesk/rustdesk) 的設定，並量出連線是直連還是中繼、延遲多少。

這是獨立的開源專案，與 Tailscale、RustDesk 無關，也不包含它們的程式碼。

> 這是改版前的中文精簡說明；使用說明看 [README](../README.zh-TW.md)，完整技術文件看 [TECHNICAL.md](TECHNICAL.md)。

## 為什麼做

遠端操作很卡，但 Mac 本身並不忙。查下去發現直連失敗，畫面繞到國外的公用中繼站。

| 量測（2026-12，單一地點） | 結果 |
|---|---|
| Mac 到 RustDesk 公用中繼站來回 | 約 148 ms |
| Mac 到自己網域的 Cloudflare 節點（洛杉磯），建立連線 | 約 148–161 ms |
| 1080p 硬體 H.264 編碼（M4 Pro，模擬畫面） | 中位數 7.6 ms |
| 4K 硬體 H.264 編碼（M4 Pro，模擬畫面） | 中位數 21.4 ms |

瓶頸在網路路徑，不在編碼，所以重點是讓兩台直連。

## 使用

需要 macOS 與 Node.js 20 以上，沒有其他相依套件。

```bash
git clone https://github.com/chase5ws/macreach.git && cd macreach
node bin/macreach.mjs doctor
node bin/macreach.mjs path <裝置名稱>
```

- `doctor`：檢查 RustDesk、開機服務、IP 直接連線、Tailscale 與網路類型，沒過的附上修法。會向公開的 STUN 伺服器送出測試封包。全過結束碼 0，否則 1。
- `path`：量到另一台裝置的路徑，顯示直連或中繼，以及延遲中位數。連不到時結束碼 1。
- 兩者都可加 `--json`。輸出不含 IP、RustDesk ID 或密碼。
- 文字依系統語言顯示英文或繁體中文，可用 `MACREACH_LANG=en` 或 `zh` 指定。

設定步驟見 [docs/SETUP.md](SETUP.md)（英文），其他方案的比較見 [docs/DECISION.md](DECISION.md)（英文）。

## 測試

```bash
npm test
swiftc -O bench/encode.swift -o bench/encode && bench/encode   # 編碼測試
```

## 目前狀態

檢查、路徑量測與編碼測試都能用。兩台實機之間 Tailscale 直連後的延遲還沒量過。

## 授權

[MIT](../LICENSE)
