"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Play, Plus, TrendingDown } from "lucide-react";
import { toast } from "sonner";
import { ManagementPageHeader } from "@/components/shared/ManagementPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sprintService } from "@/services/sprint/sprint.service";
import { taskService } from "@/services/task/task.service";
import { ISprint, ITask } from "@/types";

interface BurndownPoint {
  day: string;
  idealRemaining: number;
  actualRemaining: number;
}

export default function SprintBacklogPage() {
  const { tenantSlug, projectId } = useParams<{
    tenantSlug: string;
    projectId: string;
  }>();
  const [sprints, setSprints] = useState<ISprint[]>([]);
  const [tasks, setTasks] = useState<ITask[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Dynamic Burndown Chart modal state
  const [burndownSprint, setBurndownSprint] = useState<ISprint | null>(null);
  const [burndownPoints, setBurndownPoints] = useState<BurndownPoint[]>([]);
  const [burndownTotal, setBurndownTotal] = useState(0);
  const [burndownCompleted, setBurndownCompleted] = useState(0);
  const [loadingBurndown, setLoadingBurndown] = useState(false);

  const loadData = async () => {
    try {
      const [sRes, tRes] = await Promise.all([
        sprintService.getProjectSprints(tenantSlug, projectId),
        taskService.getProjectTasks(tenantSlug, projectId),
      ]);
      setSprints(sRes.data || []);
      setTasks(tRes.data || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load sprints");
    }
  };

  useEffect(() => {
    if (tenantSlug && projectId) loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantSlug, projectId]);

  const handleCreateSprint = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await sprintService.createSprint(tenantSlug, {
        projectId,
        name,
        goal,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      toast.success("Sprint created!");
      setOpen(false);
      setName("");
      setGoal("");
      setStartDate("");
      setEndDate("");
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create sprint");
    }
  };

  const handleStart = async (sprintId: string) => {
    try {
      await sprintService.startSprint(tenantSlug, sprintId);
      toast.success("Sprint started!");
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start sprint");
    }
  };

  const handleComplete = async (sprintId: string) => {
    try {
      await sprintService.completeSprint(tenantSlug, sprintId);
      toast.success("Sprint completed & velocity recorded!");
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not complete sprint");
    }
  };

  const assignToSprint = async (taskId: string, sprintId: string | null) => {
    try {
      await taskService.updateTask(tenantSlug, taskId, {
        sprintId: sprintId || undefined,
      });
      toast.success("Backlog updated");
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to assign task");
    }
  };

  const openBurndown = async (sprint: ISprint) => {
    setBurndownSprint(sprint);
    setLoadingBurndown(true);
    const sprintTasks = tasks.filter((t) => t.sprintId === sprint._id);
    const fallbackTotal =
      sprint.totalPoints ??
      sprint.committedPoints ??
      sprintTasks.reduce((s, t) => s + (t.storyPoints || 0), 0);
    const fallbackDone =
      sprint.donePoints ??
      sprint.completedPoints ??
      sprintTasks
        .filter((t) => t.status === "DONE")
        .reduce((s, t) => s + (t.storyPoints || 0), 0);

    try {
      const res = await sprintService.getBurndown(tenantSlug, sprint._id);
      setBurndownTotal(res.data.totalPoints ?? fallbackTotal);
      setBurndownCompleted(res.data.completedPoints ?? fallbackDone);
      if (res.data.burndown?.length) {
        setBurndownPoints(res.data.burndown);
      } else {
        setBurndownPoints(generateFallbackBurndown(fallbackTotal, fallbackDone));
      }
    } catch {
      setBurndownTotal(fallbackTotal);
      setBurndownCompleted(fallbackDone);
      setBurndownPoints(generateFallbackBurndown(fallbackTotal, fallbackDone));
    } finally {
      setLoadingBurndown(false);
    }
  };

  const generateFallbackBurndown = (total: number, done: number): BurndownPoint[] => {
    const days = 7;
    const pts = Math.max(1, total);
    const remaining = Math.max(0, total - done);
    return Array.from({ length: days }, (_, idx) => {
      const ratio = idx / (days - 1);
      return {
        day: `Day ${idx + 1}`,
        idealRemaining: Math.round(pts * (1 - ratio)),
        actualRemaining: Math.round(total - (total - remaining) * ratio),
      };
    });
  };

  const backlogTasks = tasks.filter((t) => !t.sprintId);

  return (
    <div className="space-y-6">
      <ManagementPageHeader
        title="Sprint Planning & Agile Backlog"
        description="Manage sprint cadences, story point commitments, dynamic burndown, and backlog grooming (F-04)."
        action={
          <div className="flex gap-2">
            <Link href={`/org/${tenantSlug}/projects/${projectId}`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4" /> Kanban Board
              </Button>
            </Link>
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" /> Create Sprint
            </Button>
          </div>
        }
      />

      {/* Sprints */}
      <div className="space-y-4">
        {sprints.map((sprint) => {
          const sprintTasks = tasks.filter((t) => t.sprintId === sprint._id);
          return (
            <Card key={sprint._id}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle>{sprint.name}</CardTitle>
                    <Badge
                      variant={
                        sprint.status === "ACTIVE"
                          ? "success"
                          : sprint.status === "COMPLETED"
                          ? "secondary"
                          : "outline"
                      }
                    >
                      {sprint.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {sprint.goal || "Sprint delivery milestone"} •{" "}
                    {sprint.donePoints ?? sprint.completedPoints} /{" "}
                    {sprint.totalPoints ?? sprint.committedPoints} pts done
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => openBurndown(sprint)}
                  >
                    <TrendingDown className="h-3.5 w-3.5" /> Burndown Chart
                  </Button>
                  {sprint.status === "PLANNED" && (
                    <Button size="sm" onClick={() => handleStart(sprint._id)}>
                      <Play className="h-3.5 w-3.5" /> Start Sprint
                    </Button>
                  )}
                  {sprint.status === "ACTIVE" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleComplete(sprint._id)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Complete Sprint
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {sprintTasks.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    No issues assigned to this sprint yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {sprintTasks.map((t) => (
                      <div
                        key={t._id}
                        className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-blue-600">
                            {t.issueKey}
                          </span>
                          <span>{t.title}</span>
                          <Badge variant="outline">{t.status}</Badge>
                        </div>
                        <Badge variant="secondary">{t.storyPoints} pts</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Product Backlog */}
      <Card>
        <CardHeader>
          <CardTitle>Product Backlog ({backlogTasks.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {backlogTasks.length === 0 ? (
            <p className="text-sm text-slate-500">Backlog is empty.</p>
          ) : (
            backlogTasks.map((t) => (
              <div
                key={t._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-600">
                    {t.issueKey}
                  </span>
                  <span className="font-medium">{t.title}</span>
                  <Badge variant="secondary">{t.storyPoints} pts</Badge>
                </div>
                {sprints.filter((s) => s.status !== "COMPLETED").length > 0 && (
                  <select
                    className="rounded-md border border-slate-200 px-2 py-1 text-xs"
                    defaultValue=""
                    onChange={(e) =>
                      e.target.value && assignToSprint(t._id, e.target.value)
                    }
                  >
                    <option value="">Move to Sprint...</option>
                    {sprints
                      .filter((s) => s.status !== "COMPLETED")
                      .map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.name}
                        </option>
                      ))}
                  </select>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Create Sprint Dialog */}
      <Dialog open={open} onOpenChange={setOpen} title="Create Agile Sprint">
        <form onSubmit={handleCreateSprint} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Sprint Name</Label>
            <Input
              placeholder="Sprint 1 — Core Isolation"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Sprint Goal</Label>
            <Input
              placeholder="Deliver multi-tenant auth and Kanban MVP"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Start Date</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>End Date</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Sprint</Button>
          </div>
        </form>
      </Dialog>

      {/* Dynamic Sprint Burndown Chart Dialog */}
      <Dialog
        open={Boolean(burndownSprint)}
        onOpenChange={(isOpen) => !isOpen && setBurndownSprint(null)}
        title={
          burndownSprint
            ? `Dynamic Burndown — ${burndownSprint.name}`
            : "Sprint Burndown"
        }
        description="Ideal vs. actual remaining story points across the sprint timeline."
      >
        {loadingBurndown ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Generating burndown trajectory...
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="rounded-lg bg-slate-50 p-2.5">
                <p className="text-slate-500">Committed</p>
                <p className="mt-0.5 text-lg font-bold text-slate-900">
                  {burndownTotal} pts
                </p>
              </div>
              <div className="rounded-lg bg-emerald-50 p-2.5">
                <p className="text-emerald-700">Completed</p>
                <p className="mt-0.5 text-lg font-bold text-emerald-800">
                  {burndownCompleted} pts
                </p>
              </div>
              <div className="rounded-lg bg-blue-50 p-2.5">
                <p className="text-blue-700">Remaining</p>
                <p className="mt-0.5 text-lg font-bold text-blue-800">
                  {Math.max(0, burndownTotal - burndownCompleted)} pts
                </p>
              </div>
            </div>

            {burndownPoints.length > 1 && (
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                {(() => {
                  const W = 440;
                  const H = 200;
                  const pad = 28;
                  const maxVal = Math.max(
                    1,
                    ...burndownPoints.flatMap((p) => [
                      p.idealRemaining,
                      p.actualRemaining,
                    ])
                  );
                  const xAt = (i: number) =>
                    pad + (i / (burndownPoints.length - 1)) * (W - pad * 2);
                  const yAt = (v: number) =>
                    H - pad - (v / maxVal) * (H - pad * 2);

                  const idealPath = burndownPoints
                    .map((p, i) => `${i === 0 ? "M" : "L"} ${xAt(i)} ${yAt(p.idealRemaining)}`)
                    .join(" ");
                  const actualPath = burndownPoints
                    .map((p, i) => `${i === 0 ? "M" : "L"} ${xAt(i)} ${yAt(p.actualRemaining)}`)
                    .join(" ");

                  return (
                    <svg
                      viewBox={`0 0 ${W} ${H}`}
                      className="h-52 w-full overflow-visible"
                    >
                      {[0, 0.5, 1].map((t) => {
                        const y = pad + t * (H - pad * 2);
                        const val = Math.round(maxVal * (1 - t));
                        return (
                          <g key={t}>
                            <line
                              x1={pad}
                              y1={y}
                              x2={W - pad}
                              y2={y}
                              stroke="#e2e8f0"
                              strokeDasharray="3 3"
                            />
                            <text
                              x={pad - 6}
                              y={y + 4}
                              textAnchor="end"
                              fontSize="10"
                              fill="#64748b"
                            >
                              {val}
                            </text>
                          </g>
                        );
                      })}
                      <path
                        d={idealPath}
                        fill="none"
                        stroke="#94a3b8"
                        strokeWidth="2"
                        strokeDasharray="5 4"
                      />
                      <path
                        d={actualPath}
                        fill="none"
                        stroke="#2563eb"
                        strokeWidth="2.5"
                      />
                      {burndownPoints.map((p, i) => (
                        <g key={p.day}>
                          <circle
                            cx={xAt(i)}
                            cy={yAt(p.actualRemaining)}
                            r="3.5"
                            fill="#2563eb"
                          />
                          <text
                            x={xAt(i)}
                            y={H - 8}
                            textAnchor="middle"
                            fontSize="9"
                            fill="#64748b"
                          >
                            {p.day}
                          </text>
                        </g>
                      ))}
                    </svg>
                  );
                })()}
                <div className="mt-2 flex items-center justify-center gap-5 text-xs text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-slate-400" />
                    Ideal Guideline
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-0.5 w-4 bg-blue-600" />
                    Actual Remaining
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}
