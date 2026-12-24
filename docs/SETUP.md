# 設定步驟

## Mac（被控端）

1. 安裝 RustDesk：`brew install --cask rustdesk`
2. 系統設定 → 隱私權與安全性，在「螢幕錄製」和「輔助使用」允許 RustDesk。
3. RustDesk 設定：設固定密碼、安裝服務、允許 IP 直接存取。
4. 安裝 Tailscale：`brew install --cask tailscale-app`，打開後登入。
5. 執行 `node bin/crew-remote.mjs doctor`。

## 另一台電腦（控制端）

1. 從官方網站安裝 RustDesk 和 Tailscale，Tailscale 登入同一個帳號。
2. 在 RustDesk 輸入 Mac 的 Tailscale IP（`100.` 開頭）連線。

## 確認路徑

在 Mac 執行 `node bin/crew-remote.mjs path <另一台的名稱>`。顯示「直連」才代表沒有繞路。

## 安全

- 不在路由器開放 RustDesk 的連接埠。
- Tailscale 登入帳號開啟兩步驟驗證，RustDesk 使用長密碼。
- 裝置遺失時，到 Tailscale 後台移除它。
