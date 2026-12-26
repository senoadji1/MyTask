export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly fields?: Record<string, string[]>;
  readonly headers?: Record<string, string>;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    options?: {
      fields?: Record<string, string[]>;
      headers?: Record<string, string>;
    },
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.fields = options?.fields;
    this.headers = options?.headers;
  }

  static badRequest(
    message: string,
    fields?: Record<string, string[]>,
  ): AppError {
    return new AppError(400, "VALIDATION_ERROR", message, { fields });
  }

  static unauthorized(message = "Autentikasi diperlukan"): AppError {
    return new AppError(401, "UNAUTHORIZED", message);
  }

  static forbidden(message = "Akses ditolak"): AppError {
    return new AppError(403, "FORBIDDEN", message);
  }

  static notFound(message = "Data tidak ditemukan"): AppError {
    return new AppError(404, "NOT_FOUND", message);
  }

  static conflict(
    message: string,
    fields?: Record<string, string[]>,
  ): AppError {
    return new AppError(409, "CONFLICT", message, { fields });
  }

  static tooManyRequests(message: string, retryAfterSec: number): AppError {
    return new AppError(429, "TOO_MANY_REQUESTS", message, {
      headers: { "Retry-After": String(retryAfterSec) },
    });
  }
}
