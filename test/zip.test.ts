import { describe, expect, test } from "bun:test";
import { getHtml } from "../src/ui";
import { ZIP_CLIENT_SCRIPT } from "../src/zip-client";

type ZipClientApi = {
  isZipFileName: (name: string) => boolean;
  isRarFileName: (name: string) => boolean;
  validateZipEntryPath: (raw: string) => string | null;
  inspectZipFile: (file: File) => Promise<
    | {
        ok: true;
        entries: Array<{ path: string; method: number; compSize: number; uncompSize: number; localHeaderOffset: number }>;
        fileCount: number;
        totalUncompressed: number;
        skippedSymlinks: number;
      }
    | { ok: false; reason: string }
  >;
  unpackZipFile: (
    file: File,
    inspection?: unknown,
  ) => Promise<{
    name: string;
    entries: Array<{ file: File; path: string }>;
    totalSize: number;
    skippedSymlinks: number;
  }>;
};

const zipApi: ZipClientApi = new Function(`
  ${ZIP_CLIENT_SCRIPT}
  return { isZipFileName, isRarFileName, validateZipEntryPath, inspectZipFile, unpackZipFile };
`)();

type TestZipEntry = {
  name: string | Uint8Array;
  data?: Uint8Array;
  method?: number;
  flags?: number;
  versionMadeBy?: number;
  extAttr?: number;
  crc32?: number;
  declaredUncompSize?: number;
  declaredCompSize?: number;
};

function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.byteLength; i++) {
    crc ^= bytes[i];
    for (let k = 0; k < 8; k++) crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

async function deflateRaw(input: Uint8Array): Promise<Uint8Array> {
  const cs = new CompressionStream("deflate-raw");
  const writer = cs.writable.getWriter();
  writer.write(input);
  writer.close();
  const buf = await new Response(cs.readable).arrayBuffer();
  return new Uint8Array(buf);
}

async function buildZip(entries: TestZipEntry[], fileName = "archive.zip"): Promise<File> {
  const enc = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const cdirParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const rawData = entry.data ?? new Uint8Array(0);
    const method = entry.method ?? 0;
    const payload = method === 8 ? await deflateRaw(rawData) : rawData;
    const nameBytes = typeof entry.name === "string" ? enc.encode(entry.name) : entry.name;
    const flags = entry.flags !== undefined ? entry.flags : 0x0800; // UTF-8 by default
    const crc32 = entry.crc32 !== undefined ? entry.crc32 : computeCrc32(rawData);
    const compSize = entry.declaredCompSize ?? payload.byteLength;
    const uncompSize = entry.declaredUncompSize ?? rawData.byteLength;
    const versionMadeBy = entry.versionMadeBy ?? 20;
    const extAttr = entry.extAttr ?? 0;

    const lfh = new Uint8Array(30 + nameBytes.byteLength);
    const lv = new DataView(lfh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, flags, true);
    lv.setUint16(8, method, true);
    lv.setUint32(14, crc32, true);
    lv.setUint32(18, compSize, true);
    lv.setUint32(22, uncompSize, true);
    lv.setUint16(26, nameBytes.byteLength, true);
    lfh.set(nameBytes, 30);

    const cd = new Uint8Array(46 + nameBytes.byteLength);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, versionMadeBy, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, flags, true);
    cv.setUint16(10, method, true);
    cv.setUint32(16, crc32, true);
    cv.setUint32(20, compSize, true);
    cv.setUint32(24, uncompSize, true);
    cv.setUint16(28, nameBytes.byteLength, true);
    cv.setUint32(38, extAttr, true);
    cv.setUint32(42, offset, true);
    cd.set(nameBytes, 46);

    localParts.push(lfh, payload);
    cdirParts.push(cd);
    offset += lfh.byteLength + payload.byteLength;
  }

  const cdirSize = cdirParts.reduce((sum, p) => sum + p.byteLength, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdirSize, true);
  ev.setUint32(16, offset, true);

  return new File([...localParts, ...cdirParts, eocd], fileName, { type: "application/zip" });
}

describe("ZIP client inspector and safe unpacker", () => {
  test("inspects and unpacks stored + deflate entries with UTF-8 CJK paths", async () => {
    const enc = new TextEncoder();
    const zip = await buildZip(
      [
        { name: "漢字/", data: new Uint8Array(0) },
        { name: "漢字/note.txt", data: enc.encode("hello world"), method: 0 },
        { name: "scans/page01.txt", data: enc.encode("repeated ".repeat(200)), method: 8 },
        { name: "__MACOSX/._note.txt", data: enc.encode("junk"), method: 0 },
        { name: "scans/.DS_Store", data: enc.encode("junk"), method: 0 },
      ],
      "scans-pack.zip",
    );

    const inspected = await zipApi.inspectZipFile(zip);
    expect(inspected.ok).toBe(true);
    if (!inspected.ok) return;
    expect(inspected.fileCount).toBe(2);
    expect(inspected.entries.map((e) => e.path)).toEqual(["漢字/note.txt", "scans/page01.txt"]);

    const unpacked = await zipApi.unpackZipFile(zip, inspected);
    expect(unpacked.name).toBe("scans-pack");
    expect(unpacked.entries.length).toBe(2);
    expect(await unpacked.entries[0].file.text()).toBe("hello world");
    expect(await unpacked.entries[1].file.text()).toBe("repeated ".repeat(200));
  });

  test("skips Unix symlinks cleanly without extracting them", async () => {
    const enc = new TextEncoder();
    const zip = await buildZip([
      { name: "real.txt", data: enc.encode("ok"), method: 0 },
      {
        name: "link.txt",
        data: enc.encode("/etc/passwd"),
        method: 0,
        versionMadeBy: (3 << 8) | 20,
        extAttr: (0o120777 << 16) >>> 0,
      },
    ]);

    const inspected = await zipApi.inspectZipFile(zip);
    expect(inspected.ok).toBe(true);
    if (!inspected.ok) return;
    expect(inspected.fileCount).toBe(1);
    expect(inspected.skippedSymlinks).toBe(1);
    expect(inspected.entries[0].path).toBe("real.txt");
  });

  test("rejects zip-slip path traversal, absolute paths, drive letters, and null bytes", async () => {
    for (const badPath of ["../evil.txt", "a/../../evil.txt", "/etc/passwd", "C:\\evil.txt", "a\0b.txt"]) {
      expect(zipApi.validateZipEntryPath(badPath)).toBeNull();
      const zip = await buildZip([{ name: badPath, data: new Uint8Array([1, 2, 3]) }]);
      const res = await zipApi.inspectZipFile(zip);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.reason).toContain("Unsafe path");
    }
  });

  test("rejects encrypted archives and unsupported compression methods", async () => {
    const encrypted = await buildZip([{ name: "secret.txt", data: new Uint8Array([1, 2]), flags: 0x0001 }]);
    const encRes = await zipApi.inspectZipFile(encrypted);
    expect(encRes.ok).toBe(false);
    if (!encRes.ok) expect(encRes.reason).toContain("Encrypted");

    const bzip = await buildZip([{ name: "file.txt", data: new Uint8Array([1, 2]), method: 12 }]);
    const bzipRes = await zipApi.inspectZipFile(bzip);
    expect(bzipRes.ok).toBe(false);
    if (!bzipRes.ok) expect(bzipRes.reason).toContain("Unsupported");
  });

  test("rejects zip bombs by compression ratio and declared uncompressed ceiling", async () => {
    const ratioBomb = await buildZip([
      { name: "bomb.bin", data: new Uint8Array([1, 2, 3, 4]), method: 8, declaredCompSize: 100, declaredUncompSize: 50 * 1024 * 1024 },
    ]);
    const ratioRes = await zipApi.inspectZipFile(ratioBomb);
    expect(ratioRes.ok).toBe(false);
    if (!ratioRes.ok) expect(ratioRes.reason).toContain("Suspicious compression ratio");

    const huge = await buildZip([
      { name: "huge.bin", data: new Uint8Array([1]), method: 0, declaredCompSize: 1, declaredUncompSize: 600 * 1024 * 1024 },
    ]);
    const hugeRes = await zipApi.inspectZipFile(huge);
    expect(hugeRes.ok).toBe(false);
    if (!hugeRes.ok) expect(hugeRes.reason).toContain("512 MB");
  });

  test("blocks spoofed Central Directory size during streaming decompression", async () => {
    const realPayload = new Uint8Array(4096).fill(65);
    const spoofed = await buildZip([
      { name: "spoof.txt", data: realPayload, method: 8, declaredUncompSize: 16 },
    ]);
    const inspected = await zipApi.inspectZipFile(spoofed);
    expect(inspected.ok).toBe(true);
    await expect(zipApi.unpackZipFile(spoofed, inspected)).rejects.toThrow("exceeded declared size");
  });

  test("rejects non-ZIP and empty archives gracefully", async () => {
    const notZip = new File(["plain text"], "fake.zip");
    expect((await zipApi.inspectZipFile(notZip)).ok).toBe(false);

    const emptyZip = await buildZip([{ name: "empty-dir/", data: new Uint8Array(0) }]);
    const emptyRes = await zipApi.inspectZipFile(emptyZip);
    expect(emptyRes.ok).toBe(false);
    if (!emptyRes.ok) expect(emptyRes.reason).toContain("Empty");
  });

  test("rejects corrupted CRC-32, non-UTF-8 legacy filenames, and overlong paths", async () => {
    const badCrc = await buildZip([{ name: "corrupt.txt", data: new Uint8Array([1, 2, 3, 4]), crc32: 0xdeadbeef }]);
    const inspected = await zipApi.inspectZipFile(badCrc);
    expect(inspected.ok).toBe(true);
    await expect(zipApi.unpackZipFile(badCrc, inspected)).rejects.toThrow("checksum");

    // Legacy CP437 byte 0x82 ('é') without UTF-8 flag
    const cp437Name = new Uint8Array([0x63, 0x61, 0x66, 0x82, 0x2e, 0x74, 0x78, 0x74]);
    const cp437Zip = await buildZip([{ name: cp437Name, data: new Uint8Array([1]), flags: 0 }]);
    const cp437Res = await zipApi.inspectZipFile(cp437Zip);
    expect(cp437Res.ok).toBe(false);
    if (!cp437Res.ok) expect(cp437Res.reason).toContain("Non-UTF-8");

    const tooLong = ("a".repeat(80) + "/").repeat(25) + "note.txt";
    expect(zipApi.validateZipEntryPath(tooLong)).toBeNull();
  });
});

describe("upload UI duplicate detection, path deduplication, and theme markup", () => {
  test("includes light-dark color-scheme support and multi-file picker", () => {
    const html = getHtml("sitekey");
    expect(html).toContain('<meta name="color-scheme" content="light dark">');
    expect(html).toContain("color-scheme: light dark;");
    expect(html).toContain("light-dark(");
    expect(html).toContain('<input type="file" id="fileInput" class="hidden" multiple>');
    expect(html).toContain("findDuplicateUpload");
  });

  test("findDuplicateUpload matches per-file records and avoids 1-file folder false positives", () => {
    const html = getHtml("sitekey");
    const match = html.match(/function buildDuplicateIndex[\s\S]*?function findDuplicateUpload[\s\S]*?\n        \}/);
    expect(match).not.toBeNull();
    const run = new Function(
      "historyCache",
      `${match![0]}; return findDuplicateUpload;`,
    );
    const history = [
      {
        status: "done",
        fileCount: 1,
        name: "scan-01.png",
        totalSize: 1024,
        key: "uuid-1-scan-01.png",
        uploadedAt: 1700000000000,
        files: [],
      },
      {
        status: "done",
        fileCount: 1,
        uploadedCount: 1,
        name: "report.txt",
        totalSize: 10,
        key: "uuid-folder-report.txt",
        uploadedAt: 1700000050000,
        files: [{ path: "payload.bin", size: 10, status: "done" }],
      },
      {
        status: "done",
        fileCount: 2,
        uploadedCount: 2,
        name: "Batch",
        totalSize: 3000,
        key: "uuid-2-Batch",
        uploadedAt: 1700000100000,
        files: [
          { path: "sub/doc.pdf", size: 2000, status: "done" },
          { path: "sub/other.pdf", size: 1000, status: "failed" },
        ],
      },
    ];
    const findDuplicate = run(history);
    expect(findDuplicate("scan-01.png", 1024)).toEqual({ key: "uuid-1-scan-01.png", uploadedAt: 1700000000000 });
    expect(findDuplicate("scan-01.png", 2048)).toBeNull();
    expect(findDuplicate("report.txt", 10)).toBeNull();
    expect(findDuplicate("payload.bin", 10)).toEqual({ key: "uuid-folder-report.txt", uploadedAt: 1700000050000 });
    expect(findDuplicate("doc.pdf", 2000)).toEqual({ key: "uuid-2-Batch", uploadedAt: 1700000100000 });
    expect(findDuplicate("sub/doc.pdf", 2000)).toEqual({ key: "uuid-2-Batch", uploadedAt: 1700000100000 });
    expect(findDuplicate("other.pdf", 1000)).toBeNull();
  });

  test("uniquePath and uniqueSegment terminate cleanly on >120-char colliding names", () => {
    const html = getHtml("sitekey");
    const match = html.match(/function sanitizeSegment[\s\S]*?function uniquePath[\s\S]*?\n        \}/);
    expect(match).not.toBeNull();
    const { uniquePath, uniqueSegment } = new Function(`${match![0]}; return { uniquePath, uniqueSegment };`)();
    const usedPaths = new Set<string>();
    const p1 = uniquePath("a".repeat(121), usedPaths);
    const p2 = uniquePath("a".repeat(120) + "b", usedPaths);
    expect(p1).not.toBe(p2);
    expect(p2.endsWith(" (2)")).toBe(true);
    expect(p2.length).toBeLessThanOrEqual(120);

    const usedSegs = new Set<string>();
    const s1 = uniqueSegment("x".repeat(130), usedSegs);
    const s2 = uniqueSegment("x".repeat(130), usedSegs);
    expect(s1).not.toBe(s2);
    expect(s2.endsWith(" (2)")).toBe(true);
    expect(s2.length).toBeLessThanOrEqual(120);
  });
});
