import { ZIP_CLIENT_SCRIPT } from "./zip-client";

export function getHtml(turnstileSiteKey = "") {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light dark">
    <title>Send me files</title>
    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%2338bdf8' d='M12 3l5 5h-3v6h-4V8H7l5-5z'/%3E%3Cpath fill='%2338bdf8' d='M5 18h14v2H5z'/%3E%3C/svg%3E">
    <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer><\/script>
    <meta name="description" content="Send files and folders securely.">
    <meta property="og:title" content="Send me files">
    <meta property="og:description" content="Send files and folders securely.">
    <style>
        :root {
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
            color-scheme: light dark;

            /* Light tokens */
            --bg-light: #f1f5f9;
            --text-light: #0f172a;
            --muted-light: #475569;
            --subtle-light: #334155;
            --accent-light: #0369a1;
            --accent-hover-light: #075985;
            --accent-text-light: #ffffff;
            --glass-bg-light: rgba(255, 255, 255, 0.84);
            --glass-border-light: rgba(15, 23, 42, 0.12);
            --surface-bg-light: rgba(15, 23, 42, 0.04);
            --surface-border-light: rgba(15, 23, 42, 0.08);
            --dropzone-bg-light: rgba(15, 23, 42, 0.03);
            --hover-bg-light: rgba(15, 23, 42, 0.06);
            --shadow-light: rgba(15, 23, 42, 0.12);
            --heading-start-light: #0f172a;
            --heading-end-light: #475569;
            --success-light: #166534;
            --success-bg-light: rgba(22, 163, 74, 0.12);
            --danger-light: #b91c1c;
            --danger-bg-light: rgba(220, 38, 38, 0.12);
            --warn-light: #92400e;
            --warn-bg-light: rgba(217, 119, 6, 0.14);
            --accent-soft-light: rgba(2, 132, 199, 0.12);
            --scrollbar-track-light: #e2e8f0;
            --scrollbar-thumb-light: #94a3b8;

            /* Dark tokens */
            --bg-dark: #0f172a;
            --text-dark: #f8fafc;
            --muted-dark: #94a3b8;
            --subtle-dark: #cbd5e1;
            --accent-dark: #38bdf8;
            --accent-hover-dark: #7dd3fc;
            --accent-text-dark: #0f172a;
            --glass-bg-dark: rgba(30, 41, 59, 0.74);
            --glass-border-dark: rgba(255, 255, 255, 0.1);
            --surface-bg-dark: rgba(255, 255, 255, 0.05);
            --surface-border-dark: rgba(255, 255, 255, 0.07);
            --dropzone-bg-dark: rgba(0, 0, 0, 0.22);
            --hover-bg-dark: rgba(255, 255, 255, 0.08);
            --shadow-dark: rgba(0, 0, 0, 0.5);
            --heading-start-dark: #ffffff;
            --heading-end-dark: #94a3b8;
            --success-dark: #4ade80;
            --success-bg-dark: rgba(74, 222, 128, 0.16);
            --danger-dark: #f87171;
            --danger-bg-dark: rgba(248, 113, 113, 0.16);
            --warn-dark: #fbbf24;
            --warn-bg-dark: rgba(251, 191, 36, 0.16);
            --accent-soft-dark: rgba(56, 189, 248, 0.18);
            --scrollbar-track-dark: #1e293b;
            --scrollbar-thumb-dark: #64748b;

            /* Default (light) semantic tokens with media-query fallback */
            --bg-color: var(--bg-light);
            --text-color: var(--text-light);
            --muted-color: var(--muted-light);
            --subtle-color: var(--subtle-light);
            --accent-color: var(--accent-light);
            --accent-hover: var(--accent-hover-light);
            --accent-text: var(--accent-text-light);
            --glass-bg: var(--glass-bg-light);
            --glass-border: var(--glass-border-light);
            --surface-bg: var(--surface-bg-light);
            --surface-border: var(--surface-border-light);
            --dropzone-bg: var(--dropzone-bg-light);
            --hover-bg: var(--hover-bg-light);
            --shadow-color: var(--shadow-light);
            --heading-start: var(--heading-start-light);
            --heading-end: var(--heading-end-light);
            --success-color: var(--success-light);
            --success-bg: var(--success-bg-light);
            --danger-color: var(--danger-light);
            --danger-bg: var(--danger-bg-light);
            --warn-color: var(--warn-light);
            --warn-bg: var(--warn-bg-light);
            --accent-soft: var(--accent-soft-light);
            --scrollbar-track: var(--scrollbar-track-light);
            --scrollbar-thumb: var(--scrollbar-thumb-light);
            --bg-grad-1: hsla(210, 90%, 90%, 0.9);
            --bg-grad-2: hsla(200, 95%, 86%, 0.75);
            --bg-grad-3: hsla(330, 80%, 92%, 0.7);

            @media (prefers-color-scheme: dark) {
                --bg-color: var(--bg-dark);
                --text-color: var(--text-dark);
                --muted-color: var(--muted-dark);
                --subtle-color: var(--subtle-dark);
                --accent-color: var(--accent-dark);
                --accent-hover: var(--accent-hover-dark);
                --accent-text: var(--accent-text-dark);
                --glass-bg: var(--glass-bg-dark);
                --glass-border: var(--glass-border-dark);
                --surface-bg: var(--surface-bg-dark);
                --surface-border: var(--surface-border-dark);
                --dropzone-bg: var(--dropzone-bg-dark);
                --hover-bg: var(--hover-bg-dark);
                --shadow-color: var(--shadow-dark);
                --heading-start: var(--heading-start-dark);
                --heading-end: var(--heading-end-dark);
                --success-color: var(--success-dark);
                --success-bg: var(--success-bg-dark);
                --danger-color: var(--danger-dark);
                --danger-bg: var(--danger-bg-dark);
                --warn-color: var(--warn-dark);
                --warn-bg: var(--warn-bg-dark);
                --accent-soft: var(--accent-soft-dark);
                --scrollbar-track: var(--scrollbar-track-dark);
                --scrollbar-thumb: var(--scrollbar-thumb-dark);
                --bg-grad-1: hsla(253, 16%, 7%, 1);
                --bg-grad-2: hsla(225, 39%, 30%, 1);
                --bg-grad-3: hsla(339, 49%, 30%, 1);
            }

            @supports (color: light-dark(white, black)) {
                --bg-color: light-dark(var(--bg-light), var(--bg-dark));
                --text-color: light-dark(var(--text-light), var(--text-dark));
                --muted-color: light-dark(var(--muted-light), var(--muted-dark));
                --subtle-color: light-dark(var(--subtle-light), var(--subtle-dark));
                --accent-color: light-dark(var(--accent-light), var(--accent-dark));
                --accent-hover: light-dark(var(--accent-hover-light), var(--accent-hover-dark));
                --accent-text: light-dark(var(--accent-text-light), var(--accent-text-dark));
                --glass-bg: light-dark(var(--glass-bg-light), var(--glass-bg-dark));
                --glass-border: light-dark(var(--glass-border-light), var(--glass-border-dark));
                --surface-bg: light-dark(var(--surface-bg-light), var(--surface-bg-dark));
                --surface-border: light-dark(var(--surface-border-light), var(--surface-border-dark));
                --dropzone-bg: light-dark(var(--dropzone-bg-light), var(--dropzone-bg-dark));
                --hover-bg: light-dark(var(--hover-bg-light), var(--hover-bg-dark));
                --shadow-color: light-dark(var(--shadow-light), var(--shadow-dark));
                --heading-start: light-dark(var(--heading-start-light), var(--heading-start-dark));
                --heading-end: light-dark(var(--heading-end-light), var(--heading-end-dark));
                --success-color: light-dark(var(--success-light), var(--success-dark));
                --success-bg: light-dark(var(--success-bg-light), var(--success-bg-dark));
                --danger-color: light-dark(var(--danger-light), var(--danger-dark));
                --danger-bg: light-dark(var(--danger-bg-light), var(--danger-bg-dark));
                --warn-color: light-dark(var(--warn-light), var(--warn-dark));
                --warn-bg: light-dark(var(--warn-bg-light), var(--warn-bg-dark));
                --accent-soft: light-dark(var(--accent-soft-light), var(--accent-soft-dark));
                --scrollbar-track: light-dark(var(--scrollbar-track-light), var(--scrollbar-track-dark));
                --scrollbar-thumb: light-dark(var(--scrollbar-thumb-light), var(--scrollbar-thumb-dark));
            }

            accent-color: var(--accent-color);
            scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
        }

        body {
            margin: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            padding: 1.5rem;
            box-sizing: border-box;
            background-color: var(--bg-color);
            background-image:
                radial-gradient(at 0% 0%, var(--bg-grad-1) 0, transparent 50%),
                radial-gradient(at 50% 0%, var(--bg-grad-2) 0, transparent 50%),
                radial-gradient(at 100% 0%, var(--bg-grad-3) 0, transparent 50%);
            color: var(--text-color);
            overflow-y: auto;
        }

        .glass-panel {
            background: var(--glass-bg);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            border: 1px solid var(--glass-border);
            border-radius: 24px;
            padding: 2.5rem;
            width: 100%;
            max-width: 540px;
            box-sizing: border-box;
            box-shadow: 0 8px 32px var(--shadow-color);
            text-align: center;
        }

        h1 {
            font-size: 2rem;
            margin: 0 0 0.5rem 0;
            background: linear-gradient(to right, var(--heading-start), var(--heading-end));
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            color: transparent;
        }

        p {
            color: var(--muted-color);
            margin-bottom: 1.75rem;
        }

        .dropzone {
            border: 2px dashed var(--glass-border);
            border-radius: 16px;
            padding: 2.75rem 2rem;
            transition: border-color 0.25s ease, background 0.25s ease;
            position: relative;
            background: var(--dropzone-bg);
            overflow: hidden;
        }

        .dropzone.staged {
            padding: 1.25rem;
        }

        .dropzone:hover, .dropzone.drag-over {
            border-color: var(--accent-color);
            background: var(--accent-soft);
        }

        .dropzone.uploading {
            pointer-events: none;
            opacity: 0.85;
        }

        .dropzone.success {
            border-color: var(--success-color);
            background: var(--success-bg);
        }

        .dropzone.error {
            border-color: var(--danger-color);
            background: var(--danger-bg);
        }

        .icon {
            width: 48px;
            height: 48px;
            margin-bottom: 1rem;
            color: var(--text-color);
            transition: color 0.3s;
        }

        .dropzone:hover .icon {
            color: var(--accent-color);
        }

        .success .icon { color: var(--success-color) !important; }
        .error .icon { color: var(--danger-color) !important; }

        .hidden { display: none !important; }

        button {
            margin-top: 1.5rem;
            background: var(--accent-color);
            border: none;
            padding: 0.8rem 1.5rem;
            border-radius: 8px;
            color: var(--accent-text);
            font-weight: 600;
            font-size: 0.95rem;
            cursor: pointer;
            transition: background 0.2s, border-color 0.2s, color 0.2s;
        }

        button:hover {
            background: var(--accent-hover);
        }

        button:disabled {
            opacity: 0.6;
            cursor: wait;
        }

        button.secondary {
            color: var(--text-color);
            background: transparent;
            border: 1px solid var(--glass-border);
        }

        button.secondary:hover {
            background: var(--hover-bg);
        }

        .picker-actions {
            display: flex;
            justify-content: center;
            flex-wrap: wrap;
            gap: 0.75rem;
            margin-top: 1.25rem;
        }

        .picker-actions button {
            margin: 0;
            padding: 0.7rem 1rem;
        }

        /* Staging queue */
        .queue-list {
            display: flex;
            flex-direction: column;
            gap: 0.45rem;
            max-height: 240px;
            overflow-y: auto;
            margin-bottom: 1rem;
            text-align: left;
        }

        .queue-item {
            display: flex;
            align-items: center;
            gap: 0.65rem;
            padding: 0.55rem 0.7rem;
            background: var(--surface-bg);
            border: 1px solid var(--surface-border);
            border-radius: 10px;
        }

        .queue-icon {
            width: 18px;
            height: 18px;
            flex-shrink: 0;
            color: var(--muted-color);
        }

        .queue-info {
            flex: 1;
            min-inline-size: 0;
            display: flex;
            flex-direction: column;
            gap: 0.15rem;
        }

        .queue-top {
            display: flex;
            align-items: center;
            gap: 0.4rem;
            min-inline-size: 0;
        }

        .queue-name {
            display: flex;
            white-space: nowrap;
            min-inline-size: 0;
            font-size: 0.9rem;
            font-weight: 500;
            color: var(--text-color);
        }

        .queue-name > span {
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .queue-badge {
            font-size: 0.68rem;
            font-weight: 600;
            padding: 0.08rem 0.4rem;
            border-radius: 999px;
            flex-shrink: 0;
        }

        .queue-badge.dup {
            background: var(--warn-bg);
            color: var(--warn-color);
        }

        .queue-badge.zip {
            background: var(--accent-soft);
            color: var(--accent-color);
        }

        .queue-meta {
            font-size: 0.78rem;
            color: var(--muted-color);
        }

        .queue-item-actions {
            display: flex;
            align-items: center;
            gap: 0.25rem;
            flex-shrink: 0;
        }

        .queue-unpack {
            margin: 0;
            padding: 0.24rem 0.55rem;
            font-size: 0.74rem;
            border-radius: 6px;
        }

        .queue-remove {
            margin: 0;
            padding: 0.25rem 0.5rem;
            background: transparent;
            color: var(--muted-color);
            border-radius: 6px;
            font-size: 1.05rem;
            line-height: 1;
            flex-shrink: 0;
        }

        .queue-remove:hover {
            background: var(--danger-bg);
            color: var(--danger-color);
        }

        .queue-toolbar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 0.6rem;
            padding-top: 0.75rem;
            border-top: 1px solid var(--glass-border);
        }

        .queue-summary {
            font-size: 0.85rem;
            color: var(--subtle-color);
        }

        .queue-add-actions {
            display: flex;
            gap: 0.5rem;
            flex-wrap: wrap;
        }

        .queue-add-actions button {
            margin: 0;
            padding: 0.45rem 0.75rem;
            font-size: 0.82rem;
        }

        .footer-actions {
            display: flex;
            justify-content: center;
            gap: 0.75rem;
            margin-top: 1.25rem;
        }

        .footer-actions button {
            margin: 0;
        }

        /* Upload progress */
        .progress-track {
            width: 100%;
            height: 8px;
            border-radius: 999px;
            background: var(--surface-bg);
            overflow: hidden;
            margin: 0 auto 1rem;
        }

        .progress-fill {
            height: 100%;
            width: 0%;
            background: var(--accent-color);
            border-radius: 999px;
            transition: width 0.2s ease;
        }

        .key-row {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.5rem;
            margin-top: 0.35rem;
            flex-wrap: wrap;
        }

        .copy-inline-btn {
            margin: 0;
            padding: 0.3rem 0.65rem;
            font-size: 0.78rem;
            border-radius: 6px;
        }

        /* Persisted upload history */
        .history-section {
            margin-top: 1.5rem;
            padding-top: 1.25rem;
            border-top: 1px solid var(--glass-border);
            text-align: left;
        }

        .history-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 0.5rem;
            margin-bottom: 0.75rem;
        }

        .history-title {
            display: flex;
            align-items: center;
            gap: 0.45rem;
            font-size: 0.9rem;
            font-weight: 600;
            color: var(--text-color);
        }

        .history-count {
            font-size: 0.75rem;
            font-weight: 600;
            color: var(--muted-color);
            background: var(--surface-bg);
            padding: 0.1rem 0.45rem;
            border-radius: 999px;
        }

        .history-actions {
            display: flex;
            gap: 0.4rem;
        }

        .history-actions button {
            margin: 0;
            padding: 0.32rem 0.65rem;
            font-size: 0.78rem;
            border-radius: 6px;
        }

        .history-list {
            display: flex;
            flex-direction: column;
            gap: 0.45rem;
            max-height: 240px;
            overflow-y: auto;
        }

        .history-item {
            display: flex;
            align-items: flex-start;
            gap: 0.6rem;
            padding: 0.6rem 0.7rem;
            background: var(--surface-bg);
            border: 1px solid var(--surface-border);
            border-radius: 10px;
        }

        .history-info {
            flex: 1;
            min-inline-size: 0;
            display: flex;
            flex-direction: column;
            gap: 0.2rem;
        }

        .history-top {
            display: flex;
            align-items: center;
            gap: 0.45rem;
            min-inline-size: 0;
        }

        .history-badge {
            font-size: 0.7rem;
            font-weight: 600;
            padding: 0.1rem 0.4rem;
            border-radius: 999px;
            flex-shrink: 0;
        }

        .history-badge.done {
            background: var(--success-bg);
            color: var(--success-color);
        }

        .history-badge.failed {
            background: var(--danger-bg);
            color: var(--danger-color);
        }

        .history-badge.interrupted {
            background: var(--warn-bg);
            color: var(--warn-color);
        }

        .history-badge.uploading {
            background: var(--accent-soft);
            color: var(--accent-color);
        }

        .history-name {
            font-size: 0.86rem;
            font-weight: 500;
            color: var(--text-color);
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

        .history-meta {
            font-size: 0.75rem;
            color: var(--muted-color);
        }

        .history-key {
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 0.74rem;
            color: var(--accent-color);
            word-break: break-all;
        }

        .history-error {
            font-size: 0.75rem;
            color: var(--danger-color);
            word-break: break-word;
        }

        .history-item-actions {
            display: flex;
            align-items: center;
            gap: 0.25rem;
            flex-shrink: 0;
        }

        .history-copy {
            margin: 0;
            padding: 0.25rem 0.5rem;
            font-size: 0.74rem;
            border-radius: 6px;
        }

        .history-files {
            margin-top: 0.3rem;
            font-size: 0.74rem;
            color: var(--subtle-color);
        }

        .history-files summary {
            cursor: pointer;
            color: var(--muted-color);
            user-select: none;
        }

        .history-files-list {
            margin-top: 0.3rem;
            padding-left: 0;
            list-style: none;
            display: flex;
            flex-direction: column;
            gap: 0.2rem;
            max-height: 140px;
            overflow-y: auto;
        }

        .history-file-row {
            display: flex;
            align-items: center;
            gap: 0.35rem;
            min-inline-size: 0;
        }

        .history-file-mark {
            width: 0.9rem;
            text-align: center;
            flex-shrink: 0;
            font-weight: 700;
        }

        .history-file-mark.done { color: var(--success-color); }
        .history-file-mark.failed { color: var(--danger-color); }
        .history-file-mark.pending { color: var(--warn-color); }

        .history-file-path {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            color: var(--text-color);
        }

        .history-file-row.pending .history-file-path {
            color: var(--muted-color);
        }

        .history-files-more {
            color: var(--muted-color);
            font-style: italic;
            padding-left: 1.25rem;
        }
    </style>
</head>
<body>
    <div class="glass-panel">
        <h1>Send me files</h1>
        <p>Files and folders, any size</p>

        <input type="file" id="fileInput" class="hidden" multiple>
        <input type="file" id="folderInput" class="hidden" webkitdirectory directory multiple>

        <div id="dropzone" class="dropzone">
            <div id="default-content">
                <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="17 8 12 3 7 8"/>
                    <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                <div style="font-size: 1.1rem; font-weight: 500;">Drop, paste, or choose</div>
                <div class="picker-actions">
                    <button id="file-picker-btn" type="button">Choose files</button>
                    <button id="folder-picker-btn" type="button" class="secondary">Choose folder</button>
                </div>
            </div>

            <div id="staged-content" class="hidden">
                <div id="queue-list" class="queue-list"></div>
                <div class="queue-toolbar">
                    <div id="queue-summary" class="queue-summary"></div>
                    <div class="queue-add-actions">
                        <button id="add-files-btn" type="button" class="secondary">+ Files</button>
                        <button id="add-folder-btn" type="button" class="secondary">+ Folder</button>
                        <button id="clear-btn" type="button" class="secondary">Clear</button>
                    </div>
                </div>
            </div>

            <div id="uploading-content" class="hidden">
                <div class="progress-track"><div id="progress-fill" class="progress-fill"></div></div>
                <div id="progress-label">Uploading…</div>
            </div>

            <div id="success-content" class="hidden">
                <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                <div id="success-message" style="font-size: 1.1rem;">Upload complete</div>
                <div style="margin-top: 0.5rem; color: var(--subtle-color);">Reference ID:</div>
                <div class="key-row">
                    <div id="file-key" style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.8rem; color: var(--accent-color); word-break: break-all;"></div>
                    <button id="copy-key-btn" type="button" class="secondary copy-inline-btn">Copy</button>
                </div>
            </div>

            <div id="error-content" class="hidden">
                <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="8" x2="12" y2="12"/>
                    <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                <div style="color: var(--danger-color);">Upload Failed</div>
                <div id="error-msg" style="margin-top: 0.5rem; color: var(--muted-color); font-size: 0.9rem; word-break: break-word;"></div>
            </div>
        </div>
        
        <div id="ts-slot" style="margin-top: 1.5rem;"></div>

        <div class="footer-actions">
            <button id="send-btn" type="button" class="hidden">Send</button>
            <button id="cancel-btn" type="button" class="hidden secondary">Cancel</button>
            <button id="back-btn" type="button" class="hidden">Back</button>
            <button id="reset-btn" type="button" class="hidden">Send More</button>
        </div>

        <section id="history-section" class="history-section hidden" aria-label="Upload history">
            <div class="history-header">
                <div class="history-title">
                    <span>History</span>
                    <span id="history-count" class="history-count">0</span>
                </div>
                <div class="history-actions">
                    <button id="copy-all-history-btn" type="button" class="secondary">Copy IDs</button>
                    <button id="clear-history-btn" type="button" class="secondary">Clear</button>
                </div>
            </div>
            <div id="history-list" class="history-list"></div>
        </section>
    </div>

    <script>
        const dropzone = document.getElementById('dropzone');
        const fileInput = document.getElementById('fileInput');
        const folderInput = document.getElementById('folderInput');
        const filePickerBtn = document.getElementById('file-picker-btn');
        const folderPickerBtn = document.getElementById('folder-picker-btn');
        const addFilesBtn = document.getElementById('add-files-btn');
        const addFolderBtn = document.getElementById('add-folder-btn');
        const clearBtn = document.getElementById('clear-btn');
        const sendBtn = document.getElementById('send-btn');
        const backBtn = document.getElementById('back-btn');
        const resetBtn = document.getElementById('reset-btn');
        const cancelBtn = document.getElementById('cancel-btn');
        const queueList = document.getElementById('queue-list');
        const queueSummary = document.getElementById('queue-summary');
        const progressFill = document.getElementById('progress-fill');
        const progressLabel = document.getElementById('progress-label');
        const errorMsg = document.getElementById('error-msg');
        const fileKeyDisplay = document.getElementById('file-key');
        const copyKeyBtn = document.getElementById('copy-key-btn');
        const successMessage = document.getElementById('success-message');
        const historySection = document.getElementById('history-section');
        const historyCount = document.getElementById('history-count');
        const historyList = document.getElementById('history-list');
        const copyAllHistoryBtn = document.getElementById('copy-all-history-btn');
        const clearHistoryBtn = document.getElementById('clear-history-btn');
        const HISTORY_KEY = 'file-receiver:upload-history:v1';
        const MAX_HISTORY_ITEMS = 100;
        const views = {
            default: document.getElementById('default-content'),
            staged: document.getElementById('staged-content'),
            uploading: document.getElementById('uploading-content'),
            success: document.getElementById('success-content'),
            error: document.getElementById('error-content')
        };
        const TS_SITEKEY = ${JSON.stringify(turnstileSiteKey)};
        const MPU_THRESHOLD = 8 * 1024 * 1024;
        const PART_MAX_RETRIES = 5;
        const PART_STALL_TIMEOUT_MS = 45000;
        const PART_RESPONSE_TIMEOUT_MS = 60000;
        const PART_TOTAL_TIMEOUT_MS = 300000;
        const MIN_THROUGHPUT_BPS = 8 * 1024;
        const RETRY_BASE_DELAY_MS = 1000;
        const RETRY_MAX_DELAY_MS = 15000;
        const MAX_FOLDER_FILES = 10000;
        let currentView = 'default';
        let currentXhr = null;
        let activeRetryCancel = null;
        let cancelRequested = false;
        let currentFileNote = '';
        let activeBatch = null;
        let activeMpu = null;
        let activeUploadMeta = null;
        let historyCache = [];
        let queue = [];
        let nextItemId = 1;
        let dragDepth = 0;

        const MAX_HISTORY_FILES = 200;
${ZIP_CLIENT_SCRIPT}

        function buildDuplicateIndex(items) {
            const index = new Map();
            const add = (key, value) => {
                if (!index.has(key)) index.set(key, value);
            };
            for (const entry of items || []) {
                if (entry.status !== 'done' && !(entry.uploadedCount > 0)) continue;
                const hit = { key: entry.key, uploadedAt: entry.uploadedAt };
                if (Array.isArray(entry.files) && entry.files.length > 0) {
                    for (const f of entry.files) {
                        if (f.status !== 'done') continue;
                        add(f.path + '\\0' + f.size, hit);
                        const fileBase = f.path.split(/[\\\\/]/).pop() || f.path;
                        add(fileBase + '\\0' + f.size, hit);
                    }
                } else if (entry.fileCount === 1) {
                    add(entry.name + '\\0' + entry.totalSize, hit);
                }
            }
            return index;
        }

        function lookupDuplicate(index, name, size) {
            if (!index || !name || !Number.isFinite(size)) return null;
            const exact = index.get(name + '\\0' + size);
            if (exact) return exact;
            const base = name.split(/[\\\\/]/).pop() || name;
            return index.get(base + '\\0' + size) || null;
        }

        function findDuplicateUpload(name, size) {
            return lookupDuplicate(buildDuplicateIndex(historyCache), name, size);
        }

        function sanitizeHistoryFile(file) {
            if (!file || typeof file !== 'object' || typeof file.path !== 'string' || !file.path) return null;
            const status = file.status === 'done' || file.status === 'failed' ? file.status : 'pending';
            return {
                path: file.path,
                size: Number.isFinite(Number(file.size)) && Number(file.size) >= 0 ? Number(file.size) : 0,
                status: status
            };
        }

        function sanitizeHistoryItem(item) {
            if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id) return null;
            let status = (item.status === 'failed' || item.status === 'interrupted' || item.status === 'uploading') ? item.status : 'done';
            if (status === 'uploading' && (!activeUploadMeta || activeUploadMeta.id !== item.id)) {
                status = 'interrupted';
            }
            const fileCount = Number.isFinite(Number(item.fileCount)) && Number(item.fileCount) > 0 ? Math.floor(Number(item.fileCount)) : 1;
            const files = Array.isArray(item.files) ? item.files.map(sanitizeHistoryFile).filter(Boolean).slice(0, MAX_HISTORY_FILES) : [];
            const rawUploaded = Number(item.uploadedCount);
            const uploadedCount = Number.isFinite(rawUploaded) && rawUploaded >= 0
                ? Math.min(fileCount, Math.floor(rawUploaded))
                : (status === 'done' ? fileCount : files.filter((f) => f.status === 'done').length);
            return {
                id: item.id,
                key: typeof item.key === 'string' ? item.key : '',
                name: typeof item.name === 'string' && item.name ? item.name : 'Upload',
                fileCount: fileCount,
                uploadedCount: uploadedCount,
                totalSize: Number.isFinite(Number(item.totalSize)) && Number(item.totalSize) >= 0 ? Number(item.totalSize) : 0,
                status: status,
                error: typeof item.error === 'string' ? item.error : '',
                files: files,
                uploadedAt: Number.isFinite(Number(item.uploadedAt)) ? Number(item.uploadedAt) : 0
            };
        }

        function loadHistory() {
            try {
                const raw = localStorage.getItem(HISTORY_KEY);
                if (!raw) {
                    historyCache = [];
                    return historyCache;
                }
                const parsed = JSON.parse(raw);
                if (!Array.isArray(parsed)) return historyCache;
                historyCache = parsed.map(sanitizeHistoryItem).filter(Boolean).slice(0, MAX_HISTORY_ITEMS);
                return historyCache;
            } catch (err) {
                return historyCache;
            }
        }

        function saveHistory(items) {
            let trimmed = items.slice(0, MAX_HISTORY_ITEMS);
            historyCache = trimmed;
            try {
                localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
                return;
            } catch (err) {}
            // Quota fallback: drop per-file lists from older entries first, then oldest entries
            trimmed = trimmed.map((item, idx) => (idx === 0 ? item : Object.assign({}, item, { files: [] })));
            while (trimmed.length > 0) {
                try {
                    localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
                    historyCache = trimmed;
                    return;
                } catch (err) {
                    if (trimmed.length === 1 && trimmed[0].files && trimmed[0].files.length > 0) {
                        trimmed = [Object.assign({}, trimmed[0], { files: [] })];
                    } else {
                        trimmed = trimmed.slice(0, -1);
                    }
                }
            }
        }

        function makeHistoryId() {
            return (typeof crypto !== 'undefined' && crypto.randomUUID)
                ? crypto.randomUUID()
                : String(Date.now()) + '-' + Math.random().toString(36).slice(2, 8);
        }

        function recordHistory(entry) {
            const id = entry.id || makeHistoryId();
            const items = loadHistory().filter((existing) => existing.id !== id);
            items.unshift(sanitizeHistoryItem({
                id: id,
                key: entry.key || '',
                name: entry.name || 'Upload',
                fileCount: Number(entry.fileCount) || 1,
                uploadedCount: Number.isFinite(Number(entry.uploadedCount)) ? Number(entry.uploadedCount) : undefined,
                totalSize: Number(entry.totalSize) || 0,
                status: entry.status || 'done',
                error: entry.error || '',
                files: Array.isArray(entry.files) ? entry.files : [],
                uploadedAt: entry.uploadedAt || Date.now()
            }));
            saveHistory(items.filter(Boolean));
            renderHistory();
        }

        async function copyText(text, btn) {
            if (!text) return;
            try {
                let copied = false;
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(text);
                    copied = true;
                } else {
                    const ta = document.createElement('textarea');
                    ta.value = text;
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    copied = document.execCommand('copy');
                    ta.remove();
                }
                if (copied && btn) {
                    const prev = btn.textContent;
                    btn.textContent = 'Copied';
                    setTimeout(() => { btn.textContent = prev; }, 1400);
                }
            } catch (err) {}
        }

        function formatTimestamp(ts) {
            try {
                return new Date(ts).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                });
            } catch (err) {
                return '';
            }
        }

        function renderHistory() {
            const items = loadHistory();
            if (items.length === 0) {
                historySection.classList.add('hidden');
                historyList.textContent = '';
                historyCount.textContent = '0';
                return;
            }
            historySection.classList.remove('hidden');
            historyCount.textContent = String(items.length);
            const hasCopyableKeys = items.some((item) => item.key && (item.status === 'done' || item.uploadedCount > 0));
            copyAllHistoryBtn.classList.toggle('hidden', !hasCopyableKeys);
            historyList.textContent = '';

            const statusLabels = { done: 'Uploaded', failed: 'Failed', interrupted: 'Interrupted', uploading: 'Uploading' };
            for (const item of items) {
                const row = document.createElement('div');
                row.className = 'history-item';

                const info = document.createElement('div');
                info.className = 'history-info';

                const top = document.createElement('div');
                top.className = 'history-top';

                const badge = document.createElement('span');
                const statusClass = (item.status === 'failed' || item.status === 'interrupted' || item.status === 'uploading') ? item.status : 'done';
                badge.className = 'history-badge ' + statusClass;
                badge.textContent = statusLabels[statusClass] || 'Uploaded';
                top.appendChild(badge);

                const nameEl = document.createElement('div');
                nameEl.className = 'history-name';
                nameEl.textContent = item.name;
                nameEl.title = item.name;
                top.appendChild(nameEl);
                info.appendChild(top);

                const meta = document.createElement('div');
                meta.className = 'history-meta';
                const countText = item.fileCount > 1 && item.status !== 'done'
                    ? item.uploadedCount + ' / ' + item.fileCount + ' uploaded'
                    : item.fileCount + (item.fileCount === 1 ? ' file' : ' files');
                const timeText = formatTimestamp(item.uploadedAt);
                meta.textContent = countText + ' · ' + formatSize(item.totalSize) + (timeText ? ' · ' + timeText : '');
                if (item.uploadedAt) {
                    try { meta.title = new Date(item.uploadedAt).toLocaleString(); } catch (err) {}
                }
                info.appendChild(meta);

                if (item.key) {
                    const keyEl = document.createElement('div');
                    keyEl.className = 'history-key';
                    keyEl.textContent = item.key;
                    info.appendChild(keyEl);
                }
                if (item.error) {
                    const errEl = document.createElement('div');
                    errEl.className = 'history-error';
                    errEl.textContent = item.error;
                    info.appendChild(errEl);
                }
                if (item.files && item.files.length > 1) {
                    const details = document.createElement('details');
                    details.className = 'history-files';
                    if (item.status !== 'done') details.open = true;
                    const summary = document.createElement('summary');
                    const remaining = Math.max(0, item.fileCount - item.uploadedCount);
                    summary.textContent = item.status === 'done'
                        ? item.fileCount + ' files'
                        : item.uploadedCount + ' uploaded · ' + remaining + ' not uploaded';
                    details.appendChild(summary);
                    const ul = document.createElement('ul');
                    ul.className = 'history-files-list';
                    const marks = { done: '✓', failed: '×', pending: '○' };
                    for (const f of item.files) {
                        const li = document.createElement('li');
                        li.className = 'history-file-row ' + f.status;
                        const mark = document.createElement('span');
                        mark.className = 'history-file-mark ' + f.status;
                        mark.textContent = marks[f.status] || '○';
                        const pathSpan = document.createElement('span');
                        pathSpan.className = 'history-file-path';
                        pathSpan.textContent = f.path;
                        pathSpan.title = f.path + ' (' + formatSize(f.size) + ')';
                        li.appendChild(mark);
                        li.appendChild(pathSpan);
                        ul.appendChild(li);
                    }
                    if (item.fileCount > item.files.length) {
                        const more = document.createElement('li');
                        more.className = 'history-files-more';
                        more.textContent = '+' + (item.fileCount - item.files.length) + ' more files';
                        ul.appendChild(more);
                    }
                    details.appendChild(ul);
                    info.appendChild(details);
                }
                row.appendChild(info);

                const actions = document.createElement('div');
                actions.className = 'history-item-actions';

                if (item.key) {
                    const copyBtn = document.createElement('button');
                    copyBtn.type = 'button';
                    copyBtn.className = 'secondary history-copy';
                    copyBtn.textContent = 'Copy';
                    copyBtn.addEventListener('click', () => copyText(item.key, copyBtn));
                    actions.appendChild(copyBtn);
                }

                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'queue-remove';
                delBtn.textContent = '×';
                delBtn.setAttribute('aria-label', 'Remove history item ' + item.name);
                delBtn.addEventListener('click', () => {
                    const next = loadHistory().filter((entry) => entry.id !== item.id);
                    saveHistory(next);
                    renderHistory();
                    if (currentView === 'staged' && queue.length > 0) renderQueue();
                });
                actions.appendChild(delBtn);

                row.appendChild(actions);
                historyList.appendChild(row);
            }
        }

        copyKeyBtn.addEventListener('click', () => copyText(fileKeyDisplay.textContent || '', copyKeyBtn));

        copyAllHistoryBtn.addEventListener('click', () => {
            const keys = loadHistory()
                .filter((item) => item.key && (item.status === 'done' || item.uploadedCount > 0))
                .map((item) => item.key);
            if (keys.length > 0) copyText(keys.join('\\n'), copyAllHistoryBtn);
        });

        clearHistoryBtn.addEventListener('click', () => {
            saveHistory([]);
            renderHistory();
            if (currentView === 'staged' && queue.length > 0) renderQueue();
        });

        window.addEventListener('storage', (event) => {
            if (event.key === HISTORY_KEY) {
                try {
                    renderHistory();
                    if (currentView === 'staged' && queue.length > 0) renderQueue();
                } catch (err) {}
            }
        });

        try { renderHistory(); } catch (err) {}

        class Cancelled extends Error {
            constructor() { super('Cancelled'); }
        }

        function setView(viewName) {
            currentView = viewName;
            Object.values(views).forEach((el) => el.classList.add('hidden'));
            views[viewName].classList.remove('hidden');
            dropzone.className = 'dropzone';
            if (viewName === 'staged') dropzone.classList.add('staged');
            if (viewName === 'uploading') dropzone.classList.add('uploading');
            if (viewName === 'success') dropzone.classList.add('success');
            if (viewName === 'error') dropzone.classList.add('error');
            sendBtn.classList.toggle('hidden', viewName !== 'staged');
            cancelBtn.classList.toggle('hidden', viewName !== 'uploading');
            backBtn.classList.toggle('hidden', !(viewName === 'error' && queue.length > 0));
            resetBtn.classList.toggle('hidden', viewName !== 'success' && !(viewName === 'error' && queue.length === 0));
        }

        function showError(message) {
            errorMsg.textContent = message;
            setView('error');
        }

        function formatSize(bytes) {
            if (bytes === 0) return '0 B';
            const k = 1024;
            const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
            const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
            return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
        }

        function setProgress(loaded, total) {
            const pct = total ? Math.min(100, Math.floor((loaded / total) * 100)) : 0;
            progressFill.style.width = pct + '%';
            progressLabel.textContent = pct + '% · ' + formatSize(loaded) + ' of ' + formatSize(total) + currentFileNote;
        }

        function queueStats() {
            let fileCount = 0;
            let totalSize = 0;
            for (const item of queue) {
                if (item.kind === 'folder') {
                    fileCount += item.entries.length;
                    totalSize += item.totalSize;
                } else {
                    fileCount += 1;
                    totalSize += item.size;
                }
            }
            return { fileCount: fileCount, totalSize: totalSize };
        }

        function createFileIcon(isFolder) {
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('class', 'queue-icon');
            svg.setAttribute('viewBox', '0 0 24 24');
            svg.setAttribute('fill', 'none');
            svg.setAttribute('stroke', 'currentColor');
            svg.setAttribute('stroke-width', '2');
            svg.setAttribute('stroke-linecap', 'round');
            svg.setAttribute('stroke-linejoin', 'round');
            svg.setAttribute('aria-hidden', 'true');
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', isFolder
                ? 'M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z'
                : 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z');
            svg.appendChild(path);
            if (!isFolder) {
                const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
                poly.setAttribute('points', '14 2 14 8 20 8');
                svg.appendChild(poly);
            }
            return svg;
        }

        function createNameElement(name, isFolder) {
            const el = document.createElement('div');
            el.className = 'queue-name';
            const span = document.createElement('span');
            if (!isFolder) {
                const dot = name.lastIndexOf('.');
                if (dot > 0 && dot < name.length - 1 && name.length - dot <= 12) {
                    span.textContent = name.slice(0, dot);
                    el.appendChild(span);
                    el.appendChild(document.createTextNode(name.slice(dot)));
                    return el;
                }
            }
            span.textContent = name;
            el.appendChild(span);
            return el;
        }

        function inspectQueuedZip(item) {
            item.zipState = { status: 'inspecting' };
            inspectZipFile(item.file)
                .then((result) => {
                    if (!queue.some((entry) => entry.id === item.id)) return;
                    item.zipState = result.ok
                        ? { status: 'ready', info: result }
                        : { status: 'skipped', reason: result.reason };
                    if (currentView === 'staged') renderQueue();
                })
                .catch(() => {
                    if (!queue.some((entry) => entry.id === item.id)) return;
                    item.zipState = { status: 'skipped', reason: 'Could not inspect ZIP — uploads as-is' };
                    if (currentView === 'staged') renderQueue();
                });
        }

        async function unpackQueuedZip(item) {
            if (!item.zipState || item.zipState.status !== 'ready') return;
            item.zipState = { status: 'unpacking', info: item.zipState.info };
            if (currentView === 'staged') renderQueue();
            try {
                const unpacked = await unpackZipFile(item.file, item.zipState.info);
                const idx = queue.findIndex((entry) => entry.id === item.id);
                if (idx < 0) return;
                const nextCount = queueStats().fileCount - 1 + unpacked.entries.length;
                if (nextCount > MAX_FOLDER_FILES) {
                    item.zipState = { status: 'skipped', reason: 'Over ' + MAX_FOLDER_FILES + ' total files — uploads as-is' };
                    if (currentView === 'staged') renderQueue();
                    return;
                }
                queue[idx] = {
                    kind: 'folder',
                    id: nextItemId++,
                    name: unpacked.name,
                    entries: unpacked.entries,
                    totalSize: unpacked.totalSize,
                    fromZip: true
                };
                if (currentView === 'staged') renderQueue();
            } catch (err) {
                if (!queue.some((entry) => entry.id === item.id)) return;
                item.zipState = {
                    status: 'skipped',
                    reason: ((err && err.message) || 'Could not unpack') + ' — uploads as-is'
                };
                if (currentView === 'staged') renderQueue();
            }
        }

        function renderQueue() {
            if (queue.length === 0) {
                setView('default');
                return;
            }
            const dupIndex = buildDuplicateIndex(historyCache);
            queueList.textContent = '';
            for (const item of queue) {
                const row = document.createElement('div');
                row.className = 'queue-item';
                row.appendChild(createFileIcon(item.kind === 'folder'));

                const info = document.createElement('div');
                info.className = 'queue-info';

                const top = document.createElement('div');
                top.className = 'queue-top';
                top.appendChild(createNameElement(item.name, item.kind === 'folder'));

                if (item.kind === 'folder' && item.fromZip) {
                    const zipBadge = document.createElement('span');
                    zipBadge.className = 'queue-badge zip';
                    zipBadge.textContent = 'Unpacked';
                    top.appendChild(zipBadge);
                }

                if (item.kind === 'file') {
                    const dup = lookupDuplicate(dupIndex, item.name, item.size);
                    if (dup) {
                        const dupBadge = document.createElement('span');
                        dupBadge.className = 'queue-badge dup';
                        dupBadge.textContent = 'Uploaded earlier';
                        dupBadge.title = (dup.uploadedAt ? formatTimestamp(dup.uploadedAt) + ' · ' : '') + (dup.key || '');
                        top.appendChild(dupBadge);
                    }
                } else if (item.kind === 'folder') {
                    const dupCount = item.entries.filter((entry) => lookupDuplicate(dupIndex, entry.path, entry.file.size)).length;
                    if (dupCount > 0) {
                        const dupBadge = document.createElement('span');
                        dupBadge.className = 'queue-badge dup';
                        dupBadge.textContent = dupCount === item.entries.length
                            ? 'Already uploaded'
                            : dupCount + ' already uploaded';
                        top.appendChild(dupBadge);
                    }
                }
                info.appendChild(top);

                const meta = document.createElement('div');
                meta.className = 'queue-meta';
                if (item.kind === 'folder') {
                    meta.textContent = item.entries.length + (item.entries.length === 1 ? ' file · ' : ' files · ') + formatSize(item.totalSize);
                } else if (item.zipState) {
                    if (item.zipState.status === 'inspecting') {
                        meta.textContent = formatSize(item.size) + ' · Inspecting ZIP…';
                    } else if (item.zipState.status === 'unpacking') {
                        meta.textContent = formatSize(item.size) + ' · Unpacking ZIP…';
                    } else if (item.zipState.status === 'ready') {
                        const z = item.zipState.info;
                        meta.textContent = formatSize(item.size) + ' · ZIP (' + z.fileCount + (z.fileCount === 1 ? ' file' : ' files') + ', ' + formatSize(z.totalUncompressed) + ')'
                            + (z.skippedSymlinks ? ' · ' + z.skippedSymlinks + ' symlink skipped' : '');
                    } else {
                        meta.textContent = formatSize(item.size) + ' · ' + item.zipState.reason;
                    }
                } else if (isRarFileName(item.name)) {
                    meta.textContent = formatSize(item.size) + ' · .rar uploads as-is';
                } else {
                    meta.textContent = formatSize(item.size);
                }
                info.appendChild(meta);
                row.appendChild(info);

                const actions = document.createElement('div');
                actions.className = 'queue-item-actions';

                if (item.kind === 'file' && item.zipState && (item.zipState.status === 'ready' || item.zipState.status === 'unpacking')) {
                    const unpackBtn = document.createElement('button');
                    unpackBtn.type = 'button';
                    unpackBtn.className = 'secondary queue-unpack';
                    unpackBtn.textContent = item.zipState.status === 'unpacking' ? 'Unpacking…' : 'Unpack';
                    unpackBtn.disabled = item.zipState.status === 'unpacking';
                    unpackBtn.addEventListener('click', () => { void unpackQueuedZip(item); });
                    actions.appendChild(unpackBtn);
                }

                const removeBtn = document.createElement('button');
                removeBtn.type = 'button';
                removeBtn.className = 'queue-remove';
                removeBtn.textContent = '×';
                removeBtn.setAttribute('aria-label', 'Remove ' + item.name);
                removeBtn.addEventListener('click', () => {
                    queue = queue.filter((entry) => entry.id !== item.id);
                    renderQueue();
                });
                actions.appendChild(removeBtn);
                row.appendChild(actions);
                queueList.appendChild(row);
            }
            const stats = queueStats();
            const countLabel = stats.fileCount + (stats.fileCount === 1 ? ' file' : ' files');
            const unpacking = queue.some((item) => item.zipState && item.zipState.status === 'unpacking');
            queueSummary.textContent = countLabel + ' · ' + formatSize(stats.totalSize);
            sendBtn.textContent = unpacking ? 'Unpacking…' : 'Send ' + countLabel;
            sendBtn.disabled = unpacking;
            setView('staged');
        }

        function addGroups(newGroups) {
            if (!newGroups.length) return;
            if (currentView === 'success' || currentView === 'error') queue = [];
            const currentCount = queueStats().fileCount;
            const addedCount = newGroups.reduce((sum, item) => sum + (item.kind === 'folder' ? item.entries.length : 1), 0);
            if (currentCount + addedCount > MAX_FOLDER_FILES) {
                showError('Select at most ' + MAX_FOLDER_FILES + ' files in one upload.');
                return;
            }
            queue.push.apply(queue, newGroups);
            for (const item of newGroups) {
                if (item.kind === 'file' && isZipFileName(item.name)) {
                    inspectQueuedZip(item);
                }
            }
            renderQueue();
        }

        function sanitizeSegment(raw) {
            let name = (raw || '').split(/[\\\\/]/).pop() || '';
            name = name
                .replace(/[<>:"/\\\\|?*\\x00-\\x1f]/g, '_')
                .replace(/\\s+/g, ' ')
                .trim()
                .replace(/[. ]+$/, '');
            const stem = name.replace(/\\.[^.]*$/, '');
            if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(stem)) {
                name = '_' + name;
            }
            if (name.length > 120) {
                const dot = name.lastIndexOf('.');
                name = dot > name.length - 16 ? name.slice(0, 104) + name.slice(dot) : name.slice(0, 120);
            }
            return name || 'file';
        }

        function pathKeyOf(path) {
            return path.replace(/\\\\/g, '/').split('/').map(sanitizeSegment).join('/').toLowerCase().normalize('NFC');
        }

        function uniqueSegment(name, used) {
            const base = sanitizeSegment(name);
            let candidate = base;
            let n = 2;
            while (used.has(sanitizeSegment(candidate).toLowerCase().normalize('NFC'))) {
                const suffix = ' (' + n + ')';
                const maxPrefix = Math.max(1, 120 - suffix.length);
                candidate = base.slice(0, maxPrefix).replace(/[. ]+$/, '') + suffix;
                n += 1;
            }
            used.add(sanitizeSegment(candidate).toLowerCase().normalize('NFC'));
            return candidate;
        }

        function uniquePath(path, used) {
            let candidate = path;
            const slash = path.lastIndexOf('/');
            const dir = slash >= 0 ? path.slice(0, slash + 1) : '';
            const rawBase = slash >= 0 ? path.slice(slash + 1) : path;
            const base = sanitizeSegment(rawBase);
            const dot = base.lastIndexOf('.');
            const hasExt = dot > 0 && base.length - dot <= 16;
            const stem = hasExt ? base.slice(0, dot) : base;
            const ext = hasExt ? base.slice(dot) : '';
            let n = 2;
            while (used.has(pathKeyOf(candidate))) {
                const suffix = ' (' + n + ')';
                const maxStem = Math.max(1, 120 - suffix.length - ext.length);
                candidate = dir + stem.slice(0, maxStem).replace(/[. ]+$/, '') + suffix + ext;
                n += 1;
            }
            used.add(pathKeyOf(candidate));
            return candidate;
        }

        function buildUploadPlan(groups) {
            if (groups.length === 1 && groups[0].kind === 'file') {
                return {
                    entries: [{ file: groups[0].file, path: groups[0].name }],
                    batchName: null
                };
            }
            const usedPaths = new Set();
            if (groups.length === 1 && groups[0].kind === 'folder') {
                const entries = groups[0].entries.map((entry) => ({
                    file: entry.file,
                    path: uniquePath(entry.path, usedPaths)
                }));
                return { entries: entries, batchName: groups[0].name };
            }
            const usedRoots = new Set();
            const entries = [];
            for (const group of groups) {
                if (group.kind === 'folder') {
                    const folderPrefix = uniqueSegment(group.name, usedRoots);
                    for (const entry of group.entries) {
                        entries.push({
                            file: entry.file,
                            path: uniquePath(folderPrefix + '/' + entry.path, usedPaths)
                        });
                    }
                } else {
                    entries.push({
                        file: group.file,
                        path: uniquePath(group.name, usedPaths)
                    });
                }
            }
            return { entries: entries, batchName: 'Files' };
        }

        function readFileEntry(entry) {
            return new Promise((resolve, reject) => entry.file(resolve, reject));
        }

        function readDirectory(entry) {
            const reader = entry.createReader();
            const children = [];
            return new Promise((resolve, reject) => {
                const next = () => reader.readEntries((items) => {
                    if (items.length === 0) {
                        resolve(children);
                        return;
                    }
                    children.push.apply(children, items);
                    next();
                }, reject);
                next();
            });
        }

        async function collectEntry(entry, path, files) {
            if (entry.isFile) {
                files.push({ file: await readFileEntry(entry), path: path });
                return;
            }
            if (!entry.isDirectory) return;
            const children = await readDirectory(entry);
            for (const child of children) {
                const childPath = path ? path + '/' + child.name : child.name;
                await collectEntry(child, childPath, files);
            }
        }

        function fallbackFileName(file) {
            if (file.name) return file.name;
            const sub = (file.type || '').split('/')[1] || '';
            const ext = sub.replace(/[^a-z0-9]/gi, '').toLowerCase();
            return ext ? 'pasted.' + ext : 'pasted-file';
        }

        async function groupsFromDataTransfer(dataTransfer) {
            if (!dataTransfer) return [];
            const items = Array.from(dataTransfer.items || []);
            const roots = items
                .map((item) => item.webkitGetAsEntry ? item.webkitGetAsEntry() : null)
                .filter(Boolean);
            const groups = [];
            if (roots.length > 0) {
                for (const root of roots) {
                    if (root.isDirectory) {
                        const entries = [];
                        const children = await readDirectory(root);
                        for (const child of children) await collectEntry(child, child.name, entries);
                        if (entries.length > 0) {
                            const totalSize = entries.reduce((sum, entry) => sum + entry.file.size, 0);
                            groups.push({ kind: 'folder', id: nextItemId++, name: root.name, entries: entries, totalSize: totalSize });
                        }
                    } else if (root.isFile) {
                        const file = await readFileEntry(root);
                        groups.push({ kind: 'file', id: nextItemId++, name: fallbackFileName(file), size: file.size, file: file });
                    }
                }
                return groups;
            }
            const files = items
                .map((item) => item.kind === 'file' ? item.getAsFile() : null)
                .filter(Boolean);
            const source = files.length > 0 ? files : Array.from(dataTransfer.files || []);
            return source.map((file) => ({
                kind: 'file',
                id: nextItemId++,
                name: fallbackFileName(file),
                size: file.size,
                file: file
            }));
        }

        window.addEventListener('dragenter', (event) => {
            if (currentView === 'uploading') return;
            if (!event.dataTransfer || !Array.from(event.dataTransfer.types || []).includes('Files')) return;
            event.preventDefault();
            dragDepth += 1;
            dropzone.classList.add('drag-over');
        });

        window.addEventListener('dragover', (event) => {
            if (!event.dataTransfer || !Array.from(event.dataTransfer.types || []).includes('Files')) return;
            event.preventDefault();
            if (currentView !== 'uploading') dropzone.classList.add('drag-over');
        });

        window.addEventListener('dragleave', () => {
            dragDepth = Math.max(0, dragDepth - 1);
            if (dragDepth === 0) dropzone.classList.remove('drag-over');
        });

        window.addEventListener('drop', async (event) => {
            event.preventDefault();
            dragDepth = 0;
            dropzone.classList.remove('drag-over');
            if (currentView === 'uploading') return;
            try {
                const groups = await groupsFromDataTransfer(event.dataTransfer);
                if (groups.length === 0) {
                    showError('The dropped selection contains no files.');
                    return;
                }
                addGroups(groups);
            } catch (err) {
                showError((err && err.message) || 'The dropped items could not be read.');
            }
        });

        window.addEventListener('paste', async (event) => {
            if (currentView === 'uploading') return;
            try {
                const groups = await groupsFromDataTransfer(event.clipboardData);
                if (groups.length === 0) return;
                event.preventDefault();
                addGroups(groups);
            } catch (err) {
                showError((err && err.message) || 'The pasted items could not be read.');
            }
        });

        filePickerBtn.addEventListener('click', () => fileInput.click());
        folderPickerBtn.addEventListener('click', () => folderInput.click());
        addFilesBtn.addEventListener('click', () => fileInput.click());
        addFolderBtn.addEventListener('click', () => folderInput.click());

        clearBtn.addEventListener('click', () => {
            queue = [];
            renderQueue();
        });

        sendBtn.addEventListener('click', () => {
            if (queue.length === 0 || queue.some((item) => item.zipState && item.zipState.status === 'unpacking')) return;
            const plan = buildUploadPlan(queue);
            void uploadSelection(plan.entries, plan.batchName);
        });

        fileInput.addEventListener('change', () => {
            const files = Array.from(fileInput.files || []);
            fileInput.value = '';
            if (files.length === 0) return;
            addGroups(files.map((file) => ({
                kind: 'file',
                id: nextItemId++,
                name: file.name,
                size: file.size,
                file: file
            })));
        });

        folderInput.addEventListener('change', () => {
            const files = Array.from(folderInput.files || []);
            folderInput.value = '';
            if (files.length === 0) {
                showError('The selected folder contains no files.');
                return;
            }
            const firstParts = (files[0].webkitRelativePath || files[0].name).split('/');
            const folderName = firstParts.length > 1 ? firstParts[0] : 'Folder';
            const entries = files.map((file) => {
                const parts = (file.webkitRelativePath || file.name).split('/');
                return { file: file, path: parts.length > 1 ? parts.slice(1).join('/') : file.name };
            });
            const totalSize = entries.reduce((sum, entry) => sum + entry.file.size, 0);
            addGroups([{ kind: 'folder', id: nextItemId++, name: folderName, entries: entries, totalSize: totalSize }]);
        });

        backBtn.addEventListener('click', () => renderQueue());

        resetBtn.addEventListener('click', () => {
            queue = [];
            setView('default');
            fileInput.value = '';
            folderInput.value = '';
        });

        let tsWidgetId = null;
        let tsTokenSpent = false;
        let tsPendingResolve = null;

        function freshToken() {
            if (!TS_SITEKEY) return Promise.resolve(undefined);
            return new Promise((resolve) => {
                const finish = (token) => { tsPendingResolve = null; resolve(token); };
                tsPendingResolve = finish;
                turnstile.ready(() => {
                    if (tsWidgetId === null) {
                        tsWidgetId = turnstile.render(document.getElementById('ts-slot'), {
                            sitekey: TS_SITEKEY,
                            action: 'upload',
                            callback: (token) => { tsTokenSpent = false; if (tsPendingResolve) finish(token); },
                            'error-callback': () => { if (tsPendingResolve) finish(null); },
                            'expired-callback': () => { tsTokenSpent = true; }
                        });
                    } else {
                        const existing = turnstile.getResponse(tsWidgetId);
                        if (existing && !tsTokenSpent) { finish(existing); return; }
                        turnstile.reset(tsWidgetId);
                    }
                });
                setTimeout(() => { if (tsPendingResolve) finish(null); }, 30000);
            });
        }

        function batchUrl(batch, suffix) {
            return '/api/batches/' + encodeURIComponent(batch.id) + suffix;
        }

        async function startBatch(name, entries, token) {
            const totalSize = entries.reduce((sum, entry) => sum + entry.file.size, 0);
            if (!Number.isSafeInteger(totalSize)) throw new Error('The selected files are too large to describe safely.');
            const response = await fetch('/api/batches', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: name, fileCount: entries.length, totalSize: totalSize, turnstileToken: token })
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Failed to start upload');
            return result;
        }

        async function finishBatch(batch) {
            const response = await fetch(batchUrl(batch, '/complete'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token: batch.token })
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Failed to finish upload');
            return result;
        }

        async function abortBatch(batch) {
            try {
                await fetch(batchUrl(batch, '/abort'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ token: batch.token }),
                    keepalive: true
                });
            } catch (err) {}
        }

        function sessionUrl(session, suffix) {
            return '/api/mpu/' + encodeURIComponent(session.uploadId) + suffix + '?key=' + encodeURIComponent(session.key);
        }

        function isRetryableStatus(status) {
            return status === 408 || status === 429 || status >= 500;
        }

        function totalTimeoutForBytes(bytes) {
            const sizeBased = Math.ceil((bytes || 0) / MIN_THROUGHPUT_BPS) * 1000 + PART_RESPONSE_TIMEOUT_MS;
            return Math.max(PART_TOTAL_TIMEOUT_MS, sizeBased);
        }

        function retryDelayMs(attemptIndex) {
            const exp = Math.min(RETRY_MAX_DELAY_MS, RETRY_BASE_DELAY_MS * Math.pow(2, attemptIndex));
            return Math.round(exp * (0.75 + Math.random() * 0.5));
        }

        function sleepCancellable(ms) {
            return new Promise((resolve, reject) => {
                if (cancelRequested) { reject(new Cancelled()); return; }
                const timer = setTimeout(() => {
                    activeRetryCancel = null;
                    resolve();
                }, ms);
                activeRetryCancel = () => {
                    clearTimeout(timer);
                    activeRetryCancel = null;
                    reject(new Cancelled());
                };
            });
        }

        function putPartOnce(session, partNumber, blob, bytesBefore, total) {
            return new Promise((resolve, reject) => {
                if (cancelRequested) return reject(new Cancelled());
                const xhr = new XMLHttpRequest();
                currentXhr = xhr;
                let lastLoaded = 0;
                let stalled = false;
                let stallTimer = null;

                const clearStallTimer = () => {
                    if (stallTimer !== null) {
                        clearTimeout(stallTimer);
                        stallTimer = null;
                    }
                };
                const armStallTimer = (ms) => {
                    clearStallTimer();
                    stallTimer = setTimeout(() => {
                        stalled = true;
                        xhr.abort();
                    }, ms);
                };

                xhr.open('PUT', sessionUrl(session, '/parts/' + partNumber));
                xhr.timeout = totalTimeoutForBytes(blob.size);
                armStallTimer(PART_STALL_TIMEOUT_MS);

                xhr.upload.onprogress = (event) => {
                    if (event.lengthComputable) setProgress(bytesBefore + event.loaded, total);
                    if (event.loaded > lastLoaded) {
                        lastLoaded = event.loaded;
                        armStallTimer(event.loaded >= blob.size ? PART_RESPONSE_TIMEOUT_MS : PART_STALL_TIMEOUT_MS);
                    }
                };
                xhr.onload = () => {
                    clearStallTimer();
                    if (xhr.status >= 200 && xhr.status < 300) {
                        try {
                            resolve(JSON.parse(xhr.responseText).etag);
                        } catch (err) {
                            const parseErr = new Error('Invalid server response for part ' + partNumber);
                            parseErr.retryable = true;
                            reject(parseErr);
                        }
                        return;
                    }
                    let reason = 'Part ' + partNumber + ' failed (' + xhr.status + ')';
                    try { reason = JSON.parse(xhr.responseText).error || reason; } catch (err) {}
                    const err = new Error(reason);
                    err.retryable = isRetryableStatus(xhr.status);
                    reject(err);
                };
                xhr.onerror = () => {
                    clearStallTimer();
                    const err = new Error('Network error while uploading — try again');
                    err.retryable = true;
                    reject(err);
                };
                xhr.ontimeout = () => {
                    clearStallTimer();
                    const err = new Error('Part ' + partNumber + ' timed out — check your connection and try again');
                    err.retryable = true;
                    reject(err);
                };
                xhr.onabort = () => {
                    clearStallTimer();
                    if (cancelRequested || !stalled) {
                        reject(new Cancelled());
                        return;
                    }
                    const err = new Error('Part ' + partNumber + ' stalled — check your connection and try again');
                    err.retryable = true;
                    reject(err);
                };
                xhr.send(blob);
            });
        }

        async function putPart(session, partNumber, totalParts, blob, bytesBefore, total) {
            for (let attempt = 0; attempt <= PART_MAX_RETRIES; attempt++) {
                try {
                    return await putPartOnce(session, partNumber, blob, bytesBefore, total);
                } catch (err) {
                    if (err instanceof Cancelled || !err || !err.retryable || attempt === PART_MAX_RETRIES) {
                        throw err;
                    }
                    progressLabel.textContent = 'Retrying part ' + partNumber + '/' + totalParts + ' (attempt ' + (attempt + 2) + '/' + (PART_MAX_RETRIES + 1) + ')…';
                    await sleepCancellable(retryDelayMs(attempt));
                }
            }
        }

        async function multipartUpload(entry, token, batch, bytesBefore, total) {
            if (cancelRequested) throw new Cancelled();
            const file = entry.file;
            const request = { name: file.name, size: file.size, type: file.type, turnstileToken: token };
            if (batch) {
                request.batchId = batch.id;
                request.batchToken = batch.token;
                request.relativePath = entry.path;
            }
            const response = await fetch('/api/mpu', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(request)
            });
            const started = await response.json();
            if (!response.ok) throw new Error(started.error || 'Failed to start upload');
            const session = started;
            activeMpu = { uploadId: session.uploadId, key: session.key, batch: batch, claimId: session.claimId };
            const etags = [];
            try {
                const parts = Math.ceil(file.size / session.partSize);
                for (let index = 0; index < parts; index++) {
                    const start = index * session.partSize;
                    const blob = file.slice(start, Math.min(start + session.partSize, file.size));
                    const etag = await putPart(session, index + 1, parts, blob, bytesBefore + start, total);
                    etags.push({ partNumber: index + 1, etag: etag });
                }
                const completeBody = { parts: etags, name: entry.path, size: file.size };
                if (batch) {
                    completeBody.batchId = batch.id;
                    completeBody.batchToken = batch.token;
                    completeBody.claimId = session.claimId;
                }
                const done = await fetch(sessionUrl(session, '/complete'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(completeBody)
                });
                const result = await done.json();
                if (!done.ok) throw new Error(result.error || 'Failed to finish upload');
                activeMpu = null;
                return result.key;
            } catch (err) {
                activeMpu = null;
                const abortBody = batch ? {
                    batchId: batch.id,
                    batchToken: batch.token,
                    claimId: session.claimId
                } : {};
                try {
                    await fetch(sessionUrl(session, '/abort'), {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(abortBody),
                        keepalive: true
                    });
                } catch (abortError) {}
                throw err;
            }
        }

        function singlePut(entry, token, batch, bytesBefore, total) {
            return new Promise((resolve, reject) => {
                const file = entry.file;
                const xhr = new XMLHttpRequest();
                currentXhr = xhr;
                let lastLoaded = 0;
                let stalled = false;
                let stallTimer = null;

                const clearStallTimer = () => {
                    if (stallTimer !== null) {
                        clearTimeout(stallTimer);
                        stallTimer = null;
                    }
                };
                const armStallTimer = (ms) => {
                    clearStallTimer();
                    stallTimer = setTimeout(() => {
                        stalled = true;
                        xhr.abort();
                    }, ms);
                };

                xhr.open('PUT', '/api/upload');
                xhr.timeout = totalTimeoutForBytes(file.size);
                xhr.setRequestHeader('x-file-name', encodeURIComponent(file.name));
                xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
                if (token) xhr.setRequestHeader('x-turnstile-token', token);
                if (batch) {
                    xhr.setRequestHeader('x-batch-id', batch.id);
                    xhr.setRequestHeader('x-batch-token', batch.token);
                    xhr.setRequestHeader('x-relative-path', encodeURIComponent(entry.path));
                    xhr.setRequestHeader('x-file-size', String(file.size));
                }
                armStallTimer(PART_STALL_TIMEOUT_MS);
                xhr.upload.onprogress = (event) => {
                    if (event.lengthComputable) setProgress(bytesBefore + event.loaded, total);
                    if (event.loaded > lastLoaded) {
                        lastLoaded = event.loaded;
                        armStallTimer(event.loaded >= file.size ? PART_RESPONSE_TIMEOUT_MS : PART_STALL_TIMEOUT_MS);
                    }
                };
                xhr.onload = () => {
                    clearStallTimer();
                    if (xhr.status >= 200 && xhr.status < 300) {
                        resolve(JSON.parse(xhr.responseText).key);
                        return;
                    }
                    let reason = 'Server error (' + xhr.status + ')';
                    try { reason = JSON.parse(xhr.responseText).error || reason; } catch (err) {}
                    reject(new Error(reason));
                };
                xhr.onerror = () => {
                    clearStallTimer();
                    reject(new Error('Network error — check your connection and try again.'));
                };
                xhr.ontimeout = () => {
                    clearStallTimer();
                    reject(new Error('Upload timed out — check your connection and try again.'));
                };
                xhr.onabort = () => {
                    clearStallTimer();
                    if (cancelRequested || !stalled) {
                        reject(new Cancelled());
                        return;
                    }
                    reject(new Error('Upload stalled — check your connection and try again.'));
                };
                xhr.send(file);
            });
        }

        async function uploadSelection(entries, folderName) {
            if (entries.length > MAX_FOLDER_FILES) {
                showError('Select at most ' + MAX_FOLDER_FILES + ' files in one upload.');
                return;
            }
            setView('uploading');
            cancelRequested = false;
            currentFileNote = '';
            progressFill.style.width = '0%';
            progressLabel.textContent = 'Preparing upload…';

            let batch = null;
            const total = entries.reduce((sum, entry) => sum + entry.file.size, 0);
            const displayName = folderName || (entries.length === 1 ? entries[0].path : 'Files');
            const historyId = makeHistoryId();
            const fileRecords = entries.slice(0, MAX_HISTORY_FILES).map((entry) => ({
                path: entry.path,
                size: entry.file.size,
                status: 'pending'
            }));
            let uploadedCount = 0;
            let currentIndex = 0;
            activeUploadMeta = {
                id: historyId,
                key: '',
                name: displayName,
                fileCount: entries.length,
                uploadedCount: 0,
                totalSize: total,
                files: fileRecords
            };
            try {
                const token = await freshToken();
                if (TS_SITEKEY && !token) throw new Error('Bot verification is not answering. Reload the page and try again.');
                if (token) tsTokenSpent = true;
                if (folderName || entries.length > 1) {
                    batch = await startBatch(folderName || 'Files', entries, token);
                    activeBatch = batch;
                    if (activeUploadMeta) activeUploadMeta.key = batch.key || '';
                }

                let uploadedBytes = 0;
                let lastKey = '';
                for (let index = 0; index < entries.length; index++) {
                    currentIndex = index;
                    if (cancelRequested) throw new Cancelled();
                    const entry = entries[index];
                    currentFileNote = entries.length > 1
                        ? ' · ' + (index + 1) + ' of ' + entries.length + ' · ' + entry.path
                        : ' · ' + entry.path;
                    setProgress(uploadedBytes, total);
                    if (entry.file.size >= MPU_THRESHOLD) {
                        lastKey = await multipartUpload(entry, batch ? undefined : token, batch, uploadedBytes, total);
                    } else {
                        lastKey = await singlePut(entry, batch ? undefined : token, batch, uploadedBytes, total);
                    }
                    uploadedBytes += entry.file.size;
                    uploadedCount += 1;
                    if (index < fileRecords.length) fileRecords[index].status = 'done';
                    if (activeUploadMeta) activeUploadMeta.uploadedCount = uploadedCount;
                    setProgress(uploadedBytes, total);
                    if (batch || entries.length > 1) {
                        recordHistory({
                            id: historyId,
                            key: batch ? (batch.key || '') : lastKey,
                            name: displayName,
                            fileCount: entries.length,
                            uploadedCount: uploadedCount,
                            totalSize: total,
                            status: 'uploading',
                            files: fileRecords
                        });
                    }
                }

                if (cancelRequested) throw new Cancelled();
                currentFileNote = ' · Finalizing';
                progressFill.style.width = '100%';
                progressLabel.textContent = 'Finalizing…';
                const result = batch ? await finishBatch(batch) : { key: lastKey };
                activeUploadMeta = null;
                recordHistory({
                    id: historyId,
                    key: result.key,
                    name: displayName,
                    fileCount: entries.length,
                    uploadedCount: entries.length,
                    totalSize: total,
                    status: 'done',
                    files: fileRecords
                });
                queue = [];
                fileKeyDisplay.textContent = result.key;
                successMessage.textContent = entries.length > 1 ? entries.length + ' files uploaded' : 'Upload complete';
                setView('success');
            } catch (err) {
                activeUploadMeta = null;
                if (err instanceof Cancelled) {
                    if (batch) await abortBatch(batch);
                    // Explicit cancel deletes partial batch objects on the server, so remove any in-progress history row
                    const cleaned = loadHistory().filter((existing) => existing.id !== historyId);
                    saveHistory(cleaned);
                    renderHistory();
                    renderQueue();
                } else {
                    // Only abort on server when nothing succeeded yet; preserve already-uploaded files on mid-batch failure
                    if (batch && uploadedCount === 0) await abortBatch(batch);
                    if (currentIndex < fileRecords.length && fileRecords[currentIndex].status === 'pending') {
                        fileRecords[currentIndex].status = 'failed';
                    }
                    const message = (err && err.message) || 'Upload failed';
                    recordHistory({
                        id: historyId,
                        key: uploadedCount > 0 && batch ? (batch.key || '') : '',
                        name: displayName,
                        fileCount: entries.length,
                        uploadedCount: uploadedCount,
                        totalSize: total,
                        status: 'failed',
                        error: message,
                        files: fileRecords
                    });
                    showError(message);
                }
            } finally {
                cancelBtn.classList.add('hidden');
                cancelRequested = false;
                currentXhr = null;
                activeRetryCancel = null;
                currentFileNote = '';
                activeBatch = null;
                activeMpu = null;
                activeUploadMeta = null;
            }
        }

        cancelBtn.addEventListener('click', () => {
            cancelRequested = true;
            if (activeRetryCancel) activeRetryCancel();
            if (currentXhr) currentXhr.abort();
        });

        window.addEventListener('beforeunload', (event) => {
            if (!activeUploadMeta) return;
            event.preventDefault();
            event.returnValue = '';
        });

        window.addEventListener('pagehide', () => {
            const hadUploaded = activeUploadMeta && activeUploadMeta.uploadedCount > 0;
            if (activeUploadMeta) {
                recordHistory({
                    id: activeUploadMeta.id,
                    key: hadUploaded ? activeUploadMeta.key : '',
                    name: activeUploadMeta.name,
                    fileCount: activeUploadMeta.fileCount,
                    uploadedCount: activeUploadMeta.uploadedCount,
                    totalSize: activeUploadMeta.totalSize,
                    status: 'interrupted',
                    files: activeUploadMeta.files
                });
                activeUploadMeta = null;
            }
            if (activeMpu) {
                const mpuAbortBody = activeMpu.batch ? {
                    batchId: activeMpu.batch.id,
                    batchToken: activeMpu.batch.token,
                    claimId: activeMpu.claimId
                } : {};
                navigator.sendBeacon(
                    sessionUrl(activeMpu, '/abort'),
                    new Blob([JSON.stringify(mpuAbortBody)], { type: 'application/json' })
                );
                activeMpu = null;
            }
            // Only abort on server if no files finished uploading; keep completed files safe in R2
            if (!activeBatch || hadUploaded) return;
            const body = new Blob([JSON.stringify({ token: activeBatch.token })], { type: 'application/json' });
            navigator.sendBeacon(batchUrl(activeBatch, '/abort'), body);
        });
    </script>
</body>
</html>`;
}

export function getAdminHtml() {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Admin - File Receiver</title>
    <style>
        :root {
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
            --bg-color: #0f172a;
            --text-color: #f8fafc;
            --accent-color: #38bdf8;
            --glass-bg: rgba(30, 41, 59, 0.7);
            --glass-border: rgba(255, 255, 255, 0.1);
            --danger-color: #f87171;
        }

        body {
            margin: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            background-color: var(--bg-color);
            background-image: 
                radial-gradient(at 0% 0%, hsla(253,16%,7%,1) 0, transparent 50%), 
                radial-gradient(at 50% 0%, hsla(225,39%,30%,1) 0, transparent 50%), 
                radial-gradient(at 100% 0%, hsla(339,49%,30%,1) 0, transparent 50%);
            color: var(--text-color);
        }

        .glass-panel {
            background: var(--glass-bg);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            border: 1px solid var(--glass-border);
            border-radius: 24px;
            padding: 3rem;
            width: 100%;
            max-width: 800px;
            box-shadow: 0 4px 30px rgba(0, 0, 0, 0.5);
        }

        h1 { margin: 0 0 2rem 0; text-align: center; }

        input[type="password"] {
            width: 100%;
            padding: 1rem;
            margin-bottom: 1rem;
            border-radius: 8px;
            border: 1px solid var(--glass-border);
            background: rgba(0,0,0,0.3);
            color: white;
            font-size: 1rem;
        }

        button {
            padding: 0.8rem 1.5rem;
            border-radius: 8px;
            background: var(--accent-color);
            border: none;
            color: #0f172a;
            font-weight: 600;
            cursor: pointer;
        }

        .delete-btn {
            background: var(--danger-color);
            color: white;
            padding: 0.5rem 1rem;
            font-size: 0.8rem;
        }

        .action-btn {
            background: rgba(255,255,255,0.1);
            color: var(--text-color);
            padding: 0.5rem 1rem;
            font-size: 0.8rem;
            margin-right: 0.5rem;
        }

        .file-icon {
            width: 32px;
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }

        .file-list {
            margin-top: 2rem;
            display: flex;
            flex-direction: column;
            gap: 1rem;
            max-height: 400px;
            overflow-y: auto;
        }

        .file-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 1rem;
            background: rgba(255,255,255,0.05);
            border-radius: 8px;
        }

        .hidden { display: none; }
    </style>
</head>
<body>
    <div class="glass-panel">
        <h1>Admin Console</h1>
        
        <div id="login-form">
            <input type="password" id="password-input" placeholder="Enter Admin Password">
            <button onclick="login()">Access Files</button>
            <p id="login-error" style="color: var(--danger-color); margin-top: 1rem;" class="hidden">Invalid Password</p>
        </div>

        <div id="admin-view" class="hidden">
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <h2>Uploaded Files</h2>
                <div style="display: flex; gap: 0.5rem;">
                    <button id="clear-all-btn" class="delete-btn" onclick="clearAll()">Clear all</button>
                    <button onclick="logout()" style="background: transparent; border: 1px solid var(--glass-border); color: var(--text-color);">Logout</button>
                </div>
            </div>
            <div id="file-list" class="file-list"></div>
        </div>
    </div>

    <script>
        const loginForm = document.getElementById('login-form');
        const adminView = document.getElementById('admin-view');
        const fileList = document.getElementById('file-list');
        const passwordInput = document.getElementById('password-input');
        const loginError = document.getElementById('login-error');

        // Enter key support
        passwordInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                login();
            }
        });

        async function login() {
            const pwd = passwordInput.value;
            if (!pwd) return;

            try {
                // Verify password first
                const res = await fetch('/api/files', {
                    headers: { 'X-Admin-Password': pwd }
                });

                if (res.ok) {
                    sessionStorage.setItem('admin_pwd', pwd);
                    loginError.classList.add('hidden');
                    
                    // Switch view
                    loginForm.classList.add('hidden');
                    adminView.classList.remove('hidden');
                    
                    // Fetch and render data independent of the auth check response body (cleaner)
                    refreshList();
                } else {
                    loginError.textContent = "Invalid Password";
                    loginError.classList.remove('hidden');
                }
            } catch (e) {
                console.error(e);
                loginError.textContent = "Connection Error";
                loginError.classList.remove('hidden');
            }
        }

        function logout() {
            sessionStorage.removeItem('admin_pwd');
            location.reload();
        }

        async function clearAll() {
            let count = 0;
            try {
                const res = await fetch('/api/files', { headers: { 'X-Admin-Password': sessionStorage.getItem('admin_pwd') } });
                if (res.ok) count = (await res.json()).files.length;
            } catch (e) {}
            const word = prompt('Delete all ' + count + ' file(s) from the archive? This cannot be undone.\\nType DELETE to confirm:');
            if (word !== 'DELETE') return;
            const res = await fetch('/api/files', {
                method: 'DELETE',
                headers: { 'X-Admin-Password': sessionStorage.getItem('admin_pwd') }
            });
            const data = await res.json();
            if (!res.ok) { alert(data.error || 'Failed'); return; }
            alert('Deleted ' + data.deleted + ' file(s).');
            refreshList();
        }

        // Removed showAdmin as we use refreshList directly now

        async function renderFiles(files) {
            fileList.innerHTML = '';
            if (!files || files.length === 0) {
                fileList.innerHTML = '<p style="text-align: center; color: #94a3b8;">No files found.</p>';
                return;
            }

            for (const file of files) {
                const item = document.createElement('div');
                item.className = 'file-item';
                
                // Determine icon/preview
                let iconHtml = getIcon(file.key);
                let previewContainer = \`<div class="file-icon">\${iconHtml}</div>\`;

                item.innerHTML = \`
                    <div style="display: flex; align-items: center; overflow: hidden; gap: 1rem;">
                        \${previewContainer}
                        <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                            <div style="font-weight: 500;">\${file.key}</div>
                            <div style="font-size: 0.8rem; color: #94a3b8;">\${new Date(file.uploaded).toLocaleString()} - \${formatSize(file.size)}</div>
                        </div>
                    </div>
                    <div style="display:flex; gap: 0.5rem;">
                        <button class="action-btn">Download</button>
                        <button class="delete-btn">Delete</button>
                    </div>
                \`;
                fileList.appendChild(item);
                item.querySelector('.action-btn').addEventListener('click', () => downloadFile(file.key));
                item.querySelector('.delete-btn').addEventListener('click', () => deleteFile(file.key));

                // Lazy load image preview
                if (isImage(file.key)) {
                    loadPreview(file.key, item.querySelector('.file-icon'));
                }
            }
        }

        function getIcon(filename) {
            // Simple generic icon
            return \`<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #94a3b8;"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>\`;
        }

        function isImage(filename) {
            return /\\.(jpg|jpeg|png|gif|webp)$/i.test(filename);
        }

        async function loadPreview(key, container) {
            const pwd = sessionStorage.getItem('admin_pwd');
            try {
                const res = await fetch('/api/files/' + encodeURIComponent(key), {
                    headers: { 'X-Admin-Password': pwd }
                });
                if (res.ok) {
                    const blob = await res.blob();
                    const url = URL.createObjectURL(blob);
                    container.innerHTML = \`<img src="\${url}" style="width: 32px; height: 32px; object-fit: cover; border-radius: 4px;">\`;
                }
            } catch (e) {
                console.error('Failed to load preview', e);
            }
        }

        async function downloadFile(key) {
             const pwd = sessionStorage.getItem('admin_pwd');
             try {
                const res = await fetch('/api/files/' + encodeURIComponent(key), {
                    headers: { 'X-Admin-Password': pwd }
                });
                if (!res.ok) throw new Error('Download failed');
                
                const blob = await res.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = key.split('/').pop();
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                a.remove();
             } catch (e) {
                 alert('Failed to download file');
             }
        }

        async function deleteFile(key) {
            if (!confirm('Are you sure you want to delete this file?')) return;
            
            const pwd = sessionStorage.getItem('admin_pwd');
            await fetch('/api/files/' + encodeURIComponent(key), {
                method: 'DELETE',
                headers: { 'X-Admin-Password': pwd }
            });
            
            // Refresh list
            refreshList();
        }

        function refreshList() {
            const pwd = sessionStorage.getItem('admin_pwd');
            fetch('/api/files', {
                headers: { 'X-Admin-Password': pwd }
            })
            .then(res => res.json())
            .then(data => renderFiles(data.files));
        }

        function formatSize(bytes) {
            if (bytes === 0) return '0 Bytes';
            const k = 1024;
            const sizes = ['Bytes', 'KB', 'MB', 'GB'];
            const i = Math.floor(Math.log(bytes) / Math.log(k));
            return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
        }

        // Auto-login check
        window.onload = () => {
            const pwd = sessionStorage.getItem('admin_pwd');
            if (pwd) {
                passwordInput.value = pwd;
                login();
            }
        };
    </script>
</body>
</html>`;
}
