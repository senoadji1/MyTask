import { NextResponse } from "next/server";
import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  PaginationMeta,
} from "@/types/api";

export function apiSuccess<T>(
  data: T,
  message: string,
  status = 200,
  meta?: PaginationMeta,
): NextResponse<ApiSuccessResponse<T>> {
  const body: ApiSuccessResponse<T> = {
    success: true,
    message,
    data,
    ...(meta !== undefined ? { meta } : {}),
  };

  return NextResponse.json(body, { status });
}

export function apiError(
  code: string,
  message: string,
  status: number,
  fields?: Record<string, string[]>,
  headers?: Record<string, string>,
): NextResponse<ApiErrorResponse> {
  const body: ApiErrorResponse = {
    success: false,
    error: {
      code,
      message,
      ...(fields && Object.keys(fields).length > 0 ? { fields } : {}),
    },
  };

  return NextResponse.json(body, {
    status,
    ...(headers ? { headers } : {}),
  });
}
