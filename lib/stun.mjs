import dgram from "node:dgram";
import { randomBytes } from "node:crypto";

const COOKIE = 0x2112a442;
const XOR_MAPPED_ADDRESS = 0x0020;

export const SERVERS = [
  ["stun.cloudflare.com", 3478],
  ["stun.l.google.com", 19302],
  ["global.stun.twilio.com", 3478],
];

export function bindingRequest(id = randomBytes(12)) {
  const head = Buffer.alloc(8);
  head.writeUInt16BE(1, 0);
  head.writeUInt32BE(COOKIE, 4);
  return Buffer.concat([head, id]);
}

export function mappedPort(message) {
  if (message.length < 20 || message.readUInt16BE(0) !== 0x0101) return null;
  let i = 20;
  while (i + 4 <= message.length) {
    const type = message.readUInt16BE(i);
    const length = message.readUInt16BE(i + 2);
    if (type === XOR_MAPPED_ADDRESS && i + 8 <= message.length) return message.readUInt16BE(i + 6) ^ (COOKIE >>> 16);
    i += 4 + length + ((4 - (length % 4)) % 4);
  }
  return null;
}

export function natVerdict(ports) {
  if (ports.length === 0) return "blocked";
  if (ports.length === 1) return "unknown";
  return new Set(ports).size === 1 ? "friendly" : "hard";
}

export async function probeNat({ servers = SERVERS, timeout = 3000 } = {}) {
  const socket = dgram.createSocket("udp4");
  const pending = new Map();
  const samples = [];
  socket.on("message", (message) => {
    const id = message.subarray(8, 20).toString("hex");
    const sent = pending.get(id);
    const port = mappedPort(message);
    if (!sent || port === null) return;
    pending.delete(id);
    samples.push({ server: sent.host, ms: Math.round(performance.now() - sent.at), port });
  });
  socket.on("error", () => {});
  await new Promise((resolve) => socket.bind(0, resolve));
  for (const [host, port] of servers) {
    const id = randomBytes(12);
    pending.set(id.toString("hex"), { host, at: performance.now() });
    socket.send(bindingRequest(id), port, host, () => {});
  }
  const deadline = Date.now() + timeout;
  while (pending.size && Date.now() < deadline) await new Promise((r) => setTimeout(r, 50));
  socket.close();
  return { verdict: natVerdict(samples.map((s) => s.port)), samples: samples.map(({ server, ms }) => ({ server, ms })) };
}
