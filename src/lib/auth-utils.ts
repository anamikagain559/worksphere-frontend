import { IUser } from "@/types";

const TOKEN_KEY = "worksphere_access_token";
const USER_KEY = "worksphere_user";

export const setClientSession = (token: string, user: IUser) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  document.cookie = `accessToken=${token}; path=/; max-age=86400; SameSite=Lax`;
};

export const clearClientSession = () => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  document.cookie = "accessToken=; path=/; max-age=0";
};

export const getClientUser = (): IUser | null => {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as IUser;
  } catch {
    return null;
  }
};

export const getClientToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
};
