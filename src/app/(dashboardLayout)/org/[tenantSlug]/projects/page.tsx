"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Kanban, ListTodo, Plus } from "lucide-react";
import { toast } from "sonner";
import { ManagementPageHeader } from "@/components/shared/ManagementPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { projectService } from "@/services/project/project.service";
import { IProject } from "@/types";

export default function ProjectsPage() {
  const { tenantSlug } = useParams<{ tenantSlug: string }>();
  const [projects, setProjects] = useState<IProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadProjects = async () => {
    try {
      const res = await projectService.getProjects(tenantSlug);
      setProjects(res.data || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to fetch projects");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tenantSlug) loadProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantSlug]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await projectService.createProject(tenantSlug, {
        name,
        key: key.toUpperCase(),
        description,
      });
      toast.success("Project created!");
      setOpen(false);
      setName("");
      setKey("");
      setDescription("");
      loadProjects();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create project");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <ManagementPageHeader
        title="Projects & Kanban Boards"
        description="Tenant-scoped delivery pipelines with configurable WIP limits and Agile sprints."
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New Project
          </Button>
        }
      />

      {loading ? (
        <div className="py-12 text-center text-slate-500">Loading projects...</div>
      ) : projects.length === 0 ? (
        <Card className="p-12 text-center">
          <Kanban className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-lg font-semibold">No projects yet</h3>
          <p className="mt-1 text-sm text-slate-500">
            Create your first project to unlock interactive Kanban boards and sprints.
          </p>
          <Button className="mt-4" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Create Project
          </Button>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <Card key={p._id} className="transition-shadow hover:shadow-md">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="font-mono">
                    {p.key}
                  </Badge>
                  <Badge variant={p.status === "ACTIVE" ? "success" : "outline"}>
                    {p.status}
                  </Badge>
                </div>
                <CardTitle className="mt-2 text-lg">{p.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="line-clamp-2 text-sm text-slate-600">
                  {p.description || "Agile project board with real-time Socket.IO sync."}
                </p>
                <div className="flex gap-2">
                  <Link
                    href={`/org/${tenantSlug}/projects/${p._id}`}
                    className="flex-1"
                  >
                    <Button className="w-full" size="sm">
                      <Kanban className="h-4 w-4" /> Kanban Board
                    </Button>
                  </Link>
                  <Link href={`/org/${tenantSlug}/projects/${p._id}/backlog`}>
                    <Button variant="outline" size="sm">
                      <ListTodo className="h-4 w-4" /> Sprints
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Create New Project"
        description="Automatically initializes Backlog, In Development, QA, Staging, and Done stages with WIP limits."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Project Name</Label>
            <Input
              placeholder="Core SaaS Platform"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!key) {
                  setKey(
                    e.target.value
                      .replace(/[^A-Za-z]/g, "")
                      .slice(0, 4)
                      .toUpperCase()
                  );
                }
              }}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Project Key (2-10 chars)</Label>
            <Input
              placeholder="CORE"
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea
              placeholder="Objectives, milestones, and deliverables..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Project"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
