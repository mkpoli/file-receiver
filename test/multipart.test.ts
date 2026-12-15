import { describe, expect, test } from "bun:test";
import {
  MAX_BUFFERED_PART_BYTES,
  MAX_PARTS,
  PART_BYTES,
  parseContentLength,
  partSizeFor,
  readBoundedStream,
} from "../src/multipart";
import { getHtml } from "../src/ui";

const MIB = 1024 * 1024;
const GIB = 1024 * MIB;
const R2_MIN_PART = 5 * MIB;

describe("partSizeFor", () => {
  test("uses 8 MiB parts up to MAX_PARTS * 8 MiB (80,000 MiB)", () => {
    expect(PART_BYTES).toBe(8 * MIB);
    expect(PART_BYTES).toBeGreaterThanOrEqual(R2_MIN_PART);
    expect(partSizeFor(1)).toBe(8 * MIB);
    expect(partSizeFor(64 * MIB)).toBe(8 * MIB);
    expect(partSizeFor(100 * MIB)).toBe(8 * MIB);
    expect(partSizeFor(MAX_PARTS * PART_BYTES)).toBe(8 * MIB);
  });

  test("scales part size above MAX_PARTS * 8 MiB while staying within MAX_PARTS", () => {
    for (const size of [MAX_PARTS * PART_BYTES + 1, 100 * GIB, 640 * GIB, 4 * 1024 * GIB]) {
      const partSize = partSizeFor(size);
      expect(partSize).toBeGreaterThanOrEqual(PART_BYTES);
      expect(partSize % MIB).toBe(0);
      expect(Math.ceil(size / partSize)).toBeLessThanOrEqual(MAX_PARTS);
    }
  });
});

describe("parseContentLength", () => {
  test("parses valid non-negative integer headers", () => {
    expect(parseContentLength("0")).toBe(0);
    expect(parseContentLength("8388608")).toBe(8 * MIB);
    expect(parseContentLength(" 1234 ")).toBe(1234);
  });

  test("returns null for missing or malformed headers", () => {
    expect(parseContentLength(undefined)).toBeNull();
    expect(parseContentLength("")).toBeNull();
    expect(parseContentLength("-1")).toBeNull();
    expect(parseContentLength("12.5")).toBeNull();
    expect(parseContentLength("123abc")).toBeNull();
    expect(parseContentLength("99999999999999999999")).toBeNull();
  });
});

describe("readBoundedStream", () => {
  test("concatenates multi-chunk streams within maxBytes", async () => {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array([1, 2, 3]));
        controller.enqueue(new Uint8Array([]));
        controller.enqueue(new Uint8Array([4, 5]));
        controller.close();
      },
    });
    const result = await readBoundedStream(stream, 5);
    expect(result).toEqual(new Uint8Array([1, 2, 3, 4, 5]));
  });

  test("returns empty Uint8Array for empty stream", async () => {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.close();
      },
    });
    const result = await readBoundedStream(stream, 10);
    expect(result).toEqual(new Uint8Array(0));
  });

  test("cancels stream and returns null when exceeding maxBytes", async () => {
    let cancelled = false;
    let pullCount = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pullCount += 1;
        if (pullCount === 1) controller.enqueue(new Uint8Array([1, 2, 3, 4]));
        else if (pullCount === 2) controller.enqueue(new Uint8Array([5, 6]));
        else controller.enqueue(new Uint8Array([7, 8]));
      },
      cancel() {
        cancelled = true;
      },
    });
    const result = await readBoundedStream(stream, 5);
    expect(result).toBeNull();
    expect(cancelled).toBe(true);
    expect(MAX_BUFFERED_PART_BYTES).toBeGreaterThanOrEqual(PART_BYTES);
  });
});

describe("upload UI script", () => {
  function extractScript(): string {
    const html = getHtml("test-sitekey");
    const match = html.match(/<script>([\s\S]*?)<\/script>/);
    expect(match).not.toBeNull();
    return match![1];
  }

  test("contains syntactically valid JavaScript", () => {
    const script = extractScript();
    expect(() => new Function(script)).not.toThrow();
  });

  test("sets MPU_THRESHOLD to 8 MiB and configures retry/stall/pagehide cleanup", () => {
    const script = extractScript();
    expect(script).toContain("const MPU_THRESHOLD = 8 * 1024 * 1024;");
    expect(script).toContain("PART_STALL_TIMEOUT_MS");
    expect(script).toContain("PART_RESPONSE_TIMEOUT_MS");
    expect(script).toContain("PART_TOTAL_TIMEOUT_MS");
    expect(script).toContain("isRetryableStatus");
    expect(script).toContain("activeMpu");
  });

  test("putPart retries transient 5xx and stalled requests, fails fast on 400", async () => {
    const script = extractScript();
    const retryFnMatch = script.match(/function isRetryableStatus[\s\S]*?async function putPart\([\s\S]*?\n        \}/);
    expect(retryFnMatch).not.toBeNull();

    type MockBehavior =
      | { kind: "status"; status: number; body: string }
      | { kind: "hang" }
      | { kind: "error" };

    function runHarness(behaviors: MockBehavior[]) {
      let idx = 0;
      const attempts: number[] = [];
      const labels: string[] = [];

      class Cancelled extends Error {
        constructor() {
          super("Cancelled");
        }
      }

      class MockXHR {
        status = 0;
        responseText = "";
        timeout = 0;
        upload: { onprogress?: (e: { lengthComputable: boolean; loaded: number }) => void } = {};
        onload?: () => void;
        onerror?: () => void;
        ontimeout?: () => void;
        onabort?: () => void;
        private timer: ReturnType<typeof setTimeout> | null = null;

        open() {}
        send() {
          const behavior = behaviors[idx++] ?? { kind: "error" };
          attempts.push(idx);
          if (behavior.kind === "hang") {
            return;
          }
          this.timer = setTimeout(() => {
            if (behavior.kind === "status") {
              this.status = behavior.status;
              this.responseText = behavior.body;
              this.onload?.();
            } else {
              this.onerror?.();
            }
          }, 5);
        }
        abort() {
          if (this.timer) clearTimeout(this.timer);
          this.onabort?.();
        }
      }

      const factory = new Function(
        "XMLHttpRequest",
        "Cancelled",
        "progressLabel",
        `
        const PART_MAX_RETRIES = 3;
        const PART_STALL_TIMEOUT_MS = 30;
        const PART_RESPONSE_TIMEOUT_MS = 40;
        const PART_TOTAL_TIMEOUT_MS = 200;
        const RETRY_BASE_DELAY_MS = 5;
        const RETRY_MAX_DELAY_MS = 20;
        let cancelRequested = false;
        let currentXhr = null;
        let activeRetryCancel = null;
        function sessionUrl(s, suffix) { return '/api/mpu/' + s.uploadId + suffix + '?key=' + s.key; }
        function setProgress() {}
        ${retryFnMatch![0]}
        return { isRetryableStatus, putPart };
        `,
      );

      const progressLabel = {
        set textContent(v: string) {
          labels.push(v);
        },
      };
      const api = factory(MockXHR, Cancelled, progressLabel);
      return { api, attempts, labels };
    }

    // 1. Retries 524 and stalled XHR, then succeeds on 3rd attempt
    const retryRun = runHarness([
      { kind: "status", status: 524, body: '{"error":"timeout"}' },
      { kind: "hang" },
      { kind: "status", status: 200, body: '{"etag":"etag-1"}' },
    ]);
    const etag = await retryRun.api.putPart(
      { uploadId: "u1", key: "k1" },
      1,
      2,
      { size: 8 * MIB },
      0,
      16 * MIB,
    );
    expect(etag).toBe("etag-1");
    expect(retryRun.attempts.length).toBe(3);
    expect(retryRun.labels.some((l) => l.includes("Retrying part 1/2"))).toBe(true);

    // 2. Fails fast on non-retryable 400 without retrying
    const failFastRun = runHarness([{ kind: "status", status: 400, body: '{"error":"Bad session"}' }]);
    await expect(
      failFastRun.api.putPart({ uploadId: "u1", key: "k1" }, 1, 2, { size: 8 * MIB }, 0, 16 * MIB),
    ).rejects.toThrow("Bad session");
    expect(failFastRun.attempts.length).toBe(1);
  });
});
