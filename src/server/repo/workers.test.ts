import { beforeEach, describe, expect, it } from "vitest";

import { resetStore } from "../mock-store";
import { archiveWorker, createWorker, getWorker, listWorkers, updateWorker } from "./workers";

const A = "company-demo";
const B = "company-other";
const input = {
  name: "Teste",
  phone: "+351900000099",
  language: "pt-PT" as const,
  contractHoursWeek: 10,
  availability: [1, 2],
};

beforeEach(() => resetStore());

describe("workers repo", () => {
  it("rejects a duplicate phone in the same company", async () => {
    await createWorker(A, input);
    await expect(createWorker(A, input)).rejects.toThrow("phone_taken");
  });

  it("rejects updating to another worker's phone", async () => {
    const w = await createWorker(A, input);
    await expect(updateWorker(A, w.id, { ...input, phone: "+351900000001" })).rejects.toThrow("phone_taken");
  });

  it("allows the same phone in another company", async () => {
    await createWorker(A, input);
    await expect(createWorker(B, input)).resolves.toMatchObject({ companyId: B });
  });

  it("isolates companies", async () => {
    const w = await createWorker(A, input);
    expect(await getWorker(B, w.id)).toBeNull();
    expect((await listWorkers(B)).map((x) => x.id)).not.toContain(w.id);
    await expect(archiveWorker(B, w.id)).rejects.toThrow("worker_not_found");
    await expect(updateWorker(B, w.id, input)).rejects.toThrow("worker_not_found");
  });

  it("hides archived workers from list and get", async () => {
    const w = await createWorker(A, input);
    expect((await listWorkers(A)).map((x) => x.id)).toContain(w.id);
    await archiveWorker(A, w.id);
    expect((await listWorkers(A)).map((x) => x.id)).not.toContain(w.id);
    expect(await getWorker(A, w.id)).toBeNull();
  });
});
