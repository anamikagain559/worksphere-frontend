import { serverFetch } from "@/lib/server-fetch";
import { IProject } from "@/types";

export const projectService = {
  getProjects: (tenantSlug: string) =>
    serverFetch.get<IProject[]>(`/projects/${tenantSlug}`, tenantSlug),

  getProjectById: (tenantSlug: string, projectId: string) =>
    serverFetch.get<IProject>(`/projects/${tenantSlug}/${projectId}`, tenantSlug),

  createProject: (
    tenantSlug: string,
    payload: {
      name: string;
      key: string;
      description?: string;
      isClientVisible?: boolean;
    }
  ) => serverFetch.post<IProject>(`/projects/${tenantSlug}`, payload, tenantSlug),

  updateProject: (
    tenantSlug: string,
    projectId: string,
    payload: Partial<IProject>
  ) =>
    serverFetch.patch<IProject>(
      `/projects/${tenantSlug}/${projectId}`,
      payload,
      tenantSlug
    ),

  deleteProject: (tenantSlug: string, projectId: string) =>
    serverFetch.delete(`/projects/${tenantSlug}/${projectId}`, tenantSlug),
};
