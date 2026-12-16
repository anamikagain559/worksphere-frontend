"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  FolderKanban,
  Users,
} from "lucide-react";
import { ManagementPageHeader } from "@/components/shared/ManagementPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/formatDate";
import {
  analyticsService,
  ExecutiveAnalyticsData,
} from "@/services/analytics/analytics.service";

export default function TenantDashboardPage() {
  const { tenantSlug } = useParams<{ tenantSlug: string }>();
  const [data, setData] = useState<ExecutiveAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenantSlug) return;
    analyticsService
      .getExecutive(tenantSlug)
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, [tenantSlug]);

  if (loading) {
    return <div className="py-12 text-center text-slate-500">Loading executive analytics...</div>;
  }

  const kpis = data?.kpis;

  return (
    <div className="space-y-6">
      <ManagementPageHeader
        title="Executive Analytics & Workload Balance"
        description="Real-time delivery velocity, team burnout risk indicators, and billable performance."
        action={
          <Link href={`/org/${tenantSlug}/projects`}>
            <Button>Go to Projects</Button>
          </Link>
        }
      />

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Active Projects
            </CardTitle>
            <FolderKanban className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis?.activeProjects ?? 0}</div>
            <p className="text-xs text-slate-500">
              of {kpis?.totalProjects ?? 0} total projects
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Completion Rate
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis?.completionRate ?? 0}%</div>
            <p className="text-xs text-slate-500">
              {kpis?.completedTasks ?? 0} / {kpis?.totalTasks ?? 0} tasks done
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Billable Hours
            </CardTitle>
            <Clock className="h-4 w-4 text-indigo-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis?.billableHours ?? 0}h</div>
            <p className="text-xs text-slate-500">
              {kpis?.nonBillableHours ?? 0}h non-billable
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Billable Value
            </CardTitle>
            <DollarSign className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${(kpis?.totalBillableRevenue ?? 0).toLocaleString()}
            </div>
            <p className="text-xs text-slate-500">
              {kpis?.overdueCount ?? 0} overdue items
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Team Workload Balance (Burnout Detection) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Team Workload Balance</CardTitle>
              <p className="text-xs text-slate-500">
                Capacity utilization vs. weekly hours to prevent burnout
              </p>
            </div>
            <Users className="h-5 w-5 text-slate-400" />
          </CardHeader>
          <CardContent className="space-y-4">
            {data?.workloadBalance?.length ? (
              data.workloadBalance.map((m) => (
                <div key={m.userId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div>
                      <span className="font-medium text-slate-900">{m.name}</span>
                      <span className="ml-2 text-xs text-slate-500">
                        ({m.activeTasks} active • {m.assignedPoints} pts)
                      </span>
                    </div>
                    <Badge
                      variant={
                        m.burnoutRisk === "HIGH"
                          ? "destructive"
                          : m.burnoutRisk === "MODERATE"
                          ? "warning"
                          : "success"
                      }
                    >
                      {m.utilizationPct}% ({m.burnoutRisk})
                    </Badge>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${
                        m.burnoutRisk === "HIGH"
                          ? "bg-red-500"
                          : m.burnoutRisk === "MODERATE"
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.min(100, m.utilizationPct)}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">No active members yet.</p>
            )}
          </CardContent>
        </Card>

        {/* Sprint Velocity & Overdue Tasks */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Overdue Alerts & Sprint Velocity</CardTitle>
              <p className="text-xs text-slate-500">
                Items requiring immediate PM attention
              </p>
            </div>
            <AlertTriangle className="h-5 w-5 text-amber-500" />
          </CardHeader>
          <CardContent className="space-y-4">
            {data?.velocityHistory?.length ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Recent Sprint Velocity
                </p>
                {data.velocityHistory.map((v) => (
                  <div
                    key={v.sprintName}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
                  >
                    <span className="font-medium">{v.sprintName}</span>
                    <span className="text-xs text-slate-600">
                      {v.completedPoints} / {v.committedPoints} pts delivered
                    </span>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Overdue Tasks ({data?.overdueTasks?.length || 0})
              </p>
              {data?.overdueTasks?.length ? (
                data.overdueTasks.map((t) => (
                  <div
                    key={t._id}
                    className="flex items-center justify-between rounded-lg border border-red-100 bg-red-50/50 px-3 py-2 text-sm"
                  >
                    <div>
                      <span className="font-mono text-xs font-bold text-red-700">
                        {t.issueKey}
                      </span>{" "}
                      <span className="text-slate-800">{t.title}</span>
                    </div>
                    <span className="text-xs text-red-600">
                      Due {formatDate(t.dueDate)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-emerald-700">
                  All tasks are on schedule!
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
      {/* Unassigned Tasks & Workflow Status Distribution */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Workflow Status Distribution</CardTitle>
            <p className="text-xs text-slate-500">
              Cross-project task volume across Kanban pipeline stages
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {data?.statusDistribution &&
            Object.keys(data.statusDistribution).length > 0 ? (
              Object.entries(data.statusDistribution).map(([status, count]) => {
                const pct =
                  kpis?.totalTasks && kpis.totalTasks > 0
                    ? Math.round((count / kpis.totalTasks) * 100)
                    : 0;
                return (
                  <div key={status} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">
                        {status.replace("_", " ")}
                      </span>
                      <span className="text-slate-500">
                        {count} tasks ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-slate-500">
                No task distribution data available yet.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Unassigned Task Distribution</CardTitle>
            <p className="text-xs text-slate-500">
              Tasks awaiting ownership vs. allocated workload
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {(() => {
              const totalTasks = kpis?.totalTasks ?? 0;
              const completedTasks = kpis?.completedTasks ?? 0;
              const openTasks = Math.max(0, totalTasks - completedTasks);
              const assignedActive = (data?.workloadBalance || []).reduce(
                (acc, m) => acc + (m.activeTasks || 0),
                0
              );
              const unassignedOpen = Math.max(0, openTasks - assignedActive);
              const unassignedPct =
                openTasks > 0 ? Math.round((unassignedOpen / openTasks) * 100) : 0;

              return (
                <>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Open Tasks</p>
                      <p className="mt-1 text-xl font-bold text-slate-900">
                        {openTasks}
                      </p>
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                      <p className="text-xs text-emerald-700">Assigned</p>
                      <p className="mt-1 text-xl font-bold text-emerald-800">
                        {assignedActive}
                      </p>
                    </div>
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                      <p className="text-xs text-amber-700">Unassigned</p>
                      <p className="mt-1 text-xl font-bold text-amber-800">
                        {unassignedOpen}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>Unassigned Backlog Ratio</span>
                      <span className="font-semibold">{unassignedPct}%</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{ width: `${unassignedPct}%` }}
                      />
                    </div>
                  </div>
                </>
              );
            })()}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
