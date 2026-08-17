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
};

const MAX_UPLOAD_BYTES = 1024 * 1024 * 1024;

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
  return c.html(getHtml());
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

app.put("/api/upload", async (c) => {
  // Reject on declared size before reading any of the body.
  const contentLength = parseInt(c.req.header("content-length") ?? "", 10);
  if (!Number.isNaN(contentLength) && contentLength > MAX_UPLOAD_BYTES) {
    return c.json({ error: "File too large. Max 1GiB allowed." }, 413);
  }
  if (contentLength === 0) {
    return c.json({ error: "The selected file is empty." }, 400);
  }

  if (c.env.RATE_LIMITER) {
    const ip = c.req.header("cf-connecting-ip") || "unknown";
    const { success } = await c.env.RATE_LIMITER.limit({ key: ip });
    if (!success) {
      return c.json({ error: "Rate limit exceeded. Please try again later." }, 429);
    }
  }

  // The body streams straight into R2; nothing is buffered in the isolate.
  if (!c.req.raw.body) {
    return c.json({ error: "No file uploaded" }, 400);
  }

  let fileName = "file";
  const rawName = c.req.header("x-file-name");
  if (rawName) {
    try {
      fileName = sanitizeFileName(decodeURIComponent(rawName));
    } catch {
      fileName = sanitizeFileName(rawName);
    }
  }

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

app.get("/api/health", (c) => c.json({ status: "ok" }));

export default app;
