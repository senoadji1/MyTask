import { NextRequest } from "next/server";
import type { NextResponse } from "next/server";

const BASE_URL = "http://localhost:3000";
let ipCounter = 10;

export function nextTestIp(): string {
  ipCounter += 1;
  return `10.0.0.${ipCounter}`;
}

export interface RequestOptions {
  method?: string;
  body?: unknown;
  cookie?: string;
  ip?: string;
}

export function makeRequest(
  path: string,
  options: RequestOptions = {},
): NextRequest {
  const headers = new Headers();
  headers.set("x-forwarded-for", options.ip ?? nextTestIp());

  if (options.cookie) {
    headers.set("cookie", options.cookie);
  }

  const init: ConstructorParameters<typeof NextRequest>[1] = {
    method: options.method ?? "GET",
    headers,
  };

  if (options.body !== undefined) {
    headers.set("content-type", "application/json");
    init.body = JSON.stringify(options.body);
  }

  return new NextRequest(`${BASE_URL}${path}`, init);
}

export function paramContext(id: string): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id }) };
}

export function getSetCookies(response: NextResponse): string[] {
  return typeof response.headers.getSetCookie === "function"
    ? response.headers.getSetCookie()
    : (response.headers.get("set-cookie")?.split(/,(?=\s*[^;=]+=)/) ?? []);
}

export function extractCookieHeader(response: NextResponse): string {
  return getSetCookies(response)
    .map((cookie) => cookie.split(";")[0]?.trim())
    .filter((pair): pair is string => Boolean(pair))
    .join("; ");
}

export function uniqueEmail(prefix: string): string {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}.${suffix}@vitest.local`;
}
