"use client";

import {
  AlertCircle,
  Calendar,
  Clock,
  Flag,
  FolderOpen,
  History,
  Loader2,
  Pencil,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { TaskLogTimeline } from "@/components/tasks/task-log-timeline";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiClientError, apiClient } from "@/lib/api-client";
import {
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  TASK_STATUS_OPTIONS,
  formatDateTimeId,
  getDueDateInfo,
} from "@/lib/task-utils";
import type { TaskDetail, TaskItem, TaskStatus } from "@/types/domain";

export interface TaskDetailModalProps {
  taskId: string | null;
  onClose: () => void;
  onTaskUpdated: () => void;
  onEditTask: (task: TaskItem) => void;
  onDeleteTask: (task: TaskItem) => void;
}

function TaskDetailContent({
  taskId,
  onClose,
  onTaskUpdated,
  onEditTask,
  onDeleteTask,
}: {
  taskId: string;
  onClose: () => void;
  onTaskUpdated: () => void;
  onEditTask: (task: TaskItem) => void;
  onDeleteTask: (task: TaskItem) => void;
}) {
  const [detail, setDetail] = useState<TaskDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function fetchDetail() {
      try {
        const response = await apiClient.get<TaskDetail>(
          `/api/tasks/${taskId}`,
          { signal: controller.signal },
        );
        if (!active) {
          return;
        }
        setDetail(response.data);
        setError(null);
      } catch (err) {
        if (controller.signal.aborted || !active) {
          return;
        }
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Gagal memuat detail tugas.";
        setError(message);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void fetchDetail();

    return () => {
      active = false;
      controller.abort();
    };
  }, [taskId, reloadTick]);

  function handleRetry() {
    setIsLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  }

  async function handleStatusChange(nextStatus: TaskStatus) {
    if (!detail || nextStatus === detail.status || isUpdatingStatus) {
      return;
    }

    setIsUpdatingStatus(true);
    try {
      await apiClient.patch<TaskItem>(`/api/tasks/${detail.id}`, {
        status: nextStatus,
      });
      const refreshed = await apiClient.get<TaskDetail>(
        `/api/tasks/${detail.id}`,
      );
      setDetail(refreshed.data);
      toast.success(
        `Status diubah ke "${TASK_STATUS_META[nextStatus].label}".`,
      );
      onTaskUpdated();
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Gagal mengubah status tugas.";
      toast.error(message);
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="flex gap-2">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-6 w-28 rounded-full" />
          </div>
          <Skeleton className="h-7 w-3/4" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </div>
        <Skeleton className="h-12 w-full rounded-xl" />
        <div className="space-y-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div role="alert" className="space-y-4 py-6 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-100 text-rose-600">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-900">
            Tidak Dapat Memuat Detail
          </p>
          <p className="text-xs text-slate-500">
            {error ?? "Tugas tidak ditemukan."}
          </p>
        </div>
        <div className="flex justify-center gap-2">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Tutup
          </Button>
          <Button size="sm" onClick={handleRetry}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Coba Lagi
          </Button>
        </div>
      </div>
    );
  }

  const priorityMeta = TASK_PRIORITY_META[detail.priority];
  const statusMeta = TASK_STATUS_META[detail.status];
  const dueInfo = getDueDateInfo(detail.dueDate, detail.status);

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${priorityMeta.badgeClassName}`}
          >
            <Flag className="h-3 w-3" aria-hidden="true" />
            Prioritas {priorityMeta.label}
          </span>

          {detail.category ? (
            <span
              className="inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"
              style={{
                backgroundColor: `${detail.category.color}14`,
                borderColor: `${detail.category.color}40`,
                color: detail.category.color,
              }}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full ring-1 ring-black/10"
                style={{ backgroundColor: detail.category.color }}
                aria-hidden="true"
              />
              <span className="truncate">{detail.category.name}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              <FolderOpen className="h-3 w-3" aria-hidden="true" />
              Tanpa Kategori
            </span>
          )}

          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${dueInfo.className}`}
          >
            {dueInfo.status === "overdue" ? (
              <AlertCircle className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Calendar className="h-3 w-3" aria-hidden="true" />
            )}
            {dueInfo.label}
          </span>
        </div>

        <h3
          className={`text-lg font-semibold leading-snug text-slate-900 ${
            detail.status === "DONE" ? "text-slate-500 line-through" : ""
          }`}
        >
          {detail.title}
        </h3>

        <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-3 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
          {detail.description ?? (
            <span className="italic text-slate-400">Tidak ada deskripsi.</span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-800">
            Ubah Status Cepat
          </p>
          <p className="text-[11px] text-slate-500">
            Perubahan status langsung tercatat di riwayat aktivitas.
          </p>
        </div>

        <div className="relative flex items-center">
          {isUpdatingStatus ? (
            <Loader2
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 animate-spin text-current"
              aria-hidden="true"
            />
          ) : (
            <span
              className={`pointer-events-none absolute left-2.5 h-2 w-2 rounded-full ${statusMeta.dotClassName}`}
              aria-hidden="true"
            />
          )}
          <select
            aria-label="Ubah status tugas"
            value={detail.status}
            disabled={isUpdatingStatus}
            onChange={(event) =>
              void handleStatusChange(event.target.value as TaskStatus)
            }
            className={`h-9 w-full cursor-pointer rounded-lg border pr-8 pl-7 text-xs font-medium transition-colors focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:cursor-wait disabled:opacity-75 sm:w-auto ${statusMeta.badgeClassName}`}
          >
            {TASK_STATUS_OPTIONS.map((option) => (
              <option
                key={option.value}
                value={option.value}
                className="bg-white text-slate-900"
              >
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 text-xs text-slate-500 sm:grid-cols-2">
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span>Dibuat: {formatDateTimeId(detail.createdAt)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span>Diperbarui: {formatDateTimeId(detail.updatedAt)}</span>
        </div>
      </div>

      <section aria-label="Riwayat aktivitas tugas" className="space-y-3 border-t border-slate-100 pt-4">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          <h4 className="text-sm font-semibold text-slate-900">
            Timeline Aktivitas ({detail.logs.length})
          </h4>
        </div>
        <TaskLogTimeline logs={detail.logs} />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              onClose();
              onEditTask(detail);
            }}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            onClick={() => {
              onClose();
              onDeleteTask(detail);
            }}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Hapus
          </Button>
        </div>

        <Button variant="secondary" size="sm" onClick={onClose}>
          Tutup
        </Button>
      </div>
    </div>
  );
}

export function TaskDetailModal({
  taskId,
  onClose,
  onTaskUpdated,
  onEditTask,
  onDeleteTask,
}: TaskDetailModalProps) {
  return (
    <Modal
      open={Boolean(taskId)}
      onClose={onClose}
      title="Detail Tugas & Riwayat"
      description="Informasi lengkap tugas beserta jejak perubahan status."
      maxWidthClassName="max-w-xl"
    >
      {taskId ? (
        <TaskDetailContent
          key={taskId}
          taskId={taskId}
          onClose={onClose}
          onTaskUpdated={onTaskUpdated}
          onEditTask={onEditTask}
          onDeleteTask={onDeleteTask}
        />
      ) : null}
    </Modal>
  );
}
