import { serverFetch } from "@/lib/server-fetch";
import { ITimeLog } from "@/types";

export interface TimeLogResponse {
  logs: ITimeLog[];
  summary: {
    totalMinutes: number;
    billableMinutes: number;
    nonBillableMinutes: number;
    totalBillableAmount: number;
  };
}

export const timeLogService = {
  getTimeLogs: (tenantSlug: string, projectId?: string) =>
    serverFetch.get<TimeLogResponse>(
      `/time-logs/${tenantSlug}${projectId ? `?projectId=${projectId}` : ""}`,
      tenantSlug
    ),

  startTimer: (
    tenantSlug: string,
    payload: {
      projectId: string;
      taskId: string;
      description?: string;
      isBillable: boolean;
    }
  ) => serverFetch.post<ITimeLog>(`/time-logs/${tenantSlug}/start`, payload, tenantSlug),

  stopTimer: (tenantSlug: string, timeLogId: string) =>
    serverFetch.post<ITimeLog>(
      `/time-logs/${tenantSlug}/${timeLogId}/stop`,
      {},
      tenantSlug
    ),

  logManual: (
    tenantSlug: string,
    payload: {
      projectId: string;
      taskId: string;
      description?: string;
      durationMinutes: number;
      isBillable: boolean;
    }
  ) => serverFetch.post<ITimeLog>(`/time-logs/${tenantSlug}/manual`, payload, tenantSlug),
};
