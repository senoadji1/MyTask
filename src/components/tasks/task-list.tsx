"use client";

import {
  AlertCircle,
  ClipboardList,
  Plus,
  RefreshCw,
  RotateCcw,
  SearchX,
} from "lucide-react";
import { TaskCard } from "@/components/tasks/task-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { TaskItem } from "@/types/domain";

export interface TaskListProps {
  tasks: TaskItem[];
  isInitialLoading: boolean;
  isFetching: boolean;
  error: string | null;
  hasActiveSearchOrFilter: boolean;
  emptyContextLabel?: string;
  onRetry: () => void;
  onCreateTask: () => void;
  onResetFilters: () => void;
  onViewDetail: (task: TaskItem) => void;
  onEditTask: (task: TaskItem) => void;
  onDeleteTask: (task: TaskItem) => void;
  onStatusUpdated: (task: TaskItem) => void;
}

function TaskCardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex-1 space-y-2.5">
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-5 w-28 rounded-full" />
          </div>
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-full" />
        </div>
        <div className="flex items-center justify-between gap-2 sm:flex-col sm:items-end">
          <Skeleton className="h-8 w-36 rounded-lg" />
          <div className="flex gap-1.5">
            <Skeleton className="h-8 w-16 rounded-lg" />
            <Skeleton className="h-8 w-8 rounded-lg" />
            <Skeleton className="h-8 w-8 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function TaskList({
  tasks,
  isInitialLoading,
  isFetching,
  error,
  hasActiveSearchOrFilter,
  emptyContextLabel,
  onRetry,
  onCreateTask,
  onResetFilters,
  onViewDetail,
  onEditTask,
  onDeleteTask,
  onStatusUpdated,
}: TaskListProps) {
  if (isInitialLoading) {
    return (
      <div className="space-y-3" aria-label="Memuat daftar tugas">
        <TaskCardSkeleton />
        <TaskCardSkeleton />
        <TaskCardSkeleton />
        <TaskCardSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-rose-200 bg-rose-50/70 px-6 py-10 text-center"
      >
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose-100 text-rose-600">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-rose-900">
          Gagal Memuat Tugas
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-rose-700">{error}</p>
        <Button variant="secondary" className="mt-4" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Coba Lagi
        </Button>
      </div>
    );
  }

  if (tasks.length === 0) {
    if (hasActiveSearchOrFilter) {
      return (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <SearchX className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            Tidak Ada Tugas yang Cocok
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Tidak ditemukan tugas sesuai filter atau kata kunci pencarian saat
            ini. Coba ubah atau reset filter Anda.
          </p>
          <Button variant="secondary" className="mt-4" onClick={onResetFilters}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset Filter
          </Button>
        </div>
      );
    }

    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-500">
          <ClipboardList className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-slate-900">
          Belum Ada Tugas
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
          {emptyContextLabel
            ? `Belum ada tugas di "${emptyContextLabel}". Tambahkan tugas pertama untuk mulai melacak progres Anda.`
            : "Daftar tugas Anda masih kosong. Buat tugas pertama untuk mulai melacak aktivitas."}
        </p>
        <Button className="mt-4" onClick={onCreateTask}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Buat Tugas Baru
        </Button>
      </div>
    );
  }

  return (
    <div
      aria-busy={isFetching || undefined}
      className={`space-y-3 transition-opacity duration-200 ${
        isFetching ? "opacity-60" : "opacity-100"
      }`}
    >
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          onViewDetail={onViewDetail}
          onEdit={onEditTask}
          onDelete={onDeleteTask}
          onStatusUpdated={onStatusUpdated}
        />
      ))}
    </div>
  );
}
