import { describe, expect, test } from "bun:test";
import { bearerToken, parseListOptions } from "../src/list";

describe("file-receiver /api/files helpers", () => {
  test("bearerToken extracts Bearer token case-insensitively", () => {
    expect(bearerToken("Bearer abc123")).toBe("abc123");
    expect(bearerToken("bearer  xyz-token  ")).toBe("xyz-token");
    expect(bearerToken("Basic foo")).toBeUndefined();
    expect(bearerToken("")).toBeUndefined();
    expect(bearerToken(undefined)).toBeUndefined();
  });

  test("parseListOptions clamps limit and caps prefix/delimiter lengths", () => {
    expect(parseListOptions({})).toEqual({
      prefix: undefined,
      delimiter: undefined,
      cursor: undefined,
      limit: 1000,
    });
    expect(
      parseListOptions({
        prefix: "f8147423",
        delimiter: "/",
        cursor: "cur1",
        limit: "50",
      }),
    ).toEqual({
      prefix: "f8147423",
      delimiter: "/",
      cursor: "cur1",
      limit: 50,
    });
    expect(parseListOptions({ limit: "0" }).limit).toBe(1);
    expect(parseListOptions({ limit: "-5" }).limit).toBe(1);
    expect(parseListOptions({ limit: "5000" }).limit).toBe(1000);
    expect(parseListOptions({ limit: "not-a-number" }).limit).toBe(1000);
    expect(parseListOptions({ prefix: "a".repeat(300) }).prefix?.length).toBe(256);
    expect(parseListOptions({ delimiter: "/".repeat(32) }).delimiter?.length).toBe(16);
  });
});
