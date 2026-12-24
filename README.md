# macreach

[繁體中文](README.zh-TW.md)

Is your remote Mac slow because of the Mac, or because of the route to it? macreach checks a [Tailscale](https://github.com/tailscale/tailscale) + [RustDesk](https://github.com/rustdesk/rustdesk) setup and tells you whether the connection is direct or relayed, and how slow it is.

An independent open-source project, not affiliated with Tailscale or RustDesk. It contains none of their code.

## Why

Remote control lagged while the Mac was idle. The direct connection had failed, so video went through a public relay overseas.

| Measurement (December 2026, one location) | Result |
|---|---|
| Mac to RustDesk's public relay, round trip | about 148 ms |
| Mac to a Cloudflare edge (Los Angeles) on my own domain, connect | about 148–161 ms |
| 1080p hardware H.264 encode (M4 Pro, synthetic frames) | median 7.6 ms |
| 4K hardware H.264 encode (M4 Pro, synthetic frames) | median 21.4 ms |

The route was the bottleneck, not encoding, so the goal is a direct connection.

## Use

Requires macOS and Node.js 20 or later. No dependencies.

```bash
git clone https://github.com/chase5ws/macreach.git && cd macreach
node bin/macreach.mjs doctor
node bin/macreach.mjs path <device>
```

- `doctor` checks RustDesk, its boot service, direct IP access, Tailscale and your network type, with a fix for each failure. It sends a test packet to public STUN servers.
- `path` measures the route to another device: direct or relayed, with the median latency.
- Both take `--json`. Output never contains IP addresses, RustDesk IDs or passwords.
- Text follows your locale (English or Traditional Chinese); set `MACREACH_LANG=en` or `zh` to choose.

See [docs/SETUP.md](docs/SETUP.md) for the setup and [docs/DECISION.md](docs/DECISION.md) for the alternatives.

## Test

```bash
npm test
swiftc -O bench/encode.swift -o bench/encode && bench/encode   # encoding benchmark
```

## Status

The checks, route measurement and benchmark work. Latency over a direct Tailscale connection between two real computers has not been measured yet.

## License

[MIT](LICENSE)
