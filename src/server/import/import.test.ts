import { beforeEach, describe, expect, it } from "vitest";

import { resetStore, store } from "../mock-store";
import { getWeek } from "../repo/schedule";
import { applyImport, previewImport, setupProgress } from "./import";

const C = "company-demo";

beforeEach(() => resetStore());

describe("sites import", () => {
  const csv =
    "Local;Cliente;Morada;Horas por mês\nLoja Gama;Cliente Novo;Rua G 7;40\nEscritório Alfa;Cliente Alfa, Lda;Rua X;10\nSem morada;Cliente Novo;;";

  it("previews errors per line without changing anything", async () => {
    const p = await previewImport(C, "sites", csv);
    expect(p.valid).toBe(1);
    expect(p.rows.map((r) => r.errors)).toEqual([
      [],
      [{ code: "siteExists" }],
      [{ code: "required", column: "address" }],
    ]);
    expect(store().sites).toHaveLength(2);
  });

  it("creates valid sites and reuses or creates clients", async () => {
    expect(await applyImport(C, "sites", csv)).toEqual({ created: 1, skipped: 2 });
    const gama = store().sites.find((x) => x.name === "Loja Gama")!;
    expect(gama.contractHoursMonth).toBe(40);
    expect(store().clients.find((c) => c.id === gama.clientId)!.name).toBe("Cliente Novo");
  });

  it("reports missing columns", async () => {
    const p = await previewImport(C, "sites", "Local;Cliente\nA;B");
    expect(p.missingHeaders).toEqual(["address"]);
    expect(p.valid).toBe(0);
    await expect(applyImport(C, "sites", "Local;Cliente\nA;B")).rejects.toThrow("import_headers");
  });
});

describe("English headers", () => {
  it("imports a sites file with EN column names", async () => {
    const csv = "Site,Client,Address,Hours per month\nWarehouse Delta,Delta Ltd,1 Main St,12";
    const p = await previewImport(C, "sites", csv);
    expect(p.missingHeaders).toEqual([]);
    expect(p.rows[0]!.errors).toEqual([]);
    expect(await applyImport(C, "sites", csv)).toEqual({ created: 1, skipped: 0 });
    expect(store().sites.find((x) => x.name === "Warehouse Delta")!.contractHoursMonth).toBe(12);
  });
  it("reads EN schedule headers and weekday names", async () => {
    const csv = "Site;Days;Start;End;From\nEscritório Alfa;monday to friday;7:00;9:00;2026-11-30";
    const p = await previewImport(C, "schedule", csv);
    expect(p.missingHeaders).toEqual([]);
    expect(p.rows[0]!.errors).toEqual([]);
  });
});

describe("workers import", () => {
  it("normalises phones, catches duplicates and bad values", async () => {
    const csv = [
      "Nome,Telemóvel,Língua,Horas por semana,Dias disponíveis,Canal",
      "Pessoa A,912 345 678,EN,20,seg-sex,SMS",
      "Pessoa B,912345678,,,,",
      "Pessoa C,+351900000001,,,,",
      "Pessoa D,123,,,xpto,",
    ].join("\n");
    const p = await previewImport(C, "workers", csv);
    expect(p.rows.map((r) => r.errors)).toEqual([
      [],
      [{ code: "phoneTwice" }],
      [{ code: "phoneTaken" }],
      [{ code: "phone" }, { code: "days" }],
    ]);
    await applyImport(C, "workers", csv);
    const a = store().workers.find((w) => w.name === "Pessoa A")!;
    expect(a).toMatchObject({
      phone: "+351912345678",
      language: "en",
      channel: "sms",
      contractHoursWeek: 20,
      inviteStatus: "not_sent",
    });
    expect(a.availability).toEqual([1, 2, 3, 4, 5]);
    expect((await setupProgress(C)).invitesPending).toBe(1);
  });
});

describe("schedule import", () => {
  it("creates repeating shifts from the first matching day", async () => {
    const csv =
      "Local;Trabalhador;Dias;Início;Fim;Desde\nescritorio alfa;trabalhador dois;sáb;8h;12h;30/11/2026\nArmazém Beta;;seg,qua;18:00;20:00;2026-11-30\nNada;;seg;7;8;2026-11-30";
    const p = await previewImport(C, "schedule", csv);
    expect(p.rows[2]!.errors).toEqual([{ code: "site" }]);
    expect(await applyImport(C, "schedule", csv)).toEqual({ created: 2, skipped: 1 });
    const { shifts } = await getWeek(C, "2026-11-30");
    const sat = shifts.find((x) => x.date === "2026-12-05" && x.workerId === "worker-2" && x.start === "08:00");
    expect(sat).toBeDefined();
    const uncovered = shifts.filter((x) => x.siteId === "site-2" && x.workerId === null && x.start === "18:00");
    expect(uncovered.map((x) => x.date)).toEqual(["2026-11-30", "2026-12-02"]);
  });

  it("is scoped to the company", async () => {
    const p = await previewImport(
      "other",
      "schedule",
      "Local;Dias;Início;Fim;Desde\nEscritório Alfa;seg;07:00;08:00;2026-11-30",
    );
    expect(p.rows[0]!.errors).toEqual([{ code: "site" }]);
  });
});
