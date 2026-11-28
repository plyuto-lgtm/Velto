import { DEFAULT_TZ } from "@/lib/time";

import { store } from "../mock-store";
import type { CompanySettings, Id } from "../types";

export const DEFAULT_SETTINGS: Omit<CompanySettings, "companyId" | "name"> = {
  timezone: DEFAULT_TZ,
  quietStart: "21:00",
  quietEnd: "08:00",
  reminderTime: "18:00",
  smsFallback: true,
  lateThresholdMin: 10,
};

export async function getSettings(companyId: Id): Promise<CompanySettings> {
  const s = store();
  let row = s.settings.find((x) => x.companyId === companyId);
  if (!row) {
    row = { companyId, name: "", ...DEFAULT_SETTINGS };
    s.settings.push(row);
  }
  return row;
}

export type SettingsInput = Omit<CompanySettings, "companyId" | "timezone">;

export async function updateSettings(companyId: Id, input: SettingsInput): Promise<CompanySettings> {
  const row = await getSettings(companyId);
  Object.assign(row, input);
  return row;
}
