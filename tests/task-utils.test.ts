import { describe, expect, it } from "vitest";
import {
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  formatDateTimeId,
  formatRelativeTimeId,
  fromDateInputValue,
  getDueDateInfo,
  isUuid,
  toDateInputValue,
} from "@/lib/task-utils";

describe("task-utils", () => {
  it("maps status and priority labels in Indonesian", () => {
    expect(TASK_STATUS_META.TODO.label).toBe("Belum Dikerjakan");
    expect(TASK_STATUS_META.IN_PROGRESS.label).toBe("Sedang Dikerjakan");
    expect(TASK_STATUS_META.DONE.label).toBe("Selesai");

    expect(TASK_PRIORITY_META.LOW.label).toBe("Rendah");
    expect(TASK_PRIORITY_META.MEDIUM.label).toBe("Sedang");
    expect(TASK_PRIORITY_META.HIGH.label).toBe("Tinggi");
  });

  it("converts due dates safely without timezone off-by-one shift", () => {
    expect(toDateInputValue("2026-12-30T00:00:00.000Z")).toBe("2026-12-30");
    expect(toDateInputValue("2026-12-30")).toBe("2026-12-30");
    expect(toDateInputValue(null)).toBe("");
    expect(toDateInputValue("invalid")).toBe("");

    expect(fromDateInputValue("2026-12-30")).toBe("2026-12-30");
    expect(fromDateInputValue("   ")).toBeNull();
    expect(fromDateInputValue("30/12/2026")).toBeNull();
  });

  it("classifies due dates accurately and never marks DONE as overdue", () => {
    const now = new Date(2026, 11, 26, 12, 0, 0); // 26 Dec 2026 local

    expect(getDueDateInfo(null, "TODO", now).status).toBe("none");
    expect(getDueDateInfo("2026-12-25T00:00:00.000Z", "TODO", now).status).toBe(
      "overdue",
    );
    expect(
      getDueDateInfo("2026-12-25T00:00:00.000Z", "TODO", now).label,
    ).toContain("Terlambat");
    expect(getDueDateInfo("2026-12-25T00:00:00.000Z", "DONE", now).status).toBe(
      "completed",
    );
    expect(getDueDateInfo("2026-12-26T00:00:00.000Z", "TODO", now).status).toBe(
      "today",
    );
    expect(getDueDateInfo("2026-12-27T00:00:00.000Z", "TODO", now).status).toBe(
      "tomorrow",
    );
    expect(getDueDateInfo("2026-12-30T00:00:00.000Z", "TODO", now).status).toBe(
      "upcoming",
    );
  });

  it("formats timestamps and relative times in Indonesian", () => {
    const now = new Date("2026-12-26T10:00:00.000Z");
    expect(formatRelativeTimeId("2026-12-26T09:59:40.000Z", now)).toBe(
      "baru saja",
    );
    expect(formatRelativeTimeId("2026-12-26T09:55:00.000Z", now)).toContain(
      "menit",
    );
    expect(formatDateTimeId("2026-12-26T10:05:00.000Z")).toContain("2026");
    expect(formatDateTimeId("invalid")).toBe("-");
  });

  it("validates UUID strings", () => {
    expect(isUuid("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(isUuid("uncategorized")).toBe(false);
    expect(isUuid(null)).toBe(false);
  });
});
