"use client";

import { ArrowUpDown, RotateCcw, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useDebounce } from "@/hooks/use-debounce";
import {
  TASK_PRIORITY_OPTIONS,
  TASK_SORT_OPTIONS,
  TASK_STATUS_OPTIONS,
  type TaskSortOptionKey,
} from "@/lib/task-utils";
import type {
  SortOrder,
  TaskPriority,
  TaskSortBy,
  TaskStatus,
} from "@/types/domain";

export interface TaskFilterBarProps {
  search: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  sortBy: TaskSortBy;
  order: SortOrder;
  hasActiveFilters: boolean;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: TaskStatus | undefined) => void;
  onPriorityChange: (value: TaskPriority | undefined) => void;
  onSortChange: (sortBy: TaskSortBy, order: SortOrder) => void;
  onResetFilters: () => void;
}

const SELECT_CLASS_NAME =
  "h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";

export function TaskFilterBar({
  search,
  status,
  priority,
  sortBy,
  order,
  hasActiveFilters,
  onSearchChange,
  onStatusChange,
  onPriorityChange,
  onSortChange,
  onResetFilters,
}: TaskFilterBarProps) {
  const [searchInput, setSearchInput] = useState(search);
  const debouncedSearch = useDebounce(searchInput, 400);
  const lastPushedRef = useRef(search);

  useEffect(() => {
    if (search !== lastPushedRef.current) {
      lastPushedRef.current = search;
      setSearchInput(search);
    }
  }, [search]);

  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    if (trimmed !== lastPushedRef.current) {
      lastPushedRef.current = trimmed;
      onSearchChange(trimmed);
    }
  }, [debouncedSearch, onSearchChange]);

  function handleClearSearch() {
    setSearchInput("");
    lastPushedRef.current = "";
    onSearchChange("");
  }

  function handleSortSelect(key: string) {
    const match = TASK_SORT_OPTIONS.find((option) => option.key === key);
    if (match) {
      onSortChange(match.sortBy, match.order);
    }
  }

  const currentSortKey = `${sortBy}:${order}` as TaskSortOptionKey;
  const activeSortValue = TASK_SORT_OPTIONS.some(
    (option) => option.key === currentSortKey,
  )
    ? currentSortKey
    : "createdAt:desc";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Cari judul tugas..."
            aria-label="Cari judul tugas"
            className="block h-10 w-full rounded-lg border border-slate-300 bg-white pr-9 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {searchInput.length > 0 ? (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label="Hapus pencarian"
              className="absolute top-1/2 right-2 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:col-span-7">
          <select
            aria-label="Filter status"
            value={status ?? ""}
            onChange={(event) => {
              const value = event.target.value as TaskStatus | "";
              onStatusChange(value === "" ? undefined : value);
            }}
            className={SELECT_CLASS_NAME}
          >
            <option value="">Semua Status</option>
            {TASK_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter prioritas"
            value={priority ?? ""}
            onChange={(event) => {
              const value = event.target.value as TaskPriority | "";
              onPriorityChange(value === "" ? undefined : value);
            }}
            className={SELECT_CLASS_NAME}
          >
            <option value="">Semua Prioritas</option>
            {TASK_PRIORITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                Prioritas {option.label}
              </option>
            ))}
          </select>

          <div className="relative col-span-2 sm:col-span-1">
            <ArrowUpDown
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <select
              aria-label="Urutkan tugas"
              value={activeSortValue}
              onChange={(event) => handleSortSelect(event.target.value)}
              className={`${SELECT_CLASS_NAME} pl-8`}
            >
              {TASK_SORT_OPTIONS.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {hasActiveFilters ? (
        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
          <p className="text-xs text-slate-500">
            Filter atau urutan khusus sedang aktif.
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={onResetFilters}
            className="text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Filter
          </Button>
        </div>
      ) : null}
    </div>
  );
}
