import Link from "next/link";
import { Layers } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white py-12">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-blue-600" />
          <span className="font-bold text-slate-900">WorkSphere</span>
          <span className="text-sm text-slate-500">
            — Multi-Tenant SaaS Project & Workspace Platform
          </span>
        </div>
        <div className="flex items-center gap-6 text-sm text-slate-500">
          <Link href="/pricing" className="hover:text-slate-900">
            Pricing
          </Link>
          <Link href="/login" className="hover:text-slate-900">
            Sign in
          </Link>
          <Link href="/register" className="hover:text-slate-900">
            Get Started
          </Link>
        </div>
      </div>
    </footer>
  );
}
