# macreach

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/brand/logo-dark.png"><img src="assets/brand/logo.png" width="128" alt="macreach logo"></picture></p>

檢查 Tailscale＋RustDesk 遠端連線到 Mac 是直連還是走中繼、延遲多少的命令列工具

![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520-339933?logo=nodedotjs&logoColor=white) ![macOS](https://img.shields.io/badge/platform-macOS-000000?logo=apple&logoColor=white) ![dependencies](https://img.shields.io/badge/dependencies-none-brightgreen) ![tests](https://img.shields.io/badge/tests-7%20passing-brightgreen) ![License](https://img.shields.io/badge/license-MIT-blue)

技術簡報（完整技術圖）：https://chase5ws.com/os/slides/macreach/ · 技術文件：[docs/TECHNICAL.md](docs/TECHNICAL.md) · 作者網站：https://chase5ws.com · [中英對照 / Bilingual README](README.md)

## 1. 這是什麼

遠端操作 Mac 很卡，但 Mac 本身並不忙。查下去發現 RustDesk 直連失敗，畫面改走國外的公用中繼站。光看畫面分不出是 Mac 慢，還是路線繞遠了。

macreach 是一支沒有相依套件的 Node.js 命令列工具，跑在被遠端操作的那台 Mac 上：`doctor` 檢查 [RustDesk](https://github.com/rustdesk/rustdesk) 與 [Tailscale](https://github.com/tailscale/tailscale) 的設定，`path` 量到另一台裝置是直連還是中繼、延遲多少。

> 作者的量測（2026-12，單一地點）：到公用中繼站來回約 148 ms，1080p 硬體編碼中位數 7.6 ms，所以瓶頸在路徑，不在編碼。

<p align="center"><img src="docs/promo.png" width="80%" alt="Direct route versus a public relay between you and your Mac"></p>

## 2. 功能

| 功能 | 怎麼用 |
|---|---|
| 設定健檢 | `macreach doctor`：8 項檢查，沒過的每項都附修法 |
| 網路類型 | `doctor` 用 3 個公開 STUN 伺服器判斷 `friendly`、`hard`、`blocked` 或 `unknown` |
| 路徑量測 | `macreach path <裝置>`：直連或中繼（附中繼區域），以及延遲中位數 |
| JSON 輸出 | 兩個指令都可加 `--json` |
| 中英文 | 依系統語言顯示；`MACREACH_LANG=en` 或 `zh` 指定 |
| 編碼測試 | `bench/encode.swift` 量 1080p 與 4K 硬體 H.264 編碼延遲 |

## 3. 快速啟動

需要 macOS 與 Node.js 20 以上，沒有其他相依套件。

```bash
git clone https://github.com/chase5ws/macreach.git && cd macreach
node bin/macreach.mjs doctor
node bin/macreach.mjs path <裝置名稱>
```

1. 在被遠端操作的 Mac 上裝好 RustDesk 與 Tailscale（步驟見 [docs/SETUP.md](docs/SETUP.md)，英文）。
2. 執行 `doctor`，照修法處理沒過的項目。
3. 執行 `path <另一台裝置>`；只有 `direct` 代表沒有繞路。

| 結果 | 意思 |
|---|---|
| `✅ direct` | 兩台點對點連線 |
| `⚠️ relayed (hkg)` | 流量經中繼站轉送，括號是中繼區域 |
| `❌ cannot reach this device` | 沒有任何回應 |

結束碼：`doctor` 全過為 `0`、有沒過為 `1`；`path` 連不到或找不到 Tailscale 為 `1`；用法錯誤為 `2`。

開發：

```bash
npm test                                                        # 7 個單元測試
swiftc -O bench/encode.swift -o bench/encode && bench/encode    # 編碼測試
```

| 環境變數 | 說明 |
|---|---|
| `MACREACH_LANG` | 選用；`zh…` 為繁體中文，其他為英文 |

## 4. 系統架構

```mermaid
flowchart LR
    U["使用者"] --> CLI["macreach 命令列"]
    CLI --> CHK["設定檢查"]
    CLI --> TS["Tailscale 包裝"]
    CHK --> MAC["這台 Mac 的 RustDesk"]
    CHK --> STUN["公開 STUN 伺服器"]
    TS --> TCLI["Tailscale 命令列"]
    TCLI -->|"直連或中繼"| PEER["另一台裝置"]
```

| 元件 | 職責 |
|---|---|
| `bin/macreach.mjs` | 解析 `doctor`、`path`，輸出文字或 JSON，設定結束碼 |
| `lib/checks.mjs` | 收集 8 項事實，轉成帶修法的結果 |
| `lib/tailscale.mjs` | 找 Tailscale 命令列、解析 status 與 ping、算中位數 |
| `lib/stun.mjs` | 送 STUN 請求、比較對外連接埠、判斷網路類型 |

沒有伺服器，也沒有資料庫。完整元件圖與流程循序圖在[技術簡報](https://chase5ws.com/os/slides/macreach/)；輸出格式、目錄與測試細節在[技術文件](docs/TECHNICAL.md)。

## 5. 安全與限制

- 輸出不含 IP 位址、RustDesk ID 或密碼；只檢查檔案是否存在、程序是否在跑、本機連接埠是否在聽。
- `doctor` 會向 3 個公開 STUN 伺服器送 UDP 測試封包；`path` 透過 Tailscale ping 另一台裝置。
- 連線走 Tailscale，不要在路由器上開 RustDesk 的連接埠。
- 只支援 macOS，RustDesk 必須在 `/Applications`；網路類型只看這台 Mac。
- 量測來自單一地點、單一時間；兩台實機 Tailscale 直連後的延遲還沒量過，編碼測試用合成畫面。

**聲明**：這是獨立的開源專案，與 Tailscale、RustDesk 無關，未經其授權或背書，也不包含它們的程式碼；它只呼叫你已安裝的 Tailscale 命令列。完整說明見[技術文件第 11 節](docs/TECHNICAL.md)。

## 6. 決策樹

每做一個決策就在這棵樹加一個節點：實線是採用的做法，虛線是放棄的做法。

```mermaid
flowchart TD
    G(["目標：遠端操作 Mac 不卡"]) --> D1{{"2026-12-24 瓶頸在哪？"}}
    D1 -->|"採用"| A1["先量：是路徑，不是編碼"]
    A1 --> D2{{"2026-12-24 畫面怎麼傳？"}}
    D2 -->|"採用"| A2["Tailscale + RustDesk，目標直連"]
    D2 -.->|"放棄"| X2A["只靠 RustDesk 公用中繼"]
    D2 -.->|"停止"| X2B["自寫 WebRTC + Swift 遠端桌面"]
    D2 -.->|"排除"| X2C["Cloudflare Tunnel 傳畫面"]
    D2 -.->|"備案"| X2D["Chrome Remote Desktop"]
    A2 --> D3{{"2026-12-24 那要做什麼？"}}
    D3 -->|"採用"| A3["只做檢查與量測：doctor、path"]
    A3 --> D4{{"2026-12-24 叫什麼名字？"}}
    D4 -->|"採用"| A4["macreach"]
    D4 -.->|"改掉"| X4["Crew Remote"]
    A4 --> D5{{"2026-12-24 介面語言與授權？"}}
    D5 -->|"採用"| A5["預設英文、依語系顯示中文，MIT"]
```

| 日期 | 決策 | 原因 |
|---|---|---|
| 2026-12-24 | 先量再做 | 中繼來回約 148 ms、1080p 編碼中位數 7.6 ms：瓶頸在路徑 |
| 2026-12-24 | 不只靠 RustDesk 公用中繼 | 直連失敗時繞到國外，來回約 148 ms（[DECISION.md](docs/DECISION.md)，英文） |
| 2026-12-24 | 停止自寫 WebRTC + Swift 遠端桌面 | 編碼夠快，但鍵盤對應、輸入法、重連與安全要長期維護 |
| 2026-12-24 | 不用 Cloudflare Tunnel 傳畫面 | 實測經洛杉磯，延遲接近中繼 |
| 2026-12-24 | Chrome Remote Desktop 當備案 | 最省事，但沒量過 |
| 2026-12-24 | 採用 Tailscale + RustDesk，只做檢查與量測（`f45f16e`） | 用現成工具、不開對外連接埠、路徑可量 |
| 2026-12-24 | 改名 macreach（`c1f96d9`） | Commit 只記錄改動 |
| 2026-12-24 | 預設英文、依語系顯示中文，MIT 授權（`1cfcc00`） | Commit 只記錄改動 |

## 7. 作者與授權

<p align="center"><a href="https://chase5ws.com"><img src="https://chase5ws.com/assets/brand/author-card.png" width="640" alt="Chase Tseng, Product-minded Software Engineer. Website chase5ws.com, email support@chase5ws.com, LinkedIn linkedin.com/in/chase5ws, GitHub github.com/chase5ws"></a></p>

<p align="center"><sub>授權：MIT（<a href="LICENSE">LICENSE</a>） · Tailscale 與 RustDesk 屬於其各自的擁有者</sub></p>
