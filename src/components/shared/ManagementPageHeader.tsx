import React from "react";

interface ManagementPageHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function ManagementPageHeader({
  title,
  description,
  action,
}: ManagementPageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        )}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}
