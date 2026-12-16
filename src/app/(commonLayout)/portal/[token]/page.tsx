"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Globe, MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/formatDate";
import { guestPortalService } from "@/services/analytics/analytics.service";

export default function PublicGuestPortalPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<Awaited<ReturnType<typeof guestPortalService.getPublicPortal>>["data"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [commentMap, setCommentMap] = useState<Record<string, string>>({});

  const loadPortal = async () => {
    try {
      const res = await guestPortalService.getPublicPortal(token);
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load client portal");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) loadPortal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleComment = async (taskId: string) => {
    const body = commentMap[taskId]?.trim();
    if (!body || !data) return;
    try {
      await guestPortalService.postClientComment(token, taskId, {
        authorName: data.portal.clientName,
        body,
      });
      toast.success("Feedback posted!");
      setCommentMap((prev) => ({ ...prev, [taskId]: "" }));
      loadPortal();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to post comment");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-slate-500">
        Loading restricted client portal...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <Card className="p-8">
          <h2 className="text-xl font-bold text-slate-900">Portal Unavailable</h2>
          <p className="mt-2 text-sm text-slate-600">{error || "Invalid link"}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
            <Globe className="h-4 w-4" />
            {data.tenant?.name} • Client Stakeholder Portal
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {data.portal.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Project: <strong>{data.project?.name}</strong> ({data.project?.key}) •
            Prepared for {data.portal.clientName}
          </p>
        </div>
        <Badge variant="outline">
          {data.portal.accessMode === "COMMENT_ONLY"
            ? "Comment-Only Access"
            : "Read-Only Access"}
        </Badge>
      </div>

      <div className="space-y-4">
        {data.deliverables.length === 0 ? (
          <Card className="p-8 text-center text-sm text-slate-500">
            No client-visible deliverables have been published to this portal yet.
          </Card>
        ) : (
          data.deliverables.map((item) => (
            <Card key={item._id}>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{item.issueKey}</Badge>
                    <Badge variant="outline">{item.status}</Badge>
                    <Badge variant="warning">{item.priority}</Badge>
                  </div>
                  <CardTitle className="mt-2 text-lg">{item.title}</CardTitle>
                </div>
                {item.dueDate && (
                  <span className="text-xs text-slate-500">
                    Target: {formatDate(item.dueDate)}
                  </span>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                {item.description && (
                  <p className="text-sm text-slate-600">{item.description}</p>
                )}

                <div className="rounded-lg bg-slate-50 p-3">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <MessageSquare className="h-3.5 w-3.5" />
                    Stakeholder Discussion ({item.comments?.length || 0})
                  </div>
                  <div className="space-y-2">
                    {item.comments?.map((c) => (
                      <div key={c._id} className="rounded border border-slate-200 bg-white p-2.5 text-sm">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span className="font-semibold text-slate-800">{c.authorName}</span>
                          <span>{formatDate(c.createdAt)}</span>
                        </div>
                        <p className="mt-1 text-slate-700">{c.body}</p>
                      </div>
                    ))}
                  </div>

                  {data.portal.accessMode === "COMMENT_ONLY" && (
                    <div className="mt-3 flex gap-2">
                      <Input
                        placeholder="Add stakeholder feedback..."
                        value={commentMap[item._id] || ""}
                        onChange={(e) =>
                          setCommentMap((prev) => ({
                            ...prev,
                            [item._id]: e.target.value,
                          }))
                        }
                      />
                      <Button size="sm" onClick={() => handleComment(item._id)}>
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
