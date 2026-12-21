export function bearerToken(header: string | undefined): string | undefined {
  if (!header) return undefined;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : undefined;
}

export function parseListOptions(query: {
  prefix?: string;
  delimiter?: string;
  cursor?: string;
  limit?: string;
}): {
  prefix?: string;
  delimiter?: string;
  cursor?: string;
  limit: number;
} {
  const parsedLimit = query.limit ? Number.parseInt(query.limit, 10) : 1000;
  const limit = Number.isFinite(parsedLimit) ? Math.max(1, Math.min(1000, parsedLimit)) : 1000;
  return {
    prefix: query.prefix ? query.prefix.slice(0, 256) : undefined,
    delimiter: query.delimiter ? query.delimiter.slice(0, 16) : undefined,
    cursor: query.cursor || undefined,
    limit,
  };
}
