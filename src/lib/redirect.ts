const GUEST_PATHS = new Set(["/login", "/register"]);

export function getSafeCallbackUrl(raw?: string | null): string {
  if (!raw) {
    return "/";
  }

  const candidate = raw.trim();
  if (
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.startsWith("/\\")
  ) {
    return "/";
  }

  const pathOnly = candidate.split(/[?#]/, 1)[0] ?? "";
  if (GUEST_PATHS.has(pathOnly)) {
    return "/";
  }

  return candidate;
}
