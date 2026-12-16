import { serverFetch } from "@/lib/server-fetch";
import { IAuditLog, IGuestPortal, INotification, IWebhook } from "@/types";

export interface ExecutiveAnalyticsData {
  kpis: {
    totalProjects: number;
    activeProjects: number;
    totalTasks: number;
    completedTasks: number;
    completionRate: number;
    overdueCount: number;
    teamSize: number;
    billableHours: number;
    nonBillableHours: number;
    totalBillableRevenue: number;
  };
  statusDistribution: Record<string, number>;
  velocityHistory: Array<{
    sprintName: string;
    status: string;
    committedPoints: number;
    completedPoints: number;
  }>;
  workloadBalance: Array<{
    userId: string;
    name: string;
    email: string;
    role: string;
    activeTasks: number;
    assignedPoints: number;
    estimatedHours: number;
    loggedHours: number;
    weeklyCapacityHours: number;
    utilizationPct: number;
    burnoutRisk: "HIGH" | "MODERATE" | "HEALTHY";
  }>;
  overdueTasks: Array<{
    _id: string;
    issueKey: string;
    title: string;
    priority: string;
    dueDate: string;
    status: string;
  }>;
}

export const analyticsService = {
  getExecutive: (tenantSlug: string) =>
    serverFetch.get<ExecutiveAnalyticsData>(`/analytics/${tenantSlug}`, tenantSlug),
};

export const auditLogService = {
  getLogs: (tenantSlug: string, query = "") =>
    serverFetch.get<IAuditLog[]>(
      `/audit-logs/${tenantSlug}${query ? `?${query}` : ""}`,
      tenantSlug
    ),
};

export const guestPortalService = {
  getPortals: (tenantSlug: string) =>
    serverFetch.get<IGuestPortal[]>(`/guest-portals/${tenantSlug}`, tenantSlug),

  createPortal: (
    tenantSlug: string,
    payload: {
      projectId: string;
      title: string;
      clientName: string;
      clientEmail?: string;
      accessMode: "READ_ONLY" | "COMMENT_ONLY";
    }
  ) => serverFetch.post<IGuestPortal>(`/guest-portals/${tenantSlug}`, payload, tenantSlug),

  revokePortal: (tenantSlug: string, portalId: string) =>
    serverFetch.patch(`/guest-portals/${tenantSlug}/${portalId}/revoke`, {}, tenantSlug),

  getPublicPortal: (token: string) =>
    serverFetch.get<{
      portal: { title: string; clientName: string; accessMode: "READ_ONLY" | "COMMENT_ONLY" };
      tenant: { name: string; slug: string; branding?: { primaryColor?: string } };
      project: { name: string; key: string; description?: string; status: string };
      deliverables: Array<{
        _id: string;
        issueKey: string;
        title: string;
        description?: string;
        type: string;
        status: string;
        priority: string;
        storyPoints: number;
        dueDate?: string;
        comments: Array<{ _id: string; authorName: string; body: string; createdAt: string }>;
      }>;
    }>(`/guest-portals/public/${token}`),

  postClientComment: (
    token: string,
    taskId: string,
    payload: { authorName: string; body: string }
  ) => serverFetch.post(`/guest-portals/public/${token}/tasks/${taskId}/comments`, payload),
};

export const notificationService = {
  getNotifications: (tenantSlug: string) =>
    serverFetch.get<INotification[]>(`/notifications/${tenantSlug}`, tenantSlug),

  markAllRead: (tenantSlug: string) =>
    serverFetch.patch(`/notifications/${tenantSlug}/read-all`, {}, tenantSlug),

  getWebhooks: (tenantSlug: string) =>
    serverFetch.get<IWebhook[]>(`/notifications/${tenantSlug}/webhooks`, tenantSlug),

  createWebhook: (
    tenantSlug: string,
    payload: { name: string; targetUrl: string; events: string[] }
  ) =>
    serverFetch.post<IWebhook>(
      `/notifications/${tenantSlug}/webhooks`,
      payload,
      tenantSlug
    ),

  deleteWebhook: (tenantSlug: string, webhookId: string) =>
    serverFetch.delete(`/notifications/${tenantSlug}/webhooks/${webhookId}`, tenantSlug),
};
