# Crew Remote

用 Tailscale＋RustDesk 遠端操作自己的 Mac，並用數據確認連線走的是直連還是繞路。
Remote access to my own Mac with Tailscale + RustDesk, plus a small CLI that checks the setup and measures whether the path is direct or relayed.

> 遠端桌面由 [RustDesk](https://github.com/rustdesk/rustdesk) 提供，網路由 [Tailscale](https://github.com/tailscale/tailscale) 提供。這個 repo 是檢查與量測工具，不包含、也沒有修改它們的程式碼。
> RustDesk provides the remote desktop and Tailscale the network. This repo contains only the checking and measuring tool, none of their code.

## 為什麼做 / Why

遠端操作很卡，但 Mac 本身並不忙。查下去發現兩台電腦直連失敗，畫面繞到國外的公用中繼站。
Remote control lagged while the Mac was idle: the direct connection had failed, so video went through a public relay overseas.

| 量測（2026-12，單一地點） | 結果 |
|---|---|
| Mac 到 RustDesk 公用中繼站來回 | 約 148 ms |
| Mac 到自己網域的 Cloudflare 節點（洛杉磯），建立連線 | 約 148–161 ms |
| 1080p 硬體 H.264 編碼（M4 Pro，模擬畫面） | 中位數 7.6 ms |
| 4K 硬體 H.264 編碼（M4 Pro，模擬畫面） | 中位數 21.4 ms |

瓶頸在網路路徑，不在編碼，所以重點是讓兩台直連。
The bottleneck is the network path, not encoding, so the goal is a direct connection.

## 架構 / Architecture

```mermaid
flowchart LR
  PC["另一台電腦<br/>RustDesk"] <-->|"Tailscale 直連（WireGuard）"| MAC["Mac<br/>RustDesk"]
  PC -.->|"無法直連時"| RELAY["Tailscale 中繼（DERP）"] -.-> MAC
```

## 使用 / Usage

需要 macOS 與 Node.js 20 以上，沒有其他相依套件。Requires macOS and Node.js 20+, no dependencies.

```bash
node bin/crew-remote.mjs doctor
node bin/crew-remote.mjs path <裝置名稱>
```

- `doctor`：檢查 RustDesk、開機服務、IP 直接連線、Tailscale 與網路類型，沒過的附上修法。會向公開的 STUN 伺服器送出測試封包。
- `path`：量到另一台裝置的路徑，顯示直連或中繼，以及延遲中位數。
- 兩者都可加 `--json`。輸出不含 IP、RustDesk ID 或密碼。

設定步驟見 [docs/SETUP.md](docs/SETUP.md)，方案比較見 [docs/DECISION.md](docs/DECISION.md)。

## 測試 / Tests

```bash
npm test
```

編碼測試 / Encoding benchmark：`swiftc -O bench/encode.swift -o bench/encode && bench/encode`

## 目前狀態 / Status

- 已完成：檢查工具、路徑量測、編碼測試。
- 尚未驗證：Tailscale 直連後的實際延遲，兩台都設定好後補上。
