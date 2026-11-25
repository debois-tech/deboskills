import { csvCell } from "./program-form";

/** A CSV download (Excel-friendly BOM, formula-safe cells, never cached). `rows` are plain values; quoting happens here. */
export function csvResponse(name: string, head: string[], rows: unknown[][]): Response {
  const line = (cells: unknown[]) => cells.map(csvCell).join(",");
  return new Response("﻿" + [line(head), ...rows.map(line)].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="deboskills-${name}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
