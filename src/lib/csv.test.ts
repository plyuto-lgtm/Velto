import { describe, expect, it } from "vitest";

import { toCsv } from "./csv";

describe("toCsv", () => {
  it("uses ; and decimal comma, quotes when needed, starts with a BOM", () => {
    const out = toCsv(
      ["Nome", "Horas"],
      [
        ["Ana; Lda", 12.5],
        ['Diz "olá"', 3],
      ],
    );
    expect(out.charCodeAt(0)).toBe(0xfeff);
    expect(out.slice(1)).toBe('Nome;Horas\r\n"Ana; Lda";12,5\r\n"Diz ""olá""";3\r\n');
  });
});
