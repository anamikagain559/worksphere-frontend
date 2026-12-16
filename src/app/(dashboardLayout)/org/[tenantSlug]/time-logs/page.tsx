"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Clock,
  DollarSign,
  Download,
  FileText,
  Plus,
  Square,
} from "lucide-react";
import { toast } from "sonner";
import { ManagementPageHeader } from "@/components/shared/ManagementPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateTime, formatDuration } from "@/lib/formatDate";
import { projectService } from "@/services/project/project.service";
import { taskService } from "@/services/task/task.service";
import {
  timeLogService,
  TimeLogResponse,
} from "@/services/timeLog/timeLog.service";
import { IProject, ITask } from "@/types";

export default function TimeLogsPage() {
  const { tenantSlug } = useParams<{ tenantSlug: string }>();
  const [data, setData] = useState<TimeLogResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // Manual timesheet dialog state
  const [manualOpen, setManualOpen] = useState(false);
  const [projects, setProjects] = useState<IProject[]>([]);
  const [projectTasks, setProjectTasks] = useState<ITask[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [description, setDescription] = useState("");
  const [isBillable, setIsBillable] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadLogs = async () => {
    try {
      const res = await timeLogService.getTimeLogs(tenantSlug);
      setData(res.data);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load time logs"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tenantSlug) {
      loadLogs();
      projectService
        .getProjects(tenantSlug)
        .then((res) => {
          const list = res.data || [];
          setProjects(list);
          if (list[0]) setSelectedProjectId(list[0]._id);
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantSlug]);

  useEffect(() => {
    if (!tenantSlug || !selectedProjectId) return;
    taskService
      .getProjectTasks(tenantSlug, selectedProjectId)
      .then((res) => {
        const list = res.data || [];
        setProjectTasks(list);
        setSelectedTaskId(list[0]?._id || "");
      })
      .catch(() => setProjectTasks([]));
  }, [tenantSlug, selectedProjectId]);

  const handleStop = async (id: string) => {
    try {
      await timeLogService.stopTimer(tenantSlug, id);
      toast.success("Timer stopped and billable amount calculated!");
      loadLogs();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to stop timer");
    }
  };

  const handleLogManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !selectedTaskId) {
      toast.error("Please select a project and task");
      return;
    }
    setSubmitting(true);
    try {
      await timeLogService.logManual(tenantSlug, {
        projectId: selectedProjectId,
        taskId: selectedTaskId,
        durationMinutes: Number(durationMinutes),
        description: description.trim() || undefined,
        isBillable,
      });
      toast.success("Manual timesheet entry logged!");
      setManualOpen(false);
      setDescription("");
      setDurationMinutes(60);
      loadLogs();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to log time");
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCSV = () => {
    const logs = data?.logs || [];
    if (!logs.length) {
      toast.info("No time logs to export");
      return;
    }
    const headers = [
      "Task",
      "Member",
      "Started At",
      "Duration (min)",
      "Billable",
      "Hourly Rate (USD)",
      "Billable Amount (USD)",
      "Description",
    ];
    const escape = (val: string | number | boolean) =>
      `"${String(val ?? "").replace(/"/g, '""')}"`;

    const rows = logs.map((log) => [
      typeof log.taskId === "object"
        ? `${log.taskId.issueKey}: ${log.taskId.title}`
        : log.taskId,
      log.userId?.name || "",
      log.startTime,
      log.durationMinutes,
      log.isBillable ? "Yes" : "No",
      log.hourlyRate ?? 0,
      log.billableAmount ?? 0,
      log.description || "",
    ]);

    const csv = [headers, ...rows]
      .map((r) => r.map(escape).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tenantSlug}-timesheet-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV financial timesheet exported!");
  };

  const handleExportPDF = () => {
    const logs = data?.logs || [];
    if (!logs.length) {
      toast.info("No time logs to export");
      return;
    }
    const summary = data?.summary;
    const rowsHtml = logs
      .map(
        (log) => `
      <tr>
        <td>${
          typeof log.taskId === "object"
            ? `${log.taskId.issueKey}: ${log.taskId.title}`
            : "Task Session"
        }</td>
        <td>${log.userId?.name || "-"}</td>
        <td>${formatDateTime(log.startTime)}</td>
        <td>${formatDuration(log.durationMinutes)}</td>
        <td>${log.isBillable ? "Billable" : "Non-Billable"}</td>
        <td style="text-align:right">$${(log.billableAmount || 0).toFixed(2)}</td>
      </tr>`
      )
      .join("");

    const win = window.open("", "_blank", "width=900,height=700");
    if (!win) {
      toast.error("Please allow popups to export PDF");
      return;
    }
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>${tenantSlug} — Financial Timesheet Report</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 32px; color: #0f172a; }
            h1 { margin: 0 0 4px; font-size: 22px; }
            p.sub { margin: 0 0 24px; color: #64748b; font-size: 13px; }
            .kpis { display: flex; gap: 16px; margin-bottom: 24px; }
            .kpi { flex: 1; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }
            .kpi span { display: block; font-size: 11px; color: #64748b; text-transform: uppercase; }
            .kpi strong { font-size: 18px; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th, td { border-bottom: 1px solid #e2e8f0; padding: 8px 6px; text-align: left; }
            th { background: #f8fafc; color: #475569; text-transform: uppercase; font-size: 11px; }
          </style>
        </head>
        <body>
          <h1>WorkSphere Financial Timesheet Report</h1>
          <p class="sub">Workspace: ${tenantSlug} • Generated ${new Date().toLocaleString()}</p>
          <div class="kpis">
            <div class="kpi"><span>Total Logged</span><strong>${formatDuration(summary?.totalMinutes || 0)}</strong></div>
            <div class="kpi"><span>Billable Time</span><strong>${formatDuration(summary?.billableMinutes || 0)}</strong></div>
            <div class="kpi"><span>Billable Revenue</span><strong>$${(summary?.totalBillableAmount || 0).toFixed(2)}</strong></div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Task</th>
                <th>Member</th>
                <th>Started</th>
                <th>Duration</th>
                <th>Type</th>
                <th style="text-align:right">Amount</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="space-y-6">
      <ManagementPageHeader
        title="Automated Time & Billable Tracking"
        description="Session timers, manual timesheets, and CSV/PDF financial exports for client invoicing (F-07)."
        action={
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={handleExportCSV}>
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            <Button size="sm" variant="outline" onClick={handleExportPDF}>
              <FileText className="h-4 w-4" /> Export PDF
            </Button>
            <Button size="sm" onClick={() => setManualOpen(true)}>
              <Plus className="h-4 w-4" /> Log Manual Time
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500">
              Total Logged
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {formatDuration(data?.summary.totalMinutes || 0)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500">
              Billable Time
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-emerald-700">
            {formatDuration(data?.summary.billableMinutes || 0)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500">
              Billable Revenue
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-1 text-2xl font-bold text-blue-700">
            <DollarSign className="h-5 w-5" />
            {(data?.summary.totalBillableAmount || 0).toFixed(2)}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-blue-600" /> Recorded Sessions
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-500">Loading time entries...</p>
          ) : !data?.logs?.length ? (
            <p className="text-sm text-slate-500">
              No time logs recorded yet. Start a timer from any Kanban card or
              log manual hours above!
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.logs.map((log) => (
                <div
                  key={log._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">
                      {typeof log.taskId === "object"
                        ? `${log.taskId.issueKey}: ${log.taskId.title}`
                        : "Task Session"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {log.userId?.name} • Started{" "}
                      {formatDateTime(log.startTime)}
                      {log.description ? ` • ${log.description}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={log.isBillable ? "success" : "secondary"}>
                      {log.isBillable
                        ? `Billable ($${log.billableAmount})`
                        : "Non-Billable"}
                    </Badge>
                    {log.isRunning ? (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleStop(log._id)}
                      >
                        <Square className="h-3.5 w-3.5" /> Stop Timer
                      </Button>
                    ) : (
                      <Badge variant="outline">
                        {formatDuration(log.durationMinutes)}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Manual Timesheet Logging Dialog */}
      <Dialog
        open={manualOpen}
        onOpenChange={setManualOpen}
        title="Log Manual Timesheet Entry"
        description="Record billable or non-billable hours directly against a project task."
      >
        <form onSubmit={handleLogManual} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Project</Label>
            <select
              className="h-10 w-full rounded-lg border border-slate-200 px-2.5 text-sm"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              required
            >
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.key})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Task</Label>
            <select
              className="h-10 w-full rounded-lg border border-slate-200 px-2.5 text-sm"
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              required
            >
              {projectTasks.length === 0 ? (
                <option value="">No tasks in this project</option>
              ) : (
                projectTasks.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.issueKey}: {t.title}
                  </option>
                ))
              )}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Duration (Minutes)</Label>
            <Input
              type="number"
              min={1}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Work Notes (Optional)</Label>
            <Input
              placeholder="Client architecture review & API integration"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={isBillable}
              onChange={(e) => setIsBillable(e.target.checked)}
            />
            Billable Client Hours
          </label>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setManualOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Log Entry"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
