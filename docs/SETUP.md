# Setup

## The Mac you want to control

1. Install RustDesk: `brew install --cask rustdesk`
2. In System Settings → Privacy & Security, allow RustDesk under Screen Recording and Accessibility.
3. In RustDesk settings, set a permanent password, install the service and enable direct IP access.
4. Install Tailscale: `brew install --cask tailscale-app`, then open it and sign in.
5. Run `node bin/macreach.mjs doctor`.

## The computer you control it from

1. Install RustDesk and Tailscale from their official sites and sign in to the same Tailscale account.
2. In RustDesk, connect to the Mac's Tailscale IP (it starts with `100.`).

## Check the route

On the Mac, run `node bin/macreach.mjs path <the other device>`. Only "direct" means there is no detour.

## Security

- Do not open RustDesk ports on your router.
- Turn on two-factor sign-in for your Tailscale account and use a long RustDesk password.
- If you lose a device, remove it in the Tailscale admin console.
