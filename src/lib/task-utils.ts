import type {
  SortOrder,
  TaskPriority,
  TaskSortBy,
  TaskStatus,
} from "@/types/domain";

export const TASK_STATUS_META: Record<
  TaskStatus,
  {
    label: string;
    shortLabel: string;
    badgeClassName: string;
    dotClassName: string;
  }
> = {
  TODO: {
    label: "Belum Dikerjakan",
    shortLabel: "Belum",
    badgeClassName: "border-slate-200 bg-slate-100 text-slate-700",
    dotClassName: "bg-slate-400",
  },
  IN_PROGRESS: {
    label: "Sedang Dikerjakan",
    shortLabel: "Dikerjakan",
    badgeClassName: "border-blue-200 bg-blue-50 text-blue-700",
    dotClassName: "bg-blue-500",
  },
  DONE: {
    label: "Selesai",
    shortLabel: "Selesai",
    badgeClassName: "border-emerald-200 bg-emerald-50 text-emerald-700",
    dotClassName: "bg-emerald-500",
  },
};

export const TASK_PRIORITY_META: Record<
  TaskPriority,
  {
    label: string;
    badgeClassName: string;
  }
> = {
  LOW: {
    label: "Rendah",
    badgeClassName: "border-slate-200 bg-slate-50 text-slate-600",
  },
  MEDIUM: {
    label: "Sedang",
    badgeClassName: "border-amber-200 bg-amber-50 text-amber-700",
  },
  HIGH: {
    label: "Tinggi",
    badgeClassName: "border-rose-200 bg-rose-50 text-rose-700",
  },
};

export const TASK_STATUS_OPTIONS: Array<{ value: TaskStatus; label: string }> = [
  { value: "TODO", label: TASK_STATUS_META.TODO.label },
  { value: "IN_PROGRESS", label: TASK_STATUS_META.IN_PROGRESS.label },
  { value: "DONE", label: TASK_STATUS_META.DONE.label },
];

export const TASK_PRIORITY_OPTIONS: Array<{
  value: TaskPriority;
  label: string;
}> = [
  { value: "LOW", label: TASK_PRIORITY_META.LOW.label },
  { value: "MEDIUM", label: TASK_PRIORITY_META.MEDIUM.label },
  { value: "HIGH", label: TASK_PRIORITY_META.HIGH.label },
];

export type TaskSortOptionKey =
  | "createdAt:desc"
  | "dueDate:asc"
  | "dueDate:desc"
  | "priority:desc"
  | "priority:asc";

export const TASK_SORT_OPTIONS: Array<{
  key: TaskSortOptionKey;
  label: string;
  sortBy: TaskSortBy;
  order: SortOrder;
}> = [
  {
    key: "createdAt:desc",
    label: "Terbaru",
    sortBy: "createdAt",
    order: "desc",
  },
  {
    key: "dueDate:asc",
    label: "Tenggat Terdekat",
    sortBy: "dueDate",
    order: "asc",
  },
  {
    key: "dueDate:desc",
    label: "Tenggat Terjauh",
    sortBy: "dueDate",
    order: "desc",
  },
  {
    key: "priority:desc",
    label: "Prioritas Tertinggi",
    sortBy: "priority",
    order: "desc",
  },
  {
    key: "priority:asc",
    label: "Prioritas Terendah",
    sortBy: "priority",
    order: "asc",
  },
];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isUuid(value: string | null | undefined): value is string {
  return typeof value === "string" && UUID_REGEX.test(value);
}

const dateFormatterId = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFormatterId = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const relativeTimeFormatterId = new Intl.RelativeTimeFormat("id-ID", {
  numeric: "auto",
});

/**
 * Extracts a UTC calendar date (YYYY-MM-DD) from an ISO string returned by the API
 * so <input type="date"> matches the stored date without timezone off-by-one shifts.
 */
export function toDateInputValue(dueDate: string | null): string {
  if (!dueDate) {
    return "";
  }
  const trimmed = dueDate.trim();
  if (DATE_ONLY_REGEX.test(trimmed)) {
    return trimmed;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }
  const year = String(parsed.getUTCFullYear());
  const month = String(parsed.getUTCMonth() + 1).padStart(2, "0");
  const day = String(parsed.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Converts an <input type="date"> value (YYYY-MM-DD) to the format accepted by
 * task.validator.ts, mapping empty string to null.
 */
export function fromDateInputValue(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed === "") {
    return null;
  }
  return DATE_ONLY_REGEX.test(trimmed) ? trimmed : null;
}

export type DueDateStatus =
  | "overdue"
  | "today"
  | "tomorrow"
  | "upcoming"
  | "completed"
  | "none";

export interface DueDateInfo {
  status: DueDateStatus;
  label: string;
  formattedDate: string | null;
  className: string;
}

const MS_PER_DAY = 86_400_000;

export function getDueDateInfo(
  dueDate: string | null,
  taskStatus: TaskStatus,
  now: Date = new Date(),
): DueDateInfo {
  const dateOnly = toDateInputValue(dueDate);
  if (!dateOnly) {
    return {
      status: "none",
      label: "Tanpa tenggat",
      formattedDate: null,
      className: "border-slate-200 bg-slate-50 text-slate-500",
    };
  }

  const [yearStr, monthStr, dayStr] = dateOnly.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const localDueDate = new Date(year, month - 1, day);
  const formattedDate = dateFormatterId.format(localDueDate);

  if (taskStatus === "DONE") {
    return {
      status: "completed",
      label: formattedDate,
      formattedDate,
      className: "border-emerald-200 bg-emerald-50/70 text-emerald-700",
    };
  }

  const todayMs = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const dueMs = Date.UTC(year, month - 1, day);
  const diffDays = Math.round((dueMs - todayMs) / MS_PER_DAY);

  if (diffDays < 0) {
    return {
      status: "overdue",
      label: `Terlambat • ${formattedDate}`,
      formattedDate,
      className: "border-rose-200 bg-rose-50 text-rose-700",
    };
  }
  if (diffDays === 0) {
    return {
      status: "today",
      label: `Hari Ini • ${formattedDate}`,
      formattedDate,
      className: "border-amber-200 bg-amber-50 text-amber-800",
    };
  }
  if (diffDays === 1) {
    return {
      status: "tomorrow",
      label: `Besok • ${formattedDate}`,
      formattedDate,
      className: "border-sky-200 bg-sky-50 text-sky-700",
    };
  }

  return {
    status: "upcoming",
    label: formattedDate,
    formattedDate,
    className: "border-slate-200 bg-slate-50 text-slate-600",
  };
}

export function formatDateTimeId(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }
  return dateTimeFormatterId.format(date).replace(/\./g, ":");
}

export function formatRelativeTimeId(
  isoString: string,
  now: Date = new Date(),
): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  const diffSeconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const absSeconds = Math.abs(diffSeconds);

  if (absSeconds < 45) {
    return "baru saja";
  }

  const diffMinutes = Math.round(diffSeconds / 60);
  if (Math.abs(diffMinutes) < 60) {
    return relativeTimeFormatterId.format(diffMinutes, "minute");
  }

  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) {
    return relativeTimeFormatterId.format(diffHours, "hour");
  }

  const diffDays = Math.round(diffHours / 24);
  if (Math.abs(diffDays) < 30) {
    return relativeTimeFormatterId.format(diffDays, "day");
  }

  const diffMonths = Math.round(diffDays / 30);
  if (Math.abs(diffMonths) < 12) {
    return relativeTimeFormatterId.format(diffMonths, "month");
  }

  const diffYears = Math.round(diffDays / 365);
  return relativeTimeFormatterId.format(diffYears, "year");
}
