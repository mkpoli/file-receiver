export function getHtml(turnstileSiteKey = "") {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Send me files</title>
    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%2338bdf8' d='M12 3l5 5h-3v6h-4V8H7l5-5z'/%3E%3Cpath fill='%2338bdf8' d='M5 18h14v2H5z'/%3E%3C/svg%3E">
    <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer><\/script>
    <meta name="description" content="Send files and folders securely.">
    <meta property="og:title" content="Send me files">
    <meta property="og:description" content="Send files and folders securely.">
    <style>
        :root {
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
            --bg-color: #0f172a;
            --text-color: #f8fafc;
            --accent-color: #38bdf8;
            --glass-bg: rgba(30, 41, 59, 0.7);
            --glass-border: rgba(255, 255, 255, 0.1);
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
            overflow: hidden;
        }

        .glass-panel {
            background: var(--glass-bg);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            border: 1px solid var(--glass-border);
            border-radius: 24px;
            padding: 3rem;
            width: 100%;
            max-width: 480px;
            box-shadow: 0 4px 30px rgba(0, 0, 0, 0.5);
            text-align: center;
        }

        h1 {
            font-size: 2rem;
            margin: 0 0 0.5rem 0;
            background: linear-gradient(to right, #fff, #94a3b8);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            color: transparent;
        }

        p {
            color: #94a3b8;
            margin-bottom: 2rem;
        }

        .dropzone {
            border: 2px dashed var(--glass-border);
            border-radius: 16px;
            padding: 3rem 2rem;
            cursor: pointer;
            transition: all 0.3s ease;
            position: relative;
            background: rgba(0,0,0,0.2);
            overflow: hidden;
        }

        .dropzone:hover, .dropzone.drag-over {
            border-color: var(--accent-color);
            background: rgba(56, 189, 248, 0.1);
        }

        .dropzone.uploading {
            pointer-events: none;
            opacity: 0.8;
        }

        .dropzone.success {
            border-color: #4ade80;
            background: rgba(74, 222, 128, 0.1);
        }

        .dropzone.error {
            border-color: #f87171;
            background: rgba(248, 113, 113, 0.1);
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
        
        .success .icon { color: #4ade80 !important; }
        .error .icon { color: #f87171 !important; }

        .hidden { display: none; }
        
        button {
            margin-top: 1.5rem;
            background: var(--accent-color);
            border: none;
            padding: 0.8rem 1.5rem;
            border-radius: 8px;
            color: #0f172a;
            font-weight: 600;
            cursor: pointer;
            transition: background 0.2s;
        }
        
        button:hover {
            background: #7dd3fc;
        }

        .picker-actions {
            display: flex;
            justify-content: center;
            gap: 0.75rem;
            margin-top: 1.25rem;
        }

        .picker-actions button {
            margin: 0;
            padding: 0.7rem 1rem;
        }

        .picker-actions .secondary {
            color: var(--text-color);
            background: transparent;
            border: 1px solid var(--glass-border);
        }

        .picker-actions .secondary:hover {
            background: rgba(255,255,255,0.08);
        }

        /* Upload progress */
        .progress-track {
            width: 100%;
            height: 8px;
            border-radius: 999px;
            background: rgba(255,255,255,0.08);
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
    </style>
</head>
<body>
    <div class="glass-panel">
        <h1>Send me files</h1>
        <p>Files and folders, any size</p>

        <div id="dropzone" class="dropzone">
            <input type="file" id="fileInput" class="hidden">
            <input type="file" id="folderInput" class="hidden" webkitdirectory directory multiple>
            
            <div id="default-content">
                <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="17 8 12 3 7 8"/>
                    <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                <div style="font-size: 1.1rem; font-weight: 500;">Drag and drop here</div>
                <div class="picker-actions">
                    <button id="file-picker-btn" type="button">Choose a file</button>
                    <button id="folder-picker-btn" type="button" class="secondary">Choose a folder</button>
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
                <div style="margin-top: 0.5rem; color: #cbd5e1;">Reference ID:</div>
                <div id="file-key" style="font-family: monospace; font-size: 0.8rem; color: var(--accent-color); word-break: break-all;"></div>
            </div>

            <div id="error-content" class="hidden">
                <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="8" x2="12" y2="12"/>
                    <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                <div style="color: #f87171;">Upload Failed</div>
                <div id="error-msg" style="margin-top: 0.5rem; color: #94a3b8; font-size: 0.9rem; word-break: break-word;"></div>
            </div>
        </div>
        
        <div id="ts-slot" style="margin-top: 1.5rem;"></div>

        <button id="cancel-btn" class="hidden" style="background: transparent; border: 1px solid var(--glass-border); color: var(--text-color);">Cancel</button>
        <button id="reset-btn" class="hidden">Send More</button>
    </div>

    <script>
        const dropzone = document.getElementById('dropzone');
        const fileInput = document.getElementById('fileInput');
        const folderInput = document.getElementById('folderInput');
        const filePickerBtn = document.getElementById('file-picker-btn');
        const folderPickerBtn = document.getElementById('folder-picker-btn');
        const resetBtn = document.getElementById('reset-btn');
        const cancelBtn = document.getElementById('cancel-btn');
        const progressFill = document.getElementById('progress-fill');
        const progressLabel = document.getElementById('progress-label');
        const errorMsg = document.getElementById('error-msg');
        const fileKeyDisplay = document.getElementById('file-key');
        const successMessage = document.getElementById('success-message');
        const views = {
            default: document.getElementById('default-content'),
            uploading: document.getElementById('uploading-content'),
            success: document.getElementById('success-content'),
            error: document.getElementById('error-content')
        };
        const TS_SITEKEY = ${JSON.stringify(turnstileSiteKey)};
        const MPU_THRESHOLD = 64 * 1024 * 1024;
        const MAX_FOLDER_FILES = 10000;
        let currentXhr = null;
        let cancelRequested = false;
        let currentFileNote = '';
        let activeBatch = null;

        class Cancelled extends Error {
            constructor() { super('Cancelled'); }
        }

        function setView(viewName) {
            Object.values(views).forEach((el) => el.classList.add('hidden'));
            views[viewName].classList.remove('hidden');
            dropzone.className = 'dropzone';
            if (viewName === 'uploading') dropzone.classList.add('uploading');
            if (viewName === 'success') dropzone.classList.add('success');
            if (viewName === 'error') dropzone.classList.add('error');
            resetBtn.classList.toggle('hidden', viewName !== 'success' && viewName !== 'error');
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

        async function selectionFromDrop(dataTransfer) {
            const roots = Array.from(dataTransfer.items || [])
                .map((item) => item.webkitGetAsEntry ? item.webkitGetAsEntry() : null)
                .filter(Boolean);
            if (roots.length === 1 && roots[0].isDirectory) {
                const entries = [];
                const children = await readDirectory(roots[0]);
                for (const child of children) await collectEntry(child, child.name, entries);
                return { entries: entries, folderName: roots[0].name };
            }
            if (roots.length > 0) {
                const entries = [];
                for (const root of roots) await collectEntry(root, root.name, entries);
                return { entries: entries, folderName: roots.length > 1 ? 'Files' : null };
            }
            const files = Array.from(dataTransfer.files || []);
            return {
                entries: files.map((file) => ({ file: file, path: file.name })),
                folderName: files.length > 1 ? 'Files' : null
            };
        }

        dropzone.addEventListener('dragover', (event) => {
            event.preventDefault();
            if (!dropzone.classList.contains('uploading')) dropzone.classList.add('drag-over');
        });

        dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));

        dropzone.addEventListener('drop', async (event) => {
            event.preventDefault();
            dropzone.classList.remove('drag-over');
            if (dropzone.classList.contains('uploading')) return;
            try {
                const selection = await selectionFromDrop(event.dataTransfer);
                if (selection.entries.length === 0) {
                    showError('The selected folder contains no files.');
                    return;
                }
                await uploadSelection(selection.entries, selection.folderName);
            } catch (err) {
                showError((err && err.message) || 'The dropped folder could not be read.');
            }
        });

        dropzone.addEventListener('click', () => {
            if (!dropzone.classList.contains('uploading') && !dropzone.classList.contains('success')) fileInput.click();
        });

        filePickerBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            fileInput.click();
        });

        folderPickerBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            folderInput.click();
        });

        fileInput.addEventListener('change', () => {
            if (fileInput.files.length) void uploadSelection([{ file: fileInput.files[0], path: fileInput.files[0].name }], null);
        });

        folderInput.addEventListener('change', () => {
            const files = Array.from(folderInput.files || []);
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
            void uploadSelection(entries, folderName);
        });

        resetBtn.addEventListener('click', () => {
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
            if (!Number.isSafeInteger(totalSize)) throw new Error('The selected folder is too large to describe safely.');
            const response = await fetch('/api/batches', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: name, fileCount: entries.length, totalSize: totalSize, turnstileToken: token })
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Failed to start folder upload');
            return result;
        }

        async function finishBatch(batch) {
            const response = await fetch(batchUrl(batch, '/complete'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token: batch.token })
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Failed to finish folder upload');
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

        function putPart(session, partNumber, blob, bytesBefore, total) {
            return new Promise((resolve, reject) => {
                const attempt = (triesLeft) => {
                    if (cancelRequested) return reject(new Cancelled());
                    const xhr = new XMLHttpRequest();
                    currentXhr = xhr;
                    xhr.open('PUT', sessionUrl(session, '/parts/' + partNumber));
                    xhr.upload.onprogress = (event) => {
                        if (event.lengthComputable) setProgress(bytesBefore + event.loaded, total);
                    };
                    xhr.onload = () => {
                        if (xhr.status >= 200 && xhr.status < 300) {
                            resolve(JSON.parse(xhr.responseText).etag);
                            return;
                        }
                        if (triesLeft > 0) { attempt(triesLeft - 1); return; }
                        let reason = 'Part ' + partNumber + ' failed (' + xhr.status + ')';
                        try { reason = JSON.parse(xhr.responseText).error || reason; } catch (err) {}
                        reject(new Error(reason));
                    };
                    xhr.onerror = () => {
                        if (triesLeft > 0) { attempt(triesLeft - 1); return; }
                        reject(new Error('Network error while uploading — try again'));
                    };
                    xhr.onabort = () => reject(new Cancelled());
                    xhr.send(blob);
                };
                attempt(2);
            });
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
            const etags = [];
            try {
                const parts = Math.ceil(file.size / session.partSize);
                for (let index = 0; index < parts; index++) {
                    const start = index * session.partSize;
                    const blob = file.slice(start, Math.min(start + session.partSize, file.size));
                    const etag = await putPart(session, index + 1, blob, bytesBefore + start, total);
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
                return result.key;
            } catch (err) {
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
                xhr.open('PUT', '/api/upload');
                xhr.setRequestHeader('x-file-name', encodeURIComponent(file.name));
                xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
                if (token) xhr.setRequestHeader('x-turnstile-token', token);
                if (batch) {
                    xhr.setRequestHeader('x-batch-id', batch.id);
                    xhr.setRequestHeader('x-batch-token', batch.token);
                    xhr.setRequestHeader('x-relative-path', encodeURIComponent(entry.path));
                    xhr.setRequestHeader('x-file-size', String(file.size));
                }
                xhr.upload.onprogress = (event) => {
                    if (event.lengthComputable) setProgress(bytesBefore + event.loaded, total);
                };
                xhr.onload = () => {
                    if (xhr.status >= 200 && xhr.status < 300) {
                        resolve(JSON.parse(xhr.responseText).key);
                        return;
                    }
                    let reason = 'Server error (' + xhr.status + ')';
                    try { reason = JSON.parse(xhr.responseText).error || reason; } catch (err) {}
                    reject(new Error(reason));
                };
                xhr.onerror = () => reject(new Error('Network error — check your connection and try again.'));
                xhr.onabort = () => reject(new Cancelled());
                xhr.send(file);
            });
        }

        async function uploadSelection(entries, folderName) {
            if (entries.length > MAX_FOLDER_FILES) {
                showError('Choose a folder containing at most ' + MAX_FOLDER_FILES + ' files.');
                return;
            }
            setView('uploading');
            cancelRequested = false;
            currentFileNote = '';
            progressFill.style.width = '0%';
            progressLabel.textContent = 'Preparing upload…';
            cancelBtn.classList.remove('hidden');

            let batch = null;
            const total = entries.reduce((sum, entry) => sum + entry.file.size, 0);
            try {
                const token = await freshToken();
                if (TS_SITEKEY && !token) throw new Error('Bot verification is not answering. Reload the page and try again.');
                if (token) tsTokenSpent = true;
                if (folderName || entries.length > 1) {
                    batch = await startBatch(folderName || 'Files', entries, token);
                    activeBatch = batch;
                }

                let uploadedBytes = 0;
                let lastKey = '';
                for (let index = 0; index < entries.length; index++) {
                    if (cancelRequested) throw new Cancelled();
                    const entry = entries[index];
                    currentFileNote = ' · ' + (index + 1) + ' of ' + entries.length + ' · ' + entry.path;
                    setProgress(uploadedBytes, total);
                    if (entry.file.size >= MPU_THRESHOLD) {
                        lastKey = await multipartUpload(entry, batch ? undefined : token, batch, uploadedBytes, total);
                    } else {
                        lastKey = await singlePut(entry, batch ? undefined : token, batch, uploadedBytes, total);
                    }
                    uploadedBytes += entry.file.size;
                    setProgress(uploadedBytes, total);
                }

                if (cancelRequested) throw new Cancelled();
                currentFileNote = ' · Finalizing';
                progressFill.style.width = '100%';
                progressLabel.textContent = 'Finalizing…';
                const result = batch ? await finishBatch(batch) : { key: lastKey };
                fileKeyDisplay.textContent = result.key;
                successMessage.textContent = batch ? entries.length + ' files uploaded' : 'Upload complete';
                setView('success');
            } catch (err) {
                if (batch) await abortBatch(batch);
                if (err instanceof Cancelled) {
                    setView('default');
                } else {
                    showError((err && err.message) || 'Upload failed');
                }
            } finally {
                cancelBtn.classList.add('hidden');
                cancelRequested = false;
                currentXhr = null;
                currentFileNote = '';
                activeBatch = null;
            }
        }

        cancelBtn.addEventListener('click', () => {
            cancelRequested = true;
            if (currentXhr) currentXhr.abort();
        });

        window.addEventListener('pagehide', () => {
            if (!activeBatch) return;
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
