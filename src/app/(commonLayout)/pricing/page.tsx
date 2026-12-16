import Link from "next/link";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

const PLANS = [
  {
    name: "Free",
    price: "$0",
    tagline: "For small teams validating agile workflows",
    features: [
      "Up to 5 workspace members",
      "Up to 3 active projects",
      "500 MB workspace storage",
      "Real-time Kanban boards & Sprints",
      "14-day audit log retention",
    ],
  },
  {
    name: "Growth",
    price: "$29",
    popular: true,
    tagline: "For growing agencies & IT consultancies",
    features: [
      "Up to 25 workspace members",
      "Up to 20 active projects",
      "10 GB workspace storage",
      "Client Guest Portals & Outbound Webhooks",
      "90-day immutable audit logs",
    ],
  },
  {
    name: "Enterprise",
    price: "$99",
    tagline: "For scaled organizations requiring strict isolation",
    features: [
      "Up to 500 workspace members",
      "Up to 250 active projects",
      "100 GB workspace storage",
      "Priority SLA, Custom Branding & RBAC Overrides",
      "365-day immutable compliance audit trails",
    ],
  },
];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mb-14 text-center">
        <Badge variant="secondary" className="mb-3">
          F-08 Subscription Tier & Quota Control
        </Badge>
        <h1 className="text-4xl font-bold tracking-tight text-slate-900">
          Transparent Multi-Tenant SaaS Pricing
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-slate-600">
          Start free with your isolated workspace and scale seats, projects, and
          compliance retention anytime.
        </p>
      </div>

      <div className="grid gap-8 md:grid-cols-3">
        {PLANS.map((plan) => (
          <Card
            key={plan.name}
            className={
              plan.popular
                ? "relative border-2 border-blue-600 shadow-lg"
                : ""
            }
          >
            {plan.popular && (
              <Badge className="absolute -top-3 left-1/2 -translate-x-1/2">
                Most Popular
              </Badge>
            )}
            <CardHeader>
              <CardTitle className="text-xl">{plan.name}</CardTitle>
              <p className="text-sm text-slate-500">{plan.tagline}</p>
              <div className="mt-4">
                <span className="text-4xl font-extrabold text-slate-900">
                  {plan.price}
                </span>
                <span className="text-sm text-slate-500"> / workspace / mo</span>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm text-slate-700">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter>
              <Link href="/register" className="w-full">
                <Button
                  className="w-full"
                  variant={plan.popular ? "default" : "outline"}
                >
                  Get Started with {plan.name}
                </Button>
              </Link>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
