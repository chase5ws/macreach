# Why Tailscale + RustDesk

| Option | Decision | Reason |
|---|---|---|
| RustDesk's public relay only | No | Goes overseas when a direct connection fails, about 148 ms round trip |
| Writing my own (WebRTC + Swift) | Stopped | Encoding is fast enough, but keyboard mapping, input methods, reconnecting and security need long-term work |
| Video through my own domain (Cloudflare Tunnel) | No | Measured through Los Angeles, with latency close to the relay |
| Chrome Remote Desktop | Backup | Least effort, not measured |
| Tailscale + RustDesk | Yes | Uses existing tools, opens no public ports, and the route can be measured |

A stable outbound port on the Mac makes a direct connection likely, but the other computer's network matters too.
