import "server-only";

// TODO(M1b): replace with the Supabase session. Until auth lands, every request
// acts as the owner of the demo company.
export const DEMO_COMPANY_ID = "company-demo";

export type OwnerSession = { userId: string; companyId: string; role: "owner" };

export async function requireOwner(): Promise<OwnerSession> {
  return { userId: "user-demo-owner", companyId: DEMO_COMPANY_ID, role: "owner" };
}
