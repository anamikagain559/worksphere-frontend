"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Copy, ExternalLink, Plus } from "lucide-react";
import { toast } from "sonner";
import { ManagementPageHeader } from "@/components/shared/ManagementPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { guestPortalService } from "@/services/analytics/analytics.service";
import { projectService } from "@/services/project/project.service";
import { IGuestPortal, IProject } from "@/types";

export default function GuestPortalsPage() {
  const { tenantSlug } = useParams<{ tenantSlug: string }>();
  const [portals, setPortals] = useState<IGuestPortal[]>([]);
  const [projects, setProjects] = useState<IProject[]>([]);
  const [open, setOpen] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [clientName, setClientName] = useState("");
  const [accessMode, setAccessMode] = useState<"READ_ONLY" | "COMMENT_ONLY">(
    "COMMENT_ONLY"
  );

  const loadData = async () => {
    try {
      const [pRes, projRes] = await Promise.all([
        guestPortalService.getPortals(tenantSlug),
        projectService.getProjects(tenantSlug),
      ]);
      setPortals(pRes.data || []);
      setProjects(projRes.data || []);
      if (projRes.data?.[0] && !projectId) {
        setProjectId(projRes.data[0]._id);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load portals");
    }
  };

  useEffect(() => {
    if (tenantSlug) loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantSlug]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await guestPortalService.createPortal(tenantSlug, {
        projectId,
        title,
        clientName,
        accessMode,
      });
      toast.success("Client guest portal created!");
      setOpen(false);
      setTitle("");
      setClientName("");
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create portal");
    }
  };

  const handleRevoke = async (portalId: string) => {
    try {
      await guestPortalService.revokePortal(tenantSlug, portalId);
      toast.success("Guest portal revoked");
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Revoke failed");
    }
  };

  const copyPortalUrl = (token: string) => {
    const url = `${window.location.origin}/portal/${token}`;
    navigator.clipboard.writeText(url);
    toast.success("Shareable portal URL copied!");
  };

  return (
    <div className="space-y-6">
      <ManagementPageHeader
        title="Restricted Client Guest Portals"
        description="Provide external stakeholders read-only or comment-only access to approved deliverables (F-11)."
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New Client Portal
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {portals.map((portal) => (
          <Card key={portal._id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <Badge variant={portal.isActive ? "success" : "destructive"}>
                  {portal.isActive ? "ACTIVE" : "REVOKED"}
                </Badge>
                <Badge variant="outline">{portal.accessMode}</Badge>
              </div>
              <CardTitle className="mt-2">{portal.title}</CardTitle>
              <p className="text-xs text-slate-500">
                Client: {portal.clientName} • Project: {portal.projectId?.name}
              </p>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyPortalUrl(portal.token)}
              >
                <Copy className="h-3.5 w-3.5" /> Copy Link
              </Button>
              <a
                href={`/portal/${portal.token}`}
                target="_blank"
                rel="noreferrer"
              >
                <Button size="sm" variant="secondary">
                  <ExternalLink className="h-3.5 w-3.5" /> Preview
                </Button>
              </a>
              {portal.isActive && (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleRevoke(portal._id)}
                >
                  Revoke
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen} title="Create Client Guest Portal">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Project</Label>
            <select
              className="h-10 w-full rounded-lg border border-slate-200 px-2 text-sm"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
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
            <Label>Portal Title</Label>
            <Input
              placeholder="Q4 Website Redesign Roadmap"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Client / Stakeholder Name</Label>
            <Input
              placeholder="Globex Corp"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Access Mode</Label>
            <select
              className="h-10 w-full rounded-lg border border-slate-200 px-2 text-sm"
              value={accessMode}
              onChange={(e) =>
                setAccessMode(e.target.value as "READ_ONLY" | "COMMENT_ONLY")
              }
            >
              <option value="COMMENT_ONLY">Comment-Only</option>
              <option value="READ_ONLY">Read-Only</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Portal</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
