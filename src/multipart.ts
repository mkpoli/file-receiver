// R2 multipart: parts of 8MiB (above R2's 5MiB minimum), at most 10,000 parts
// per object — keeps parts at 8MiB up to 80,000MiB (~78GiB) and scales up past
// that to R2's ~4.75TiB ceiling, avoiding long-lived part requests stalling on slow links.
export const PART_BYTES = 8 * 1024 * 1024;
export const MAX_PARTS = 10000;
export const MAX_BUFFERED_PART_BYTES = 16 * 1024 * 1024;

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

export async function readBoundedStream(
  stream: ReadableStream<Uint8Array>,
  maxBytes: number,
): Promise<Uint8Array | null> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}
