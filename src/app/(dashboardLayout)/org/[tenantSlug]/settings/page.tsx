"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Building2, Globe, Palette, Save, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { ManagementPageHeader } from "@/components/shared/ManagementPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { tenantService } from "@/services/tenant/tenant.service";
import { ITenant } from "@/types";

const TIMEZONES = [
  "UTC",
  "Asia/Dhaka",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Singapore",
];

const CURRENCIES = ["USD", "EUR", "GBP", "BDT", "CAD", "AUD"];

export default function WorkspaceSettingsPage() {
  const { tenantSlug } = useParams<{ tenantSlug: string }>();
  const [tenant, setTenant] = useState<ITenant | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#2563eb");
  const [accentColor, setAccentColor] = useState("#0f172a");
  const [timezone, setTimezone] = useState("UTC");
  const [locale, setLocale] = useState("en-US");
  const [dateFormat, setDateFormat] = useState("YYYY-MM-DD");
  const [currency, setCurrency] = useState("USD");
  const [allowGuestPortals, setAllowGuestPortals] = useState(true);

  useEffect(() => {
    if (!tenantSlug) return;
    tenantService
      .getOverview(tenantSlug)
      .then((res) => {
        const t = res.data.tenant;
        setTenant(t);
        setName(t.name || "");
        setDescription(t.description || "");
        setLogoUrl(t.branding?.logoUrl || "");
        setPrimaryColor(t.branding?.primaryColor || "#2563eb");
        setAccentColor(t.branding?.accentColor || "#0f172a");
        setTimezone(t.settings?.timezone || "UTC");
        setLocale(t.settings?.locale || "en-US");
        setDateFormat(t.settings?.dateFormat || "YYYY-MM-DD");
        setCurrency(t.settings?.currency || "USD");
        setAllowGuestPortals(t.settings?.allowGuestPortals ?? true);
      })
      .catch((err) =>
        toast.error(err instanceof Error ? err.message : "Failed to load settings")
      )
      .finally(() => setLoading(false));
  }, [tenantSlug]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await tenantService.updateWorkspace(tenantSlug, {
        name,
        description,
        branding: {
          logoUrl: logoUrl.trim() || undefined,
          primaryColor,
          accentColor,
        },
        settings: {
          timezone,
          locale,
          dateFormat,
          currency,
          allowGuestPortals,
        },
      });
      setTenant(res.data);
      toast.success("Workspace branding & configuration saved!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-slate-500">
        Loading workspace configuration...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <ManagementPageHeader
        title="Workspace Isolation & Brand Settings"
        description="Configure tenant subdomain routing, independent brand styling, and administrative defaults (F-01)."
        action={
          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Configuration"}
          </Button>
        }
      />

      {/* Tenant Identity & Subdomain */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="h-4 w-4 text-blue-600" />
            Organization Identity & Subdomain Routing
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Organization Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Tenant Subdomain & Isolated Path</Label>
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
              <Globe className="h-4 w-4 text-slate-400" />
              <span className="font-mono text-xs font-semibold text-blue-700">
                {tenant?.slug || tenantSlug}.worksphere.app
              </span>
              <Badge variant="outline" className="ml-auto text-[10px]">
                /org/{tenant?.slug || tenantSlug}
              </Badge>
            </div>
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label>Workspace Description</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your organization's delivery focus..."
            />
          </div>
        </CardContent>
      </Card>

      {/* Independent Brand Styling */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Palette className="h-4 w-4 text-indigo-600" />
            Independent Brand Styling
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Workspace Logo URL</Label>
            <Input
              type="url"
              placeholder="https://example.com/logo.png"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Primary Brand Color</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-10 w-12 cursor-pointer rounded border border-slate-200 p-1"
              />
              <Input
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Accent Color</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="h-10 w-12 cursor-pointer rounded border border-slate-200 p-1"
              />
              <Input
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <div
              className="flex items-center justify-between rounded-xl p-4 text-white"
              style={{
                background: `linear-gradient(135deg, ${primaryColor}, ${accentColor})`,
              }}
            >
              <div>
                <p className="text-xs uppercase tracking-wider opacity-80">
                  Live Tenant Brand Preview
                </p>
                <p className="text-lg font-bold">{name || tenantSlug}</p>
              </div>
              <Badge className="bg-white/20 text-white hover:bg-white/30">
                {tenant?.subscriptionTier || "FREE"} TIER
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Administrative Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Settings2 className="h-4 w-4 text-emerald-600" />
            Administrative Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label>Timezone</Label>
            <select
              className="h-10 w-full rounded-lg border border-slate-200 px-2.5 text-sm"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Billing Currency</Label>
            <select
              className="h-10 w-full rounded-lg border border-slate-200 px-2.5 text-sm"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Locale</Label>
            <Input
              value={locale}
              onChange={(e) => setLocale(e.target.value)}
              placeholder="en-US"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Date Format</Label>
            <select
              className="h-10 w-full rounded-lg border border-slate-200 px-2.5 text-sm"
              value={dateFormat}
              onChange={(e) => setDateFormat(e.target.value)}
            >
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
            </select>
          </div>
          <label className="flex items-center gap-2.5 text-sm text-slate-700 md:col-span-2">
            <input
              type="checkbox"
              checked={allowGuestPortals}
              onChange={(e) => setAllowGuestPortals(e.target.checked)}
            />
            Allow Restricted Client Guest Portals for external stakeholders
          </label>
        </CardContent>
      </Card>
    </form>
  );
}
