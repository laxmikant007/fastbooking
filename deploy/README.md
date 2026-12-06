# Deploy — FastBooking backend on hermes-1 (Cloudflare Tunnel)

Self-contained Docker stack, co-hosted on the existing Oracle ARM box without affecting Hermes.

## Topology
- `fastbooking-mongo` (single-node replica set — transactions), `fastbooking-redis`, `fastbooking-api`
  (built ARM-native), `fastbooking-cloudflared` (tunnel).
- Everything on the `fastbooking-net` network, memory-capped, loopback-bound. **No open ports, no OCI
  load balancer** → no new bill and no change to the shared firewall.
- Public URL `https://fastbooking-api.laxmikant.online` via Cloudflare Tunnel.

## One-time setup on the server (`~/fastbooking`)
```bash
git clone https://github.com/laxmikant007/fastbooking.git ~/fastbooking
cd ~/fastbooking
cp backend/.env.example backend/.env     # fill MONGODB_URI(local), JWT_SECRET, Stripe, Resend…
echo "CF_TUNNEL_TOKEN=<token from Cloudflare Zero Trust>" > deploy/.env
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env up -d --build
```

## Cloudflare Tunnel (remotely-managed)
1. Cloudflare **Zero Trust → Networks → Tunnels → Create tunnel → Cloudflared** → copy the **token**.
2. Add a **Public Hostname**: `fastbooking-api.laxmikant.online` → `http://fastbooking-api:5000`.
   (Cloudflare creates the proxied DNS record automatically.)
3. Put the token in `deploy/.env` as `CF_TUNNEL_TOKEN=…` and `docker compose … up -d cloudflared`.

## CI/CD
`.github/workflows/deploy.yml` runs the 39-test suite on every push to `main`; on green it SSHes here and
`docker compose … up -d --build api` (native ARM build), then health-checks `/api/health`.
Secrets: `DEPLOY_SSH_KEY`, `DEPLOY_HOST`, `DEPLOY_USER`.

## Safety
- Never run `docker system prune` / `docker compose down` outside this project — Hermes shares the daemon.
- `docker compose -p fastbooking ...` only ever touches our containers.
