import { Prisma } from "@prisma/client";
import type { NextResponse } from "next/server";
import { ZodError } from "zod";
import { apiError } from "@/lib/api-response";
import { AppError } from "@/server/errors/app-error";
import type { ApiErrorResponse } from "@/types/api";

function formatZodIssues(error: ZodError): Record<string, string[]> {
  const fields: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_root";
    if (!fields[key]) {
      fields[key] = [];
    }
    fields[key].push(issue.message);
  }

  return fields;
}

function handlePrismaUniqueError(
  error: Prisma.PrismaClientKnownRequestError,
): NextResponse<ApiErrorResponse> {
  const rawTarget = error.meta?.target;
  const targets = Array.isArray(rawTarget)
    ? rawTarget.map(String)
    : typeof rawTarget === "string"
      ? [rawTarget]
      : [];

  const lowerTargets = targets.map((t) => t.toLowerCase());

  if (lowerTargets.some((t) => t.includes("email"))) {
    return apiError("CONFLICT", "Email sudah terdaftar", 409, {
      email: ["Email sudah terdaftar"],
    });
  }

  const isCategoryUniqueConflict =
    (lowerTargets.some((t) => t === "user_id" || t === "userid") &&
      lowerTargets.some((t) => t === "name")) ||
    lowerTargets.some((t) => t.includes("categories_user_id_name"));

  if (isCategoryUniqueConflict) {
    return apiError("CONFLICT", "Kategori dengan nama tersebut sudah ada", 409, {
      name: ["Nama kategori sudah digunakan"],
    });
  }

  const message =
    targets.length > 0
      ? `Data dengan ${targets.join(", ")} tersebut sudah terdaftar`
      : "Data sudah terdaftar";

  return apiError("CONFLICT", message, 409);
}

export function handleApiError(error: unknown): NextResponse<ApiErrorResponse> {
  if (error instanceof AppError) {
    return apiError(
      error.code,
      error.message,
      error.statusCode,
      error.fields,
      error.headers,
    );
  }

  if (error instanceof ZodError) {
    return apiError(
      "VALIDATION_ERROR",
      "Data yang dikirim tidak valid",
      400,
      formatZodIssues(error),
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return handlePrismaUniqueError(error);
    }
    if (error.code === "P2025") {
      return apiError("NOT_FOUND", "Data tidak ditemukan", 404);
    }
    if (error.code === "P2023") {
      return apiError("VALIDATION_ERROR", "Format identifier tidak valid", 400);
    }
  }

  if (error instanceof SyntaxError) {
    return apiError("INVALID_JSON", "Format JSON tidak valid", 400);
  }

  // Log only safe error metadata to avoid leaking credentials, tokens, or env vars.
  console.error(
    "[API_ERROR]",
    error instanceof Error
      ? { name: error.name, message: error.message }
      : { message: "Unknown non-Error thrown" },
  );

  return apiError(
    "INTERNAL_SERVER_ERROR",
    "Terjadi kesalahan pada server",
    500,
  );
}
