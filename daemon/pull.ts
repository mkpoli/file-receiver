// Pull client for file-receiver. Holds one outbound WebSocket to the Worker's
// event stream; each completed upload triggers an rclone copy of unseen bucket
// objects into PULL_DEST. Delivered keys are tracked in seen.json, so filing a
// file away locally never makes it reappear; a 30-minute pass covers any time
// spent offline.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const EVENT_URL = process.env.EVENT_URL || "wss://files.example.com/api/events";
const REMOTE = process.env.RCLONE_REMOTE || "r2:file-receiver-bucket";
const DEST = process.env.PULL_DEST || `${process.env.HOME}/Received`;
const STATE_DIR = `${process.env.HOME}/.local/state/file-receiver`;
const LOG = `${STATE_DIR}/daemon.log`;
const SEEN = `${STATE_DIR}/seen.json`;
const FILES_FROM = `${STATE_DIR}/pending.txt`;
const DEBOUNCE_MS = 3000;
const SAFETY_INTERVAL_MS = 30 * 60 * 1000;
const PING_INTERVAL_MS = 60_000;
const STALE_AFTER_MS = 180_000;

// systemd user services get a minimal PATH, so allow pinning via RCLONE_BIN.
const RCLONE = process.env.RCLONE_BIN || Bun.which("rclone") || `${process.env.HOME}/.nix-profile/bin/rclone`;
const POWERSHELL = "/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe";

const token = await loadToken();

async function loadToken(): Promise<string> {
  if (process.env.PULL_TOKEN) return process.env.PULL_TOKEN;
  const envFile = `${process.env.HOME}/.config/file-receiver/pull.env`;
  if (!existsSync(envFile)) {
    console.error(`no PULL_TOKEN in env and no ${envFile}`);
    process.exit(1);
  }
  const line = readFileSync(envFile, "utf8").split("\n").find((l) => l.startsWith("PULL_TOKEN="));
  if (!line) {
    console.error(`${envFile} has no PULL_TOKEN line`);
    process.exit(1);
  }
  return line.slice("PULL_TOKEN=".length).trim();
}

function log(message: string): void {
  const line = `${new Date().toISOString()} ${message}`;
  console.log(line);
  try {
    appendFileSync(LOG, line + "\n");
  } catch {
    // logging must never take the daemon down
  }
}

function loadSeen(): Set<string> {
  if (existsSync(SEEN)) return new Set(JSON.parse(readFileSync(SEEN, "utf8")));
  return new Set();
}

function saveSeen(seen: Set<string>): void {
  writeFileSync(SEEN, JSON.stringify([...seen], null, 0));
}

let syncing = false;
let queued = false;

async function rcloneJson(args: string[]): Promise<unknown> {
  const proc = Bun.spawn([RCLONE, ...args, "--transfers", "4"], { stdout: "pipe", stderr: "pipe" });
  const [exitCode, stdout, stderr] = await Promise.all([
    proc.exited,
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ]);
  if (exitCode !== 0) throw new Error(`rclone ${args[0]} failed: ${stderr.trim()}`);
  return JSON.parse(stdout);
}

async function sync(reason: string): Promise<void> {
  if (syncing) {
    queued = true;
    return;
  }
  syncing = true;
  try {
    if (!existsSync(DEST)) mkdirSync(DEST, { recursive: true });
    const seen = loadSeen();
    const listing = (await rcloneJson(["lsjson", REMOTE, "--recursive"])) as { Path: string }[];
    const keys = listing.map((o) => o.Path).filter((k) => !k.includes("\n"));
    const fresh = keys.filter((k) => !seen.has(k));
    if (fresh.length === 0) {
      if (!existsSync(SEEN)) saveSeen(seen);
      log(`sync pass (${reason}): nothing new`);
      return;
    }
    if (!existsSync(SEEN)) {
      // First run on an already-used bucket: everything present counts as
      // delivered, nothing is bulk-downloaded behind the user's back.
      saveSeen(new Set(keys));
      log(`bootstrap: ${keys.length} existing object(s) marked delivered`);
      return;
    }
    writeFileSync(FILES_FROM, fresh.join("\n") + "\n");
    const proc = Bun.spawn([RCLONE, "copy", REMOTE, DEST, "--files-from", FILES_FROM, "--transfers", "4"], {
      stdout: "ignore",
      stderr: "pipe",
    });
    const [exitCode, , stderr] = await Promise.all([proc.exited, Promise.resolve(""), new Response(proc.stderr).text()]);
    if (exitCode !== 0) {
      log(`rclone copy failed (exit ${exitCode}) on ${reason}: ${stderr.trim()}`);
      return;
    }
    for (const k of fresh) seen.add(k);
    saveSeen(seen);
    log(`pulled ${fresh.length} file(s) via ${reason}: ${fresh.join(", ")}`);
    toast(fresh);
  } catch (err) {
    log(`sync failed: ${err}`);
  } finally {
    syncing = false;
    if (queued) {
      queued = false;
      void sync("queued");
    }
  }
}

// Optional Windows toast via PowerShell when running under WSL; payload travels
// base64/UTF-16LE so filenames in any script survive the WSL→Windows hop.
function toast(files: string[]): void {
  if (!existsSync(POWERSHELL)) return;
  try {
    const shown = files.slice(0, 3).join("\n") + (files.length > 3 ? `\n+${files.length - 3} more` : "");
    const ps = [
      "[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null",
      "$xml = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)",
      "$texts = $xml.GetElementsByTagName('text')",
      "$texts.Item(0).AppendChild($xml.CreateTextNode('File received')) | Out-Null",
      "$texts.Item(1).AppendChild($xml.CreateTextNode($payload)) | Out-Null",
      "$toast = [Windows.UI.Notifications.ToastNotification]::new($xml)",
      "[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe').Show($toast)",
    ].join("; ");
    const encoded = Buffer.from(`$payload = @'\n${shown}\n'@\n${ps}`, "utf16le").toString("base64");
    const proc = Bun.spawn([POWERSHELL, "-NoProfile", "-EncodedCommand", encoded], {
      stdout: "ignore",
      stderr: "pipe",
    });
    proc.exited.then((code) => {
      if (code !== 0) log(`toast failed (exit ${code})`);
    });
  } catch (err) {
    log(`toast failed: ${err}`);
  }
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSync(): void {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void sync("upload event");
  }, DEBOUNCE_MS);
}

let backoffMs = 1000;
let ws: WebSocket | null = null;
let lastPong = Date.now();
let pingTimer: ReturnType<typeof setInterval> | null = null;

function connect(): void {
  const sock = new WebSocket(EVENT_URL);
  ws = sock;
  let authed = false;

  sock.addEventListener("open", () => sock.send(JSON.stringify({ auth: token })));
  sock.addEventListener("pong", () => {
    lastPong = Date.now();
  });
  sock.addEventListener("message", (ev) => {
    lastPong = Date.now();
    const data = String(ev.data);
    if (!authed && data.includes('"ready"')) {
      authed = true;
      backoffMs = 1000;
      log("connected");
      void sync("reconnect catch-up");
      return;
    }
    if (authed) scheduleSync();
  });
  sock.addEventListener("close", (ev) => {
    stopPing();
    if (ev.code === 4001) {
      log("server rejected the token — fix PULL_TOKEN and restart");
      process.exit(1);
    }
    log(`connection closed (${ev.code}), retrying in ${Math.round(backoffMs / 1000)}s`);
    setTimeout(connect, backoffMs);
    backoffMs = Math.min(backoffMs * 2, 60000);
  });
  sock.addEventListener("error", () => {});

  // Worker redeploys can leave the socket half-open with no close frame;
  // protocol-level pings surface that within a few minutes.
  lastPong = Date.now();
  pingTimer = setInterval(() => {
    if (Date.now() - lastPong > STALE_AFTER_MS) {
      log("connection stale, forcing reconnect");
      stopPing();
      try {
        sock.close();
      } catch {
        reconnectNow();
      }
      return;
    }
    try {
      sock.ping?.();
    } catch {
      // bun answers protocol pongs transparently; failure to even send
      // means the socket is gone
    }
  }, PING_INTERVAL_MS);
}

function stopPing(): void {
  if (pingTimer) clearInterval(pingTimer);
  pingTimer = null;
}

function reconnectNow(): void {
  backoffMs = Math.min(backoffMs, 1000);
  setTimeout(connect, backoffMs);
}

mkdirSync(STATE_DIR, { recursive: true });
log("daemon starting");
connect();
setInterval(() => void sync("safety pass"), SAFETY_INTERVAL_MS);
