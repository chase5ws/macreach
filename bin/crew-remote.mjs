#!/usr/bin/env node
import { evaluate, gather } from "../lib/checks.mjs";
import { findCli, measurePath } from "../lib/tailscale.mjs";

const [command, ...rest] = process.argv.slice(2);
const json = rest.includes("--json");

if (command === "doctor") {
  const results = evaluate(await gather());
  if (json) console.log(JSON.stringify(results, null, 2));
  else for (const r of results) console.log(`${r.ok ? "✅" : "❌"} ${r.title}${r.fix ? `\n   → ${r.fix}` : ""}`);
  process.exitCode = results.every((r) => r.ok) ? 0 : 1;
} else if (command === "path" && rest[0] && !rest[0].startsWith("-")) {
  const cli = findCli();
  if (!cli) {
    console.error("找不到 Tailscale，先執行 crew-remote doctor");
    process.exitCode = 1;
  } else {
    const result = await measurePath(cli, rest[0]);
    const text = {
      direct: `✅ 直連，延遲中位數 ${result.ms} 毫秒`,
      relayed: `⚠️ 走中繼（${result.relay}），延遲中位數 ${result.ms} 毫秒`,
      unreachable: "❌ 連不到這台裝置",
    }[result.verdict];
    console.log(json ? JSON.stringify(result) : text);
    process.exitCode = result.verdict === "unreachable" ? 1 : 0;
  }
} else {
  console.log("用法：\n  crew-remote doctor [--json]         檢查這台 Mac 的設定\n  crew-remote path <裝置名稱> [--json]  量到另一台的路徑與延遲");
  process.exitCode = command ? 2 : 0;
}
