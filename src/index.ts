import { Hono } from "hono";
import { cors } from "hono/cors";
import { getHtml, getAdminHtml } from "./ui";

type Bindings = {
  BUCKET: R2Bucket;
  RATE_LIMITER: any;
  ADMIN_PASSWORD: string;
};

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
  // Allow query param for simple <img> src usage if header not possible (though headers preferred for security, 
  // ObjectURL w/ fetch is better for headers). Sticking to standard auth.
  if (password !== c.env.ADMIN_PASSWORD) {
    // Check query param as fallback for direct link access if needed, 
    // but let's encourage secure fetch for now.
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
  // 1. Check Content-Length (1GiB = 1024 * 1024 * 1024 bytes)
  const contentLength = c.req.header("content-length");
  if (contentLength && parseInt(contentLength) > 1024 * 1024 * 1024) {
    return c.json({ error: "File too large. Max 1GiB allowed." }, 413);
  }

  // 2. Rate Limiting
  if (c.env.RATE_LIMITER) {
    const ip = c.req.header("cf-connecting-ip") || "unknown";
    const { success } = await c.env.RATE_LIMITER.limit({ key: ip });
    if (!success) {
      return c.json({ error: "Rate limit exceeded. Please try again later." }, 429);
    }
  }

  const file = await c.req.parseBody();
  const fileData = file['file'];

  if (!fileData || !(fileData instanceof File)) {
    return c.json({ error: "No file uploaded" }, 400);
  }

  // Double check size of actual parsed body if needed, but header check is better for early reject
  if (fileData.size > 1024 * 1024 * 1024) {
    return c.json({ error: "File too large. Max 1GiB allowed." }, 413);
  }

  const fileName = fileData.name;
  const objectKey = `${crypto.randomUUID()}-${fileName}`;

  try {
    await c.env.BUCKET.put(objectKey, fileData.stream(), {
      httpMetadata: {
        contentType: fileData.type,
      },
    });
    return c.json({ success: true, key: objectKey });
  } catch (err) {
    console.error("R2 Upload Error:", err);
    return c.json({ error: "Failed to upload to R2" }, 500);
  }
});

app.get("/api/health", (c) => c.json({ status: "ok" }));

export default app;
