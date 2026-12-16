import { serverFetch } from "@/lib/server-fetch";
import { ITenant, IWorkspaceMembership, SubscriptionTier, TenantRole } from "@/types";

export interface TenantOverviewResponse {
  tenant: ITenant;
  usage: {
    members: number;
    maxMembers: number;
    activeProjects: number;
    maxActiveProjects: number;
    usedStorageMB: number;
    maxStorageMB: number;
  };
  tierLimits: {
    maxMembers: number;
    maxActiveProjects: number;
    maxStorageMB: number;
    webhooksEnabled: boolean;
    guestPortalsEnabled: boolean;
    auditLogRetentionDays: number;
    monthlyPriceUSD: number;
  };
  availablePlans: Record<
    SubscriptionTier,
    {
      maxMembers: number;
      maxActiveProjects: number;
      maxStorageMB: number;
      webhooksEnabled: boolean;
      guestPortalsEnabled: boolean;
      auditLogRetentionDays: number;
      monthlyPriceUSD: number;
    }
  >;
}

export const tenantService = {
  getMyWorkspaces: () =>
    serverFetch.get<IWorkspaceMembership[]>("/tenants/my-workspaces"),

  createWorkspace: (payload: {
    name: string;
    slug?: string;
    description?: string;
    timezone?: string;
  }) => serverFetch.post<ITenant>("/tenants", payload),

  getOverview: (tenantSlug: string) =>
    serverFetch.get<TenantOverviewResponse>(
      `/tenants/${tenantSlug}/overview`,
      tenantSlug
    ),

  updateWorkspace: (tenantSlug: string, payload: Partial<ITenant>) =>
    serverFetch.patch<ITenant>(`/tenants/${tenantSlug}`, payload, tenantSlug),

  updateSubscription: (tenantSlug: string, tier: SubscriptionTier) =>
    serverFetch.patch<ITenant>(
      `/tenants/${tenantSlug}/subscription`,
      { tier },
      tenantSlug
    ),

  getMembers: (tenantSlug: string) =>
    serverFetch.get<
      Array<{
        _id: string;
        role: TenantRole;
        hourlyRate: number;
        weeklyCapacityHours: number;
        status: string;
        userId: { _id: string; name: string; email: string; jobTitle?: string };
      }>
    >(`/memberships/${tenantSlug}`, tenantSlug),

  inviteMember: (
    tenantSlug: string,
    payload: {
      email: string;
      name?: string;
      role: TenantRole;
      hourlyRate?: number;
      weeklyCapacityHours?: number;
    }
  ) =>
    serverFetch.post(`/memberships/${tenantSlug}/invite`, payload, tenantSlug),

  updateMember: (
    tenantSlug: string,
    membershipId: string,
    payload: { role?: TenantRole; hourlyRate?: number; weeklyCapacityHours?: number }
  ) =>
    serverFetch.patch(
      `/memberships/${tenantSlug}/${membershipId}`,
      payload,
      tenantSlug
    ),

  removeMember: (tenantSlug: string, membershipId: string) =>
    serverFetch.delete(`/memberships/${tenantSlug}/${membershipId}`, tenantSlug),
};
