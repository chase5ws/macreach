# macreach 技術文件 / Technical Reference

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand/logo-dark.png"><img src="../assets/brand/logo.png" width="128" alt="macreach logo"></picture></p>

檢查 Tailscale＋RustDesk 遠端連線到 Mac 是直連還是走中繼、延遲多少的命令列工具 · A CLI that tells you whether your Tailscale + RustDesk connection to a Mac is direct or relayed, and how slow it is

![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520-339933?logo=nodedotjs&logoColor=white) ![macOS](https://img.shields.io/badge/platform-macOS-000000?logo=apple&logoColor=white) ![dependencies](https://img.shields.io/badge/dependencies-none-brightgreen) ![tests](https://img.shields.io/badge/tests-7%20passing-brightgreen) ![License](https://img.shields.io/badge/license-MIT-blue)

介紹簡報 / Slides: https://chase5ws.com/os/slides/macreach/ · 作者網站 / Author: https://chase5ws.com · 繁體中文精簡版 / Chinese-only short version: [README.zh-TW.md](TECHNICAL.zh-TW.md)

> 這是完整技術文件；使用說明看 [README](../README.md)，技術圖的簡報版在 https://chase5ws.com/os/slides/macreach/ 。 / Full technical reference. For usage see the [README](../README.md); the diagrams are also in the slides.

## 1. 概覽 / Overview

**問題**：遠端操作 Mac 很卡，但 Mac 本身並不忙。查下去發現 RustDesk 直連失敗，畫面改走國外的公用中繼站。光看畫面分不出是 Mac 慢，還是路線繞遠了。

**Problem:** Remote control of a Mac lagged while the Mac itself was idle. The direct RustDesk connection had failed and video went through a public relay overseas. From the screen alone you cannot tell whether the Mac is slow or the route is long.

**解法**：macreach 是一支沒有相依套件的 Node.js 命令列工具，跑在被遠端操作的那台 Mac 上。`doctor` 檢查 RustDesk 與 Tailscale 的安裝與設定，並用 STUN 判斷網路類型；`path` 呼叫 `tailscale ping` 量到另一台裝置的實際路徑，回報直連或中繼，以及延遲中位數。另附一支 Swift 編碼測試，確認瓶頸不在 Mac 的硬體編碼。

**Solution:** macreach is a dependency-free Node.js CLI that runs on the Mac you want to control. `doctor` checks the RustDesk and Tailscale installation and settings and uses STUN to classify the network; `path` runs `tailscale ping` against another device and reports whether the route is direct or relayed, with the median latency. A Swift encoding benchmark is included to confirm the bottleneck is not the Mac's hardware encoder.

**成果**：作者的量測（2026-12，單一地點）顯示瓶頸在網路路徑，不在編碼，所以目標是讓兩台直連。專案始於 2026-12-24，原名 Crew Remote，同日改名 macreach。

**Result:** The author's measurements (December 2026, one location) showed the route, not encoding, was the bottleneck, so the goal is a direct connection. Started 2026-12-24 as Crew Remote and renamed macreach the same day.

| 量測 / Measurement（2026-12，單一地點 / one location） | 結果 / Result |
|---|---|
| Mac 到 RustDesk 公用中繼站來回 / Mac to RustDesk's public relay, round trip | 約 / about 148 ms |
| Mac 到自己網域的 Cloudflare 節點（洛杉磯），建立連線 / Mac to a Cloudflare edge (Los Angeles) on my own domain, connect | 約 / about 148–161 ms |
| 1080p 硬體 H.264 編碼（M4 Pro，模擬畫面） / 1080p hardware H.264 encode (M4 Pro, synthetic frames) | 中位數 / median 7.6 ms |
| 4K 硬體 H.264 編碼（M4 Pro，模擬畫面） / 4K hardware H.264 encode (M4 Pro, synthetic frames) | 中位數 / median 21.4 ms |

> 這是獨立的開源專案，與 Tailscale、RustDesk 無關，也不包含它們的程式碼；它只呼叫你已安裝的 Tailscale 命令列。 / An independent open-source project, not affiliated with Tailscale or RustDesk, and containing none of their code; it only calls the Tailscale CLI you already have installed.

<p align="center"><img src="promo.png" width="80%" alt="Direct route versus a public relay between you and your Mac"></p>

## 2. 功能 / Features

- **設定健檢 / Setup check (`doctor`)** — 8 項檢查：RustDesk 已安裝、執行中、開機服務、允許 IP 直接連線（本機 TCP 21118 有在聽）、Tailscale 已安裝、已連線（`BackendState` 為 `Running`）、有其他裝置在線、網路類型；沒過的每項都附修法 / Eight checks: RustDesk installed, running, boot service, direct IP access (local TCP 21118 listening), Tailscale installed, connected (`BackendState` is `Running`), another device online, and network type; every failure comes with a fix.
- **網路類型判斷 / NAT classification** — 同一個 UDP socket 向 3 個公開 STUN 伺服器送 Binding Request，比較對外連接埠：固定＝`friendly`、會變＝`hard`、沒回應＝`blocked`、只有一個回應＝`unknown` / Sends a STUN Binding Request from one UDP socket to three public STUN servers and compares the mapped ports: same → `friendly`, different → `hard`, none → `blocked`, one reply → `unknown`.
- **路徑量測 / Route measurement (`path`)** — `tailscale ping --until-direct=false -c 8 <device>`，依最後一個回應判斷直連或中繼（DERP 或 peer relay，附中繼區域名稱），並取同類型回應的延遲中位數 / Runs eight Tailscale pings, judges direct vs relayed (DERP or peer relay, with the relay region name) from the last reply, and takes the median latency of replies of that kind.
- **機器可讀輸出 / JSON output** — 兩個指令都可加 `--json` / Both commands accept `--json`.
- **不洩漏資訊 / No sensitive output** — 輸出不含 IP 位址、RustDesk ID 或密碼 / Output never contains IP addresses, RustDesk IDs or passwords.
- **中英文介面 / English and Chinese** — 依系統語言顯示英文或繁體中文，可用 `MACREACH_LANG=en` 或 `zh` 指定 / Follows your locale; set `MACREACH_LANG=en` or `zh` to choose.
- **編碼測試 / Encoding benchmark** — `bench/encode.swift` 用 VideoToolbox 低延遲模式編 1080p（10 Mbps）與 4K（25 Mbps）H.264，各 300 格、60 fps，印出 p50、p95、最大值與實際碼率 / Encodes 300 synthetic frames at 60 fps with VideoToolbox in low-latency mode, at 1080p/10 Mbps and 4K/25 Mbps, and prints p50, p95, max and actual bitrate.
- **零相依 / Zero dependencies** — 只用 Node.js 內建模組（`node:dgram`、`node:net`、`node:child_process`、`node:crypto`、`node:fs`） / Node.js built-ins only.

## 3. 系統架構 / System Architecture

```mermaid
flowchart LR
    U["使用者 / User"] --> CLI["bin/macreach.mjs<br/>doctor / path"]
    CLI --> LANG["lib/lang.mjs<br/>en / zh-TW"]
    CLI --> CHK["lib/checks.mjs<br/>gather + evaluate"]
    CLI --> TS["lib/tailscale.mjs<br/>findCli, parseStatus,<br/>parsePing, summarizePing"]
    CHK --> TS
    CHK --> STUN["lib/stun.mjs<br/>probeNat"]
    subgraph MAC["這台 Mac / This Mac"]
        APP["RustDesk.app<br/>in /Applications"]
        PROC["pgrep -x RustDesk"]
        SVC["LaunchDaemon<br/>com.carriez.RustDesk_service"]
        PORT["127.0.0.1:21118<br/>RustDesk direct IP"]
        TCLI["Tailscale CLI"]
    end
    CHK -->|"exists"| APP
    CHK -->|"exit code"| PROC
    CHK -->|"exists"| SVC
    CHK -->|"TCP connect, 1 s"| PORT
    TS -->|"status --json<br/>ping -c 8"| TCLI
    TCLI -->|"direct / DERP"| PEER["另一台裝置 / Other device"]
    STUN -->|"UDP Binding Request"| PUB["stun.cloudflare.com<br/>stun.l.google.com<br/>global.stun.twilio.com"]
    BENCH["bench/encode.swift"] -->|"VideoToolbox H.264"| ENC["硬體編碼器 / Hardware encoder"]
```

| 元件 / Component | 職責 / Responsibility | 技術 / Tech |
|---|---|---|
| `bin/macreach.mjs` | 解析指令、輸出文字或 JSON、設定結束碼 / Parses commands, prints text or JSON, sets exit codes | Node.js ESM |
| `lib/checks.mjs` | `gather()` 收集 8 項事實，`evaluate()` 轉成帶修法的檢查結果 / Collects facts and turns them into results with fixes | `node:fs`, `node:net` |
| `lib/tailscale.mjs` | 找 Tailscale CLI、解析 `status --json` 與 `ping` 輸出、算中位數 / Finds the CLI, parses status and ping, computes the median | `node:child_process` (`execFile`) |
| `lib/stun.mjs` | 組 STUN Binding Request、解析 XOR-MAPPED-ADDRESS、判斷 NAT / Builds requests, parses mapped ports, classifies NAT | `node:dgram`, `node:crypto` |
| `lib/lang.mjs` | 依環境變數選英文或繁體中文 / Picks English or Traditional Chinese from env | Node.js |
| `bench/encode.swift` | 硬體 H.264 編碼延遲與碼率 / Hardware H.264 latency and bitrate | Swift, VideoToolbox |
| `test/macreach.test.mjs` | 解析與判斷邏輯的單元測試 / Unit tests for parsing and verdict logic | `node:test` |

Tailscale CLI 依序找 `/Applications/Tailscale.app/Contents/MacOS/Tailscale`、`/opt/homebrew/bin/tailscale`、`/usr/local/bin/tailscale`。 / The Tailscale CLI is looked up in that order.

## 4. 主要流程 / Workflow

在 Mac 上先健檢，再量到另一台裝置的路徑。 / Check the Mac, then measure the route to another device.

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant M as macreach
    participant OS as macOS
    participant T as Tailscale CLI
    participant S as Public STUN servers
    participant P as Other device
    U->>M: macreach doctor
    M->>OS: RustDesk.app, pgrep, LaunchDaemon plist
    M->>OS: TCP connect 127.0.0.1:21118
    M->>T: status --json (10 s timeout)
    T-->>M: BackendState, peers online
    M->>S: STUN Binding Request x3 (UDP)
    S-->>M: Mapped ports (3 s timeout)
    M-->>U: 8 results with fixes, exit 0 or 1
    U->>M: macreach path my-device
    M->>T: ping --until-direct=false -c 8 my-device
    T->>P: Ping via DERP or direct
    P-->>T: pong lines
    T-->>M: stdout
    M->>M: parsePing, then summarizePing
    M-->>U: direct / relayed / unreachable + median ms
```

1. `path` 依「最後一個」回應判斷：Tailscale 常先走 DERP 再打洞成功，所以先中繼後直連會判為直連。 / `path` judges by the last reply: Tailscale often starts on DERP and then goes direct, which counts as direct.
2. 中位數只取與最後一個回應同類型（直連或中繼）的延遲；單位 µs、ms、s 都換成 ms。 / The median uses only replies of the same kind as the last one; µs, ms and s are converted to ms.
3. 一個 pong 都沒有就是 `unreachable`。 / No pong at all means `unreachable`.
4. `doctor` 的網路類型只是參考：`friendly` 以外不一定是問題，要用 `path` 看實際路徑。 / The NAT result is a hint only; anything other than `friendly` is not necessarily a problem, so check the real route with `path`.

## 5. 資料模型與介面 / Data Model & Interfaces

沒有伺服器與資料庫；介面是命令列參數、文字或 JSON 輸出與結束碼。 / No server or database; the interfaces are CLI arguments, text or JSON output and exit codes.

**指令 / Commands**

| 指令 / Command | 說明 / Description | 結束碼 / Exit code |
|---|---|---|
| `macreach doctor [--json]` | 檢查這台 Mac 的設定 / Check the setup on this Mac | `0` 全過 / all pass，`1` 有沒過 / any failure |
| `macreach path <device> [--json]` | 量到另一台裝置的路徑與延遲 / Measure the route and latency to another device | `0` direct 或 relayed，`1` unreachable 或找不到 Tailscale / or Tailscale not found |
| `macreach`（無參數 / no arguments） | 顯示用法 / Show usage | `0` |
| 其他指令，或 `path` 沒給裝置 / anything else, or `path` without a device | 顯示用法 / Show usage | `2` |

`<device>` 直接交給 `tailscale ping`，可用 Tailscale 裝置名稱。 / `<device>` is passed straight to `tailscale ping`, so a Tailscale device name works.

**`doctor --json`**（陣列，每項一筆 / an array, one item per check）

```json
[
  { "title": "RustDesk is installed", "ok": true, "fix": null },
  { "title": "RustDesk starts at boot", "ok": false, "fix": "RustDesk settings → install the service" }
]
```

**`path --json`**

```json
{ "verdict": "relayed", "ms": 52, "relay": "hkg" }
```

| 欄位 / Field | 值 / Values |
|---|---|
| `verdict` | `direct`、`relayed`、`unreachable` |
| `ms` | 延遲中位數（毫秒），`unreachable` 時為 `null` / Median latency in ms, `null` when unreachable |
| `relay` | DERP 或 peer relay 的區域名稱，直連時為 `null` / Relay region name, `null` when direct |

**文字輸出 / Text output**

```text
✅ direct, median latency 11 ms
⚠️ relayed (hkg), median latency 52 ms
❌ cannot reach this device
```

**網路類型 / NAT verdicts**

| 值 / Value | 條件 / Condition | 意義 / Meaning |
|---|---|---|
| `friendly` | 2 個以上回應，對外連接埠相同 / two or more replies, same mapped port | 適合直連 / good for a direct connection |
| `hard` | 對外連接埠不同 / mapped ports differ | 可能要走中繼 / may need a relay |
| `blocked` | 沒有回應 / no replies | 多半要走中繼 / will probably need a relay |
| `unknown` | 只有 1 個回應 / one reply | 無法判斷 / cannot tell |

**環境變數 / Environment variables**

| 變數 / Variable | 必填 / Required | 說明 / Description |
|---|---|---|
| `MACREACH_LANG` | 否 / No | `zh…` 為繁體中文，其他為英文；優先於下列系統語言 / `zh…` for Traditional Chinese, anything else English; overrides the locale below |
| `LC_ALL`, `LC_MESSAGES`, `LANG` | 否 / No | 依序讀取，以 `zh` 開頭就用中文 / Read in that order; Chinese if it starts with `zh` |

## 6. 技術棧 / Tech Stack

| 層 / Layer | 技術 / Technology | 選用原因 / Why |
|---|---|---|
| 執行環境 / Runtime | Node.js ≥ 20（`engines`），ESM | 內建 `node:test`、`node:dgram`，不需安裝任何套件 / Built-in test runner and UDP, nothing to install |
| 相依 / Dependencies | 無 / none | 沒有 `node_modules`，clone 下來就能跑 / Runs straight from a clone |
| 遠端桌面 / Remote desktop | RustDesk（外部，未內含 / external, not bundled） | 開源，可用 IP 直接連線 / Open source, supports direct IP access |
| 網路 / Network | Tailscale（外部 CLI / external CLI） | 不開對外連接埠，路徑可量 / No public ports, route can be measured |
| NAT 探測 / NAT probe | 自寫 STUN（RFC 5389 Binding Request） / hand-written STUN | 只需要對外連接埠，不必引入函式庫 / Only the mapped port is needed |
| 編碼測試 / Benchmark | Swift + VideoToolbox | 直接測 macOS 硬體編碼器 / Tests the macOS hardware encoder directly |
| 測試 / Tests | `node:test`, `node:assert/strict` | 內建 / Built in |
| 平台 / Platform | macOS | 檢查的路徑（`/Applications`、`/Library/LaunchDaemons`、`pgrep`）都是 macOS 的 / The paths it checks are macOS paths |

## 7. 目錄結構 / Directory Layout

```text
.
├── bin/
│   └── macreach.mjs        # CLI 進入點：doctor、path、用法 / entry point
├── lib/
│   ├── checks.mjs          # 8 項檢查與修法 / checks and fixes
│   ├── tailscale.mjs       # CLI 搜尋、status 與 ping 解析 / CLI lookup, status and ping parsing
│   ├── stun.mjs            # STUN 請求與 NAT 判斷 / STUN and NAT verdict
│   └── lang.mjs            # 英文或繁體中文 / English or Traditional Chinese
├── bench/
│   └── encode.swift        # 硬體 H.264 編碼測試 / hardware H.264 benchmark
├── test/
│   └── macreach.test.mjs   # 7 個單元測試 / seven unit tests
├── docs/
│   ├── SETUP.md            # 兩台電腦的設定步驟 / setup on both computers
│   ├── DECISION.md         # 為什麼選 Tailscale + RustDesk / why this stack
│   └── promo.png           # 宣傳圖 / promo image
├── assets/brand/           # logo（淺色與深色）/ logo, light and dark
├── package.json            # bin、test 指令、engines / bin, test script, engines
├── README.md
├── README.zh-TW.md
└── LICENSE
```

## 8. 安裝與執行 / Setup & Run

需要 macOS 與 Node.js 20 以上，沒有其他相依套件。 / Requires macOS and Node.js 20 or later; nothing else to install.

```bash
git clone https://github.com/chase5ws/macreach.git && cd macreach
node bin/macreach.mjs doctor
node bin/macreach.mjs path <device>
MACREACH_LANG=zh node bin/macreach.mjs doctor --json
```

**被遠端操作的 Mac / The Mac you want to control**（完整步驟見 / full steps in [docs/SETUP.md](SETUP.md)）

1. `brew install --cask rustdesk`，在「系統設定 → 隱私權與安全性」允許螢幕錄製與輔助使用 / allow Screen Recording and Accessibility in System Settings.
2. RustDesk 設定：永久密碼、安裝服務、允許 IP 直接存取 / RustDesk settings: permanent password, install the service, enable direct IP access.
3. `brew install --cask tailscale-app`，打開並登入 / open it and sign in.
4. 執行 `node bin/macreach.mjs doctor`，照修法處理沒過的項目 / run `doctor` and apply the fixes.

**操作端電腦 / The computer you control it from**: 從官方網站安裝 RustDesk 與 Tailscale，登入同一個 Tailscale 帳號，在 RustDesk 連 Mac 的 Tailscale IP（`100.` 開頭） / install both from their official sites, sign in to the same Tailscale account, and connect RustDesk to the Mac's Tailscale IP (it starts with `100.`).

**確認路徑 / Check the route**: 在 Mac 上執行 `node bin/macreach.mjs path <另一台裝置 / other device>`；只有 `direct` 代表沒有繞路 / only `direct` means there is no detour.

**編碼測試 / Encoding benchmark**

```bash
swiftc -O bench/encode.swift -o bench/encode && bench/encode
```

會先印出螢幕錄製與輔助使用權限狀態，再印 1080p 與 4K 兩行結果；編出的 `bench/encode` 已列在 `.gitignore`。 / It prints the Screen Recording and Accessibility permission state, then one line each for 1080p and 4K; the built binary is git-ignored.

沒有發佈到 npm；`package.json` 有 `bin` 欄位，但本 README 只驗證過 `node bin/macreach.mjs` 這種用法。 / Not published to npm; `package.json` declares a `bin`, but only `node bin/macreach.mjs` has been verified here.

## 9. 測試 / Testing

```bash
npm test    # node --test
```

2026-12-24 在 Node.js v26.15.1 執行：7 個測試全部通過（pass 7、fail 0）。 / Run on 2026-12-24 with Node.js v26.15.1: all 7 tests pass (pass 7, fail 0).

| 測試 / Test | 驗證 / Checks |
|---|---|
| STUN request and reply | Binding Request 為 20 bytes；能從回應解出對外連接埠；太短的封包回傳 `null` / 20-byte request, mapped port decoded, short packet → `null` |
| NAT verdict | `[]`→`blocked`、`[1]`→`unknown`、`[1,1]`→`friendly`、`[1,2]`→`hard` |
| path starts on a relay and becomes direct | 先 DERP 後直連（含 IPv6）判為 `direct`，中位數 11 ms / DERP then direct (incl. IPv6) → `direct`, median 11 ms |
| relayed and unreachable paths | 只有 DERP → `relayed`、區域 `hkg`；沒回應 → `unreachable` / DERP only → `relayed`; no reply → `unreachable` |
| status tolerates bad output | 非 JSON 時狀態為 `Unknown`；能讀出在線裝置 / Bad JSON → `Unknown`; online peers parsed |
| failed checks carry a fix | 沒過的檢查都有修法 / Every failed check has a fix |
| English by default, Chinese for a Chinese locale | 預設英文、`zh_TW` 為中文、`MACREACH_LANG=en` 優先 / English default, Chinese for `zh_TW`, `MACREACH_LANG=en` wins |

測試只涵蓋純函式；`gather()`、`probeNat()`、`measurePath()` 會碰真的系統與網路，沒有自動測試，需在實機上手動執行 `doctor` 與 `path`。 / Tests cover pure functions only; `gather()`, `probeNat()` and `measurePath()` touch the real system and network, have no automated tests, and need a manual run of `doctor` and `path` on a real Mac.

## 10. 部署與 CI/CD / Deployment & CI/CD

```mermaid
flowchart LR
    DEV["本機修改 / Local change"] --> TEST["npm test"]
    TEST --> PUSH["git push to main"]
    PUSH --> GH["GitHub chase5ws/macreach"]
    GH --> CLONE["git clone"]
    CLONE --> RUN["node bin/macreach.mjs"]
```

沒有 GitHub Actions、打包或套件發佈；使用者 clone 後直接用 Node.js 執行。測試在本機跑。 / There are no GitHub Actions, packaging or registry releases; users clone and run with Node.js. Tests run locally.

## 11. 安全與限制 / Security & Limitations

- **不開對外連接埠 / No public ports** — 連線走 Tailscale；不要在路由器上開 RustDesk 的連接埠 / Traffic goes over Tailscale; do not open RustDesk ports on your router.
- **輸出不含敏感資料 / No sensitive output** — 不印 IP、RustDesk ID 或密碼；`path` 只回報判斷、延遲與中繼區域名稱 / No IPs, RustDesk IDs or passwords; `path` reports only the verdict, latency and relay region.
- **不讀設定檔與密碼 / Reads no secrets** — 只檢查檔案是否存在、程序是否在跑、本機連接埠是否在聽 / It only checks whether files exist, a process runs and a local port listens.
- **對外流量 / Outbound traffic** — `doctor` 會向 `stun.cloudflare.com:3478`、`stun.l.google.com:19302`、`global.stun.twilio.com:3478` 送 UDP 測試封包；`path` 透過 Tailscale ping 另一台裝置 / `doctor` sends UDP test packets to those three public STUN servers; `path` pings the other device through Tailscale.
- **帳號安全建議 / Account hygiene** — Tailscale 帳號開兩步驟登入、RustDesk 用長密碼；遺失裝置時到 Tailscale 管理後台移除 / Use two-factor sign-in for Tailscale and a long RustDesk password; remove lost devices in the Tailscale admin console.

**限制 / Limitations**

- 只支援 macOS，檢查的路徑是寫死的（RustDesk 必須在 `/Applications`）。 / macOS only, with fixed paths (RustDesk must be in `/Applications`).
- 網路類型只看這台 Mac；能不能直連也要看另一台電腦的網路。 / The NAT check only sees this Mac; a direct connection also depends on the other computer's network.
- 上面的量測是單一地點、單一時間的結果；兩台實機之間 Tailscale 直連後的延遲還沒量過。 / The measurements above come from one location at one time; latency over a direct Tailscale connection between two real computers has not been measured yet.
- 編碼測試用合成畫面，不是真實螢幕擷取。 / The benchmark encodes synthetic frames, not a real screen capture.

## 12. 開發方法與歷程 / Development Method & History

### 開發方法 / Method

- **先量再做 / Measure first** — 先量中繼延遲、Cloudflare 路徑與硬體編碼，確認瓶頸在路徑後才決定做量測工具，並記在 [docs/DECISION.md](DECISION.md)。 / Relay latency, the Cloudflare route and hardware encoding were measured first; once the route proved to be the bottleneck, the tool was built and the choice recorded in DECISION.md.
- **AI 協作開發 / AI-assisted development** — README 改寫前的 4 個 commit 都帶 `Co-Authored-By: Claude`。 / All four commits before this README rewrite carry a Claude co-author.
- **純函式加測試 / Pure functions with tests** — 解析與判斷（`parsePing`、`summarizePing`、`parseStatus`、`mappedPort`、`natVerdict`、`evaluate`）和系統呼叫分開，可在任何機器上用 `node:test` 測。 / Parsing and verdict logic is kept apart from system calls, so it can be tested anywhere with `node:test`.
- **零相依 / Zero dependencies** — STUN 直接用 `node:dgram` 寫，不引入套件。 / STUN is written directly on `node:dgram`.

### 時間軸 / Timeline

```mermaid
timeline
    title macreach development
    2026-12-24 : Crew Remote - doctor, path, STUN probe, encode benchmark, tests
               : Renamed macreach
               : English interface with zh-TW locale, MIT license
               : Promo image
               : Logo and full technical README
```

### 關鍵決策 / Key Decisions

| 日期 / Date | 決策 / Decision | 原因 / Why | 影響 / Impact |
|---|---|---|---|
| 2026-12-24 | 不只靠 RustDesk 公用中繼 / Not RustDesk's public relay alone | 直連失敗時繞到國外，來回約 148 ms（DECISION.md） / Goes overseas when direct fails, about 148 ms | 目標改為直連 / Aim for a direct connection |
| 2026-12-24 | 停止自寫 WebRTC + Swift 遠端桌面 / Stop writing my own WebRTC + Swift remote desktop | 編碼夠快，但鍵盤對應、輸入法、重連與安全要長期維護 / Encoding is fast enough, but keyboard mapping, input methods, reconnecting and security need long-term work | 保留 `bench/encode.swift` 作為編碼證據 / The benchmark remains as evidence |
| 2026-12-24 | 不用自己網域的 Cloudflare Tunnel 傳畫面 / No video through Cloudflare Tunnel | 實測經洛杉磯，延遲接近中繼 / Measured through Los Angeles, close to the relay | 排除 / Ruled out |
| 2026-12-24 | Chrome Remote Desktop 當備案 / Chrome Remote Desktop as backup | 最省事，但沒量過 / Least effort, not measured | 未整合 / Not integrated |
| 2026-12-24 | 採用 Tailscale + RustDesk（`f45f16e`） / Adopt Tailscale + RustDesk | 用現成工具、不開對外連接埠、路徑可量 / Existing tools, no public ports, measurable route | macreach 檢查與量測這套組合 / macreach checks and measures this stack |
| 2026-12-24 | 改名 macreach（`c1f96d9`） / Rename to macreach | Commit 只記錄改動 / Only the change is recorded | `bin/crew-remote.mjs` → `bin/macreach.mjs` |
| 2026-12-24 | 預設英文、依語系顯示中文，MIT 授權（`1cfcc00`） / English by default with zh locale, MIT license | Commit 只記錄改動 / Only the change is recorded | 新增 `lib/lang.mjs`、`MACREACH_LANG` 與語系測試 / Adds `lib/lang.mjs`, `MACREACH_LANG` and a locale test |

## 13. 術語表 / Glossary

| 術語 / Term | 說明 / Meaning |
|---|---|
| 直連 / Direct | 兩台裝置點對點連線，不經中繼 / Peer-to-peer, no relay |
| 中繼 / Relay | 打洞失敗時由中間伺服器轉送流量 / A server forwards traffic when hole punching fails |
| DERP | Tailscale 的中繼伺服器，ping 輸出顯示為 `via DERP(<region>)` / Tailscale's relay servers |
| Peer relay | Tailscale 由另一台節點轉送，ping 輸出為 `via peer-relay(...)` / Relaying through another Tailscale node |
| NAT | 路由器把內網位址換成對外位址與連接埠 / Router mapping private addresses to a public address and port |
| STUN | 讓裝置得知自己對外位址與連接埠的協定 / Protocol that tells a device its public address and port |
| Binding Request | STUN 的查詢封包（20 bytes 標頭） / STUN query packet |
| XOR-MAPPED-ADDRESS | STUN 回應中以 magic cookie XOR 編碼的對外位址屬性 / Mapped address attribute XOR-ed with the magic cookie |
| IP 直接連線 / Direct IP access | RustDesk 不經 ID 伺服器、直接用 IP 連線的功能（TCP 21118） / RustDesk connecting by IP without its ID server |
| LaunchDaemon | macOS 開機時以系統身分啟動的服務 / macOS service started at boot |
| VideoToolbox | macOS 的硬體影像編解碼框架 / macOS hardware video codec framework |
| p50 / p95 | 第 50、95 百分位數 / 50th and 95th percentile |
| 中位數 / Median | 排序後中間的值 / Middle value after sorting |

## 14. 版本、作者與授權 / Versioning, Author & License

`package.json` 版本 `0.1.0`；沒有 git tag 或 release。 / Version `0.1.0` in `package.json`; no git tags or releases.

- 作者 / Author: Chase Tseng · https://chase5ws.com · GitHub [@chase5ws](https://github.com/chase5ws)
- 專案 / Project: https://github.com/chase5ws/macreach
- 問題與回報 / Questions and bug reports: support@chase5ws.com，或開 issue／PR / or open an issue or PR
- 授權 / License: MIT（見 [LICENSE](../LICENSE)） / MIT (see [LICENSE](../LICENSE))
- Tailscale 與 RustDesk 屬於其各自的擁有者；本專案未經其授權或背書。 / Tailscale and RustDesk belong to their respective owners; this project is not authorized or endorsed by them.
