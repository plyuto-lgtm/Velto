import { describe, expect, it } from "vitest";

import { parseCsv } from "./parse-csv";
import { mapHeaders, parseDate, parseNumber, parseTime, parseWeekdays, templateCsv } from "./templates";

describe("parseCsv", () => {
  it("reads Excel PT (;), quotes, BOM and blank lines", () => {
    expect(parseCsv('﻿Nome;Morada\r\n"Alfa; Lda";"Rua ""A"", 1"\r\n\r\nBeta;Rua B\r\n')).toEqual([
      ["Nome", "Morada"],
      ["Alfa; Lda", 'Rua "A", 1'],
      ["Beta", "Rua B"],
    ]);
  });
  it("detects comma files", () => {
    expect(parseCsv("a,b\n1,2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });
});

describe("cell parsers", () => {
  it("weekdays", () => {
    expect(parseWeekdays("seg,qua,sex")).toEqual([1, 3, 5]);
    expect(parseWeekdays("Segunda a Sexta")).toEqual([1, 2, 3, 4, 5]);
    expect(parseWeekdays("seg-sex")).toEqual([1, 2, 3, 4, 5]);
    expect(parseWeekdays("sáb e dom")).toEqual([6, 7]);
    expect(parseWeekdays("sex-seg")).toEqual([1, 5, 6, 7]);
    expect(parseWeekdays("quarta-feira")).toEqual([3]);
    expect(parseWeekdays("xpto")).toBeNull();
  });
  it("time, date, number", () => {
    expect(parseTime("7:00")).toBe("07:00");
    expect(parseTime("07h30")).toBe("07:30");
    expect(parseTime("18h")).toBe("18:00");
    expect(parseTime("25:00")).toBeNull();
    expect(parseDate("07/12/2026")).toBe("2026-12-07");
    expect(parseDate("2026-12-07")).toBe("2026-12-07");
    expect(parseDate("12-2026")).toBeNull();
    expect(parseNumber("12,5")).toBe(12.5);
    expect(parseNumber("")).toBeNull();
  });
});

describe("headers and template", () => {
  it("matches headers loosely and reports missing required ones", () => {
    const { map, missing } = mapHeaders("workers", ["NOME", "Telefone", "Coluna extra"]);
    expect(map).toEqual(["name", "phone", null]);
    expect(missing).toEqual([]);
    expect(mapHeaders("schedule", ["Local", "Dias"]).missing).toEqual(["Início", "Fim", "Desde"]);
  });
  it("template round-trips through the parser and header map", () => {
    const rows = parseCsv(templateCsv("sites"));
    expect(mapHeaders("sites", rows[0]!).missing).toEqual([]);
    expect(rows).toHaveLength(2);
  });
});
