import { describe, expect, it } from "vitest";
import { csvResponse } from "./csv";

describe("csvResponse", () => {
  it("starts with a BOM, joins rows with CRLF, quotes cells and neutralises formulas", async () => {
    const res = csvResponse("demo", ["A", "B"], [["x", "=1+1"], ["he said \"hi\"", null]]);
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]); // text() would strip the BOM, so read the bytes
    expect(new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes.slice(3))).toBe('"A","B"\r\n"x","\'=1+1"\r\n"he said ""hi""",""');
    expect(res.headers.get("content-disposition")).toMatch(/^attachment; filename="deboskills-demo-\d{4}-\d{2}-\d{2}\.csv"$/);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });
});
