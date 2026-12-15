# Pull Daemon

Optional local sync client that mirrors an R2 bucket into a local directory whenever the Worker finishes an upload.

The Worker broadcasts completion events over `wss://<your-domain>/api/events`. The daemon holds that WebSocket open, authenticates with `PULL_TOKEN`, and runs `rclone copy` on each event (3 s debounce). Delivered object keys are tracked in `~/.local/state/file-receiver/seen.json` so moving or filing a downloaded file locally never causes it to re-download. A catch-up pass runs on every reconnect plus a 30-minute safety interval.

## Configuration

Create `~/.config/file-receiver/pull.env` (mode `600`):

```env
PULL_TOKEN=your-pull-token
EVENT_URL=wss://files.example.com/api/events
RCLONE_REMOTE=r2:file-receiver-bucket
PULL_DEST=/path/to/Received
# Optional if rclone is not on systemd's default PATH:
# RCLONE_BIN=/path/to/rclone
```

## Running with systemd (user service)

Copy `daemon/file-receiver-pull.service` to `~/.config/systemd/user/`, adjust the path to `daemon/pull.ts` if needed, then enable it:

```sh
systemctl --user daemon-reload
systemctl --user enable --now file-receiver-pull
journalctl --user -u file-receiver-pull -f
```

Logs are also written to `~/.local/state/file-receiver/daemon.log`.
