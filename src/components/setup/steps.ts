export const STEP_KEYS = ["empresa", "locais", "trabalhadores", "horario", "convites"] as const;
export type StepKey = (typeof STEP_KEYS)[number];

export type Progress = { sites: number; workers: number; rules: number; invitesPending: number };

export function stepsDone(companyName: string, p: Progress): Record<StepKey, boolean> {
  return {
    empresa: companyName.trim().length > 0,
    locais: p.sites > 0,
    trabalhadores: p.workers > 0,
    horario: p.rules > 0,
    convites: p.invitesPending === 0 && p.workers > 0,
  };
}

export function isStepKey(value: string | undefined): value is StepKey {
  return STEP_KEYS.some((k) => k === value);
}

/** First step not done; the last step when everything is done. */
export function firstOpenStep(done: Record<StepKey, boolean>): StepKey {
  return STEP_KEYS.find((k) => !done[k]) ?? "convites";
}

export function activeStep(param: string | undefined, done: Record<StepKey, boolean>): StepKey {
  return isStepKey(param) ? param : firstOpenStep(done);
}

export function nextStep(key: StepKey): StepKey | null {
  const i = STEP_KEYS.indexOf(key);
  return STEP_KEYS[i + 1] ?? null;
}

/** Import kind behind an import step, or null for the other steps. */
export const IMPORT_KIND = { locais: "sites", trabalhadores: "workers", horario: "schedule" } as const;
export type ImportStepKey = keyof typeof IMPORT_KIND;

export function importKindFor(key: StepKey): (typeof IMPORT_KIND)[ImportStepKey] | null {
  return key in IMPORT_KIND ? IMPORT_KIND[key as ImportStepKey] : null;
}

export function stepForKind(kind: (typeof IMPORT_KIND)[ImportStepKey]): StepKey {
  return (Object.keys(IMPORT_KIND) as ImportStepKey[]).find((k) => IMPORT_KIND[k] === kind) ?? "empresa";
}
