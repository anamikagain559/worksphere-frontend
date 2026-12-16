import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Clock,
  CreditCard,
  GitBranch,
  Globe,
  Kanban,
  Layers,
  Lock,
  Radio,
  ShieldCheck,
  Webhook,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const CORE_FEATURES = [
  {
    code: "F-01",
    title: "Multi-Tenant Workspace Isolation",
    desc: "Logically isolated organizational boundaries with custom branding, regional time zones, and zero cross-tenant data leakage.",
    icon: Layers,
  },
  {
    code: "F-02",
    title: "5-Tier Role-Based Access Control",
    desc: "Workspace Owner, Admin, Project Manager, Member, and Guest tiers with granular project and board-level overrides.",
    icon: Lock,
  },
  {
    code: "F-03",
    title: "Interactive Kanban & WIP Limits",
    desc: "Drag-and-drop pipelines across Backlog, Development, QA, Staging, and Done with automated WIP limit enforcement.",
    icon: Kanban,
  },
  {
    code: "F-04",
    title: "Sprint Planning & Agile Backlog",
    desc: "Fibonacci story points, sprint lifecycle management, real-time velocity tracking, and sprint burndown charts.",
    icon: Activity,
  },
  {
    code: "F-05",
    title: "Real-Time Collaboration & Presence",
    desc: "Socket.IO powered live presence avatars, instant cross-client board sync, and markdown discussions with @mentions.",
    icon: Radio,
  },
  {
    code: "F-06",
    title: "Hierarchical Task Architectures",
    desc: "Decompose complex initiatives into Epics → User Stories → Tasks → Subtasks with blocking dependencies.",
    icon: GitBranch,
  },
  {
    code: "F-07",
    title: "Automated Time & Billable Tracking",
    desc: "Embedded per-task session timers and manual logging separating billable vs. non-billable hours for client audits.",
    icon: Clock,
  },
  {
    code: "F-08",
    title: "Subscription Tier & Quota Control",
    desc: "Automated enforcement of Free, Growth, and Enterprise seat limits, active project thresholds, and storage quotas.",
    icon: CreditCard,
  },
  {
    code: "F-09",
    title: "Executive Analytics & Workload Balance",
    desc: "Track delivery velocity, team capacity utilization, burnout risk alerts, and overdue task trends in real time.",
    icon: BarChart3,
  },
  {
    code: "F-10",
    title: "Immutable Tenant Audit Logging",
    desc: "Append-only compliance ledger recording every permission adjustment, workspace change, and critical deletion.",
    icon: ShieldCheck,
  },
  {
    code: "F-11",
    title: "Restricted Client Guest Portals",
    desc: "Tokenized external portals giving clients read-only or comment-only visibility into approved roadmap deliverables.",
    icon: Globe,
  },
  {
    code: "F-12",
    title: "Notifications & Outbound Webhooks",
    desc: "Real-time in-app notifications paired with HMAC-signed outbound webhooks for seamless external integrations.",
    icon: Webhook,
  },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-blue-950 py-24 text-white">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <Badge className="mb-6 bg-blue-500/20 text-blue-200 border-blue-400/30">
            B2B Multi-Tenant SaaS • Next.js App Router + Socket.IO
          </Badge>
          <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight sm:text-6xl">
            Isolated Organizational Spheres.{" "}
            <span className="text-blue-400">Frictionless Real-Time Execution.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300">
            WorkSphere delivers enterprise multi-tenant project management, Agile
            sprints, live Kanban synchronization, billable tracking, and secure
            client portals in one unified SaaS platform.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link href="/register">
              <Button size="lg" className="gap-2 bg-blue-600 hover:bg-blue-500">
                Launch Your Workspace <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/pricing">
              <Button
                size="lg"
                variant="outline"
                className="border-slate-700 bg-transparent text-white hover:bg-slate-800"
              >
                Explore SaaS Plans
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 12 Core Features Matrix */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-14 text-center">
          <Badge variant="secondary" className="mb-3">
            12 Core Functional Modules
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Engineered for Consultancies, Agencies & Distributed Teams
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-slate-600">
            Every workspace operates inside an isolated tenant perimeter backed
            by Express, Mongoose, Next.js Edge Middleware, and Socket.IO rooms.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {CORE_FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <Card key={f.code} className="transition-shadow hover:shadow-md">
                <CardHeader>
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                      <Icon className="h-5 w-5" />
                    </div>
                    <Badge variant="outline">{f.code}</Badge>
                  </div>
                  <CardTitle className="text-base">{f.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-slate-600">{f.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Architecture Highlight */}
      <section id="architecture" className="border-t border-slate-200 bg-slate-100/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2">
            <Card className="p-6">
              <Badge className="mb-3">Next.js App Router & Edge Middleware</Badge>
              <h3 className="text-xl font-bold text-slate-900">
                Multi-Tenant Routing & Hybrid Rendering
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Edge middleware intercepts incoming requests for{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5">/org/[tenantSlug]</code>,
                validates session cookies, and propagates tenant context downstream
                while serving SSG marketing pages and dynamic SSR workspaces.
              </p>
            </Card>
            <Card className="p-6">
              <Badge className="mb-3 bg-emerald-600">Socket.IO & WebSockets</Badge>
              <h3 className="text-xl font-bold text-slate-900">
                Tenant-Scoped Real-Time Rooms
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Connections are partitioned into isolated{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5">
                  tenant:&#123;id&#125;:project:&#123;id&#125;
                </code>{" "}
                rooms so drag-and-drop Kanban updates, live presence avatars, and
                @mention notifications synchronize instantaneously across clients.
              </p>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
