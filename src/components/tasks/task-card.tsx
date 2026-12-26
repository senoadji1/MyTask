"use client";

import {
  AlertCircle,
  Calendar,
  Flag,
  FolderOpen,
  History,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ApiClientError, apiClient } from "@/lib/api-client";
import {
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  TASK_STATUS_OPTIONS,
  getDueDateInfo,
} from "@/lib/task-utils";
import type { TaskItem, TaskStatus } from "@/types/domain";

export interface TaskCardProps {
  task: TaskItem;
  onViewDetail: (task: TaskItem) => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (task: TaskItem) => void;
  onStatusUpdated: (task: TaskItem) => void;
}

export function TaskCard({
  task,
  onViewDetail,
  onEdit,
  onDelete,
  onStatusUpdated,
}: TaskCardProps) {
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const priorityMeta = TASK_PRIORITY_META[task.priority];
  const statusMeta = TASK_STATUS_META[task.status];
  const dueInfo = getDueDateInfo(task.dueDate, task.status);
  const isDone = task.status === "DONE";

  async function handleQuickStatusChange(nextStatus: TaskStatus) {
    if (nextStatus === task.status || isUpdatingStatus) {
      return;
    }

    setIsUpdatingStatus(true);
    try {
      const response = await apiClient.patch<TaskItem>(`/api/tasks/${task.id}`, {
        status: nextStatus,
      });
      toast.success(
        `Status diubah ke "${TASK_STATUS_META[nextStatus].label}".`,
      );
      onStatusUpdated(response.data);
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "Gagal memperbarui status tugas.";
      toast.error(message);
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  return (
    <article
      className={`group rounded-2xl border bg-white p-4 shadow-xs transition-all hover:border-slate-300 hover:shadow-sm sm:p-5 ${
        dueInfo.status === "overdue"
          ? "border-rose-200/90"
          : isDone
            ? "border-slate-200/80 bg-slate-50/40"
            : "border-slate-200"
      }`}
    >
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${priorityMeta.badgeClassName}`}
            >
              <Flag className="h-3 w-3" aria-hidden="true" />
              {priorityMeta.label}
            </span>

            {task.category ? (
              <span
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: `${task.category.color}14`,
                  borderColor: `${task.category.color}40`,
                  color: task.category.color,
                }}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full ring-1 ring-black/10"
                  style={{ backgroundColor: task.category.color }}
                  aria-hidden="true"
                />
                <span className="truncate max-w-36">{task.category.name}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                <FolderOpen className="h-3 w-3" aria-hidden="true" />
                Tanpa Kategori
              </span>
            )}

            {dueInfo.status !== "none" ? (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${dueInfo.className}`}
              >
                {dueInfo.status === "overdue" ? (
                  <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : (
                  <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                )}
                <span>{dueInfo.label}</span>
              </span>
            ) : null}
          </div>

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onViewDetail(task)}
              className={`block w-full cursor-pointer text-left text-base font-semibold tracking-tight transition-colors hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                isDone ? "text-slate-500 line-through decoration-slate-400" : "text-slate-900"
              }`}
            >
              {task.title}
            </button>

            {task.description ? (
              <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
                {task.description}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
          <div className="relative flex items-center">
            {isUpdatingStatus ? (
              <Loader2
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 animate-spin text-current opacity-80"
                aria-hidden="true"
              />
            ) : (
              <span
                className={`pointer-events-none absolute left-2.5 h-2 w-2 rounded-full ${statusMeta.dotClassName}`}
                aria-hidden="true"
              />
            )}
            <select
              aria-label={`Ubah status tugas ${task.title}`}
              value={task.status}
              disabled={isUpdatingStatus}
              onChange={(event) =>
                void handleQuickStatusChange(event.target.value as TaskStatus)
              }
              className={`h-8 cursor-pointer rounded-lg border pr-7 pl-7 text-xs font-medium transition-colors focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:cursor-wait disabled:opacity-75 ${statusMeta.badgeClassName}`}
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

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onViewDetail(task)}
              aria-label={`Lihat detail dan riwayat ${task.title}`}
              title="Detail & Riwayat"
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-transparent px-2 text-xs font-medium text-slate-500 transition-colors hover:border-slate-200 hover:bg-slate-50 hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-600"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sm:hidden md:inline">Riwayat</span>
            </button>
            <button
              type="button"
              onClick={() => onEdit(task)}
              aria-label={`Edit tugas ${task.title}`}
              title="Edit tugas"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-600"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(task)}
              aria-label={`Hapus tugas ${task.title}`}
              title="Hapus tugas"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
