# Pull daemon

Mirrors `r2:file-receiver-bucket` into `/path/to/Received` whenever the Worker at
https://file.mkpo.li finishes an upload. The Worker broadcasts the event over
`wss://file.mkpo.li/api/events`; the daemon holds that socket open, auths with
the `PULL_TOKEN` secret, and runs `rclone copy` on each event (3s debounce).
A catch-up pass runs on every reconnect plus a 30-minute safety interval, so
files sent while this machine was offline are picked up without an event.
Folder uploads arrive under one directory with their internal paths preserved.

The bucket is the archive; the local folder is a one-way mirror. Files sent by
others stay in R2 until deleted via the admin page.

## Running

```sh
systemctl --user enable --now file-receiver-pull
journalctl --user -u file-receiver-pull -f
```

Logs also land in `~/.local/state/file-receiver/daemon.log`. The token lives in
`~/.config/file-receiver/pull.env` (mode 600) and matches the Worker's
`PULL_TOKEN` secret.

## Manual pull (Windows side)

```powershell
sync-received.ps1
```
