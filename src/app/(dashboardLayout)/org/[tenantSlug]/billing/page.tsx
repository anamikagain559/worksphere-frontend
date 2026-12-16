"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { ManagementPageHeader } from "@/components/shared/ManagementPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  TenantOverviewResponse,
  tenantService,
} from "@/services/tenant/tenant.service";
import { SubscriptionTier } from "@/types";

export default function BillingQuotasPage() {
  const { tenantSlug } = useParams<{ tenantSlug: string }>();
  const [overview, setOverview] = useState<TenantOverviewResponse | null>(null);

  const loadOverview = async () => {
    try {
      const res = await tenantService.getOverview(tenantSlug);
      setOverview(res.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load quotas");
    }
  };

  useEffect(() => {
    if (tenantSlug) loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantSlug]);

  const handleUpgrade = async (tier: SubscriptionTier) => {
    try {
      await tenantService.updateSubscription(tenantSlug, tier);
      toast.success(`Workspace upgraded to ${tier} plan!`);
      loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Plan change failed");
    }
  };

  const usage = overview?.usage;
  const currentTier = overview?.tenant.subscriptionTier;

  return (
    <div className="space-y-6">
      <ManagementPageHeader
        title="Subscription Tier & Quota Control"
        description="Monitor tenant resource thresholds and switch SaaS subscription plans (F-08)."
      />

      {usage && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-slate-500">Member Seats</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                {usage.members} / {usage.maxMembers}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-slate-500">Active Projects</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                {usage.activeProjects} / {usage.maxActiveProjects}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-slate-500">Storage Quota</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                {usage.usedStorageMB} MB / {usage.maxStorageMB} MB
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        {(["FREE", "GROWTH", "ENTERPRISE"] as SubscriptionTier[]).map((tier) => {
          const plan = overview?.availablePlans?.[tier];
          const isCurrent = currentTier === tier;
          return (
            <Card
              key={tier}
              className={isCurrent ? "border-2 border-blue-600" : ""}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{tier}</CardTitle>
                  {isCurrent && <Badge>Current Plan</Badge>}
                </div>
                <p className="text-3xl font-extrabold text-slate-900">
                  ${plan?.monthlyPriceUSD ?? 0}
                  <span className="text-xs font-normal text-slate-500">/mo</span>
                </p>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-slate-600">
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  Up to {plan?.maxMembers} seats
                </p>
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  Up to {plan?.maxActiveProjects} active projects
                </p>
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  {plan?.auditLogRetentionDays}-day audit log retention
                </p>
                <Button
                  className="mt-4 w-full"
                  variant={isCurrent ? "secondary" : "default"}
                  disabled={isCurrent}
                  onClick={() => handleUpgrade(tier)}
                >
                  {isCurrent ? "Active Tier" : `Switch to ${tier}`}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
