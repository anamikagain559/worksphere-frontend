"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { ManagementPageHeader } from "@/components/shared/ManagementPageHeader";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime } from "@/lib/formatDate";
import { auditLogService } from "@/services/analytics/analytics.service";
import { IAuditLog } from "@/types";

export default function AuditLogsPage() {
  const { tenantSlug } = useParams<{ tenantSlug: string }>();
  const [logs, setLogs] = useState<IAuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenantSlug) return;
    auditLogService
      .getLogs(tenantSlug)
      .then((res) => setLogs(res.data || []))
      .catch((err) => toast.error(err instanceof Error ? err.message : "Failed to load audit logs"))
      .finally(() => setLoading(false));
  }, [tenantSlug]);

  return (
    <div className="space-y-6">
      <ManagementPageHeader
        title="Immutable Tenant Audit Logging"
        description="Append-only security and compliance trail for administrative actions (F-10)."
      />

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Loading audit trail...
            </div>
          ) : logs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No audit events recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {logs.map((log) => (
                <div
                  key={log._id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
                >
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <div>
                      <p className="font-medium text-slate-900">{log.summary}</p>
                      <p className="text-xs text-slate-500">
                        {log.actorName} ({log.actorEmail}) • {log.resourceType}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{log.action}</Badge>
                    <span className="text-xs text-slate-400">
                      {formatDateTime(log.createdAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
