import test from "node:test";
import assert from "node:assert/strict";
import { bindingRequest, mappedPort, natVerdict } from "../lib/stun.mjs";
import { parsePing, parseStatus, summarizePing } from "../lib/tailscale.mjs";
import { evaluate } from "../lib/checks.mjs";
import { translator } from "../lib/lang.mjs";

const reply = (port) => {
  const b = Buffer.alloc(40);
  b.writeUInt16BE(0x0101, 0);
  b.writeUInt16BE(0x8022, 20);
  b.writeUInt16BE(3, 22);
  b.writeUInt16BE(0x0020, 28);
  b.writeUInt16BE(8, 30);
  b.writeUInt16BE(port ^ 0x2112, 34);
  return b;
};

test("STUN request and reply", () => {
  assert.equal(bindingRequest().length, 20);
  assert.equal(mappedPort(reply(49883)), 49883);
  assert.equal(mappedPort(Buffer.alloc(4)), null);
});

test("NAT verdict", () => {
  assert.deepEqual([[], [1], [1, 1], [1, 2]].map(natVerdict), ["blocked", "unknown", "friendly", "hard"]);
});

test("path starts on a relay and becomes direct", () => {
  const hops = parsePing("pong from pc (100.64.0.2) via DERP(tok) in 41ms\npong from pc (100.64.0.2) via 192.0.2.7:41641 in 9ms\npong from pc (100.64.0.2) via [2001:db8::1]:41641 in 11ms\n");
  assert.equal(hops.length, 3);
  assert.deepEqual(summarizePing(hops), { verdict: "direct", ms: 11, relay: null });
});

test("relayed and unreachable paths", () => {
  assert.deepEqual(summarizePing(parsePing("pong from pc (100.64.0.2) via DERP(hkg) in 52ms\ndirect connection not established")), { verdict: "relayed", ms: 52, relay: "hkg" });
  assert.equal(summarizePing(parsePing("no reply")).verdict, "unreachable");
});

test("status tolerates bad output", () => {
  assert.equal(parseStatus("oops").state, "Unknown");
  assert.equal(parseStatus('{"BackendState":"Running","Peer":{"k":{"HostName":"pc","OS":"windows","Online":true}}}').peers[0].online, true);
});

test("failed checks carry a fix", () => {
  const facts = { rustdeskInstalled: true, rustdeskRunning: true, rustdeskService: false, directIp: true, tailscaleInstalled: true, tailscaleState: "NeedsLogin", peersOnline: 0, nat: "friendly" };
  const failed = evaluate(facts).filter((r) => !r.ok);
  assert.equal(failed.length, 3);
  assert.ok(failed.every((r) => r.fix));
});

test("English by default, Chinese for a Chinese locale", () => {
  const facts = { rustdeskInstalled: false, nat: "hard", peersOnline: 0 };
  const text = (env) => evaluate(facts, translator(env)).flatMap((r) => [r.title, r.fix ?? ""]).join(" ");
  assert.doesNotMatch(text({ LANG: "en_US.UTF-8" }), /[一-龥]/);
  assert.match(text({ LANG: "zh_TW.UTF-8" }), /已安裝/);
  assert.doesNotMatch(text({ LANG: "zh_TW.UTF-8", MACREACH_LANG: "en" }), /[一-龥]/);
});
