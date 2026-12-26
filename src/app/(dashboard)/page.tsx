"use client";

import { FolderOpen, Inbox, Plus, Tag } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useMemo, useState } from "react";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { DeleteTaskDialog } from "@/components/tasks/delete-task-dialog";
import { TaskDetailModal } from "@/components/tasks/task-detail-modal";
import { TaskFilterBar } from "@/components/tasks/task-filter-bar";
import { TaskFormModal } from "@/components/tasks/task-form-modal";
import { TaskList } from "@/components/tasks/task-list";
import { TaskPagination } from "@/components/tasks/task-pagination";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTasks } from "@/hooks/use-tasks";
import { isUuid } from "@/lib/task-utils";
import type {
  SortOrder,
  TaskItem,
  TaskPriority,
  TaskQueryParams,
  TaskSortBy,
  TaskStatus,
} from "@/types/domain";

const VALID_STATUSES = new Set<TaskStatus>(["TODO", "IN_PROGRESS", "DONE"]);
const VALID_PRIORITIES = new Set<TaskPriority>(["LOW", "MEDIUM", "HIGH"]);
const VALID_SORT_BY = new Set<TaskSortBy>(["createdAt", "dueDate", "priority"]);
const VALID_ORDER = new Set<SortOrder>(["asc", "desc"]);
const DEFAULT_LIMIT = 10;

function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value) {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }
  return parsed;
}

function parseQueryParams(searchParams: URLSearchParams): TaskQueryParams {
  const rawCategoryId = searchParams.get("categoryId");
  const categoryId =
    rawCategoryId === "uncategorized" || isUuid(rawCategoryId)
      ? rawCategoryId
      : undefined;

  const rawStatus = searchParams.get("status");
  const status =
    rawStatus && VALID_STATUSES.has(rawStatus as TaskStatus)
      ? (rawStatus as TaskStatus)
      : undefined;

  const rawPriority = searchParams.get("priority");
  const priority =
    rawPriority && VALID_PRIORITIES.has(rawPriority as TaskPriority)
      ? (rawPriority as TaskPriority)
      : undefined;

  const rawSearch = searchParams.get("search")?.trim();
  const search = rawSearch ? rawSearch : undefined;

  const rawSortBy = searchParams.get("sortBy");
  const sortBy: TaskSortBy =
    rawSortBy && VALID_SORT_BY.has(rawSortBy as TaskSortBy)
      ? (rawSortBy as TaskSortBy)
      : "createdAt";

  const rawOrder = searchParams.get("order");
  const order: SortOrder =
    rawOrder && VALID_ORDER.has(rawOrder as SortOrder)
      ? (rawOrder as SortOrder)
      : "desc";

  const page = parsePositiveInt(searchParams.get("page"), 1);
  const rawLimit = parsePositiveInt(searchParams.get("limit"), DEFAULT_LIMIT);
  const limit = Math.min(50, rawLimit);

  return {
    categoryId,
    status,
    priority,
    search,
    sortBy,
    order,
    page,
    limit,
  };
}

function DashboardOverview() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCategoryId = searchParams.get("categoryId");
  const searchParamsString = searchParams.toString();

  const queryParams = useMemo(
    () => parseQueryParams(new URLSearchParams(searchParamsString)),
    [searchParamsString],
  );

  const {
    categories,
    uncategorizedCount,
    totalTaskCount,
    isLoadingCategories,
    categoryVersion,
    refetchCategories,
  } = useDashboard();

  const isAll = !rawCategoryId;
  const isUncategorized = rawCategoryId === "uncategorized";
  const selectedCategory =
    !isAll && !isUncategorized
      ? (categories.find((item) => item.id === rawCategoryId) ?? null)
      : null;
  const isUnknownCategory =
    !isAll && !isUncategorized && !isLoadingCategories && !selectedCategory;

  const {
    tasks,
    meta,
    isInitialLoading,
    isFetching,
    error,
    refetchTasks,
  } = useTasks(queryParams, categoryVersion, !isUnknownCategory);

  const [formState, setFormState] = useState<{
    open: boolean;
    mode: "create" | "edit";
    task: TaskItem | null;
  }>({ open: false, mode: "create", task: null });
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);

  const updateUrlParams = useCallback(
    (updates: Record<string, string | undefined>) => {
      const next = new URLSearchParams(searchParamsString);
      for (const [key, value] of Object.entries(updates)) {
        if (value === undefined || value === "") {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }
      const qs = next.toString();
      router.replace(qs ? `/?${qs}` : "/", { scroll: false });
    },
    [router, searchParamsString],
  );

  const handleSearchChange = useCallback(
    (value: string) => {
      if ((queryParams.search ?? "") === value) {
        return;
      }
      updateUrlParams({ search: value || undefined, page: undefined });
    },
    [queryParams.search, updateUrlParams],
  );

  const handleStatusChange = useCallback(
    (value: TaskStatus | undefined) => {
      updateUrlParams({ status: value, page: undefined });
    },
    [updateUrlParams],
  );

  const handlePriorityChange = useCallback(
    (value: TaskPriority | undefined) => {
      updateUrlParams({ priority: value, page: undefined });
    },
    [updateUrlParams],
  );

  const handleSortChange = useCallback(
    (sortBy: TaskSortBy, order: SortOrder) => {
      const isDefault = sortBy === "createdAt" && order === "desc";
      updateUrlParams({
        sortBy: isDefault ? undefined : sortBy,
        order: isDefault ? undefined : order,
        page: undefined,
      });
    },
    [updateUrlParams],
  );

  const handleResetFilters = useCallback(() => {
    updateUrlParams({
      search: undefined,
      status: undefined,
      priority: undefined,
      sortBy: undefined,
      order: undefined,
      page: undefined,
    });
  }, [updateUrlParams]);

  const handlePageChange = useCallback(
    (nextPage: number) => {
      updateUrlParams({
        page: nextPage <= 1 ? undefined : String(nextPage),
      });
    },
    [updateUrlParams],
  );

  const handleOpenCreate = useCallback(() => {
    setFormState({ open: true, mode: "create", task: null });
  }, []);

  const handleOpenEdit = useCallback((task: TaskItem) => {
    setFormState({ open: true, mode: "edit", task });
  }, []);

  const handleCloseForm = useCallback(() => {
    setFormState((prev) => ({ ...prev, open: false }));
  }, []);

  const handleTaskMutated = useCallback(() => {
    refetchTasks();
    void refetchCategories();
  }, [refetchTasks, refetchCategories]);

  const handleTaskDeleted = useCallback(() => {
    void refetchCategories();
    if (tasks.length === 1 && queryParams.page > 1) {
      updateUrlParams({
        page: queryParams.page - 1 <= 1 ? undefined : String(queryParams.page - 1),
      });
      return;
    }
    refetchTasks();
  }, [tasks.length, queryParams.page, updateUrlParams, refetchTasks, refetchCategories]);

  const hasActiveSearchOrFilter = Boolean(
    queryParams.search || queryParams.status || queryParams.priority,
  );
  const hasNonDefaultSort =
    queryParams.sortBy !== "createdAt" || queryParams.order !== "desc";
  const hasActiveFilters = hasActiveSearchOrFilter || hasNonDefaultSort;

  let title = "Semua Tugas";
  let subtitle = "Kelola seluruh tugas dan pantau riwayat perubahan status Anda.";
  let taskCount = totalTaskCount;
  let accentColor: string | null = null;

  if (isUncategorized) {
    title = "Tanpa Kategori";
    subtitle = "Tugas yang belum dikelompokkan ke dalam kategori kustom.";
    taskCount = uncategorizedCount;
  } else if (selectedCategory) {
    title = selectedCategory.name;
    subtitle = "Tugas yang termasuk dalam kategori kustom ini.";
    taskCount = selectedCategory.taskCount;
    accentColor = selectedCategory.color;
  } else if (isUnknownCategory) {
    title = "Kategori Tidak Ditemukan";
    subtitle = "Kategori yang dipilih mungkin sudah dihapus atau tidak tersedia.";
    taskCount = 0;
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
          {isLoadingCategories && !isAll && !isUncategorized ? (
            <Skeleton className="h-11 w-11 shrink-0 rounded-xl sm:h-12 sm:w-12" />
          ) : accentColor ? (
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border sm:h-12 sm:w-12"
              style={{
                backgroundColor: `${accentColor}1A`,
                borderColor: `${accentColor}40`,
              }}
              aria-hidden="true"
            >
              <span
                className="h-4.5 w-4.5 rounded-full ring-1 ring-black/10 sm:h-5 sm:w-5"
                style={{ backgroundColor: accentColor }}
              />
            </div>
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 sm:h-12 sm:w-12">
              {isUncategorized ? (
                <FolderOpen className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              ) : isUnknownCategory ? (
                <Tag className="h-5 w-5 text-slate-400 sm:h-6 sm:w-6" aria-hidden="true" />
              ) : (
                <Inbox className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              )}
            </div>
          )}

          <div className="min-w-0 space-y-1">
            {isLoadingCategories && !isAll && !isUncategorized ? (
              <>
                <Skeleton className="h-7 w-44" />
                <Skeleton className="h-4 w-64" />
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                    {title}
                  </h1>
                  {!isLoadingCategories && !isUnknownCategory ? (
                    <span className="inline-flex shrink-0 items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
                      {taskCount} tugas
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-slate-500">{subtitle}</p>
              </>
            )}
          </div>
        </div>

        {!isUnknownCategory ? (
          <Button
            onClick={handleOpenCreate}
            className="w-full shrink-0 sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Tugas
          </Button>
        ) : null}
      </header>

      {isUnknownCategory ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-600">
            Silakan pilih kategori lain di sidebar atau kembali ke semua tugas.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            Kembali ke Semua Tugas
          </Link>
        </div>
      ) : (
        <>
          <TaskFilterBar
            search={queryParams.search ?? ""}
            status={queryParams.status}
            priority={queryParams.priority}
            sortBy={queryParams.sortBy}
            order={queryParams.order}
            hasActiveFilters={hasActiveFilters}
            onSearchChange={handleSearchChange}
            onStatusChange={handleStatusChange}
            onPriorityChange={handlePriorityChange}
            onSortChange={handleSortChange}
            onResetFilters={handleResetFilters}
          />

          <TaskList
            tasks={tasks}
            isInitialLoading={isInitialLoading}
            isFetching={isFetching}
            error={error}
            hasActiveSearchOrFilter={hasActiveSearchOrFilter}
            emptyContextLabel={isAll ? undefined : title}
            onRetry={refetchTasks}
            onCreateTask={handleOpenCreate}
            onResetFilters={handleResetFilters}
            onViewDetail={(task) => setDetailTaskId(task.id)}
            onEditTask={handleOpenEdit}
            onDeleteTask={setDeleteTarget}
            onStatusUpdated={refetchTasks}
          />

          {meta && !error && !isInitialLoading ? (
            <TaskPagination
              meta={meta}
              isFetching={isFetching}
              onPageChange={handlePageChange}
            />
          ) : null}
        </>
      )}

      <TaskFormModal
        open={formState.open}
        mode={formState.mode}
        task={formState.task}
        defaultCategoryId={queryParams.categoryId ?? null}
        onClose={handleCloseForm}
        onSaved={handleTaskMutated}
      />

      <TaskDetailModal
        taskId={detailTaskId}
        onClose={() => setDetailTaskId(null)}
        onTaskUpdated={refetchTasks}
        onEditTask={handleOpenEdit}
        onDeleteTask={setDeleteTarget}
      />

      <DeleteTaskDialog
        task={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={handleTaskDeleted}
      />
    </div>
  );
}

function DashboardOverviewSkeleton() {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Skeleton className="h-12 w-12 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-4 w-72" />
            </div>
          </div>
          <Skeleton className="h-10 w-36 rounded-lg" />
        </div>
      </div>
      <Skeleton className="h-20 w-full rounded-2xl" />
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-28 w-full rounded-2xl" />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardOverviewSkeleton />}>
      <DashboardOverview />
    </Suspense>
  );
}
