# File Receiver

An anonymous, secure file receiver application built on Cloudflare Workers and R2.
Features a glassmorphism UI, direct R2 uploads, and an optional Admin UI.

## Setup

1.  **Dependencies**:
    ```bash
    npm install
    ```

2.  **R2 Bucket**:
    Create an R2 bucket named `file-receiver-bucket` (or update `wrangler.jsonc`).

3.  **Development**:
    ```bash
    npm run dev
    ```

## Deployment

```bash
npm run deploy
```

## Admin Interface

The admin interface is available at `/admin`.
**By default, it is DISABLED.**

To enable it, you must securely set the `ADMIN_PASSWORD` secret:

```bash
npx wrangler secret put ADMIN_PASSWORD
```

Enter your desired password when prompted.
If this secret is not set, the `/admin` route will return a 404 or disabled message, protecting your files.
