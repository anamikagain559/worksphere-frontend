const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

export interface ApiResponse<T> {
  success: boolean;
  statusCode?: number;
  message: string;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total: number;
    totalPage?: number;
  };
}

export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit & { tenantSlug?: string } = {}
): Promise<ApiResponse<T>> {
  const { tenantSlug, headers, ...rest } = options;

  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("worksphere_access_token")
      : null;

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...rest,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(tenantSlug ? { "X-Tenant-Slug": tenantSlug } : {}),
      ...headers,
    },
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || `Request failed (${res.status})`);
  }
  return json as ApiResponse<T>;
}

export const serverFetch = {
  get: <T>(endpoint: string, tenantSlug?: string) =>
    apiFetch<T>(endpoint, { method: "GET", tenantSlug }),
  post: <T>(endpoint: string, body?: unknown, tenantSlug?: string) =>
    apiFetch<T>(endpoint, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
      tenantSlug,
    }),
  patch: <T>(endpoint: string, body?: unknown, tenantSlug?: string) =>
    apiFetch<T>(endpoint, {
      method: "PATCH",
      body: body ? JSON.stringify(body) : undefined,
      tenantSlug,
    }),
  delete: <T>(endpoint: string, tenantSlug?: string) =>
    apiFetch<T>(endpoint, { method: "DELETE", tenantSlug }),
};
