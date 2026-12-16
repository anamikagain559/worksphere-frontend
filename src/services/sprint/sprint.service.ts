import { serverFetch } from "@/lib/server-fetch";
import { ISprint } from "@/types";

export const sprintService = {
  getProjectSprints: (tenantSlug: string, projectId: string) =>
    serverFetch.get<ISprint[]>(
      `/sprints/${tenantSlug}/project/${projectId}`,
      tenantSlug
    ),

  createSprint: (
    tenantSlug: string,
    payload: {
      projectId: string;
      name: string;
      goal?: string;
      startDate?: string;
      endDate?: string;
    }
  ) => serverFetch.post<ISprint>(`/sprints/${tenantSlug}`, payload, tenantSlug),

  startSprint: (tenantSlug: string, sprintId: string) =>
    serverFetch.post<ISprint>(
      `/sprints/${tenantSlug}/${sprintId}/start`,
      {},
      tenantSlug
    ),

  completeSprint: (tenantSlug: string, sprintId: string) =>
    serverFetch.post<ISprint>(
      `/sprints/${tenantSlug}/${sprintId}/complete`,
      {},
      tenantSlug
    ),

  getBurndown: (tenantSlug: string, sprintId: string) =>
    serverFetch.get<{
      sprint: ISprint;
      totalPoints: number;
      completedPoints: number;
      burndown: Array<{
        day: string;
        idealRemaining: number;
        actualRemaining: number;
      }>;
    }>(`/sprints/${tenantSlug}/${sprintId}/burndown`, tenantSlug),
};
