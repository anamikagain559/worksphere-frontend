import type { Metadata } from "next";
import { Toaster } from "sonner";
import { SocketProvider } from "@/providers/SocketProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "WorkSphere | Multi-Tenant SaaS Project & Workspace Management",
  description:
    "Enterprise multi-tenant project management platform with isolated workspaces, real-time Kanban boards, Agile sprints, RBAC, time tracking, and client guest portals.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <SocketProvider>
          {children}
          <Toaster position="top-right" richColors />
        </SocketProvider>
      </body>
    </html>
  );
}
