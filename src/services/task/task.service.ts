import { serverFetch } from "@/lib/server-fetch";
import { ITask, ITaskComment, TaskPriority, TaskType } from "@/types";

export const taskService = {
  getProjectTasks: (tenantSlug: string, projectId: string, query = "") =>
    serverFetch.get<ITask[]>(
      `/tasks/${tenantSlug}/project/${projectId}${query ? `?${query}` : ""}`,
      tenantSlug
    ),

  createTask: (
    tenantSlug: string,
    payload: {
      projectId: string;
      sprintId?: string | null;
      parentId?: string | null;
      title: string;
      description?: string;
      type?: TaskType;
      status?: string;
      priority?: TaskPriority;
      storyPoints?: number;
      assigneeId?: string | null;
      dueDate?: string | null;
      isClientVisible?: boolean;
    }
  ) => serverFetch.post<ITask>(`/tasks/${tenantSlug}`, payload, tenantSlug),

  updateTask: (tenantSlug: string, taskId: string, payload: Partial<ITask>) =>
    serverFetch.patch<ITask>(`/tasks/${tenantSlug}/${taskId}`, payload, tenantSlug),

  moveTask: (
    tenantSlug: string,
    taskId: string,
    payload: { status: string; order: number; sprintId?: string | null }
  ) =>
    serverFetch.patch<ITask>(
      `/tasks/${tenantSlug}/${taskId}/move`,
      payload,
      tenantSlug
    ),

  addComment: (tenantSlug: string, taskId: string, body: string) =>
    serverFetch.post<ITaskComment>(
      `/tasks/${tenantSlug}/${taskId}/comments`,
      { body },
      tenantSlug
    ),

  deleteTask: (tenantSlug: string, taskId: string) =>
    serverFetch.delete(`/tasks/${tenantSlug}/${taskId}`, tenantSlug),
};
