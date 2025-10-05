import { parseJsonSafe } from "./http";
import { parseJsonSafe } from "@/lib/http";
import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  url: string,
  optionsOrMethod?: { method?: string; body?: string; headers?: Record<string, string> } | string,
  data?: unknown | undefined,
): Promise<any> {
  let method = 'GET';
  let body: string | undefined;
  let headers: Record<string, string> = {};

  // Handle both calling patterns
  if (typeof optionsOrMethod === 'string') {
    // Old pattern: apiRequest(url, method, data)
    method = optionsOrMethod;
    if (data) {
      body = JSON.stringify(data);
      headers = { "Content-Type": "application/json" };
    }
  } else if (optionsOrMethod && typeof optionsOrMethod === 'object') {
    // New pattern: apiRequest(url, { method, body, headers })
    method = optionsOrMethod.method || 'GET';
    body = optionsOrMethod.body;
    headers = optionsOrMethod.headers || {};
    
    // Add Content-Type if body is provided and no Content-Type is set
    if (body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
  }

  const res = await fetch(url, {
    method,
    headers,
    body,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  if (res.headers.get('content-type')?.includes('application/json')) {
    return await parseJsonSafe(res);
  }
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await parseJsonSafe(res);
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
