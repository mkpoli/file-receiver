export function getHtml(turnstileSiteKey = "") {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Send me a file</title>
    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%2338bdf8' d='M12 3l5 5h-3v6h-4V8H7l5-5z'/%3E%3Cpath fill='%2338bdf8' d='M5 18h14v2H5z'/%3E%3C/svg%3E">
    <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer><\/script>
    <meta name="description" content="Secure, anonymous file upload service.">
    <meta property="og:title" content="Send me a file">
    <meta property="og:description" content="Secure, anonymous file upload service.">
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
        <h1>Send me a file</h1>
        <p>Anonymous and secure — any size</p>

        <div id="dropzone" class="dropzone">
            <input type="file" id="fileInput" class="hidden">
            
            <div id="default-content">
                <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="17 8 12 3 7 8"/>
                    <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                <div style="font-size: 1.1rem; font-weight: 500;">
                    <span style="color: var(--accent-color); text-decoration: underline;">Click to upload</span> or drag and drop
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
                <div style="font-size: 1.1rem;">Upload Complete!</div>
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
        <button id="reset-btn" class="hidden">Send Another File</button>
    </div>

    <script>
        const dropzone = document.getElementById('dropzone');
        const fileInput = document.getElementById('fileInput');
        const resetBtn = document.getElementById('reset-btn');
        const views = {
            default: document.getElementById('default-content'),
            uploading: document.getElementById('uploading-content'),
            success: document.getElementById('success-content'),
            error: document.getElementById('error-content')
        };
        const fileKeyDisplay = document.getElementById('file-key');

        function setView(viewName) {
            Object.values(views).forEach(el => el.classList.add('hidden'));
            views[viewName].classList.remove('hidden');
            
            dropzone.className = 'dropzone'; // reset classes
            if (viewName === 'uploading') dropzone.classList.add('uploading');
            if (viewName === 'success') dropzone.classList.add('success');
            if (viewName === 'error') dropzone.classList.add('error');

            if (viewName === 'success' || viewName === 'error') {
                resetBtn.classList.remove('hidden');
            } else {
                resetBtn.classList.add('hidden');
            }
        }

        // Drag & Drop
        dropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            if (!dropzone.classList.contains('uploading')) {
                dropzone.classList.add('drag-over');
            }
        });

        dropzone.addEventListener('dragleave', () => {
            dropzone.classList.remove('drag-over');
        });

        dropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropzone.classList.remove('drag-over');
            if (dropzone.classList.contains('uploading')) return;
            
            if (e.dataTransfer.files.length) {
                uploadFile(e.dataTransfer.files[0]);
            }
        });

        // Click to Upload
        dropzone.addEventListener('click', () => {
            if (!dropzone.classList.contains('uploading') && 
                !dropzone.classList.contains('success')) {
                fileInput.click();
            }
        });

        fileInput.addEventListener('change', () => {
            if (fileInput.files.length) {
                uploadFile(fileInput.files[0]);
            }
        });

        resetBtn.addEventListener('click', () => {
            setView('default');
            fileInput.value = '';
        });

        const progressFill = document.getElementById('progress-fill');
        const progressLabel = document.getElementById('progress-label');
        const errorMsg = document.getElementById('error-msg');
        const cancelBtn = document.getElementById('cancel-btn');
        const TS_SITEKEY = ${JSON.stringify(turnstileSiteKey)};
        const MPU_THRESHOLD = 64 * 1024 * 1024;

        function formatSize(bytes) {
            if (bytes === 0) return '0 B';
            const k = 1024;
            const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
            const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
            return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
        }

        function setProgress(loaded, total) {
            const pct = total ? Math.floor((loaded / total) * 100) : 0;
            progressFill.style.width = pct + '%';
            progressLabel.textContent = pct + '% · ' + formatSize(loaded) + ' of ' + formatSize(total);
        }

        // --- Turnstile token lifecycle (single-use, ~5 min validity) ---
        let tsWidgetId = null;
        let tsTokenSpent = false;
        let tsPendingResolve = null;

        function freshToken() {
            if (!TS_SITEKEY) return Promise.resolve(undefined);
            return new Promise((resolve) => {
                const finish = (t) => { tsPendingResolve = null; resolve(t); };
                tsPendingResolve = finish;
                turnstile.ready(() => {
                    if (tsWidgetId === null) {
                        tsWidgetId = turnstile.render(document.getElementById('ts-slot'), {
                            sitekey: TS_SITEKEY,
                            action: 'upload',
                            callback: (t) => { tsTokenSpent = false; if (tsPendingResolve) finish(t); },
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

        // --- upload paths ---
        let currentXhr = null;
        let cancelRequested = false;

        class Cancelled extends Error {
            constructor() { super('Cancelled'); }
        }

        function sessionUrl(session, suffix) {
            return '/api/mpu/' + encodeURIComponent(session.uploadId) + suffix + '?key=' + encodeURIComponent(session.key);
        }

        function putPart(session, partNumber, blob, bytesBefore, total, oncancel) {
            return new Promise((resolve, reject) => {
                const attempt = (triesLeft) => {
                    if (cancelRequested) return reject(new Cancelled());
                    const xhr = new XMLHttpRequest();
                    currentXhr = xhr;
                    xhr.open('PUT', sessionUrl(session, '/parts/' + partNumber));
                    xhr.upload.onprogress = (e) => {
                        if (e.lengthComputable) setProgress(bytesBefore + e.loaded, total);
                    };
                    xhr.onload = () => {
                        if (xhr.status >= 200 && xhr.status < 300) {
                            resolve(JSON.parse(xhr.responseText).etag);
                            return;
                        }
                        if (triesLeft > 0) return attempt(triesLeft - 1);
                        let reason = 'Part ' + partNumber + ' failed (' + xhr.status + ')';
                        try { reason = JSON.parse(xhr.responseText).error || reason; } catch (e) {}
                        reject(new Error(reason));
                    };
                    xhr.onerror = () => {
                        if (triesLeft > 0) return attempt(triesLeft - 1);
                        reject(new Error('Network error while uploading — try again'));
                    };
                    xhr.onabort = () => reject(new Cancelled());
                    xhr.send(blob);
                };
                attempt(2);
            });
        }

        async function multipartUpload(file, token) {
            cancelBtn.classList.remove('hidden');
            const res = await fetch('/api/mpu', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: file.name, size: file.size, turnstileToken: token })
            });
            const started = await res.json();
            if (!res.ok) throw new Error(started.error || 'Failed to start upload');
            tsTokenSpent = true;
            const session = started;
            const etags = [];
            try {
                const parts = Math.ceil(file.size / session.partSize);
                for (let i = 0; i < parts; i++) {
                    const start = i * session.partSize;
                    const blob = file.slice(start, Math.min(start + session.partSize, file.size));
                    const etag = await putPart(session, i + 1, blob, start, file.size);
                    etags.push({ partNumber: i + 1, etag: etag });
                }
                setProgress(file.size, file.size);
                const done = await fetch(sessionUrl(session, '/complete'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ parts: etags, name: file.name, size: file.size })
                });
                const result = await done.json();
                if (!done.ok) throw new Error(result.error || 'Failed to finish upload');
                fileKeyDisplay.textContent = result.key;
                setView('success');
            } catch (err) {
                fetch(sessionUrl(session, '/abort'), { method: 'POST', keepalive: true }).catch(() => {});
                throw err;
            }
        }

        function singlePut(file, token) {
            return new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                currentXhr = xhr;
                xhr.open('PUT', '/api/upload');
                xhr.setRequestHeader('x-file-name', encodeURIComponent(file.name));
                xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
                if (token) xhr.setRequestHeader('x-turnstile-token', token);
                xhr.upload.onprogress = (e) => {
                    if (e.lengthComputable) setProgress(e.loaded, e.total);
                };
                xhr.onload = () => {
                    if (xhr.status >= 200 && xhr.status < 300) {
                        fileKeyDisplay.textContent = JSON.parse(xhr.responseText).key;
                        setView('success');
                        resolve();
                        return;
                    }
                    let reason = 'Server error (' + xhr.status + ')';
                    try { reason = JSON.parse(xhr.responseText).error || reason; } catch (e) {}
                    reject(new Error(reason));
                };
                xhr.onerror = () => reject(new Error('Network error — check your connection and try again.'));
                xhr.onabort = () => reject(new Cancelled());
                xhr.send(file);
            });
        }

        async function uploadFile(file) {
            setView('uploading');
            cancelRequested = false;
            progressFill.style.width = '0%';
            progressLabel.textContent = 'Uploading…';

            const token = await freshToken();
            if (TS_SITEKEY && !token) {
                errorMsg.textContent = 'Bot verification is not answering. Reload the page and try again.';
                setView('error');
                return;
            }
            if (token) tsTokenSpent = true;

            try {
                if (file.size >= MPU_THRESHOLD) {
                    await multipartUpload(file, token);
                } else {
                    cancelBtn.classList.remove('hidden');
                    await singlePut(file, token);
                }
            } catch (err) {
                if (err instanceof Cancelled) {
                    setView('default');
                } else {
                    errorMsg.textContent = err.message || 'Upload failed';
                    setView('error');
                }
            } finally {
                cancelBtn.classList.add('hidden');
                cancelRequested = false;
                currentXhr = null;
            }
        }

        cancelBtn.addEventListener('click', () => {
            cancelRequested = true;
            if (currentXhr) currentXhr.abort();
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
                        <button class="action-btn" onclick="downloadFile('\${file.key}')">Download</button>
                        <button class="delete-btn" onclick="deleteFile('\${file.key}')">Delete</button>
                    </div>
                \`;
                fileList.appendChild(item);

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
                const res = await fetch(\`/api/files/\${key}\`, {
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
                const res = await fetch(\`/api/files/\${key}\`, {
                    headers: { 'X-Admin-Password': pwd }
                });
                if (!res.ok) throw new Error('Download failed');
                
                const blob = await res.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = key.split('-').slice(1).join('-'); // Try to strip UUID prefix for download name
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
            await fetch(\`/api/files/\${key}\`, {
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
