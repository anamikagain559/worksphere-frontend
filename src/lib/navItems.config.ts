import { TenantRole } from "@/types";

export interface NavItemConfig {
  title: string;
  href: string;
  icon: string;
  roles?: TenantRole[];
}

export const getTenantNavItems = (tenantSlug: string): NavItemConfig[] => [
  {
    title: "Executive Dashboard",
    href: `/org/${tenantSlug}/dashboard`,
    icon: "LayoutDashboard",
  },
  {
    title: "Projects & Boards",
    href: `/org/${tenantSlug}/projects`,
    icon: "Kanban",
  },
  {
    title: "Time & Billables",
    href: `/org/${tenantSlug}/time-logs`,
    icon: "Clock",
  },
  {
    title: "Team & RBAC",
    href: `/org/${tenantSlug}/team`,
    icon: "Users",
  },
  {
    title: "Client Portals",
    href: `/org/${tenantSlug}/guest-portals`,
    icon: "Globe",
    roles: ["WORKSPACE_OWNER", "WORKSPACE_ADMIN", "PROJECT_MANAGER"],
  },
  {
    title: "Webhooks & Alerts",
    href: `/org/${tenantSlug}/integrations`,
    icon: "Webhook",
    roles: ["WORKSPACE_OWNER", "WORKSPACE_ADMIN"],
  },
  {
    title: "Audit Logs",
    href: `/org/${tenantSlug}/audit-logs`,
    icon: "ShieldCheck",
    roles: ["WORKSPACE_OWNER", "WORKSPACE_ADMIN", "PROJECT_MANAGER"],
  },
  {
    title: "Subscription & Quotas",
    href: `/org/${tenantSlug}/billing`,
    icon: "CreditCard",
    roles: ["WORKSPACE_OWNER", "WORKSPACE_ADMIN"],
  },
  {
    title: "Workspace Settings",
    href: `/org/${tenantSlug}/settings`,
    icon: "Settings",
    roles: ["WORKSPACE_OWNER", "WORKSPACE_ADMIN"],
  },
];
