import type { ApiErrorResponse, ApiSuccessResponse } from "@/types/api";

const NON_REFRESH_AUTH_PATHS = new Set([
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/refresh",
  "/api/auth/logout",
]);

const GUEST_PATHS = new Set(["/login", "/register"]);

let refreshPromise: Promise<boolean> | null = null;

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields?: Record<string, string[]>;
  readonly retryAfter?: number;

  constructor(
    status: number,
    code: string,
    message: string,
    options?: {
      fields?: Record<string, string[]>;
      retryAfter?: number;
    },
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.fields = options?.fields;
    this.retryAfter = options?.retryAfter;
  }
}

interface RequestOptions extends Omit<RequestInit, "body" | "method"> {
  body?: unknown;
  _retried?: boolean;
}

function getPathname(url: string): string {
  const withoutQuery = url.split(/[?#]/, 1)[0] ?? url;
  if (withoutQuery.startsWith("http://") || withoutQuery.startsWith("https://")) {
    try {
      return new URL(withoutQuery).pathname;
    } catch {
      return withoutQuery;
    }
  }
  return withoutQuery;
}

function parseRetryAfter(value: string | null): number | undefined {
  if (!value) {
    return undefined;
  }
  const parsed = Number.parseInt(value, 10);
  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed;
  }
  return undefined;
}

function isErrorPayload(value: unknown): value is ApiErrorResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "success" in value &&
    (value as { success: unknown }).success === false &&
    "error" in value &&
    typeof (value as { error: unknown }).error === "object" &&
    (value as { error: unknown }).error !== null
  );
}

async function parseJsonSafely(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function buildError(response: Response, payload: unknown): ApiClientError {
  const retryAfter = parseRetryAfter(response.headers.get("Retry-After"));

  if (isErrorPayload(payload)) {
    return new ApiClientError(
      response.status,
      payload.error.code,
      payload.error.message,
      {
        fields: payload.error.fields,
        retryAfter,
      },
    );
  }

  return new ApiClientError(
    response.status,
    response.status === 401 ? "UNAUTHORIZED" : "HTTP_ERROR",
    "Terjadi kesalahan saat menghubungi server",
    { retryAfter },
  );
}

async function performSingleFlightRefresh(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch("/api/auth/refresh", {
          method: "POST",
          credentials: "include",
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

function handleSessionExpired(): void {
  void fetch("/api/auth/logout", {
    method: "POST",
    credentials: "include",
  }).catch(() => undefined);

  if (typeof window !== "undefined") {
    const currentPath = window.location.pathname;
    if (!GUEST_PATHS.has(currentPath)) {
      // Hard navigation resets in-memory client state outside React components.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login?reason=session_expired");
    }
  }
}

async function request<T>(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  url: string,
  options: RequestOptions = {},
): Promise<ApiSuccessResponse<T>> {
  const { body, headers: customHeaders, _retried = false, ...rest } = options;

  const headers = new Headers(customHeaders);
  const hasBody = body !== undefined;
  if (hasBody && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...rest,
    method,
    credentials: "include",
    headers,
    body: hasBody ? JSON.stringify(body) : undefined,
  });

  const pathname = getPathname(url);
  if (
    response.status === 401 &&
    !NON_REFRESH_AUTH_PATHS.has(pathname) &&
    !_retried
  ) {
    const refreshed = await performSingleFlightRefresh();
    if (refreshed) {
      return request<T>(method, url, { ...options, _retried: true });
    }
    handleSessionExpired();
  }

  const payload = await parseJsonSafely(response);

  if (!response.ok) {
    throw buildError(response, payload);
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("success" in payload) ||
    (payload as { success: unknown }).success !== true
  ) {
    throw new ApiClientError(
      response.status,
      "INVALID_RESPONSE",
      "Format respons server tidak valid",
    );
  }

  return payload as ApiSuccessResponse<T>;
}

export const apiClient = {
  get<T>(url: string, options?: RequestOptions): Promise<ApiSuccessResponse<T>> {
    return request<T>("GET", url, options);
  },
  post<T>(
    url: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<ApiSuccessResponse<T>> {
    return request<T>("POST", url, { ...options, body });
  },
  patch<T>(
    url: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<ApiSuccessResponse<T>> {
    return request<T>("PATCH", url, { ...options, body });
  },
  delete<T>(
    url: string,
    options?: RequestOptions,
  ): Promise<ApiSuccessResponse<T>> {
    return request<T>("DELETE", url, options);
  },
};
