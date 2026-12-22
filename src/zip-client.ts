// Browser-compatible, zero-dependency ZIP inspector and safe unpacker.
// Embedded into the upload page <script> and evaluated directly in unit tests
// so both runtime and tests exercise the exact same implementation.
export const ZIP_CLIENT_SCRIPT = `
        const MAX_ZIP_FILES = 2000;
        const MAX_ZIP_UNCOMPRESSED_BYTES = 512 * 1024 * 1024;
        const MAX_ZIP_CDIR_BYTES = 16 * 1024 * 1024;
        const MAX_ZIP_RATIO = 100;
        const ZIP_RATIO_MIN_BYTES = 10 * 1024 * 1024;
        const MAX_ZIP_PATH_LEN = 1800;

        const CRC32_TABLE = (() => {
            const table = new Uint32Array(256);
            for (let i = 0; i < 256; i++) {
                let c = i;
                for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
                table[i] = c >>> 0;
            }
            return table;
        })();

        function crc32Update(crc, bytes) {
            let c = crc >>> 0;
            for (let i = 0; i < bytes.byteLength; i++) {
                c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
            }
            return c >>> 0;
        }

        function decodeZipFileName(nameBytes, flags) {
            const strictUtf8 = new TextDecoder('utf-8', { fatal: true });
            const isUtf8Flag = (flags & 0x0800) !== 0;
            let asciiOnly = true;
            for (let i = 0; i < nameBytes.byteLength; i++) {
                if (nameBytes[i] >= 0x80) { asciiOnly = false; break; }
            }
            if (asciiOnly || isUtf8Flag) {
                try { return strictUtf8.decode(nameBytes); } catch (err) { return null; }
            }
            // Non-ASCII without UTF-8 flag: accept only if valid UTF-8, otherwise refuse to mangle legacy codepages
            try { return strictUtf8.decode(nameBytes); } catch (err) { return null; }
        }

        function isZipFileName(name) {
            return /\\.zip$/i.test(name || '');
        }

        function isRarFileName(name) {
            return /\\.rar$/i.test(name || '');
        }

        function zipStemName(name) {
            const stripped = (name || 'Archive').replace(/\\.zip$/i, '').trim();
            return stripped || 'Archive';
        }

        function validateZipEntryPath(rawName) {
            if (!rawName || rawName.indexOf('\\0') !== -1) return null;
            const normalized = rawName.replace(/\\\\/g, '/');
            if (normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized)) return null;
            const rawParts = normalized.split('/');
            const parts = [];
            for (let i = 0; i < rawParts.length; i++) {
                const seg = rawParts[i];
                if (seg === '' || seg === '.') continue;
                if (seg === '..') return null;
                parts.push(seg);
            }
            if (parts.length === 0 || parts.length > 64) return null;
            const joined = parts.join('/');
            return joined.length <= MAX_ZIP_PATH_LEN ? joined : null;
        }

        function isMacOsMetadataPath(path) {
            const parts = path.split('/');
            if (parts[0] === '__MACOSX') return true;
            const base = parts[parts.length - 1];
            return base === '.DS_Store' || base.startsWith('._');
        }

        function findZipEocd(bytes) {
            const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
            for (let i = bytes.byteLength - 22; i >= 0; i--) {
                if (view.getUint32(i, true) === 0x06054b50) {
                    const commentLen = view.getUint16(i + 20, true);
                    if (i + 22 + commentLen === bytes.byteLength) return i;
                }
            }
            return -1;
        }

        async function inspectZipFile(file) {
            if (!file || file.size < 22) {
                return { ok: false, reason: 'Not a valid ZIP — uploads as-is' };
            }
            const tailLen = Math.min(file.size, 65557);
            const tailBuf = await file.slice(file.size - tailLen, file.size).arrayBuffer();
            const tailBytes = new Uint8Array(tailBuf);
            const eocdPos = findZipEocd(tailBytes);
            if (eocdPos < 0) {
                return { ok: false, reason: 'Not a valid ZIP — uploads as-is' };
            }
            const eocd = new DataView(tailBytes.buffer, tailBytes.byteOffset + eocdPos, 22);
            const diskNum = eocd.getUint16(4, true);
            const cdirDisk = eocd.getUint16(6, true);
            const totalEntries = eocd.getUint16(10, true);
            const cdirSize = eocd.getUint32(12, true);
            const cdirOffset = eocd.getUint32(16, true);

            if (
                diskNum === 0xffff ||
                cdirDisk === 0xffff ||
                totalEntries === 0xffff ||
                cdirSize === 0xffffffff ||
                cdirOffset === 0xffffffff
            ) {
                return { ok: false, reason: 'ZIP64 archive — uploads as-is' };
            }
            if (diskNum !== 0 || cdirDisk !== 0) {
                return { ok: false, reason: 'Multi-disk ZIP — uploads as-is' };
            }
            if (cdirSize > MAX_ZIP_CDIR_BYTES || cdirOffset + cdirSize > file.size) {
                return { ok: false, reason: 'Corrupt or oversized ZIP directory — uploads as-is' };
            }

            const cdirBuf = await file.slice(cdirOffset, cdirOffset + cdirSize).arrayBuffer();
            const cdirView = new DataView(cdirBuf);
            const cdirBytes = new Uint8Array(cdirBuf);
            const entries = [];
            let totalUncompressed = 0;
            let totalCompressed = 0;
            let skippedSymlinks = 0;
            let usesDeflate = false;
            let offset = 0;

            for (let i = 0; i < totalEntries; i++) {
                if (offset + 46 > cdirBytes.byteLength) {
                    return { ok: false, reason: 'Truncated ZIP directory — uploads as-is' };
                }
                if (cdirView.getUint32(offset, true) !== 0x02014b50) {
                    return { ok: false, reason: 'Corrupt ZIP entry — uploads as-is' };
                }
                const versionMadeBy = cdirView.getUint16(offset + 4, true);
                const flags = cdirView.getUint16(offset + 8, true);
                const method = cdirView.getUint16(offset + 10, true);
                const crc32 = cdirView.getUint32(offset + 16, true);
                const compSize = cdirView.getUint32(offset + 20, true);
                const uncompSize = cdirView.getUint32(offset + 24, true);
                const nameLen = cdirView.getUint16(offset + 28, true);
                const extraLen = cdirView.getUint16(offset + 30, true);
                const commentLen = cdirView.getUint16(offset + 32, true);
                const extAttr = cdirView.getUint32(offset + 38, true);
                const localHeaderOffset = cdirView.getUint32(offset + 42, true);

                const nextOffset = offset + 46 + nameLen + extraLen + commentLen;
                if (nextOffset > cdirBytes.byteLength) {
                    return { ok: false, reason: 'Truncated ZIP entry — uploads as-is' };
                }

                const rawName = decodeZipFileName(cdirBytes.subarray(offset + 46, offset + 46 + nameLen), flags);
                offset = nextOffset;

                if (rawName === null) {
                    return { ok: false, reason: 'Non-UTF-8 ZIP filenames — uploads as-is' };
                }

                if (compSize === 0xffffffff || uncompSize === 0xffffffff || localHeaderOffset === 0xffffffff) {
                    return { ok: false, reason: 'ZIP64 archive — uploads as-is' };
                }
                if ((flags & 0x0001) !== 0) {
                    return { ok: false, reason: 'Encrypted ZIP — uploads as-is' };
                }

                // Skip directory entries
                if (rawName.endsWith('/') || rawName.endsWith('\\\\')) continue;

                // Skip Unix symlinks without following or extracting them
                if ((versionMadeBy >>> 8) === 3 && (((extAttr >>> 16) & 0o170000) === 0o120000)) {
                    skippedSymlinks += 1;
                    continue;
                }

                const safePath = validateZipEntryPath(rawName);
                if (!safePath) {
                    return { ok: false, reason: 'Unsafe path in ZIP — uploads as-is' };
                }
                if (isMacOsMetadataPath(safePath)) continue;

                if (method !== 0 && method !== 8) {
                    return { ok: false, reason: 'Unsupported ZIP compression — uploads as-is' };
                }
                if (method === 8) usesDeflate = true;

                if (localHeaderOffset + 30 > file.size) {
                    return { ok: false, reason: 'Corrupt ZIP offsets — uploads as-is' };
                }

                if (entries.length >= MAX_ZIP_FILES) {
                    return { ok: false, reason: 'Over ' + MAX_ZIP_FILES + ' files — uploads as-is' };
                }

                totalUncompressed += uncompSize;
                totalCompressed += compSize;
                if (totalUncompressed > MAX_ZIP_UNCOMPRESSED_BYTES) {
                    return { ok: false, reason: 'Unpacked size exceeds 512 MB — uploads as-is' };
                }
                if (
                    (uncompSize > ZIP_RATIO_MIN_BYTES && (compSize === 0 || uncompSize / compSize > MAX_ZIP_RATIO)) ||
                    (totalUncompressed > ZIP_RATIO_MIN_BYTES && (totalCompressed === 0 || totalUncompressed / totalCompressed > MAX_ZIP_RATIO))
                ) {
                    return { ok: false, reason: 'Suspicious compression ratio — uploads as-is' };
                }

                entries.push({
                    path: safePath,
                    method: method,
                    crc32: crc32,
                    compSize: compSize,
                    uncompSize: uncompSize,
                    localHeaderOffset: localHeaderOffset
                });
            }

            if (entries.length === 0) {
                return { ok: false, reason: 'Empty ZIP archive — uploads as-is' };
            }
            if (usesDeflate && typeof DecompressionStream === 'undefined') {
                return { ok: false, reason: 'Browser cannot unpack Deflate — uploads as-is' };
            }

            return {
                ok: true,
                entries: entries,
                fileCount: entries.length,
                totalUncompressed: totalUncompressed,
                skippedSymlinks: skippedSymlinks
            };
        }

        async function inflateBounded(blob, maxBytes) {
            const ds = new DecompressionStream('deflate-raw');
            const reader = blob.stream().pipeThrough(ds).getReader();
            const chunks = [];
            let total = 0;
            let crc = 0xffffffff;
            try {
                while (true) {
                    const step = await reader.read();
                    if (step.done) break;
                    if (!step.value || step.value.byteLength === 0) continue;
                    total += step.value.byteLength;
                    if (total > maxBytes) {
                        await reader.cancel();
                        throw new Error('ZIP entry exceeded declared size (blocked for safety).');
                    }
                    crc = crc32Update(crc, step.value);
                    chunks.push(step.value);
                }
                return { chunks: chunks, size: total, crc32: (crc ^ 0xffffffff) >>> 0 };
            } finally {
                reader.releaseLock();
            }
        }

        async function unpackZipFile(file, inspection) {
            const info = inspection && inspection.ok ? inspection : await inspectZipFile(file);
            if (!info.ok) throw new Error(info.reason || 'ZIP cannot be unpacked');

            const extracted = [];
            let runningBytes = 0;
            for (const entry of info.entries) {
                const lfhBuf = await file.slice(entry.localHeaderOffset, entry.localHeaderOffset + 30).arrayBuffer();
                if (lfhBuf.byteLength < 30) throw new Error('Corrupt ZIP local header.');
                const lfh = new DataView(lfhBuf);
                if (lfh.getUint32(0, true) !== 0x04034b50) throw new Error('Corrupt ZIP local header.');
                const lfhNameLen = lfh.getUint16(26, true);
                const lfhExtraLen = lfh.getUint16(28, true);
                const dataStart = entry.localHeaderOffset + 30 + lfhNameLen + lfhExtraLen;
                const dataEnd = dataStart + entry.compSize;
                if (dataEnd > file.size) throw new Error('Truncated ZIP entry data.');

                const remainingBudget = MAX_ZIP_UNCOMPRESSED_BYTES - runningBytes;
                const maxAllowed = Math.min(entry.uncompSize, remainingBudget);
                const baseName = entry.path.split('/').pop() || 'file';
                let outFile;

                if (entry.method === 0) {
                    if (entry.compSize !== entry.uncompSize || entry.compSize > maxAllowed) {
                        throw new Error('ZIP entry size mismatch.');
                    }
                    const rawBuf = await file.slice(dataStart, dataEnd).arrayBuffer();
                    const actualCrc = (crc32Update(0xffffffff, new Uint8Array(rawBuf)) ^ 0xffffffff) >>> 0;
                    if (rawBuf.byteLength !== entry.uncompSize || actualCrc !== entry.crc32) {
                        throw new Error('ZIP entry failed checksum verification.');
                    }
                    outFile = new File([rawBuf], baseName, { type: 'application/octet-stream' });
                    runningBytes += rawBuf.byteLength;
                } else {
                    const inflated = await inflateBounded(file.slice(dataStart, dataEnd), maxAllowed);
                    if (inflated.size !== entry.uncompSize || inflated.crc32 !== entry.crc32) {
                        throw new Error('ZIP entry failed checksum verification.');
                    }
                    outFile = new File(inflated.chunks, baseName, { type: 'application/octet-stream' });
                    runningBytes += inflated.size;
                }

                extracted.push({ file: outFile, path: entry.path });
            }

            return {
                name: zipStemName(file.name),
                entries: extracted,
                totalSize: runningBytes,
                skippedSymlinks: info.skippedSymlinks || 0
            };
        }
`;
