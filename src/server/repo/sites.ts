import type { ChecklistItemInput, ClientInput, SiteInput } from "@/lib/validation/site";

import { newId, store } from "../mock-store";
import type { ChecklistItem, Client, Id, Site } from "../types";

// Every function takes companyId first: the real implementation runs under RLS,
// the mock filters by hand so behaviour matches.

export async function listClients(companyId: Id): Promise<Client[]> {
  return store()
    .clients.filter((c) => c.companyId === companyId)
    .sort((a, b) => a.name.localeCompare(b.name, "pt"));
}

export async function createClient(companyId: Id, input: ClientInput): Promise<Client> {
  const client: Client = { id: newId("client"), companyId, ...input };
  store().clients.push(client);
  return client;
}

export type SiteRow = Site & { clientName: string; checklistCount: number };

export async function listSites(companyId: Id): Promise<SiteRow[]> {
  const s = store();
  return s.sites
    .filter((site) => site.companyId === companyId && site.archivedAt === null)
    .map((site) => ({
      ...site,
      clientName: s.clients.find((c) => c.id === site.clientId)?.name ?? "",
      checklistCount: s.checklistItems.filter((i) => i.siteId === site.id).length,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt"));
}

export async function getSite(companyId: Id, siteId: Id): Promise<SiteRow | null> {
  return (await listSites(companyId)).find((s) => s.id === siteId) ?? null;
}

function assertClient(companyId: Id, clientId: Id) {
  if (!store().clients.some((c) => c.id === clientId && c.companyId === companyId)) {
    throw new Error("client_not_found");
  }
}

export async function createSite(companyId: Id, input: SiteInput): Promise<Site> {
  assertClient(companyId, input.clientId);
  const site: Site = {
    id: newId("site"),
    companyId,
    ...input,
    qrToken: crypto.randomUUID(),
    archivedAt: null,
  };
  store().sites.push(site);
  return site;
}

function findSite(companyId: Id, siteId: Id): Site {
  const site = store().sites.find((s) => s.id === siteId && s.companyId === companyId);
  if (!site) throw new Error("site_not_found");
  return site;
}

export async function updateSite(companyId: Id, siteId: Id, input: SiteInput): Promise<Site> {
  assertClient(companyId, input.clientId);
  const site = findSite(companyId, siteId);
  Object.assign(site, input);
  return site;
}

export async function archiveSite(companyId: Id, siteId: Id): Promise<void> {
  findSite(companyId, siteId).archivedAt = new Date().toISOString();
}

export async function rotateQrToken(companyId: Id, siteId: Id): Promise<string> {
  const site = findSite(companyId, siteId);
  site.qrToken = crypto.randomUUID();
  return site.qrToken;
}

export async function listChecklist(companyId: Id, siteId: Id): Promise<ChecklistItem[]> {
  return store()
    .checklistItems.filter((i) => i.companyId === companyId && i.siteId === siteId)
    .sort((a, b) => a.position - b.position);
}

export async function addChecklistItem(companyId: Id, siteId: Id, input: ChecklistItemInput): Promise<ChecklistItem> {
  findSite(companyId, siteId);
  const items = await listChecklist(companyId, siteId);
  const item: ChecklistItem = {
    id: newId("item"),
    companyId,
    siteId,
    ...input,
    position: items.length,
  };
  store().checklistItems.push(item);
  return item;
}

export async function removeChecklistItem(companyId: Id, itemId: Id): Promise<void> {
  const s = store();
  s.checklistItems = s.checklistItems.filter((i) => !(i.id === itemId && i.companyId === companyId));
}

/** Moves an item one step up (-1) or down (+1) and renumbers positions. */
export async function moveChecklistItem(companyId: Id, itemId: Id, direction: -1 | 1): Promise<void> {
  const item = store().checklistItems.find((i) => i.id === itemId && i.companyId === companyId);
  if (!item) throw new Error("item_not_found");
  const items = await listChecklist(companyId, item.siteId);
  const from = items.findIndex((i) => i.id === itemId);
  const to = from + direction;
  if (to < 0 || to >= items.length) return;
  [items[from], items[to]] = [items[to]!, items[from]!];
  items.forEach((i, index) => (i.position = index));
}
