"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Clock,
  CreditCard,
  Globe,
  Kanban,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Radio,
  Settings,
  ShieldCheck,
  Users,
  Webhook,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { clearClientSession, getClientUser } from "@/lib/auth-utils";
import { getTenantNavItems } from "@/lib/navItems.config";
import { cn } from "@/lib/utils";
import { useSocket } from "@/providers/SocketProvider";
import { notificationService } from "@/services/analytics/analytics.service";
import { authService } from "@/services/auth/auth.service";
import { tenantService } from "@/services/tenant/tenant.service";
import { INotification, ITenant } from "@/types";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Kanban,
  Clock,
  Users,
  Globe,
  Webhook,
  ShieldCheck,
  CreditCard,
  Settings,
};

export default function TenantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { tenantSlug } = useParams<{ tenantSlug: string }>();
  const pathname = usePathname();
  const router = useRouter();
  const { socket, isConnected, joinTenantRoom } = useSocket();

  const [tenant, setTenant] = useState<ITenant | null>(null);
  const [notifications, setNotifications] = useState<INotification[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const user = getClientUser();

  useEffect(() => {
    if (!tenantSlug) return;
    tenantService
      .getOverview(tenantSlug)
      .then((res) => {
        setTenant(res.data.tenant);
        joinTenantRoom(res.data.tenant._id);
      })
      .catch(() => {});

    notificationService
      .getNotifications(tenantSlug)
      .then((res) => setNotifications(res.data || []))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantSlug, isConnected]);

  useEffect(() => {
    if (!socket) return;
    const handleNewNotif = (notif: INotification) => {
      setNotifications((prev) => [notif, ...prev]);
      toast.info(notif.title, { description: notif.message });
    };
    const handleMention = (data: { issueKey: string; authorName: string }) => {
      toast.info(`@Mention on ${data.issueKey}`, {
        description: `${data.authorName} mentioned you in a discussion`,
      });
    };

    socket.on("notification:new", handleNewNotif);
    socket.on("mention:alert", handleMention);
    return () => {
      socket.off("notification:new", handleNewNotif);
      socket.off("mention:alert", handleMention);
    };
  }, [socket]);

  const navItems = getTenantNavItems(tenantSlug);
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // ignore
    }
    clearClientSession();
    router.push("/login");
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-slate-950 text-slate-200 lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <Link href="/workspaces" className="flex items-center gap-2.5">
            {tenant?.branding?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={tenant.branding.logoUrl}
                alt={tenant.name}
                className="h-8 w-8 rounded-lg object-cover"
              />
            ) : (
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
                style={{
                  backgroundColor: tenant?.branding?.primaryColor || "#2563eb",
                }}
              >
                <Layers className="h-4 w-4" />
              </div>
            )}
            <div className="overflow-hidden">
              <p className="truncate text-sm font-bold text-white">
                {tenant?.name || tenantSlug}
              </p>
              <p className="text-[11px] text-slate-400">
                {tenant?.subscriptionTier || "FREE"} Plan
              </p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = ICON_MAP[item.icon] || LayoutDashboard;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                )}
                style={
                  active
                    ? {
                        backgroundColor:
                          tenant?.branding?.primaryColor || "#2563eb",
                      }
                    : undefined
                }
              >
                <Icon className="h-4 w-4" />
                {item.title}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <Radio
                className={cn(
                  "h-3.5 w-3.5",
                  isConnected ? "text-emerald-400" : "text-amber-400"
                )}
              />
              {isConnected ? "Socket.IO Live" : "Reconnecting..."}
            </span>
            <Link href="/workspaces" className="text-blue-400 hover:underline">
              Switch
            </Link>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="w-full justify-start text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileMenu(!mobileMenu)}
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Badge variant="outline" className="hidden sm:inline-flex">
              Tenant: {tenantSlug}
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                onClick={async () => {
                  setShowNotifs(!showNotifs);
                  if (unreadCount > 0) {
                    await notificationService.markAllRead(tenantSlug).catch(() => {});
                    setNotifications((prev) =>
                      prev.map((n) => ({ ...n, isRead: true }))
                    );
                  }
                }}
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Button>
              {showNotifs && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-lg z-50">
                  <h4 className="mb-2 text-xs font-semibold uppercase text-slate-500">
                    Workspace Notifications
                  </h4>
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-400">
                        No notifications yet
                      </p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <div
                          key={n._id}
                          className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs"
                        >
                          <p className="font-semibold text-slate-800">{n.title}</p>
                          <p className="mt-0.5 text-slate-600">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-900">
                {user?.name || "Workspace User"}
              </p>
              <p className="text-xs text-slate-500">{user?.email || ""}</p>
            </div>
          </div>
        </header>

        {mobileMenu && (
          <div className="border-b border-slate-200 bg-slate-950 p-3 text-white lg:hidden">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenu(false)}
                className="block rounded-lg px-3 py-2 text-sm hover:bg-slate-800"
              >
                {item.title}
              </Link>
            ))}
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
