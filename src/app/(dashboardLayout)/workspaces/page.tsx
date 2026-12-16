"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, Layers, LogOut, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { clearClientSession } from "@/lib/auth-utils";
import { authService } from "@/services/auth/auth.service";
import { tenantService } from "@/services/tenant/tenant.service";
import { IWorkspaceMembership } from "@/types";

export default function WorkspacesPage() {
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<IWorkspaceMembership[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const fetchWorkspaces = async () => {
    try {
      const res = await tenantService.getMyWorkspaces();
      setWorkspaces(res.data || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load workspaces");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await tenantService.createWorkspace({ name, description });
      toast.success(`Workspace "${res.data.name}" created!`);
      setOpen(false);
      setName("");
      setDescription("");
      router.push(`/org/${res.data.slug}/dashboard`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create workspace");
    } finally {
      setCreating(false);
    }
  };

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
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Your Workspaces</h1>
            <p className="text-sm text-slate-500">
              Select an isolated tenant sphere or provision a new organization
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New Workspace
          </Button>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="h-4 w-4" /> Sign Out
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-slate-500">Loading workspaces...</div>
      ) : workspaces.length === 0 ? (
        <Card className="p-12 text-center">
          <Building2 className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-lg font-semibold">No workspaces yet</h3>
          <p className="mt-1 text-sm text-slate-500">
            Create your first organizational workspace to start managing projects.
          </p>
          <Button className="mt-4" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Create Workspace
          </Button>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {workspaces.map((item) => (
            <Card key={item.membershipId} className="transition-shadow hover:shadow-md">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="secondary">{item.tenant.subscriptionTier}</Badge>
                  <Badge variant="outline">{item.role.replace("_", " ")}</Badge>
                </div>
                <CardTitle className="mt-2 text-lg">{item.tenant.name}</CardTitle>
                <p className="text-xs text-slate-500">/org/{item.tenant.slug}</p>
              </CardHeader>
              <CardContent>
                <p className="mb-4 line-clamp-2 text-sm text-slate-600">
                  {item.tenant.description || "Isolated multi-tenant project workspace."}
                </p>
                <Link href={`/org/${item.tenant.slug}/dashboard`}>
                  <Button className="w-full" variant="outline">
                    Open Workspace <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Create Multi-Tenant Workspace"
        description="Provision a dedicated, logically isolated sphere for your team."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Workspace Name</Label>
            <Input
              placeholder="Nova Digital Agency"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Description (Optional)</Label>
            <Input
              placeholder="Client delivery & engineering hub"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? "Creating..." : "Create Workspace"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
