import { serverFetch } from "@/lib/server-fetch";
import { ITenant, IUser, IWorkspaceMembership } from "@/types";

export interface AuthResponse {
  user: IUser;
  accessToken: string;
  refreshToken: string;
  defaultWorkspace?: ITenant;
  workspaces?: IWorkspaceMembership[];
}

export const authService = {
  register: (payload: {
    name: string;
    email: string;
    password: string;
    workspaceName?: string;
    jobTitle?: string;
  }) => serverFetch.post<AuthResponse>("/auth/register", payload),

  login: (payload: { email: string; password: string }) =>
    serverFetch.post<AuthResponse>("/auth/login", payload),

  logout: () => serverFetch.post<null>("/auth/logout"),

  getMe: () => serverFetch.get<IUser>("/users/me"),

  updateMe: (payload: Partial<IUser>) => serverFetch.patch<IUser>("/users/me", payload),

  changePassword: (payload: { oldPassword: string; newPassword: string }) =>
    serverFetch.post<{ changed: boolean }>("/auth/change-password", payload),
};
