"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { BellRing, Plus, Save, Trash2, Webhook } from "lucide-react";
import { toast } from "sonner";
import { ManagementPageHeader } from "@/components/shared/ManagementPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { notificationService } from "@/services/analytics/analytics.service";
import { IWebhook } from "@/types";

const WEBHOOK_EVENTS = [
  { key: "task.created", label: "Task Created" },
  { key: "task.moved", label: "Task Status Moved" },
  { key: "task.assigned", label: "Task Reassigned" },
  { key: "task.overdue", label: "Deadline Overdue" },
  { key: "sprint.started", label: "Sprint Started" },
  { key: "sprint.completed", label: "Sprint Completed" },
  { key: "comment.mentioned", label: "@Mention Alert" },
];

interface ReminderRules {
  enabled: boolean;
  leadHoursBeforeDue: number;
  notifyOnOverdue: boolean;
  notifyOnReassignment: boolean;
  dispatchToWebhooks: boolean;
}

const DEFAULT_REMINDERS: ReminderRules = {
  enabled: true,
  leadHoursBeforeDue: 24,
  notifyOnOverdue: true,
  notifyOnReassignment: true,
  dispatchToWebhooks: true,
};

export default function IntegrationsWebhooksPage() {
  const { tenantSlug } = useParams<{ tenantSlug: string }>();
  const [webhooks, setWebhooks] = useState<IWebhook[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [selectedEvents, setSelectedEvents] = useState<string[]>([
    "task.created",
    "task.moved",
    "task.overdue",
    "sprint.completed",
  ]);

  // Automated Deadline Reminders state
  const [reminders, setReminders] = useState<ReminderRules>(DEFAULT_REMINDERS);

  const reminderStorageKey = `ws_deadline_reminders_${tenantSlug}`;

  const loadWebhooks = async () => {
    try {
      const res = await notificationService.getWebhooks(tenantSlug);
      setWebhooks(res.data || []);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load webhooks"
      );
    }
  };

  useEffect(() => {
    if (!tenantSlug) return;
    loadWebhooks();
    try {
      const saved = localStorage.getItem(reminderStorageKey);
      if (saved) setReminders(JSON.parse(saved));
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantSlug]);

  const toggleEvent = (eventKey: string) => {
    setSelectedEvents((prev) =>
      prev.includes(eventKey)
        ? prev.filter((e) => e !== eventKey)
        : [...prev, eventKey]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedEvents.length === 0) {
      toast.error("Select at least one webhook event");
      return;
    }
    try {
      await notificationService.createWebhook(tenantSlug, {
        name,
        targetUrl,
        events: selectedEvents,
      });
      toast.success("Outbound webhook registered!");
      setOpen(false);
      setName("");
      setTargetUrl("");
      loadWebhooks();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to add webhook"
      );
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await notificationService.deleteWebhook(tenantSlug, id);
      toast.success("Webhook removed");
      loadWebhooks();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const handleSaveReminders = () => {
    try {
      localStorage.setItem(reminderStorageKey, JSON.stringify(reminders));
    } catch {
      // ignore
    }
    toast.success("Automated deadline reminder rules saved!");
  };

  return (
    <div className="space-y-6">
      <ManagementPageHeader
        title="Deadline Reminders & Outbound Webhooks"
        description="Configure automated deadline alerts and HMAC-signed webhooks for Slack, Discord, or CI/CD (F-12)."
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Register Webhook
          </Button>
        }
      />

      {/* Automated Deadline Reminder Rules */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <BellRing className="h-4 w-4 text-amber-600" />
              Automated Deadline Reminders & Event Triggers
            </CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              Trigger contextual notifications for impending due dates and task
              reassignments
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={handleSaveReminders}>
            <Save className="h-3.5 w-3.5" /> Save Rules
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2.5">
            <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                checked={reminders.enabled}
                onChange={(e) =>
                  setReminders((prev) => ({
                    ...prev,
                    enabled: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-blue-600"
              />
              Enable Automated Impending Due-Date Reminders
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={reminders.notifyOnOverdue}
                onChange={(e) =>
                  setReminders((prev) => ({
                    ...prev,
                    notifyOnOverdue: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-blue-600"
              />
              Escalate overdue tasks to Project Managers
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={reminders.notifyOnReassignment}
                onChange={(e) =>
                  setReminders((prev) => ({
                    ...prev,
                    notifyOnReassignment: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-blue-600"
              />
              Notify assignees immediately on task reassignment
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={reminders.dispatchToWebhooks}
                onChange={(e) =>
                  setReminders((prev) => ({
                    ...prev,
                    dispatchToWebhooks: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-blue-600"
              />
              Forward deadline alerts to active Slack / Discord webhooks
            </label>
          </div>

          <div className="space-y-1.5">
            <Label>Reminder Lead Time Before Due Date</Label>
            <select
              className="h-10 w-full rounded-lg border border-slate-200 px-2.5 text-sm"
              value={reminders.leadHoursBeforeDue}
              onChange={(e) =>
                setReminders((prev) => ({
                  ...prev,
                  leadHoursBeforeDue: Number(e.target.value),
                }))
              }
            >
              <option value={1}>1 hour before deadline</option>
              <option value={4}>4 hours before deadline</option>
              <option value={12}>12 hours before deadline</option>
              <option value={24}>24 hours before deadline</option>
              <option value={48}>48 hours before deadline</option>
            </select>
            <p className="text-xs text-slate-500">
              Active reminders deliver via in-app Socket.IO alerts and
              configured outbound HTTP webhooks.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Outbound Webhooks List */}
      <div className="space-y-3">
        {webhooks.length === 0 ? (
          <Card className="p-8 text-center text-sm text-slate-500">
            No outbound webhooks registered yet.
          </Card>
        ) : (
          webhooks.map((hook) => (
            <Card key={hook._id}>
              <CardHeader className="flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                  <Webhook className="h-5 w-5 text-blue-600" />
                  <div>
                    <CardTitle className="text-base">{hook.name}</CardTitle>
                    <p className="font-mono text-xs text-slate-500">
                      {hook.targetUrl}
                    </p>
                  </div>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleDelete(hook._id)}
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-2 text-xs">
                {hook.events.map((ev) => (
                  <Badge key={ev} variant="secondary">
                    {ev}
                  </Badge>
                ))}
                <span className="ml-auto font-mono text-slate-400">
                  Secret: {hook.secret.slice(0, 14)}...
                </span>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Register Outbound Webhook Dialog */}
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Register Outbound Webhook"
        description="Target Slack, Discord, or custom HTTP endpoints with selectable event triggers."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Integration Name</Label>
            <Input
              placeholder="Slack / Discord Engineering Alerts"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Target Endpoint URL</Label>
            <Input
              type="url"
              placeholder="https://hooks.slack.com/services/... or https://discord.com/api/webhooks/..."
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label>Subscribed Events</Label>
            <div className="grid grid-cols-2 gap-2">
              {WEBHOOK_EVENTS.map((ev) => (
                <label
                  key={ev.key}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={selectedEvents.includes(ev.key)}
                    onChange={() => toggleEvent(ev.key)}
                    className="accent-blue-600"
                  />
                  <span>{ev.label}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Register Webhook</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
