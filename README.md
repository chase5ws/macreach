# macreach · ver 6

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/brand/logo-dark.png"><img src="assets/brand/logo.png" width="128" alt="macreach logo"></picture></p>

檢查 Tailscale＋RustDesk 遠端連線到 Mac 是直連還是走中繼、延遲多少的命令列工具 · A CLI that tells you whether your Tailscale + RustDesk connection to a Mac is direct or relayed, and how slow it is

![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520-339933?logo=nodedotjs&logoColor=white) ![macOS](https://img.shields.io/badge/platform-macOS-000000?logo=apple&logoColor=white) ![dependencies](https://img.shields.io/badge/dependencies-none-brightgreen) ![tests](https://img.shields.io/badge/tests-7%20passing-brightgreen) ![License](https://img.shields.io/badge/license-MIT-blue)

技術簡報（完整技術圖）/ Tech slides (full diagrams): https://chase5ws.com/os/slides/macreach/ · 技術文件 / Technical reference: [docs/TECHNICAL.md](docs/TECHNICAL.md) · 作者網站 / Author: https://chase5ws.com · 繁體中文 / Chinese only: [README.zh-TW.md](README.zh-TW.md)

## 1. 這是什麼 / What it is

遠端操作 Mac 很卡，但 Mac 本身並不忙。查下去發現 RustDesk 直連失敗，畫面改走國外的公用中繼站。光看畫面分不出是 Mac 慢，還是路線繞遠了。

Remote control of a Mac lagged while the Mac itself was idle. The direct RustDesk connection had failed and video went through a public relay overseas. From the screen alone you cannot tell whether the Mac is slow or the route is long.

macreach 是一支沒有相依套件的 Node.js 命令列工具，跑在被遠端操作的那台 Mac 上：`doctor` 檢查 RustDesk 與 Tailscale 的設定，`path` 量到另一台裝置是直連還是中繼、延遲多少。

macreach is a dependency-free Node.js CLI that runs on the Mac you want to control: `doctor` checks the RustDesk and Tailscale setup, and `path` reports whether the route to another device is direct or relayed, and how slow it is.

> 作者的量測（2026-12，單一地點）：到公用中繼站來回約 148 ms，1080p 硬體編碼中位數 7.6 ms，所以瓶頸在路徑，不在編碼。 / The author's measurements (December 2026, one location): about 148 ms round trip to the public relay and a 7.6 ms median for 1080p hardware encoding, so the route is the bottleneck, not encoding.

<p align="center"><img src="docs/promo.png" width="80%" alt="Direct route versus a public relay between you and your Mac"></p>

## 2. 功能 / Features

| 功能 / Feature | 怎麼用 / How |
|---|---|
| 設定健檢 / Setup check | `macreach doctor`：8 項檢查，沒過的每項都附修法 / Eight checks; every failure comes with a fix |
| 網路類型 / Network type | `doctor` 用 3 個公開 STUN 伺服器判斷 `friendly`、`hard`、`blocked` 或 `unknown` / `doctor` classifies the NAT with three public STUN servers |
| 路徑量測 / Route measurement | `macreach path <device>`：直連或中繼（附中繼區域），以及延遲中位數 / Direct or relayed (with the relay region) and the median latency |
| JSON 輸出 / JSON output | 兩個指令都可加 `--json` / Both commands accept `--json` |
| 中英文 / English and Chinese | 依系統語言顯示；`MACREACH_LANG=en` 或 `zh` 指定 / Follows your locale; set `MACREACH_LANG=en` or `zh` to choose |
| 編碼測試 / Encoding benchmark | `bench/encode.swift` 量 1080p 與 4K 硬體 H.264 編碼延遲 / Measures 1080p and 4K hardware H.264 encode latency |

## 3. 快速啟動 / Quick Start

需要 macOS 與 Node.js 20 以上，沒有其他相依套件。 / Requires macOS and Node.js 20 or later; nothing else to install.

```bash
git clone https://github.com/chase5ws/macreach.git && cd macreach
node bin/macreach.mjs doctor
node bin/macreach.mjs path <device>
```

1. 在被遠端操作的 Mac 上裝好 RustDesk 與 Tailscale（步驟見 [docs/SETUP.md](docs/SETUP.md)）。 / Install RustDesk and Tailscale on the Mac you want to control (steps in [docs/SETUP.md](docs/SETUP.md)).
2. 執行 `doctor`，照修法處理沒過的項目。 / Run `doctor` and apply the fixes it prints.
3. 執行 `path <另一台裝置 / other device>`；只有 `direct` 代表沒有繞路。 / Run `path`; only `direct` means there is no detour.

| 結果 / Result | 意思 / Meaning |
|---|---|
| `✅ direct` | 兩台點對點連線 / Peer-to-peer, no relay |
| `⚠️ relayed (hkg)` | 流量經中繼站轉送，括號是中繼區域 / Traffic goes through a relay; the region is in brackets |
| `❌ cannot reach this device` | 沒有任何回應 / No reply at all |

結束碼 / Exit codes: `doctor` 全過為 `0`、有沒過為 `1`；`path` 連不到或找不到 Tailscale 為 `1`；用法錯誤為 `2`。 / `doctor` exits `0` when all pass and `1` otherwise; `path` exits `1` when unreachable or Tailscale is not found; usage errors exit `2`.

開發 / Development:

```bash
npm test                                                        # 7 個單元測試 / 7 unit tests
swiftc -O bench/encode.swift -o bench/encode && bench/encode    # 編碼測試 / encoding benchmark
```

| 環境變數 / Variable | 說明 / Description |
|---|---|
| `MACREACH_LANG` | 選用；`zh…` 為繁體中文，其他為英文 / Optional; `zh…` for Traditional Chinese, anything else English |

## 4. 系統架構 / Architecture

```mermaid
flowchart LR
    U["使用者<br/>User"] --> CLI["命令列<br/>macreach CLI"]
    CLI --> CHK["設定檢查<br/>Setup checks"]
    CLI --> TS["Tailscale 包裝<br/>Tailscale wrapper"]
    CHK --> MAC["這台 Mac 的 RustDesk<br/>RustDesk on this Mac"]
    CHK --> STUN["公開 STUN 伺服器<br/>Public STUN servers"]
    TS --> TCLI["Tailscale 命令列<br/>Tailscale CLI"]
    TCLI -->|"直連或中繼<br/>direct or relay"| PEER["另一台裝置<br/>Other device"]
```

| 元件 / Component | 職責 / Responsibility |
|---|---|
| `bin/macreach.mjs` | 解析 `doctor`、`path`，輸出文字或 JSON，設定結束碼 / Parses commands, prints text or JSON, sets exit codes |
| `lib/checks.mjs` | 收集 8 項事實，轉成帶修法的結果 / Collects eight facts and turns them into results with fixes |
| `lib/tailscale.mjs` | 找 Tailscale 命令列、解析 status 與 ping、算中位數 / Finds the CLI, parses status and ping, computes the median |
| `lib/stun.mjs` | 送 STUN 請求、比較對外連接埠、判斷網路類型 / Sends STUN requests, compares mapped ports, classifies the NAT |

沒有伺服器，也沒有資料庫。完整元件圖與流程循序圖在[技術簡報](https://chase5ws.com/os/slides/macreach/)；輸出格式、目錄與測試細節在[技術文件](docs/TECHNICAL.md)。 / No server and no database. The full component and sequence diagrams are in the [tech slides](https://chase5ws.com/os/slides/macreach/); output formats, layout and test details are in the [technical reference](docs/TECHNICAL.md).

## 5. 安全與限制 / Security & Limitations

- 輸出不含 IP 位址、RustDesk ID 或密碼；只檢查檔案是否存在、程序是否在跑、本機連接埠是否在聽。 / Output never contains IP addresses, RustDesk IDs or passwords; it only checks whether files exist, a process runs and a local port listens.
- `doctor` 會向 3 個公開 STUN 伺服器送 UDP 測試封包；`path` 透過 Tailscale ping 另一台裝置。 / `doctor` sends UDP test packets to three public STUN servers; `path` pings the other device through Tailscale.
- 連線走 Tailscale，不要在路由器上開 RustDesk 的連接埠。 / Traffic goes over Tailscale; do not open RustDesk ports on your router.
- 只支援 macOS，RustDesk 必須在 `/Applications`；網路類型只看這台 Mac。 / macOS only, and RustDesk must be in `/Applications`; the NAT check only sees this Mac.
- 量測來自單一地點、單一時間；兩台實機 Tailscale 直連後的延遲還沒量過，編碼測試用合成畫面。 / Measurements come from one location at one time; latency over a direct Tailscale connection between two real computers has not been measured, and the benchmark encodes synthetic frames.

**聲明 / Disclaimer**: 這是獨立的開源專案，與 Tailscale、RustDesk 無關，未經其授權或背書，也不包含它們的程式碼；它只呼叫你已安裝的 Tailscale 命令列。完整說明見[技術文件第 11 節](docs/TECHNICAL.md)。 / An independent open-source project, not affiliated with, authorized or endorsed by Tailscale or RustDesk, and containing none of their code; it only calls the Tailscale CLI you already have installed. Full text in [section 11 of the technical reference](docs/TECHNICAL.md).

## 6. 決策樹 / Decision Tree

每做一個決策就在這棵樹加一個節點：實線是採用的做法，虛線是放棄的做法。 / Every decision adds a node here: solid lines are what was chosen, dashed lines what was dropped.

```mermaid
flowchart TD
    G(["目標：遠端操作 Mac 不卡<br/>Goal: remote control of a Mac without lag"]) --> D1{{"2026-12-24 瓶頸在哪？<br/>Where is the bottleneck?"}}
    D1 -->|"採用 chosen"| A1["先量：是路徑，不是編碼<br/>Measure first: the route, not encoding"]
    A1 --> D2{{"2026-12-24 畫面怎麼傳？<br/>How to carry the video?"}}
    D2 -->|"採用 chosen"| A2["Tailscale + RustDesk，目標直連<br/>Tailscale + RustDesk, aim for direct"]
    D2 -.->|"放棄 dropped"| X2A["只靠 RustDesk 公用中繼<br/>RustDesk's public relay alone"]
    D2 -.->|"停止 stopped"| X2B["自寫 WebRTC + Swift 遠端桌面<br/>My own WebRTC + Swift remote desktop"]
    D2 -.->|"排除 ruled out"| X2C["Cloudflare Tunnel 傳畫面<br/>Video through Cloudflare Tunnel"]
    D2 -.->|"備案 backup"| X2D["Chrome Remote Desktop"]
    A2 --> D3{{"2026-12-24 那要做什麼？<br/>Then what to build?"}}
    D3 -->|"採用 chosen"| A3["只做檢查與量測：doctor、path<br/>Only check and measure: doctor, path"]
    A3 --> D4{{"2026-12-24 叫什麼名字？<br/>What name?"}}
    D4 -->|"採用 chosen"| A4["macreach"]
    D4 -.->|"改掉 renamed"| X4["Crew Remote"]
    A4 --> D5{{"2026-12-24 介面語言與授權？<br/>Interface language and licence?"}}
    D5 -->|"採用 chosen"| A5["預設英文、依語系顯示中文，MIT<br/>English by default, Chinese by locale, MIT"]
```

| 日期 / Date | 決策 / Decision | 原因 / Why |
|---|---|---|
| 2026-12-24 | 先量再做 / Measure first | 中繼來回約 148 ms、1080p 編碼中位數 7.6 ms：瓶頸在路徑 / About 148 ms to the relay and a 7.6 ms encode median: the route is the bottleneck |
| 2026-12-24 | 不只靠 RustDesk 公用中繼 / Not RustDesk's public relay alone | 直連失敗時繞到國外，來回約 148 ms（[DECISION.md](docs/DECISION.md)） / Goes overseas when direct fails, about 148 ms |
| 2026-12-24 | 停止自寫 WebRTC + Swift 遠端桌面 / Stop writing my own WebRTC + Swift remote desktop | 編碼夠快，但鍵盤對應、輸入法、重連與安全要長期維護 / Encoding is fast enough, but keyboard mapping, input methods, reconnecting and security need long-term work |
| 2026-12-24 | 不用 Cloudflare Tunnel 傳畫面 / No video through Cloudflare Tunnel | 實測經洛杉磯，延遲接近中繼 / Measured through Los Angeles, close to the relay |
| 2026-12-24 | Chrome Remote Desktop 當備案 / Chrome Remote Desktop as backup | 最省事，但沒量過 / Least effort, not measured |
| 2026-12-24 | 採用 Tailscale + RustDesk，只做檢查與量測（`f45f16e`） / Adopt Tailscale + RustDesk; only check and measure | 用現成工具、不開對外連接埠、路徑可量 / Existing tools, no public ports, measurable route |
| 2026-12-24 | 改名 macreach（`c1f96d9`） / Rename to macreach | Commit 只記錄改動 / Only the change is recorded |
| 2026-12-24 | 預設英文、依語系顯示中文，MIT 授權（`1cfcc00`） / English by default with zh locale, MIT licence | Commit 只記錄改動 / Only the change is recorded |

## 7. 作者與授權 / Author & License

<p align="center"><a href="https://chase5ws.com"><img src="https://chase5ws.com/assets/brand/author-card.png" width="640" alt="Chase Tseng, Product-minded Software Engineer. Website chase5ws.com, email support@chase5ws.com, LinkedIn linkedin.com/in/chase5ws, GitHub github.com/chase5ws"></a></p>

<p align="center"><sub>授權 / License: MIT（<a href="LICENSE">LICENSE</a>） · Tailscale 與 RustDesk 屬於其各自的擁有者 / Tailscale and RustDesk belong to their respective owners · 標題的 ver N = 人為 commit 數 / ver N in the title counts human commits</sub></p>
