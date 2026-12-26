"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationMeta } from "@/types/api";

export interface TaskPaginationProps {
  meta: PaginationMeta;
  isFetching?: boolean;
  onPageChange: (page: number) => void;
}

function getVisiblePages(
  currentPage: number,
  totalPages: number,
): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) {
    pages.push("ellipsis");
  }
  for (let page = start; page <= end; page += 1) {
    pages.push(page);
  }
  if (end < totalPages - 1) {
    pages.push("ellipsis");
  }

  pages.push(totalPages);
  return pages;
}

export function TaskPagination({
  meta,
  isFetching = false,
  onPageChange,
}: TaskPaginationProps) {
  const { page, limit, total, totalPages } = meta;

  if (total === 0) {
    return null;
  }

  const startIndex = (page - 1) * limit + 1;
  const endIndex = Math.min(page * limit, total);
  const visiblePages = getVisiblePages(page, Math.max(1, totalPages));
  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
      <p className="text-center text-xs text-slate-600 sm:text-left">
        Menampilkan{" "}
        <span className="font-semibold text-slate-900 tabular-nums">
          {startIndex}–{endIndex}
        </span>{" "}
        dari{" "}
        <span className="font-semibold text-slate-900 tabular-nums">
          {total}
        </span>{" "}
        tugas
      </p>

      {totalPages > 1 ? (
        <nav
          aria-label="Navigasi halaman tugas"
          className="flex flex-wrap items-center justify-center gap-1.5"
        >
          <button
            type="button"
            disabled={!hasPrev || isFetching}
            onClick={() => onPageChange(page - 1)}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Sebelumnya</span>
          </button>

          {visiblePages.map((item, idx) =>
            item === "ellipsis" ? (
              <span
                key={`ellipsis-${idx}`}
                className="px-1 text-xs text-slate-400"
                aria-hidden="true"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                disabled={isFetching}
                aria-current={item === page ? "page" : undefined}
                onClick={() => {
                  if (item !== page) {
                    onPageChange(item);
                  }
                }}
                className={`inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg border px-2 text-xs font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed ${
                  item === page
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {item}
              </button>
            ),
          )}

          <button
            type="button"
            disabled={!hasNext || isFetching}
            onClick={() => onPageChange(page + 1)}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span className="hidden sm:inline">Berikutnya</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </nav>
      ) : null}
    </div>
  );
}
