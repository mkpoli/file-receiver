// WSL-side pull client for file.mkpo.li. Holds one outbound WebSocket to the
// Worker's event stream; each completed upload triggers an rclone copy of the
// bucket into /path/to/Received. A 30-minute pass covers any time spent offline.
import { readdirSync, existsSync, mkdirSync, appendFileSync } from "node:fs";

const EVENT_URL = "wss://file.mkpo.li/api/events";
const REMOTE = "r2:file-receiver-bucket";
const DEST = "/path/to/Received";
// systemd user services get a minimal PATH, so binaries are pinned absolute.
const RCLONE = "/home/user/.nix-profile/bin/rclone";
const POWERSHELL = "/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe";
const LOG = `${process.env.HOME}/.local/state/file-receiver/daemon.log`;
const DEBOUNCE_MS = 3000;
const SAFETY_INTERVAL_MS = 30 * 60 * 1000;

const token = await loadToken();

async function loadToken(): Promise<string> {
  if (process.env.PULL_TOKEN) return process.env.PULL_TOKEN;
  const envFile = `${process.env.HOME}/.config/file-receiver/pull.env`;
  if (!existsSync(envFile)) {
    console.error(`no PULL_TOKEN in env and no ${envFile}`);
    process.exit(1);
  }
  const { readFileSync } = await import("node:fs");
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
  appendFileSync(LOG, line + "\n");
}

let syncing = false;
let queued = false;

async function sync(reason: string): Promise<void> {
  if (syncing) {
    queued = true;
    return;
  }
  syncing = true;
  try {
    if (!existsSync(DEST)) mkdirSync(DEST, { recursive: true });
    const before = new Set(readdirSync(DEST));
    const proc = Bun.spawn([RCLONE, "copy", REMOTE, DEST, "--transfers", "4"], {
      stdout: "pipe",
      stderr: "pipe",
    });
    const [exitCode, , stderr] = await Promise.all([proc.exited, new Response(proc.stdout).text(), new Response(proc.stderr).text()]);
    if (exitCode !== 0) {
      log(`rclone failed (exit ${exitCode}) on ${reason}: ${stderr.trim()}`);
      return;
    }
    const fresh = readdirSync(DEST).filter((f) => !before.has(f));
    if (fresh.length > 0) {
      log(`pulled ${fresh.length} file(s) via ${reason}: ${fresh.join(", ")}`);
      toast(fresh);
    } else {
      log(`sync pass (${reason}): nothing new`);
    }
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

// Windows toast via PowerShell; payload travels base64/UTF-16LE so
// filenames in any script survive the WSL→Windows hop.
function toast(files: string[]): void {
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
function connect(): void {
  const ws = new WebSocket(EVENT_URL);
  let authed = false;

  ws.addEventListener("open", () => ws.send(JSON.stringify({ auth: token })));
  ws.addEventListener("message", (ev) => {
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
  ws.addEventListener("close", (ev) => {
    if (ev.code === 4001) {
      log("server rejected the token — fix PULL_TOKEN and restart");
      process.exit(1);
    }
    log(`connection closed (${ev.code}), retrying in ${Math.round(backoffMs / 1000)}s`);
    setTimeout(connect, backoffMs);
    backoffMs = Math.min(backoffMs * 2, 60000);
  });
  ws.addEventListener("error", () => {});
}

mkdirSync(LOG.slice(0, LOG.lastIndexOf("/")), { recursive: true });
log("daemon starting");
connect();
setInterval(() => void sync("safety pass"), SAFETY_INTERVAL_MS);
