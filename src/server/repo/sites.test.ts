import { beforeEach, describe, expect, it } from "vitest";

import { resetStore } from "../mock-store";
import {
  addChecklistItem,
  createClient,
  createSite,
  getSite,
  listChecklist,
  listClients,
  listSites,
  moveChecklistItem,
  removeChecklistItem,
  rotateQrToken,
  updateSite,
} from "./sites";

const A = "company-a";
const B = "company-b";

async function seedSite(companyId: string, name = "Local") {
  const client = await createClient(companyId, { name: `Cliente ${name}`, nif: null, contact: null });
  const site = await createSite(companyId, {
    clientId: client.id,
    name,
    address: "Rua Exemplo 1",
    contractHoursMonth: 10,
    accessNotes: null,
  });
  return { client, site };
}

const item = (task: string) => ({ zone: "Zona", task, photoRequired: false });

beforeEach(() =>
  resetStore({
    clients: [],
    sites: [],
    checklistItems: [],
    workers: [],
    shifts: [],
    rules: [],
    weeks: [],
    invites: [],
    deviceSessions: [],
    consents: [],
    clockEvents: [],
    photos: [],
    taskCompletions: [],
    issues: [],
    messages: [],
    settings: [],
    absences: [],
    offers: [],
  }),
);

describe("sites repo", () => {
  it("isolates clients and sites per company", async () => {
    const a = await seedSite(A, "Alfa");
    await seedSite(B, "Beta");
    expect((await listSites(A)).map((s) => s.name)).toEqual(["Alfa"]);
    expect((await listSites(B)).map((s) => s.name)).toEqual(["Beta"]);
    expect(await listClients(A)).toHaveLength(1);
    expect(await getSite(B, a.site.id)).toBeNull();
  });

  it("rejects a client from another company", async () => {
    const b = await seedSite(B);
    await expect(
      createSite(A, { clientId: b.client.id, name: "X", address: "Y", contractHoursMonth: 1, accessNotes: null }),
    ).rejects.toThrow("client_not_found");
  });

  it("cannot update a site of another company", async () => {
    const a = await seedSite(A);
    const b = await seedSite(B);
    await expect(
      updateSite(B, a.site.id, {
        clientId: b.client.id,
        name: "Hack",
        address: "Y",
        contractHoursMonth: 1,
        accessNotes: null,
      }),
    ).rejects.toThrow("site_not_found");
    expect((await getSite(A, a.site.id))?.name).toBe("Local");
  });

  it("updates a site and reports row extras", async () => {
    const a = await seedSite(A);
    await addChecklistItem(A, a.site.id, item("t1"));
    await updateSite(A, a.site.id, {
      clientId: a.client.id,
      name: "Novo",
      address: "Rua 2",
      contractHoursMonth: 20,
      accessNotes: "n",
    });
    const row = await getSite(A, a.site.id);
    expect(row).toMatchObject({ name: "Novo", contractHoursMonth: 20, clientName: a.client.name, checklistCount: 1 });
  });
});

describe("checklist", () => {
  it("appends, moves and removes keeping positions contiguous", async () => {
    const { site } = await seedSite(A);
    const i1 = await addChecklistItem(A, site.id, item("um"));
    const i2 = await addChecklistItem(A, site.id, item("dois"));
    const i3 = await addChecklistItem(A, site.id, item("tres"));
    expect((await listChecklist(A, site.id)).map((i) => i.task)).toEqual(["um", "dois", "tres"]);

    await moveChecklistItem(A, i3.id, -1);
    expect((await listChecklist(A, site.id)).map((i) => i.task)).toEqual(["um", "tres", "dois"]);

    await moveChecklistItem(A, i1.id, -1); // already first: no-op
    await moveChecklistItem(A, i2.id, 1); // already last: no-op
    expect((await listChecklist(A, site.id)).map((i) => i.task)).toEqual(["um", "tres", "dois"]);

    await removeChecklistItem(A, i3.id);
    expect((await listChecklist(A, site.id)).map((i) => i.task)).toEqual(["um", "dois"]);
  });

  it("does not touch another company's items", async () => {
    const a = await seedSite(A);
    const it1 = await addChecklistItem(A, a.site.id, item("um"));
    await removeChecklistItem(B, it1.id);
    await expect(moveChecklistItem(B, it1.id, 1)).rejects.toThrow("item_not_found");
    expect(await listChecklist(A, a.site.id)).toHaveLength(1);
    expect(await listChecklist(B, a.site.id)).toHaveLength(0);
  });
});

describe("rotateQrToken", () => {
  it("changes the token and persists it", async () => {
    const { site } = await seedSite(A);
    const before = site.qrToken;
    const next = await rotateQrToken(A, site.id);
    expect(next).not.toBe(before);
    expect((await getSite(A, site.id))?.qrToken).toBe(next);
  });
  it("is scoped to the company", async () => {
    const { site } = await seedSite(A);
    await expect(rotateQrToken(B, site.id)).rejects.toThrow("site_not_found");
  });
});
