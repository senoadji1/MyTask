"use client";

import { ArrowRight, History, PlusCircle, RefreshCw } from "lucide-react";
import {
  TASK_STATUS_META,
  formatDateTimeId,
  formatRelativeTimeId,
} from "@/lib/task-utils";
import type { TaskLogItem } from "@/types/domain";

export interface TaskLogTimelineProps {
  logs: TaskLogItem[];
}

export function TaskLogTimeline({ logs }: TaskLogTimelineProps) {
  if (logs.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center">
        <History className="mx-auto mb-1.5 h-5 w-5 text-slate-400" aria-hidden="true" />
        <p className="text-xs text-slate-500">
          Belum ada riwayat aktivitas untuk tugas ini.
        </p>
      </div>
    );
  }

  return (
    <ol className="relative space-y-4 border-l-2 border-slate-200 pl-5">
      {logs.map((log) => {
        const isCreated = log.action === "CREATED";
        const toMeta = TASK_STATUS_META[log.toStatus];
        const fromMeta = log.fromStatus ? TASK_STATUS_META[log.fromStatus] : null;

        return (
          <li key={log.id} className="relative">
            <span
              className={`absolute top-0.5 -left-[29px] flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-white ${
                isCreated
                  ? "bg-emerald-100 text-emerald-600"
                  : "bg-indigo-100 text-indigo-600"
              }`}
              aria-hidden="true"
            >
              {isCreated ? (
                <PlusCircle className="h-3.5 w-3.5" />
              ) : (
                <RefreshCw className="h-3 w-3" />
              )}
            </span>

            <div className="space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-800">
                  {isCreated ? "Tugas Dibuat" : "Status Diubah"}
                </p>
                <span
                  className="text-[11px] font-medium text-slate-500"
                  title={formatDateTimeId(log.createdAt)}
                >
                  {formatRelativeTimeId(log.createdAt)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {isCreated ? (
                  <>
                    <span className="text-slate-500">Status awal:</span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${toMeta.badgeClassName}`}
                    >
                      {toMeta.label}
                    </span>
                  </>
                ) : (
                  <>
                    {fromMeta ? (
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${fromMeta.badgeClassName}`}
                      >
                        {fromMeta.label}
                      </span>
                    ) : null}
                    <ArrowRight
                      className="h-3 w-3 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${toMeta.badgeClassName}`}
                    >
                      {toMeta.label}
                    </span>
                  </>
                )}
              </div>

              <p className="text-[11px] text-slate-400 tabular-nums">
                {formatDateTimeId(log.createdAt)}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
