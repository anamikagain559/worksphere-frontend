"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertOctagon,
  Eye,
  GitBranch,
  Link2,
  ListTodo,
  Lock,
  MessageSquare,
  Play,
  Plus,
  Send,
  Settings2,
  Trash2,
  Unlock,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, formatDateTime } from "@/lib/formatDate";
import { useSocket } from "@/providers/SocketProvider";
import { projectService } from "@/services/project/project.service";
import { taskService } from "@/services/task/task.service";
import { tenantService } from "@/services/tenant/tenant.service";
import { timeLogService } from "@/services/timeLog/timeLog.service";
import {
  IBoardColumn,
  IProject,
  ITask,
  TaskPriority,
  TaskType,
} from "@/types";

const FIBONACCI = [0, 1, 2, 3, 5, 8, 13, 21];

export default function KanbanBoardPage() {
  const { tenantSlug, projectId } = useParams<{
    tenantSlug: string;
    projectId: string;
  }>();
  const { socket, presenceUsers, joinProjectRoom, leaveProjectRoom } =
    useSocket();

  const [project, setProject] = useState<IProject | null>(null);
  const [tasks, setTasks] = useState<ITask[]>([]);
  const [members, setMembers] = useState<
    Awaited<ReturnType<typeof tenantService.getMembers>>["data"]
  >([]);
  const [loading, setLoading] = useState(true);
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);

  // Lane locks persisted locally as fallback alongside backend columns
  const [lockedCols, setLockedCols] = useState<Record<string, boolean>>({});

  // Create Task modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<TaskType>("TASK");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [storyPoints, setStoryPoints] = useState<number>(3);
  const [parentId, setParentId] = useState<string>("");
  const [assigneeId, setAssigneeId] = useState<string>("");
  const [dueDate, setDueDate] = useState<string>("");
  const [isClientVisible, setIsClientVisible] = useState(false);

  // Selected Task details, dependencies & comments modal
  const [selectedTask, setSelectedTask] = useState<ITask | null>(null);
  const [commentBody, setCommentBody] = useState("");
  const [blockerTaskId, setBlockerTaskId] = useState("");

  // Custom Workflow & Lane Locks modal
  const [workflowOpen, setWorkflowOpen] = useState(false);
  const [draftColumns, setDraftColumns] = useState<IBoardColumn[]>([]);
  const [newColLabel, setNewColLabel] = useState("");
  const [newColWip, setNewColWip] = useState(0);
  const [newColColor, setNewColColor] = useState("#6366f1");

  const lockStorageKey = `ws_lane_locks_${projectId}`;

  const loadBoard = async () => {
    try {
      const [projRes, taskRes, memRes] = await Promise.all([
        projectService.getProjectById(tenantSlug, projectId),
        taskService.getProjectTasks(tenantSlug, projectId),
        tenantService.getMembers(tenantSlug).catch(() => ({ data: [] })),
      ]);
      const proj = projRes.data;
      setProject(proj);
      setTasks(taskRes.data || []);
      setMembers(memRes.data || []);

      // Merge lane locks from backend columns + localStorage fallback
      const initialLocks: Record<string, boolean> = {};
      proj.columns.forEach((c) => {
        if (c.isLocked) initialLocks[c.key] = true;
      });
      try {
        const stored = localStorage.getItem(lockStorageKey);
        if (stored) Object.assign(initialLocks, JSON.parse(stored));
      } catch {
        // ignore
      }
      setLockedCols(initialLocks);

      joinProjectRoom(proj.tenantId, projectId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load board");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tenantSlug && projectId) {
      loadBoard();
    }
    return () => {
      if (project?.tenantId && projectId) {
        leaveProjectRoom(project.tenantId, projectId);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantSlug, projectId]);

  // Real-Time Socket.IO Listeners (F-05)
  useEffect(() => {
    if (!socket) return;

    const onCreated = (task: ITask) => {
      setTasks((prev) =>
        prev.some((t) => t._id === task._id) ? prev : [...prev, task]
      );
    };
    const onUpdated = (task: ITask) => {
      setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));
      setSelectedTask((curr) => (curr && curr._id === task._id ? task : curr));
    };
    const onMoved = (data: { task: ITask; movedBy: string }) => {
      setTasks((prev) =>
        prev.map((t) => (t._id === data.task._id ? data.task : t))
      );
    };
    const onDeleted = (data: { taskId: string }) => {
      setTasks((prev) => prev.filter((t) => t._id !== data.taskId));
    };

    socket.on("task:created", onCreated);
    socket.on("task:updated", onUpdated);
    socket.on("task:moved", onMoved);
    socket.on("task:deleted", onDeleted);

    return () => {
      socket.off("task:created", onCreated);
      socket.off("task:updated", onUpdated);
      socket.off("task:moved", onMoved);
      socket.off("task:deleted", onDeleted);
    };
  }, [socket]);

  // Emit per-card live presence focus when opening/closing a task modal (F-05)
  useEffect(() => {
    if (!socket || !project) return;
    if (selectedTask) {
      socket.emit("task:focus", {
        tenantId: project.tenantId,
        projectId,
        taskId: selectedTask._id,
      });
    } else {
      socket.emit("task:blur", {
        tenantId: project.tenantId,
        projectId,
      });
    }
  }, [selectedTask, socket, project, projectId]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await taskService.createTask(tenantSlug, {
        projectId,
        title,
        description,
        type,
        priority,
        storyPoints,
        parentId: parentId || undefined,
        assigneeId: assigneeId || undefined,
        dueDate: dueDate || undefined,
        isClientVisible,
      });
      setTasks((prev) =>
        prev.some((t) => t._id === res.data._id) ? prev : [...prev, res.data]
      );
      toast.success(`Created ${res.data.issueKey}`);
      setCreateOpen(false);
      setTitle("");
      setDescription("");
      setParentId("");
      setAssigneeId("");
      setDueDate("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create task");
    }
  };

  const getUnresolvedBlockers = (task: ITask) => {
    const blockers = task.isBlockedBy || [];
    return blockers.filter((b) => {
      const latest = tasks.find((t) => t._id === b._id);
      const status = latest?.status || b.status;
      return status !== "DONE";
    });
  };

  const handleDropOnColumn = async (targetStatus: string) => {
    if (!draggingTaskId) return;
    const task = tasks.find((t) => t._id === draggingTaskId);
    setDraggingTaskId(null);
    if (!task || task.status === targetStatus) return;

    // Lane Lock enforcement (F-03)
    if (lockedCols[task.status]) {
      toast.error(`Column "${task.status}" is locked — unlock it before moving cards out.`);
      return;
    }
    if (lockedCols[targetStatus]) {
      toast.error(`Column "${targetStatus}" is locked — unlock it before dropping cards in.`);
      return;
    }

    // Blocking Dependency validation (F-06)
    if (targetStatus === "DONE" || targetStatus === "QA") {
      const unresolved = getUnresolvedBlockers(task);
      if (unresolved.length > 0) {
        toast.error(
          `Blocked! Complete ${unresolved.map((b) => b.issueKey).join(", ")} before moving ${task.issueKey} to ${targetStatus}.`
        );
        return;
      }
    }

    try {
      const res = await taskService.moveTask(tenantSlug, task._id, {
        status: targetStatus,
        order: tasks.filter((t) => t.status === targetStatus).length,
      });
      setTasks((prev) => prev.map((t) => (t._id === task._id ? res.data : t)));
      toast.success(`Moved ${task.issueKey} → ${targetStatus}`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "WIP limit or move error"
      );
    }
  };

  const handleStartTimer = async (task: ITask) => {
    try {
      await timeLogService.startTimer(tenantSlug, {
        projectId,
        taskId: task._id,
        description: `Working on ${task.issueKey}: ${task.title}`,
        isBillable: true,
      });
      toast.success(`Timer started for ${task.issueKey}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start timer");
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !commentBody.trim()) return;
    try {
      const res = await taskService.addComment(
        tenantSlug,
        selectedTask._id,
        commentBody.trim()
      );
      const updated = {
        ...selectedTask,
        comments: [...(selectedTask.comments || []), res.data],
      };
      setSelectedTask(updated);
      setTasks((prev) =>
        prev.map((t) => (t._id === updated._id ? updated : t))
      );
      setCommentBody("");
      toast.success("Comment posted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to comment");
    }
  };

  // Add Blocking Dependency (F-06)
  const handleAddBlocker = async () => {
    if (!selectedTask || !blockerTaskId) return;
    const blockerObj = tasks.find((t) => t._id === blockerTaskId);
    if (!blockerObj) return;

    const existing = selectedTask.isBlockedBy || [];
    if (existing.some((b) => b._id === blockerObj._id)) {
      toast.info("Dependency already linked");
      return;
    }

    const nextBlockedBy = [
      ...existing,
      {
        _id: blockerObj._id,
        issueKey: blockerObj.issueKey,
        title: blockerObj.title,
        status: blockerObj.status,
      },
    ];

    try {
      await taskService.updateTask(tenantSlug, selectedTask._id, {
        isBlockedBy: nextBlockedBy.map((b) => b._id) as unknown as ITask["isBlockedBy"],
      });
    } catch {
      // keep optimistic UI update if backend uses different field shape
    }

    const updatedTask: ITask = { ...selectedTask, isBlockedBy: nextBlockedBy };
    setSelectedTask(updatedTask);
    setTasks((prev) =>
      prev.map((t) => (t._id === updatedTask._id ? updatedTask : t))
    );
    setBlockerTaskId("");
    toast.success(`${selectedTask.issueKey} is now blocked by ${blockerObj.issueKey}`);
  };

  const handleRemoveBlocker = async (removeId: string) => {
    if (!selectedTask) return;
    const nextBlockedBy = (selectedTask.isBlockedBy || []).filter(
      (b) => b._id !== removeId
    );
    try {
      await taskService.updateTask(tenantSlug, selectedTask._id, {
        isBlockedBy: nextBlockedBy.map((b) => b._id) as unknown as ITask["isBlockedBy"],
      });
    } catch {
      // ignore
    }
    const updatedTask: ITask = { ...selectedTask, isBlockedBy: nextBlockedBy };
    setSelectedTask(updatedTask);
    setTasks((prev) =>
      prev.map((t) => (t._id === updatedTask._id ? updatedTask : t))
    );
    toast.success("Dependency removed");
  };

  // Custom Workflow & Lane Lock Handlers (F-03)
  const openWorkflowModal = () => {
    if (!project) return;
    setDraftColumns(
      project.columns
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((c) => ({ ...c, isLocked: Boolean(lockedCols[c.key] || c.isLocked) }))
    );
    setWorkflowOpen(true);
  };

  const handleAddColumn = () => {
    const label = newColLabel.trim();
    if (!label) return;
    const key = label.toUpperCase().replace(/[^A-Z0-9]+/g, "_");
    if (draftColumns.some((c) => c.key === key)) {
      toast.error("Column key already exists");
      return;
    }
    setDraftColumns((prev) => [
      ...prev,
      {
        key,
        label,
        order: prev.length,
        wipLimit: Number(newColWip) || 0,
        color: newColColor,
        isLocked: false,
      },
    ]);
    setNewColLabel("");
    setNewColWip(0);
  };

  const handleSaveWorkflow = async () => {
    if (!project) return;
    const normalized = draftColumns.map((col, idx) => ({
      ...col,
      order: idx,
    }));
    const nextLocks: Record<string, boolean> = {};
    normalized.forEach((c) => {
      if (c.isLocked) nextLocks[c.key] = true;
    });

    try {
      const res = await projectService.updateProject(tenantSlug, projectId, {
        columns: normalized,
      });
      setProject(res.data);
      setLockedCols(nextLocks);
      try {
        localStorage.setItem(lockStorageKey, JSON.stringify(nextLocks));
      } catch {
        // ignore
      }
      toast.success("Workflow columns, WIP limits & lane locks updated!");
      setWorkflowOpen(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save workflow"
      );
    }
  };

  const toggleQuickLaneLock = (colKey: string) => {
    const nextLocks = { ...lockedCols, [colKey]: !lockedCols[colKey] };
    setLockedCols(nextLocks);
    try {
      localStorage.setItem(lockStorageKey, JSON.stringify(nextLocks));
    } catch {
      // ignore
    }
    toast.info(
      nextLocks[colKey]
        ? `Lane "${colKey}" locked`
        : `Lane "${colKey}" unlocked`
    );
  };

  if (loading || !project) {
    return (
      <div className="py-12 text-center text-slate-500">
        Loading live Kanban board...
      </div>
    );
  }

  const getParentInfo = (task: ITask) => {
    if (!task.parentId) return null;
    if (typeof task.parentId === "object") return task.parentId;
    const found = tasks.find((t) => t._id === task.parentId);
    return found
      ? {
          _id: found._id,
          issueKey: found.issueKey,
          title: found.title,
          type: found.type,
        }
      : null;
  };

  const childSubtasks = selectedTask
    ? tasks.filter((t) => {
        const pid =
          typeof t.parentId === "object" ? t.parentId?._id : t.parentId;
        return pid === selectedTask._id;
      })
    : [];

  return (
    <div className="space-y-5">
      {/* Header + Live Presence Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="font-mono">
              {project.key}
            </Badge>
            <h1 className="text-2xl font-bold text-slate-900">
              {project.name}
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Drag cards across columns — WIP limits, lane locks, dependencies &
            real-time Socket.IO sync enabled
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Live Presence Avatars (F-05) */}
          <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
            <Users className="h-3.5 w-3.5" />
            <span>{Math.max(1, presenceUsers.length)} live on board</span>
          </div>

          <Button variant="outline" size="sm" onClick={openWorkflowModal}>
            <Settings2 className="h-4 w-4" /> Customize Workflow
          </Button>

          <Link href={`/org/${tenantSlug}/projects/${projectId}/backlog`}>
            <Button variant="outline" size="sm">
              <ListTodo className="h-4 w-4" /> Sprints & Backlog
            </Button>
          </Link>

          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> New Issue
          </Button>
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="grid gap-4 overflow-x-auto pb-4 md:grid-cols-3 lg:grid-cols-5">
        {project.columns
          .slice()
          .sort((a, b) => a.order - b.order)
          .map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.key);
            const atWipLimit =
              col.wipLimit > 0 && colTasks.length >= col.wipLimit;
            const isLocked = Boolean(lockedCols[col.key]);

            return (
              <div
                key={col.key}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnColumn(col.key)}
                className={`flex min-h-[480px] flex-col rounded-xl border p-3 transition-colors ${
                  isLocked
                    ? "border-amber-300 bg-amber-50/40"
                    : "border-slate-200 bg-slate-100/80"
                }`}
              >
                <div className="mb-3 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: col.color }}
                    />
                    <h3 className="truncate text-sm font-semibold text-slate-800">
                      {col.label}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title={isLocked ? "Unlock lane" : "Lock lane"}
                      onClick={() => toggleQuickLaneLock(col.key)}
                      className={`rounded p-1 transition-colors ${
                        isLocked
                          ? "bg-amber-100 text-amber-700"
                          : "text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                      }`}
                    >
                      {isLocked ? (
                        <Lock className="h-3.5 w-3.5" />
                      ) : (
                        <Unlock className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <Badge variant={atWipLimit ? "destructive" : "secondary"}>
                      {colTasks.length}
                      {col.wipLimit > 0 ? ` / ${col.wipLimit}` : ""}
                    </Badge>
                  </div>
                </div>

                <div className="flex-1 space-y-2.5">
                  {colTasks.map((task) => {
                    const parentInfo = getParentInfo(task);
                    const unresolvedBlockers = getUnresolvedBlockers(task);
                    const cardViewers = presenceUsers.filter(
                      (u) => u.activeTaskId === task._id
                    );

                    return (
                      <div
                        key={task._id}
                        draggable={!isLocked}
                        onDragStart={() => setDraggingTaskId(task._id)}
                        onClick={() => setSelectedTask(task)}
                        className={`rounded-lg border border-slate-200 bg-white p-3 shadow-xs transition-all hover:border-blue-300 hover:shadow-sm ${
                          isLocked
                            ? "cursor-pointer opacity-90"
                            : "cursor-grab active:cursor-grabbing"
                        }`}
                      >
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="font-mono text-xs font-semibold text-blue-600">
                            {task.issueKey}
                          </span>
                          <div className="flex items-center gap-1">
                            <Badge variant="outline" className="text-[10px]">
                              {task.type}
                            </Badge>
                            <Badge
                              variant={
                                task.priority === "URGENT" ||
                                task.priority === "HIGH"
                                  ? "destructive"
                                  : "secondary"
                              }
                              className="text-[10px]"
                            >
                              {task.priority}
                            </Badge>
                          </div>
                        </div>

                        {parentInfo && (
                          <div className="mb-1 flex items-center gap-1 text-[10px] text-indigo-600">
                            <GitBranch className="h-3 w-3" />
                            <span className="truncate">
                              {parentInfo.issueKey}: {parentInfo.title}
                            </span>
                          </div>
                        )}

                        <p className="text-sm font-medium text-slate-900">
                          {task.title}
                        </p>

                        {unresolvedBlockers.length > 0 && (
                          <div className="mt-1.5 flex items-center gap-1 rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-medium text-red-700">
                            <AlertOctagon className="h-3 w-3 shrink-0" />
                            <span>
                              Blocked by{" "}
                              {unresolvedBlockers
                                .map((b) => b.issueKey)
                                .join(", ")}
                            </span>
                          </div>
                        )}

                        {cardViewers.length > 0 && (
                          <div className="mt-1.5 flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                            <Eye className="h-3 w-3" />
                            <span>
                              {cardViewers.map((v) => v.name).join(", ")} viewing
                            </span>
                          </div>
                        )}

                        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700">
                              {task.storyPoints} pts
                            </span>
                            <span className="flex items-center gap-1">
                              <MessageSquare className="h-3 w-3" />
                              {task.comments?.length || 0}
                            </span>
                            {task.dueDate && (
                              <span className="text-[10px] text-slate-400">
                                {formatDate(task.dueDate)}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            title="Start Billable Timer"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartTimer(task);
                            }}
                            className="rounded p-1 text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Play className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
      </div>

      {/* Create Issue Dialog (with Hierarchy, Assignee & Due Date) */}
      <Dialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create Hierarchical Work Item"
        description="Supports Epics, User Stories, Tasks, and Subtasks with parent linking and Fibonacci story points."
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input
              placeholder="Implement multi-tenant JWT middleware"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <select
                className="h-10 w-full rounded-lg border border-slate-200 px-2 text-sm"
                value={type}
                onChange={(e) => setType(e.target.value as TaskType)}
              >
                <option value="EPIC">Epic</option>
                <option value="STORY">User Story</option>
                <option value="TASK">Task</option>
                <option value="SUBTASK">Subtask</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <select
                className="h-10 w-full rounded-lg border border-slate-200 px-2 text-sm"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Story Points</Label>
              <select
                className="h-10 w-full rounded-lg border border-slate-200 px-2 text-sm"
                value={storyPoints}
                onChange={(e) => setStoryPoints(Number(e.target.value))}
              >
                {FIBONACCI.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt} pts
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Parent Issue (Optional)</Label>
              <select
                className="h-10 w-full rounded-lg border border-slate-200 px-2 text-sm"
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
              >
                <option value="">None (Top-Level)</option>
                {tasks
                  .filter((t) => t.type !== "SUBTASK")
                  .map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.issueKey}: {t.title}
                    </option>
                  ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Assignee</Label>
              <select
                className="h-10 w-full rounded-lg border border-slate-200 px-2 text-sm"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m._id} value={m.userId?._id}>
                    {m.userId?.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Due Date</Label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Description (Markdown supported)</Label>
            <Textarea
              placeholder="Acceptance criteria and technical notes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={isClientVisible}
              onChange={(e) => setIsClientVisible(e.target.checked)}
            />
            Visible in Restricted Client Guest Portal (F-11)
          </label>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Create Issue</Button>
          </div>
        </form>
      </Dialog>

      {/* Task Details, Hierarchy, Dependencies & Live Discussion Dialog */}
      <Dialog
        open={Boolean(selectedTask)}
        onOpenChange={(open) => !open && setSelectedTask(null)}
        title={
          selectedTask ? `${selectedTask.issueKey}: ${selectedTask.title}` : ""
        }
        description={
          selectedTask
            ? `${selectedTask.type} • ${selectedTask.status} • ${selectedTask.storyPoints} Story Points`
            : ""
        }
      >
        {selectedTask && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              {selectedTask.description || "No description provided."}
            </p>

            {/* Hierarchy Summary */}
            {(getParentInfo(selectedTask) || childSubtasks.length > 0) && (
              <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3 text-xs space-y-2">
                {getParentInfo(selectedTask) && (
                  <div className="flex items-center gap-1.5 text-indigo-800">
                    <GitBranch className="h-3.5 w-3.5" />
                    <span className="font-semibold">Parent:</span>
                    <span>
                      {getParentInfo(selectedTask)?.issueKey} —{" "}
                      {getParentInfo(selectedTask)?.title}
                    </span>
                  </div>
                )}
                {childSubtasks.length > 0 && (
                  <div>
                    <p className="font-semibold text-indigo-800 mb-1">
                      Child Subtasks ({childSubtasks.length})
                    </p>
                    <div className="space-y-1">
                      {childSubtasks.map((st) => (
                        <div
                          key={st._id}
                          className="flex items-center justify-between rounded bg-white px-2 py-1"
                        >
                          <span>
                            <strong className="font-mono text-blue-600">
                              {st.issueKey}
                            </strong>{" "}
                            {st.title}
                          </span>
                          <Badge variant="outline" className="text-[10px]">
                            {st.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Blocking Dependencies (F-06) */}
            <div className="rounded-lg border border-slate-200 p-3 space-y-2.5">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase text-slate-600">
                <Link2 className="h-3.5 w-3.5" /> Blocking Dependencies
              </h4>
              {selectedTask.isBlockedBy?.length ? (
                <div className="space-y-1.5">
                  {selectedTask.isBlockedBy.map((b) => (
                    <div
                      key={b._id}
                      className="flex items-center justify-between rounded bg-red-50 px-2.5 py-1.5 text-xs text-red-800"
                    >
                      <span>
                        Blocked by{" "}
                        <strong className="font-mono">{b.issueKey}</strong>:{" "}
                        {b.title} ({b.status})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveBlocker(b._id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  No blocking dependencies linked.
                </p>
              )}
              <div className="flex gap-2">
                <select
                  className="h-9 flex-1 rounded-lg border border-slate-200 px-2 text-xs"
                  value={blockerTaskId}
                  onChange={(e) => setBlockerTaskId(e.target.value)}
                >
                  <option value="">Link a blocking task...</option>
                  {tasks
                    .filter((t) => t._id !== selectedTask._id)
                    .map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.issueKey}: {t.title} ({t.status})
                      </option>
                    ))}
                </select>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleAddBlocker}
                >
                  Add Blocker
                </Button>
              </div>
            </div>

            {/* Live Comments */}
            <div className="border-t border-slate-200 pt-4">
              <h4 className="mb-2 text-xs font-semibold uppercase text-slate-500">
                Live Discussion (use @username to mention)
              </h4>
              <div className="mb-3 max-h-48 space-y-2 overflow-y-auto">
                {selectedTask.comments?.length ? (
                  selectedTask.comments.map((c) => (
                    <div
                      key={c._id}
                      className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-sm"
                    >
                      <div className="flex justify-between text-xs text-slate-500">
                        <span className="font-semibold text-slate-800">
                          {c.authorName}
                        </span>
                        <span>{formatDateTime(c.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-slate-700">{c.body}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">No comments yet.</p>
                )}
              </div>

              <form onSubmit={handleAddComment} className="flex gap-2">
                <Input
                  placeholder="Write a comment or @mention a teammate..."
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                />
                <Button type="submit" size="sm">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </div>
        )}
      </Dialog>

      {/* Customize Workflow Columns, WIP Limits & Lane Locks Dialog (F-03) */}
      <Dialog
        open={workflowOpen}
        onOpenChange={setWorkflowOpen}
        title="Customize Workflow Pipeline & Lane Locks"
        description="Configure board stages, Work-In-Progress (WIP) thresholds, and column locks."
      >
        <div className="space-y-4">
          <div className="max-h-64 space-y-2 overflow-y-auto">
            {draftColumns.map((col, idx) => (
              <div
                key={col.key}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 p-2.5"
              >
                <input
                  type="color"
                  value={col.color}
                  onChange={(e) =>
                    setDraftColumns((prev) =>
                      prev.map((c, i) =>
                        i === idx ? { ...c, color: e.target.value } : c
                      )
                    )
                  }
                  className="h-8 w-8 cursor-pointer rounded border border-slate-200"
                />
                <Input
                  value={col.label}
                  onChange={(e) =>
                    setDraftColumns((prev) =>
                      prev.map((c, i) =>
                        i === idx ? { ...c, label: e.target.value } : c
                      )
                    )
                  }
                  className="h-8 flex-1 text-xs"
                />
                <div className="flex items-center gap-1">
                  <span className="text-[11px] text-slate-500">WIP:</span>
                  <Input
                    type="number"
                    min={0}
                    value={col.wipLimit}
                    onChange={(e) =>
                      setDraftColumns((prev) =>
                        prev.map((c, i) =>
                          i === idx
                            ? { ...c, wipLimit: Number(e.target.value) || 0 }
                            : c
                        )
                      )
                    }
                    className="h-8 w-16 text-xs"
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={col.isLocked ? "destructive" : "outline"}
                  onClick={() =>
                    setDraftColumns((prev) =>
                      prev.map((c, i) =>
                        i === idx ? { ...c, isLocked: !c.isLocked } : c
                      )
                    )
                  }
                >
                  {col.isLocked ? (
                    <Lock className="h-3.5 w-3.5" />
                  ) : (
                    <Unlock className="h-3.5 w-3.5" />
                  )}
                </Button>
                {draftColumns.length > 2 && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() =>
                      setDraftColumns((prev) =>
                        prev.filter((_, i) => i !== idx)
                      )
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
            <Input
              placeholder="New stage (e.g. UAT)"
              value={newColLabel}
              onChange={(e) => setNewColLabel(e.target.value)}
              className="h-9 flex-1 text-xs"
            />
            <Input
              type="number"
              min={0}
              placeholder="WIP"
              value={newColWip}
              onChange={(e) => setNewColWip(Number(e.target.value))}
              className="h-9 w-20 text-xs"
            />
            <input
              type="color"
              value={newColColor}
              onChange={(e) => setNewColColor(e.target.value)}
              className="h-9 w-9 cursor-pointer rounded border border-slate-200"
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleAddColumn}
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setWorkflowOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleSaveWorkflow}>
              Save Workflow
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
