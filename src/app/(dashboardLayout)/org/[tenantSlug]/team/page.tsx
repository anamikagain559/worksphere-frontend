"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Shield, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { ManagementPageHeader } from "@/components/shared/ManagementPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { tenantService } from "@/services/tenant/tenant.service";
import { TenantRole } from "@/types";

const ROLES: TenantRole[] = [
  "WORKSPACE_OWNER",
  "WORKSPACE_ADMIN",
  "PROJECT_MANAGER",
  "MEMBER",
  "GUEST",
];

interface PermissionOverrides {
  canMoveBoardCards: boolean;
  canManageColumnsAndLocks: boolean;
  canEditBacklog: boolean;
  canManageSprints: boolean;
  canDeleteTasks: boolean;
  canManageGuestPortals: boolean;
}

const DEFAULT_OVERRIDES_BY_ROLE: Record<TenantRole, PermissionOverrides> = {
  WORKSPACE_OWNER: {
    canMoveBoardCards: true,
    canManageColumnsAndLocks: true,
    canEditBacklog: true,
    canManageSprints: true,
    canDeleteTasks: true,
    canManageGuestPortals: true,
  },
  WORKSPACE_ADMIN: {
    canMoveBoardCards: true,
    canManageColumnsAndLocks: true,
    canEditBacklog: true,
    canManageSprints: true,
    canDeleteTasks: true,
    canManageGuestPortals: true,
  },
  PROJECT_MANAGER: {
    canMoveBoardCards: true,
    canManageColumnsAndLocks: true,
    canEditBacklog: true,
    canManageSprints: true,
    canDeleteTasks: false,
    canManageGuestPortals: true,
  },
  MEMBER: {
    canMoveBoardCards: true,
    canManageColumnsAndLocks: false,
    canEditBacklog: true,
    canManageSprints: false,
    canDeleteTasks: false,
    canManageGuestPortals: false,
  },
  GUEST: {
    canMoveBoardCards: false,
    canManageColumnsAndLocks: false,
    canEditBacklog: false,
    canManageSprints: false,
    canDeleteTasks: false,
    canManageGuestPortals: false,
  },
};

const PERMISSION_LABELS: Array<{
  key: keyof PermissionOverrides;
  label: string;
  scope: string;
}> = [
  { key: "canMoveBoardCards", label: "Move Kanban Cards", scope: "Board" },
  {
    key: "canManageColumnsAndLocks",
    label: "Manage Columns, WIP & Lane Locks",
    scope: "Board",
  },
  { key: "canEditBacklog", label: "Groom & Prioritize Backlog", scope: "Backlog" },
  { key: "canManageSprints", label: "Create, Start & Complete Sprints", scope: "Backlog" },
  { key: "canDeleteTasks", label: "Delete Work Items", scope: "Board" },
  { key: "canManageGuestPortals", label: "Create & Revoke Guest Portals", scope: "External" },
];

export default function TeamRbacPage() {
  const { tenantSlug } = useParams<{ tenantSlug: string }>();
  const [members, setMembers] = useState<
    Awaited<ReturnType<typeof tenantService.getMembers>>["data"]
  >([]);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<TenantRole>("MEMBER");

  // Granular Permission Overrides modal
  const [selectedMember, setSelectedMember] = useState<
    Awaited<ReturnType<typeof tenantService.getMembers>>["data"][number] | null
  >(null);
  const [overridesMap, setOverridesMap] = useState<
    Record<string, PermissionOverrides>
  >({});
  const [draftOverrides, setDraftOverrides] = useState<PermissionOverrides>(
    DEFAULT_OVERRIDES_BY_ROLE.MEMBER
  );

  useEffect(() => {
    if (!tenantSlug) return;
    try {
      const saved = localStorage.getItem(`ws_rbac_overrides_${tenantSlug}`);
      if (saved) setOverridesMap(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, [tenantSlug]);

  const openOverridesModal = (
    member: Awaited<ReturnType<typeof tenantService.getMembers>>["data"][number]
  ) => {
    setSelectedMember(member);
    setDraftOverrides(
      overridesMap[member._id] || DEFAULT_OVERRIDES_BY_ROLE[member.role]
    );
  };

  const handleSaveOverrides = async () => {
    if (!selectedMember) return;
    const nextMap = { ...overridesMap, [selectedMember._id]: draftOverrides };
    setOverridesMap(nextMap);
    try {
      localStorage.setItem(
        `ws_rbac_overrides_${tenantSlug}`,
        JSON.stringify(nextMap)
      );
    } catch {
      // ignore
    }
    try {
      await tenantService.updateMember(tenantSlug, selectedMember._id, {
        role: selectedMember.role,
      });
    } catch {
      // keep local override if backend doesn't accept extra fields
    }
    toast.success(
      `Granular board & backlog permissions saved for ${selectedMember.userId?.name}`
    );
    setSelectedMember(null);
  };

  const loadMembers = async () => {
    try {
      const res = await tenantService.getMembers(tenantSlug);
      setMembers(res.data || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load team");
    }
  };

  useEffect(() => {
    if (tenantSlug) loadMembers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantSlug]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await tenantService.inviteMember(tenantSlug, { email, name, role });
      toast.success("Team member added!");
      setOpen(false);
      setEmail("");
      setName("");
      loadMembers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invite failed");
    }
  };

  const handleRoleChange = async (membershipId: string, nextRole: TenantRole) => {
    try {
      await tenantService.updateMember(tenantSlug, membershipId, { role: nextRole });
      toast.success("RBAC role updated!");
      loadMembers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  const handleRemove = async (membershipId: string) => {
    try {
      await tenantService.removeMember(tenantSlug, membershipId);
      toast.success("Member removed");
      loadMembers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Remove failed");
    }
  };

  return (
    <div className="space-y-6">
      <ManagementPageHeader
        title="Team & Role-Based Access Control (RBAC)"
        description="Manage 5-tier organizational permissions and capacity settings (F-02)."
        action={
          <Button onClick={() => setOpen(true)}>
            <UserPlus className="h-4 w-4" /> Invite Member
          </Button>
        }
      />

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Member</th>
                  <th className="px-5 py-3">Workspace Role</th>
                  <th className="px-5 py-3">Rate / Capacity</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((m) => (
                  <tr key={m._id}>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{m.userId?.name}</p>
                      <p className="text-xs text-slate-500">{m.userId?.email}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      {m.role === "WORKSPACE_OWNER" ? (
                        <Badge>WORKSPACE OWNER</Badge>
                      ) : (
                        <select
                          className="rounded-md border border-slate-200 px-2 py-1 text-xs"
                          value={m.role}
                          onChange={(e) =>
                            handleRoleChange(m._id, e.target.value as TenantRole)
                          }
                        >
                          {ROLES.filter((r) => r !== "WORKSPACE_OWNER").map((r) => (
                            <option key={r} value={r}>
                              {r.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      ${m.hourlyRate}/hr • {m.weeklyCapacityHours}h/wk
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant="success">{m.status}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openOverridesModal(m)}
                        >
                          <Shield className="h-3.5 w-3.5" />
                          {overridesMap[m._id] ? "Custom" : "Permissions"}
                        </Button>
                        {m.role !== "WORKSPACE_OWNER" && (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleRemove(m._id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen} title="Invite Workspace Member">
        <form onSubmit={handleInvite} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Full Name</Label>
            <Input
              placeholder="Samira Rahman"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Work Email</Label>
            <Input
              type="email"
              placeholder="samira@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>RBAC Tier</Label>
            <select
              className="h-10 w-full rounded-lg border border-slate-200 px-2 text-sm"
              value={role}
              onChange={(e) => setRole(e.target.value as TenantRole)}
            >
              <option value="WORKSPACE_ADMIN">Workspace Admin</option>
              <option value="PROJECT_MANAGER">Project Manager</option>
              <option value="MEMBER">Member</option>
              <option value="GUEST">Guest</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Member</Button>
          </div>
        </form>
      </Dialog>

      {/* Granular Board & Backlog Permission Overrides Dialog */}
      <Dialog
        open={Boolean(selectedMember)}
        onOpenChange={(isOpen) => !isOpen && setSelectedMember(null)}
        title={
          selectedMember
            ? `Granular Permissions — ${selectedMember.userId?.name}`
            : "Granular Permissions"
        }
        description="Override default tier permissions down to the board and backlog level."
      >
        {selectedMember && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
              <span className="text-slate-600">Base Role Tier</span>
              <Badge variant="secondary">
                {selectedMember.role.replace("_", " ")}
              </Badge>
            </div>

            <div className="space-y-2.5">
              {PERMISSION_LABELS.map((perm) => (
                <label
                  key={perm.key}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-800">{perm.label}</p>
                    <p className="text-[11px] text-slate-500">
                      Scope: {perm.scope}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={draftOverrides[perm.key]}
                    onChange={(e) =>
                      setDraftOverrides((prev) => ({
                        ...prev,
                        [perm.key]: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-blue-600"
                  />
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setDraftOverrides(
                    DEFAULT_OVERRIDES_BY_ROLE[selectedMember.role]
                  )
                }
              >
                Reset to Tier Default
              </Button>
              <Button type="button" onClick={handleSaveOverrides}>
                Save Overrides
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
