import { DurableObject } from "cloudflare:workers";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { getHtml, getAdminHtml } from "./ui";

type Bindings = {
  BUCKET: R2Bucket;
  RATE_LIMITER: any;
  ADMIN_PASSWORD: string;
  PULL_TOKEN: string;
  FILE_HUB: DurableObjectNamespace;
  TURNSTILE_SECRET: string;
  TURNSTILE_SITE_KEY: string;
  TURNSTILE_HOSTNAMES: string;
};

// R2 multipart: parts of 64MiB, at most 10,000 parts per object — the object
// ceiling is ~4.75TiB and the part size grows only past 640GiB.
const PART_BYTES = 64 * 1024 * 1024;
const MAX_PARTS = 10000;

function partSizeFor(size: number): number {
  if (size <= MAX_PARTS * PART_BYTES) return PART_BYTES;
  const mib = 1024 * 1024;
  return Math.ceil(size / MAX_PARTS / mib) * mib;
}

// Canonical siteverify: success, expected action, approved frontend hostname.
// Without TURNSTILE_SECRET configured the endpoints run ungated (local dev).
async function passesTurnstile(env: Bindings, token: string | undefined, ip: string | undefined): Promise<boolean> {
  if (!env.TURNSTILE_SECRET) return true;
  if (!token || token.length > 2048) return false;
  const hostnames = new Set(
    (env.TURNSTILE_HOSTNAMES ?? "")
      .split(",")
      .map((h) => h.trim())
      .filter(Boolean),
  );
  if (hostnames.size === 0) return false;
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: token,
        ...(ip ? { remoteip: ip } : {}),
      }),
    });
    if (!r.ok) return false;
    const result: { success?: boolean; action?: string; hostname?: string } = await r.json();
    return result.success === true && result.action === "upload" && hostnames.has(result.hostname ?? "");
  } catch {
    return false;
  }
}

function decodeFileName(raw: string | undefined): string {
  if (!raw) return "file";
  try {
    return sanitizeFileName(decodeURIComponent(raw));
  } catch {
    return sanitizeFileName(raw);
  }
}

function clientKey(c: { req: { header(name: string): string | undefined } }): string | undefined {
  return c.req.header("cf-connecting-ip") || undefined;
}

// Object keys map straight onto Windows filenames by the local sync, so the
// sender's name is reduced to an NTFS-safe form before it reaches R2.
function sanitizeFileName(raw: string): string {
  let name = raw.split(/[\\/]/).pop() ?? "";
  name = name
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[. ]+$/, "");
  const stem = name.replace(/\.[^.]*$/, "");
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(stem)) {
    name = `_${name}`;
  }
  if (name.length > 120) {
    const dot = name.lastIndexOf(".");
    name = dot > name.length - 16 ? name.slice(0, 104) + name.slice(dot) : name.slice(0, 120);
  }
  return name || "file";
}

// The Worker is the only writer of the bucket, so it is also the event source:
// every completed upload is broadcast to connected pull clients.
export class FileHub extends DurableObject<Bindings> {
  constructor(ctx: DurableObjectState, env: Bindings) {
    super(ctx, env);
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("expected websocket", { status: 400 });
    }
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  async broadcast(message: unknown): Promise<void> {
    for (const ws of this.ctx.getWebSockets()) {
      if (isAuthed(ws)) ws.send(JSON.stringify(message));
    }
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (isAuthed(ws)) return;
    if (typeof message !== "string") {
      ws.close(4000, "expected text");
      return;
    }
    let parsed: { auth?: string };
    try {
      parsed = JSON.parse(message);
    } catch {
      ws.close(4000, "expected JSON");
      return;
    }
    if (this.env.PULL_TOKEN && parsed.auth === this.env.PULL_TOKEN) {
      ws.serializeAttachment({ authed: true });
      ws.send(JSON.stringify({ type: "ready" }));
    } else {
      ws.close(4001, "unauthorized");
    }
  }

  async webSocketClose(): Promise<void> {}
  async webSocketError(): Promise<void> {}
}

function isAuthed(ws: WebSocket): boolean {
  try {
    return (ws.deserializeAttachment() as { authed?: boolean } | null)?.authed === true;
  } catch {
    return false;
  }
}

function hubStub(env: Bindings) {
  return env.FILE_HUB.get(env.FILE_HUB.idFromName("hub")) as unknown as {
    fetch(input: Request): Promise<Response>;
    broadcast(message: unknown): Promise<void>;
  };
}

const app = new Hono<{ Bindings: Bindings }>();

app.use("/api/*", cors());

app.get("/", (c) => {
  return c.html(getHtml(c.env.TURNSTILE_SITE_KEY));
});

app.get("/admin", (c) => {
  if (!c.env.ADMIN_PASSWORD) {
    return c.text("Admin interface is disabled. Please set ADMIN_PASSWORD secret.", 404);
  }
  return c.html(getAdminHtml());
});

app.get("/api/events", (c) => {
  if (!c.env.PULL_TOKEN) {
    return c.text("Event stream is disabled. Please set PULL_TOKEN secret.", 404);
  }
  return hubStub(c.env).fetch(c.req.raw);
});

app.get("/api/files", async (c) => {
  if (!c.env.ADMIN_PASSWORD) {
    return c.json({ error: "Admin disabled" }, 404);
  }
  const password = c.req.header("X-Admin-Password");
  if (password !== c.env.ADMIN_PASSWORD) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const listed = await c.env.BUCKET.list();
  return c.json({ files: listed.objects });
});

app.get("/api/files/:key", async (c) => {
  if (!c.env.ADMIN_PASSWORD) {
    return c.json({ error: "Admin disabled" }, 404);
  }
  const password = c.req.header("X-Admin-Password");
  if (password !== c.env.ADMIN_PASSWORD) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const key = c.req.param("key");
  const object = await c.env.BUCKET.get(key);

  if (!object) {
    return c.json({ error: "File not found" }, 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);

  return new Response(object.body, {
    headers,
  });
});

app.delete("/api/files/:key", async (c) => {
  if (!c.env.ADMIN_PASSWORD) {
    return c.json({ error: "Admin disabled" }, 404);
  }
  const password = c.req.header("X-Admin-Password");
  if (password !== c.env.ADMIN_PASSWORD) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const key = c.req.param("key");
  await c.env.BUCKET.delete(key);
  return c.json({ success: true });
});

// Empties the whole archive in 1000-object batches. The local mirror is the
// daemon's business and never touched from here.
app.delete("/api/files", async (c) => {
  if (!c.env.ADMIN_PASSWORD) {
    return c.json({ error: "Admin disabled" }, 404);
  }
  const password = c.req.header("X-Admin-Password");
  if (password !== c.env.ADMIN_PASSWORD) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  let deleted = 0;
  let cursor: string | undefined;
  do {
    const page = await c.env.BUCKET.list({ limit: 1000, cursor });
    if (page.objects.length > 0) {
      await c.env.BUCKET.delete(page.objects.map((o) => o.key));
      deleted += page.objects.length;
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return c.json({ success: true, deleted });
});

// Small files: one streaming PUT. Size is uncapped; R2 itself rejects a
// single put above 5GiB, and the page routes anything large to /api/mpu.
app.put("/api/upload", async (c) => {
  const contentLength = parseInt(c.req.header("content-length") ?? "", 10);
  if (contentLength === 0) {
    return c.json({ error: "The selected file is empty." }, 400);
  }

  if (c.env.RATE_LIMITER) {
    const { success } = await c.env.RATE_LIMITER.limit({ key: clientKey(c) ?? "unknown" });
    if (!success) {
      return c.json({ error: "Rate limit exceeded. Please try again later." }, 429);
    }
  }

  if (!(await passesTurnstile(c.env, c.req.header("x-turnstile-token"), clientKey(c)))) {
    return c.json({ error: "Bot verification failed. Reload the page and try again." }, 403);
  }

  // The body streams straight into R2; nothing is buffered in the isolate.
  if (!c.req.raw.body) {
    return c.json({ error: "No file uploaded" }, 400);
  }

  const fileName = decodeFileName(c.req.header("x-file-name"));
  const objectKey = `${crypto.randomUUID()}-${fileName}`;

  try {
    await c.env.BUCKET.put(objectKey, c.req.raw.body, {
      httpMetadata: {
        contentType: c.req.header("content-type") || "application/octet-stream",
      },
    });
  } catch (err) {
    console.error("R2 Upload Error:", err);
    return c.json({ error: "Failed to upload to R2" }, 500);
  }

  c.executionCtx.waitUntil(
    hubStub(c.env).broadcast({
      key: objectKey,
      name: fileName,
      size: Number.isNaN(contentLength) ? null : contentLength,
    }),
  );

  return c.json({ success: true, key: objectKey });
});

// Large files: a multipart session brokered through the Worker. The session
// is created (rate-limited, Turnstile-verified) and each part streams to R2
// exactly like the single-put path; possession of the uploadId authorizes
// the part, complete, and abort calls.
app.post("/api/mpu", async (c) => {
  if (c.env.RATE_LIMITER) {
    const { success } = await c.env.RATE_LIMITER.limit({ key: clientKey(c) ?? "unknown" });
    if (!success) {
      return c.json({ error: "Rate limit exceeded. Please try again later." }, 429);
    }
  }

  let body: { name?: string; size?: number; turnstileToken?: string };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Expected JSON body" }, 400);
  }
  const { name, size } = body;
  if (typeof name !== "string" || typeof size !== "number" || !Number.isSafeInteger(size) || size <= 0) {
    return c.json({ error: "Expected name and a positive file size." }, 400);
  }

  if (!(await passesTurnstile(c.env, body.turnstileToken, clientKey(c)))) {
    return c.json({ error: "Bot verification failed. Reload the page and try again." }, 403);
  }

  const fileName = decodeFileName(name);
  const objectKey = `${crypto.randomUUID()}-${fileName}`;

  let mpu: R2MultipartUpload;
  try {
    mpu = await c.env.BUCKET.createMultipartUpload(objectKey, {
      httpMetadata: {
        contentType: c.req.header("content-type") || "application/octet-stream",
      },
    });
  } catch (err) {
    console.error("R2 MPU Create Error:", err);
    return c.json({ error: "Failed to start upload" }, 500);
  }

  return c.json({ success: true, key: objectKey, uploadId: mpu.uploadId, partSize: partSizeFor(size) });
});

function resumedMpu(c: { env: Bindings; req: { param(name: string): string; query(name: string): string | undefined } }): R2MultipartUpload | null {
  const key = c.req.query("key");
  const uploadId = c.req.param("uploadId");
  if (!key || !uploadId || uploadId.length > 1000) return null;
  return c.env.BUCKET.resumeMultipartUpload(key, uploadId);
}

app.put("/api/mpu/:uploadId/parts/:partNumber", async (c) => {
  const partNumber = parseInt(c.req.param("partNumber"), 10);
  if (!Number.isInteger(partNumber) || partNumber < 1 || partNumber > MAX_PARTS) {
    return c.json({ error: "Bad part number" }, 400);
  }
  if (!c.req.raw.body) {
    return c.json({ error: "Empty part" }, 400);
  }
  const mpu = resumedMpu(c);
  if (!mpu) {
    return c.json({ error: "Bad session" }, 400);
  }
  try {
    const part = await mpu.uploadPart(partNumber, c.req.raw.body);
    return c.json({ success: true, partNumber, etag: part.etag });
  } catch (err) {
    console.error("R2 UploadPart Error:", err);
    return c.json({ error: "Failed to store part — the session may have expired, restart the upload" }, 500);
  }
});

app.post("/api/mpu/:uploadId/complete", async (c) => {
  const mpu = resumedMpu(c);
  if (!mpu) {
    return c.json({ error: "Bad session" }, 400);
  }
  let body: { parts?: { partNumber: number; etag: string }[]; name?: string; size?: number };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Expected JSON body" }, 400);
  }
  if (!Array.isArray(body.parts) || body.parts.length === 0) {
    return c.json({ error: "Expected uploaded parts" }, 400);
  }
  const parts = [...body.parts].sort((a, b) => a.partNumber - b.partNumber);
  try {
    await mpu.complete(parts);
  } catch (err) {
    console.error("R2 MPU Complete Error:", err);
    return c.json({ error: "Failed to finish upload — restart it" }, 500);
  }
  c.executionCtx.waitUntil(
    hubStub(c.env).broadcast({
      key: mpu.key,
      name: body.name ?? mpu.key,
      size: typeof body.size === "number" ? body.size : null,
    }),
  );
  return c.json({ success: true, key: mpu.key });
});

app.post("/api/mpu/:uploadId/abort", async (c) => {
  const mpu = resumedMpu(c);
  if (!mpu) {
    return c.json({ error: "Bad session" }, 400);
  }
  try {
    await mpu.abort();
  } catch (err) {
    console.error("R2 MPU Abort Error:", err);
    return c.json({ error: "Failed to abort" }, 500);
  }
  return c.json({ success: true });
});

app.get("/api/health", (c) => c.json({ status: "ok" }));

export default app;
