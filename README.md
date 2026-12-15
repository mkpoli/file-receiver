# File Receiver

A lightweight file and folder dropbox built on Cloudflare Workers, R2, and Durable Objects.

Senders drop, paste, or pick files and folders of any size in the browser and receive a unique Reference ID for each upload. Files stream directly to R2 without hitting Worker memory limits, and an optional pull daemon mirrors completed uploads to a local machine over WebSocket notifications.

## Features

- **Files and folders:** Single files, multi-file batches, and nested folders via file picker, drag-and-drop, or clipboard paste with relative paths preserved.
- **Large-file multipart uploads:** Files ≥ 8 MiB automatically use R2 multipart uploads with 8 MiB parts (scaling up dynamically past ~78 GiB up to R2's ~4.75 TiB ceiling), stall detection, exponential-backoff retries, and `pagehide` cleanup of aborted sessions.
- **Upload history:** Persists recent uploads, per-file batch progress, and Reference IDs in `localStorage`.
- **Abuse protection:** Optional Cloudflare Turnstile verification (one check per upload or folder batch) and per-IP rate limiting.
- **Admin console (`/admin`):** Optional password-protected archive browser with image previews, downloads, per-file deletion, and bulk clear-all. Disabled by default until `ADMIN_PASSWORD` is configured.
- **Local pull daemon (`daemon/`):** Optional Bun + `rclone` client that subscribes to `/api/events` over WebSocket and mirrors new uploads into a local folder with deliver-once tracking.

## Architecture

- **Worker (`src/index.ts`, `src/multipart.ts`, `src/ui.ts`):** Hono app serving the upload UI, admin console, single-PUT endpoint (`/api/upload`), multipart endpoints (`/api/mpu`), batch endpoints (`/api/batches`), and authenticated WebSocket event stream (`/api/events`).
- **R2 (`BUCKET`):** Stores uploaded objects under `<uuid>-<filename>` or `<uuid>-<batch-name>/<relative-path>`, with NTFS-safe filename sanitization.
- **Durable Object (`FileHub`):** Coordinates multi-file batch reservations/completions with automatic expiration cleanup and broadcasts completed uploads to connected pull clients.

## Setup

### 1. Install dependencies

```sh
bun install
```

### 2. Create an R2 bucket

```sh
bunx wrangler r2 bucket create file-receiver-bucket
```

Update `wrangler.jsonc` to match your bucket name, custom domain route, and `TURNSTILE_HOSTNAMES`.

### 3. Configure secrets

Set only the secrets for the features you want enabled:

```sh
# Optional: enable /admin console (disabled if unset)
bunx wrangler secret put ADMIN_PASSWORD

# Optional: enable Cloudflare Turnstile gating (ungated if unset, useful for local dev)
bunx wrangler secret put TURNSTILE_SITE_KEY
bunx wrangler secret put TURNSTILE_SECRET

# Optional: enable /api/events WebSocket stream for the pull daemon
bunx wrangler secret put PULL_TOKEN
```

## Development & Testing

```sh
# Run unit tests
bun test

# Type-check Worker sources
bun run typecheck

# Start local dev server (local R2 + Durable Objects)
bun run dev
```

## Deployment

```sh
bun run deploy
```

## Local Pull Daemon

See [daemon/README.md](daemon/README.md) for configuring the optional WebSocket + `rclone` sync service.

## License

[MIT](LICENSE)
