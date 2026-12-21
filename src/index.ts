import { DurableObject } from "cloudflare:workers";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { getHtml, getAdminHtml } from "./ui";
import { MAX_BUFFERED_PART_BYTES, MAX_PARTS, parseContentLength, partSizeFor, readBoundedStream } from "./multipart";
import { bearerToken, parseListOptions } from "./list";

type Bindings = CloudflareBindings & {
  TURNSTILE_SECRET: string;
  TURNSTILE_SITE_KEY: string;
};

type BatchState = {
  prefix: string;
  name: string;
  tokenHash: ArrayBuffer;
  fileCount: number;
  totalSize: number;
  reservedFiles: number;
  reservedBytes: number;
  completedFiles: number;
  completedBytes: number;
  status: "active" | "completed" | "aborted";
  expiresAt: number;
};

type BatchClaim = {
  prefix: string;
  claimId: string;
};

type StoredBatchClaim = {
  size: number;
  pathKey: string;
};

type BatchSummary = {
  prefix: string;
  name: string;
  fileCount: number;
  totalSize: number;
};

const MAX_BATCH_FILES = 10000;
const BATCH_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
const textEncoder = new TextEncoder();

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

function decodeHeader(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  try {
    return decodeURIComponent(raw);
  } catch {
    return undefined;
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

function sanitizeRelativePath(raw: string): string | null {
  if (!raw || raw.length > 4096) return null;
  const source = raw.replace(/\\/g, "/").split("/");
  if (source.length > 64 || source.some((part) => !part || part === "." || part === "..")) return null;
  const path = source.map(sanitizeFileName).join("/");
  return path.length <= 2048 ? path : null;
}

async function hashSecret(secret: string): Promise<ArrayBuffer> {
  return crypto.subtle.digest("SHA-256", textEncoder.encode(secret));
}

async function pathStorageKey(path: string): Promise<string> {
  const digest = new Uint8Array(await hashSecret(path.toLowerCase().normalize("NFC")));
  return `path:${Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

async function secretsEqual(candidate: string | undefined, expected: string): Promise<boolean> {
  if (!candidate || !expected) return false;
  const [candidateHash, expectedHash] = await Promise.all([hashSecret(candidate), hashSecret(expected)]);
  return crypto.subtle.timingSafeEqual(candidateHash, expectedHash);
}

function validBatchState(state: BatchState | undefined, tokenHash: ArrayBuffer): state is BatchState {
  return Boolean(
    state &&
      state.expiresAt > Date.now() &&
      crypto.subtle.timingSafeEqual(state.tokenHash, tokenHash),
  );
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

  async initBatch(prefix: string, name: string, token: string, fileCount: number, totalSize: number): Promise<boolean> {
    const tokenHash = await hashSecret(token);
    return this.ctx.storage.transaction(async (txn) => {
      if (await txn.get<BatchState>("batch")) return false;
      const expiresAt = Date.now() + BATCH_LIFETIME_MS;
      const state: BatchState = {
        prefix,
        name,
        tokenHash,
        fileCount,
        totalSize,
        reservedFiles: 0,
        reservedBytes: 0,
        completedFiles: 0,
        completedBytes: 0,
        status: "active",
        expiresAt,
      };
      await txn.put("batch", state);
      await txn.setAlarm(expiresAt);
      return true;
    });
  }

  async claimBatchUpload(token: string, size: number, path: string): Promise<BatchClaim | null> {
    if (!Number.isSafeInteger(size) || size < 0) return null;
    const [tokenHash, pathKey] = await Promise.all([hashSecret(token), pathStorageKey(path)]);
    return this.ctx.storage.transaction(async (txn) => {
      const state = await txn.get<BatchState>("batch");
      if (!validBatchState(state, tokenHash) || state.status !== "active") return null;
      if (state.reservedFiles + state.completedFiles >= state.fileCount) return null;
      if (state.reservedBytes + state.completedBytes + size > state.totalSize) return null;
      if (await txn.get(pathKey)) return null;

      const claimId = crypto.randomUUID();
      state.reservedFiles += 1;
      state.reservedBytes += size;
      await txn.put(`claim:${claimId}`, { size, pathKey } satisfies StoredBatchClaim);
      await txn.put(pathKey, true);
      await txn.put("batch", state);
      return { prefix: state.prefix, claimId };
    });
  }

  async finishBatchUpload(token: string, claimId: string, actualSize: number): Promise<boolean> {
    if (!Number.isSafeInteger(actualSize) || actualSize < 0) return false;
    const tokenHash = await hashSecret(token);
    return this.ctx.storage.transaction(async (txn) => {
      const state = await txn.get<BatchState>("batch");
      const claim = await txn.get<StoredBatchClaim>(`claim:${claimId}`);
      if (!validBatchState(state, tokenHash) || state.status !== "active" || claim?.size !== actualSize) return false;

      state.reservedFiles -= 1;
      state.reservedBytes -= claim.size;
      state.completedFiles += 1;
      state.completedBytes += actualSize;
      await txn.delete(`claim:${claimId}`);
      await txn.put("batch", state);
      return true;
    });
  }

  async releaseBatchUpload(token: string, claimId: string): Promise<boolean> {
    const tokenHash = await hashSecret(token);
    return this.ctx.storage.transaction(async (txn) => {
      const state = await txn.get<BatchState>("batch");
      const claim = await txn.get<StoredBatchClaim>(`claim:${claimId}`);
      if (!validBatchState(state, tokenHash) || state.status !== "active" || !claim) return false;

      state.reservedFiles -= 1;
      state.reservedBytes -= claim.size;
      await txn.delete(`claim:${claimId}`);
      await txn.delete(claim.pathKey);
      await txn.put("batch", state);
      return true;
    });
  }

  async completeBatch(token: string): Promise<BatchSummary | null> {
    const tokenHash = await hashSecret(token);
    return this.ctx.storage.transaction(async (txn) => {
      const state = await txn.get<BatchState>("batch");
      if (!validBatchState(state, tokenHash) || state.status === "aborted") return null;
      if (state.completedFiles !== state.fileCount || state.completedBytes !== state.totalSize) return null;
      state.status = "completed";
      await txn.put("batch", state);
      return { prefix: state.prefix, name: state.name, fileCount: state.fileCount, totalSize: state.totalSize };
    });
  }

  async abortBatch(token: string): Promise<BatchSummary | null> {
    const tokenHash = await hashSecret(token);
    return this.ctx.storage.transaction(async (txn) => {
      const state = await txn.get<BatchState>("batch");
      if (!validBatchState(state, tokenHash) || state.status === "completed") return null;
      state.status = "aborted";
      await txn.put("batch", state);
      return { prefix: state.prefix, name: state.name, fileCount: state.fileCount, totalSize: state.totalSize };
    });
  }

  async alarm(): Promise<void> {
    const state = await this.ctx.storage.get<BatchState>("batch");
    if (state && state.status !== "completed") {
      while (true) {
        const page = await this.env.BUCKET.list({ prefix: `${state.prefix}/`, limit: 1000 });
        if (page.objects.length === 0) break;
        await this.env.BUCKET.delete(page.objects.map((object) => object.key));
      }
    }
    await this.ctx.storage.deleteAll();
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
    if (this.env.PULL_TOKEN && (await secretsEqual(parsed.auth, this.env.PULL_TOKEN))) {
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
  return env.FILE_HUB.getByName("hub");
}

function batchStub(env: Bindings, id: string) {
  if (!id || id.length > 128) return null;
  try {
    return env.FILE_HUB.get(env.FILE_HUB.idFromString(id));
  } catch {
    return null;
  }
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
  if (!c.env.ADMIN_PASSWORD && !c.env.PULL_TOKEN) {
    return c.json({ error: "Admin disabled" }, 404);
  }
  const password = c.req.header("X-Admin-Password");
  const token = bearerToken(c.req.header("Authorization"));
  const adminOk = Boolean(c.env.ADMIN_PASSWORD && (await secretsEqual(password, c.env.ADMIN_PASSWORD)));
  const pullOk = Boolean(c.env.PULL_TOKEN && (await secretsEqual(token, c.env.PULL_TOKEN)));
  if (!adminOk && !pullOk) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const listed = await c.env.BUCKET.list(
    parseListOptions({
      prefix: c.req.query("prefix"),
      delimiter: c.req.query("delimiter"),
      cursor: c.req.query("cursor"),
      limit: c.req.query("limit"),
    }),
  );
  return c.json({
    files: listed.objects,
    prefixes: listed.delimitedPrefixes,
    truncated: listed.truncated,
    ...(listed.truncated && listed.cursor ? { cursor: listed.cursor } : {}),
  });
});

app.get("/api/files/:key", async (c) => {
  if (!c.env.ADMIN_PASSWORD) {
    return c.json({ error: "Admin disabled" }, 404);
  }
  const password = c.req.header("X-Admin-Password");
  if (!(await secretsEqual(password, c.env.ADMIN_PASSWORD))) {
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
  if (!(await secretsEqual(password, c.env.ADMIN_PASSWORD))) {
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
  if (!(await secretsEqual(password, c.env.ADMIN_PASSWORD))) {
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

app.post("/api/batches", async (c) => {
  if (c.env.RATE_LIMITER) {
    const { success } = await c.env.RATE_LIMITER.limit({ key: clientKey(c) ?? "unknown" });
    if (!success) {
      return c.json({ error: "Rate limit exceeded. Please try again later." }, 429);
    }
  }

  let body: { name?: string; fileCount?: number; totalSize?: number; turnstileToken?: string };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Expected JSON body" }, 400);
  }
  if (
    typeof body.name !== "string" ||
    !Number.isSafeInteger(body.fileCount) ||
    !Number.isSafeInteger(body.totalSize) ||
    (body.fileCount ?? 0) < 1 ||
    (body.fileCount ?? 0) > MAX_BATCH_FILES ||
    (body.totalSize ?? -1) < 0
  ) {
    return c.json({ error: `Select 1 to ${MAX_BATCH_FILES} files to upload.` }, 400);
  }
  if (!(await passesTurnstile(c.env, body.turnstileToken, clientKey(c)))) {
    return c.json({ error: "Bot verification failed. Reload the page and try again." }, 403);
  }

  const name = sanitizeFileName(body.name);
  const prefix = `${crypto.randomUUID()}-${name}`;
  const token = crypto.randomUUID();
  const stub = c.env.FILE_HUB.get(c.env.FILE_HUB.newUniqueId());
  const created = await stub.initBatch(prefix, name, token, body.fileCount!, body.totalSize!);
  if (!created) return c.json({ error: "Failed to create batch upload" }, 500);
  return c.json({ success: true, id: stub.id.toString(), token, key: prefix });
});

app.post("/api/batches/:id/complete", async (c) => {
  let body: { token?: string };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Expected JSON body" }, 400);
  }
  const stub = batchStub(c.env, c.req.param("id"));
  if (!stub || !body.token || body.token.length > 128) {
    return c.json({ error: "Invalid upload session" }, 403);
  }
  const summary = await stub.completeBatch(body.token);
  if (!summary) return c.json({ error: "The upload session is incomplete or expired." }, 409);

  c.executionCtx.waitUntil(
    hubStub(c.env).broadcast({
      type: "folder",
      key: summary.prefix,
      name: summary.name,
      size: summary.totalSize,
      files: summary.fileCount,
    }),
  );
  return c.json({ success: true, key: summary.prefix, files: summary.fileCount });
});

app.post("/api/batches/:id/abort", async (c) => {
  let body: { token?: string };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Expected JSON body" }, 400);
  }
  const stub = batchStub(c.env, c.req.param("id"));
  if (!stub || !body.token || body.token.length > 128) {
    return c.json({ error: "Invalid upload session" }, 403);
  }
  const summary = await stub.abortBatch(body.token);
  if (!summary) return c.json({ error: "Upload session cannot be aborted." }, 409);

  let deleted = 0;
  while (true) {
    const page = await c.env.BUCKET.list({ prefix: `${summary.prefix}/`, limit: 1000 });
    if (page.objects.length === 0) break;
    await c.env.BUCKET.delete(page.objects.map((object) => object.key));
    deleted += page.objects.length;
  }
  return c.json({ success: true, deleted });
});

// Small files: one streaming PUT. Size is uncapped; R2 itself rejects a
// single put above 5GiB, and the page routes anything large to /api/mpu.
app.put("/api/upload", async (c) => {
  const contentLength = parseInt(c.req.header("content-length") ?? "", 10);
  const fileName = decodeFileName(c.req.header("x-file-name"));
  const batchId = c.req.header("x-batch-id");
  const batchToken = c.req.header("x-batch-token");
  const relativePath = sanitizeRelativePath(decodeHeader(c.req.header("x-relative-path")) ?? "");
  const hasBatchHeaders = Boolean(batchId || batchToken || c.req.header("x-relative-path"));
  let batch: { stub: DurableObjectStub<FileHub>; token: string; claimId: string } | null = null;
  let objectKey = `${crypto.randomUUID()}-${fileName}`;

  if (hasBatchHeaders) {
    const declaredSize = Number(c.req.header("x-file-size"));
    const stub = batchStub(c.env, batchId ?? "");
    if (
      !stub ||
      !batchToken ||
      batchToken.length > 128 ||
      !relativePath ||
      !Number.isSafeInteger(declaredSize) ||
      declaredSize < 0 ||
      !Number.isSafeInteger(contentLength) ||
      contentLength !== declaredSize
    ) {
      return c.json({ error: "Invalid upload request" }, 400);
    }
    const claim = await stub.claimBatchUpload(batchToken, declaredSize, relativePath);
    if (!claim) return c.json({ error: "A file path conflicts after filename cleanup, or the upload session expired." }, 409);
    batch = { stub, token: batchToken, claimId: claim.claimId };
    objectKey = `${claim.prefix}/${relativePath}`;
  } else {
    if (c.env.RATE_LIMITER) {
      const { success } = await c.env.RATE_LIMITER.limit({ key: clientKey(c) ?? "unknown" });
      if (!success) {
        return c.json({ error: "Rate limit exceeded. Please try again later." }, 429);
      }
    }
    if (!(await passesTurnstile(c.env, c.req.header("x-turnstile-token"), clientKey(c)))) {
      return c.json({ error: "Bot verification failed. Reload the page and try again." }, 403);
    }
  }

  let uploaded: R2Object;
  try {
    uploaded = await c.env.BUCKET.put(objectKey, c.req.raw.body, {
      httpMetadata: {
        contentType: c.req.header("content-type") || "application/octet-stream",
      },
    });
  } catch (err) {
    if (batch) await batch.stub.releaseBatchUpload(batch.token, batch.claimId);
    console.error(JSON.stringify({ message: "R2 upload failed", error: String(err) }));
    return c.json({ error: "Failed to upload to R2" }, 500);
  }

  if (batch) {
    if (!(await batch.stub.finishBatchUpload(batch.token, batch.claimId, uploaded.size))) {
      await c.env.BUCKET.delete(objectKey);
      await batch.stub.releaseBatchUpload(batch.token, batch.claimId);
      return c.json({ error: "Uploaded file size did not match the selected files." }, 409);
    }
  } else {
    c.executionCtx.waitUntil(
      hubStub(c.env).broadcast({
        key: objectKey,
        name: fileName,
        size: Number.isNaN(contentLength) ? null : contentLength,
      }),
    );
  }

  return c.json({ success: true, key: objectKey });
});

// Large files: a multipart session brokered through the Worker. The session
// is created (rate-limited, Turnstile-verified) and each part streams to R2
// exactly like the single-put path; possession of the uploadId authorizes
// the part, complete, and abort calls.
app.post("/api/mpu", async (c) => {
  let body: {
    name?: string;
    size?: number;
    type?: string;
    turnstileToken?: string;
    batchId?: string;
    batchToken?: string;
    relativePath?: string;
  };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Expected JSON body" }, 400);
  }
  const { name, size } = body;
  if (typeof name !== "string" || typeof size !== "number" || !Number.isSafeInteger(size) || size <= 0) {
    return c.json({ error: "Expected name and a positive file size." }, 400);
  }

  const hasBatchFields = Boolean(body.batchId || body.batchToken || body.relativePath);
  let batch: { stub: DurableObjectStub<FileHub>; token: string; claimId: string } | null = null;
  let objectKey = `${crypto.randomUUID()}-${decodeFileName(name)}`;
  if (hasBatchFields) {
    const stub = batchStub(c.env, body.batchId ?? "");
    const relativePath = sanitizeRelativePath(body.relativePath ?? "");
    if (!stub || !body.batchToken || body.batchToken.length > 128 || !relativePath) {
      return c.json({ error: "Invalid upload request" }, 400);
    }
    const claim = await stub.claimBatchUpload(body.batchToken, size, relativePath);
    if (!claim) return c.json({ error: "A file path conflicts after filename cleanup, or the upload session expired." }, 409);
    batch = { stub, token: body.batchToken, claimId: claim.claimId };
    objectKey = `${claim.prefix}/${relativePath}`;
  } else {
    if (c.env.RATE_LIMITER) {
      const { success } = await c.env.RATE_LIMITER.limit({ key: clientKey(c) ?? "unknown" });
      if (!success) {
        return c.json({ error: "Rate limit exceeded. Please try again later." }, 429);
      }
    }
    if (!(await passesTurnstile(c.env, body.turnstileToken, clientKey(c)))) {
      return c.json({ error: "Bot verification failed. Reload the page and try again." }, 403);
    }
  }

  let mpu: R2MultipartUpload;
  try {
    mpu = await c.env.BUCKET.createMultipartUpload(objectKey, {
      httpMetadata: {
        contentType: typeof body.type === "string" && body.type.length <= 255 ? body.type : "application/octet-stream",
      },
    });
  } catch (err) {
    if (batch) await batch.stub.releaseBatchUpload(batch.token, batch.claimId);
    console.error(JSON.stringify({ message: "R2 multipart creation failed", error: String(err) }));
    return c.json({ error: "Failed to start upload" }, 500);
  }

  return c.json({
    success: true,
    key: objectKey,
    uploadId: mpu.uploadId,
    partSize: partSizeFor(size),
    ...(batch ? { claimId: batch.claimId } : {}),
  });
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
  const parsedLength = parseContentLength(c.req.header("content-length"));
  if (parsedLength === 0) {
    return c.json({ error: "Empty part" }, 400);
  }
  const mpu = resumedMpu(c);
  if (!mpu) {
    return c.json({ error: "Bad session" }, 400);
  }
  let body: ReadableStream | Uint8Array = c.req.raw.body;
  let releaseBuffer: (() => void) | null = null;
  if (parsedLength === null) {
    const buffered = await readBoundedStream(c.req.raw.body, MAX_BUFFERED_PART_BYTES);
    if (!buffered.ok) {
      if (buffered.reason === "busy") {
        c.header("Retry-After", "2");
        return c.json({ error: "Server busy buffering chunked uploads — retrying shortly" }, 503);
      }
      return c.json({ error: "Part too large without Content-Length" }, 413);
    }
    releaseBuffer = buffered.release;
    if (buffered.data.byteLength === 0) {
      releaseBuffer();
      return c.json({ error: "Empty part" }, 400);
    }
    body = buffered.data;
  }
  try {
    const part = await mpu.uploadPart(partNumber, body);
    return c.json({ success: true, partNumber, etag: part.etag });
  } catch (err) {
    console.error(JSON.stringify({ message: "R2 multipart part failed", partNumber, error: String(err) }));
    return c.json({ error: "Failed to store part — the session may have expired, restart the upload" }, 500);
  } finally {
    releaseBuffer?.();
  }
});

app.post("/api/mpu/:uploadId/complete", async (c) => {
  const mpu = resumedMpu(c);
  if (!mpu) {
    return c.json({ error: "Bad session" }, 400);
  }
  let body: {
    parts?: { partNumber: number; etag: string }[];
    name?: string;
    size?: number;
    batchId?: string;
    batchToken?: string;
    claimId?: string;
  };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Expected JSON body" }, 400);
  }
  if (!Array.isArray(body.parts) || body.parts.length === 0) {
    return c.json({ error: "Expected uploaded parts" }, 400);
  }
  const hasBatchFields = Boolean(body.batchId || body.batchToken || body.claimId);
  let batch: { stub: DurableObjectStub<FileHub>; token: string; claimId: string } | null = null;
  if (hasBatchFields) {
    const stub = batchStub(c.env, body.batchId ?? "");
    if (!stub || !body.batchToken || body.batchToken.length > 128 || !body.claimId || body.claimId.length > 128) {
      return c.json({ error: "Invalid upload session" }, 400);
    }
    batch = { stub, token: body.batchToken, claimId: body.claimId };
  }
  const parts = [...body.parts].sort((a, b) => a.partNumber - b.partNumber);
  let uploaded: R2Object;
  try {
    uploaded = await mpu.complete(parts);
  } catch (err) {
    console.error(JSON.stringify({ message: "R2 multipart completion failed", error: String(err) }));
    return c.json({ error: "Failed to finish upload — restart it" }, 500);
  }

  if (batch) {
    if (!(await batch.stub.finishBatchUpload(batch.token, batch.claimId, uploaded.size))) {
      await c.env.BUCKET.delete(mpu.key);
      await batch.stub.releaseBatchUpload(batch.token, batch.claimId);
      return c.json({ error: "Uploaded file size did not match the selected files." }, 409);
    }
  } else {
    c.executionCtx.waitUntil(
      hubStub(c.env).broadcast({
        key: mpu.key,
        name: body.name ?? mpu.key,
        size: uploaded.size,
      }),
    );
  }
  return c.json({ success: true, key: mpu.key });
});

app.post("/api/mpu/:uploadId/abort", async (c) => {
  const mpu = resumedMpu(c);
  if (!mpu) {
    return c.json({ error: "Bad session" }, 400);
  }
  let body: { batchId?: string; batchToken?: string; claimId?: string } = {};
  try {
    body = await c.req.json();
  } catch {}
  try {
    await mpu.abort();
  } catch (err) {
    console.error(JSON.stringify({ message: "R2 multipart abort failed", error: String(err) }));
    return c.json({ error: "Failed to abort" }, 500);
  }
  if (body.batchId && body.batchToken && body.claimId) {
    const stub = batchStub(c.env, body.batchId);
    if (stub) await stub.releaseBatchUpload(body.batchToken, body.claimId);
  }
  return c.json({ success: true });
});

app.get("/api/health", (c) => c.json({ status: "ok" }));

export default app;
