import { existsSync } from "node:fs";
import net from "node:net";
import { findCli, parseStatus, run } from "./tailscale.mjs";
import { probeNat } from "./stun.mjs";

const DIRECT_IP_PORT = 21118;

const listening = (port) =>
  new Promise((resolve) => {
    const socket = net.connect({ port, host: "127.0.0.1", timeout: 1000 });
    const done = (value) => { socket.destroy(); resolve(value); };
    socket.on("connect", () => done(true)).on("error", () => done(false)).on("timeout", () => done(false));
  });

const NAT_TEXT = {
  friendly: ["stable outbound port, good for a direct connection", "對外連接埠固定，適合直連"],
  hard: ["outbound port keeps changing, may need a relay", "對外連接埠會變，可能要走中繼"],
  blocked: ["no UDP reply, will probably need a relay", "收不到 UDP 回應，多半要走中繼"],
  unknown: ["only one reply, cannot tell", "只收到一個回應，無法判斷"],
};

export async function gather() {
  const cli = findCli();
  const status = cli ? parseStatus((await run(cli, ["status", "--json"], 10000)).stdout) : null;
  return {
    rustdeskInstalled: existsSync("/Applications/RustDesk.app"),
    rustdeskRunning: (await run("/usr/bin/pgrep", ["-x", "RustDesk"])).ok,
    rustdeskService: existsSync("/Library/LaunchDaemons/com.carriez.RustDesk_service.plist"),
    directIp: await listening(DIRECT_IP_PORT),
    tailscaleInstalled: Boolean(cli),
    tailscaleState: status?.state ?? null,
    peersOnline: status?.peers.filter((p) => p.online).length ?? 0,
    nat: (await probeNat()).verdict,
  };
}

export function evaluate(f, t = (en) => en) {
  return [
    [t("RustDesk is installed", "RustDesk 已安裝"), f.rustdeskInstalled, "brew install --cask rustdesk"],
    [t("RustDesk is running", "RustDesk 執行中"), f.rustdeskRunning, "open -a RustDesk"],
    [t("RustDesk starts at boot", "RustDesk 開機服務"), f.rustdeskService, t("RustDesk settings → install the service", "RustDesk 設定 → 安裝服務")],
    [t("RustDesk accepts direct IP access", "RustDesk 允許 IP 直接連線"), f.directIp, t("RustDesk settings → Security → enable direct IP access", "RustDesk 設定 → 安全 → 允許 IP 直接存取")],
    [t("Tailscale is installed", "Tailscale 已安裝"), f.tailscaleInstalled, "brew install --cask tailscale-app"],
    [t("Tailscale is connected", "Tailscale 已連線"), f.tailscaleState === "Running", t("open Tailscale and sign in", "打開 Tailscale 並登入")],
    [t("Another device is online", "有其他裝置在線"), f.peersOnline > 0, t("install Tailscale on the other computer and sign in to the same account", "在另一台電腦安裝 Tailscale，登入同一個帳號")],
    [`${t("Network: ", "網路類型：")}${t(...NAT_TEXT[f.nat])}`, f.nat === "friendly", t("not always a problem; check the real route with the path command", "不一定要處理；用 path 指令看實際路徑")],
  ].map(([title, ok, fix]) => ({ title, ok, fix: ok ? null : fix }));
}
