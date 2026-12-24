import { existsSync } from "node:fs";
import { execFile } from "node:child_process";

const APP_CLI = "/Applications/Tailscale.app/Contents/MacOS/Tailscale";
const CANDIDATES = [APP_CLI, "/opt/homebrew/bin/tailscale", "/usr/local/bin/tailscale"];

export const findCli = () => CANDIDATES.find((path) => existsSync(path)) ?? null;

export const run = (file, args, timeout = 60000) =>
  new Promise((resolve) => execFile(file, args, { timeout }, (error, stdout) => resolve({ ok: !error, stdout })));

export function parseStatus(text) {
  try {
    const status = JSON.parse(text);
    return {
      state: status.BackendState ?? "Unknown",
      peers: Object.values(status.Peer ?? {}).map((p) => ({ name: p.HostName, os: p.OS, online: Boolean(p.Online) })),
    };
  } catch {
    return { state: "Unknown", peers: [] };
  }
}

export function parsePing(text) {
  const hops = [];
  for (const line of text.split("\n")) {
    const match = line.match(/^pong from .* via (\S+) in ([\d.]+)(µs|ms|s)\b/);
    if (!match) continue;
    const relay = match[1].match(/^(?:DERP|peer-relay)\((.*)\)/);
    const scale = { "µs": 0.001, ms: 1, s: 1000 }[match[3]];
    hops.push({ direct: !relay, relay: relay?.[1] ?? null, ms: Number(match[2]) * scale });
  }
  return hops;
}

export function summarizePing(hops) {
  if (!hops.length) return { verdict: "unreachable", ms: null, relay: null };
  const last = hops.at(-1);
  const same = hops.filter((h) => h.direct === last.direct).map((h) => h.ms).sort((a, b) => a - b);
  return { verdict: last.direct ? "direct" : "relayed", ms: same[Math.floor(same.length / 2)], relay: last.relay };
}

export async function measurePath(cli, peer) {
  const { stdout } = await run(cli, ["ping", "--until-direct=false", "-c", "8", peer]);
  return summarizePing(parsePing(stdout));
}
