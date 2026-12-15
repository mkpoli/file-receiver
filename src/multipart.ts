// R2 multipart: parts of 8MiB (above R2's 5MiB minimum), at most 10,000 parts
// per object — keeps parts at 8MiB up to 80,000MiB (~78GiB) and scales up past
// that to R2's ~4.75TiB ceiling, avoiding long-lived part requests stalling on slow links.
export const PART_BYTES = 8 * 1024 * 1024;
export const MAX_PARTS = 10000;
export const MAX_BUFFERED_PART_BYTES = PART_BYTES;
export const MAX_ISOLATE_BUFFERED_BYTES = 32 * 1024 * 1024;

let activeBufferedBytes = 0;

export function partSizeFor(size: number): number {
  if (size <= MAX_PARTS * PART_BYTES) return PART_BYTES;
  const mib = 1024 * 1024;
  return Math.ceil(size / MAX_PARTS / mib) * mib;
}

export function parseContentLength(header: string | undefined): number | null {
  if (header === undefined) return null;
  const trimmed = header.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export type BoundedReadResult =
  | { ok: true; data: Uint8Array; release: () => void }
  | { ok: false; reason: "too_large" | "busy" };

export async function readBoundedStream(
  stream: ReadableStream<Uint8Array>,
  maxBytes: number,
  isolateBudget = MAX_ISOLATE_BUFFERED_BYTES,
): Promise<BoundedReadResult> {
  if (activeBufferedBytes + maxBytes > isolateBudget) {
    await stream.cancel().catch(() => {});
    return { ok: false, reason: "busy" };
  }
  activeBufferedBytes += maxBytes;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    activeBufferedBytes = Math.max(0, activeBufferedBytes - maxBytes);
  };

  const reader = stream.getReader();
  let capacity = Math.min(maxBytes, 64 * 1024);
  let buf = new Uint8Array(capacity);
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      if (total + value.byteLength > maxBytes) {
        await reader.cancel();
        release();
        return { ok: false, reason: "too_large" };
      }
      if (total + value.byteLength > capacity) {
        let nextCap = capacity;
        while (nextCap < total + value.byteLength) {
          nextCap = Math.min(maxBytes, nextCap * 2);
        }
        const grown = new Uint8Array(nextCap);
        grown.set(buf.subarray(0, total), 0);
        buf = grown;
        capacity = nextCap;
      }
      buf.set(value, total);
      total += value.byteLength;
    }
    return { ok: true, data: buf.subarray(0, total), release };
  } catch (err) {
    release();
    throw err;
  } finally {
    reader.releaseLock();
  }
}
