"use client";

import { FolderOpen, Inbox, ListTodo, Tag } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { Skeleton } from "@/components/ui/skeleton";

function DashboardOverview() {
  const searchParams = useSearchParams();
  const categoryId = searchParams.get("categoryId");

  const {
    categories,
    uncategorizedCount,
    totalTaskCount,
    isLoadingCategories,
  } = useDashboard();

  const isAll = !categoryId;
  const isUncategorized = categoryId === "uncategorized";
  const selectedCategory =
    !isAll && !isUncategorized
      ? categories.find((item) => item.id === categoryId) ?? null
      : null;
  const isUnknownCategory =
    !isAll && !isUncategorized && !isLoadingCategories && !selectedCategory;

  let title = "Semua Tugas";
  let subtitle = "Menampilkan ringkasan seluruh tugas Anda di semua kategori.";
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
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          {isLoadingCategories && !isAll && !isUncategorized ? (
            <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
          ) : accentColor ? (
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: `${accentColor}1A`,
                borderColor: `${accentColor}40`,
              }}
              aria-hidden="true"
            >
              <span
                className="h-5 w-5 rounded-full ring-1 ring-black/10"
                style={{ backgroundColor: accentColor }}
              />
            </div>
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              {isUncategorized ? (
                <FolderOpen className="h-6 w-6" aria-hidden="true" />
              ) : isUnknownCategory ? (
                <Tag className="h-6 w-6 text-slate-400" aria-hidden="true" />
              ) : (
                <Inbox className="h-6 w-6" aria-hidden="true" />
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
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="truncate text-2xl font-semibold tracking-tight text-slate-900">
                    {title}
                  </h1>
                  {accentColor ? (
                    <span
                      className="rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium"
                      style={{
                        backgroundColor: `${accentColor}14`,
                        borderColor: `${accentColor}40`,
                        color: accentColor,
                      }}
                    >
                      {accentColor}
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-slate-500">{subtitle}</p>
              </>
            )}
          </div>
        </div>

        <div className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center sm:min-w-28">
          <p className="text-xs font-medium text-slate-500">Jumlah Tugas</p>
          {isLoadingCategories ? (
            <Skeleton className="mx-auto mt-1.5 h-7 w-10" />
          ) : (
            <p className="mt-0.5 text-2xl font-semibold text-slate-900 tabular-nums">
              {taskCount}
            </p>
          )}
        </div>
      </div>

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
        <section
          aria-label="Placeholder daftar tugas"
          className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <ListTodo className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            Daftar Tugas &amp; Riwayat Aktivitas
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
            Area ini siap menampilkan daftar tugas, filter status/prioritas, form
            tugas, serta timeline log aktivitas pada tahap pengembangan Hari 5.
          </p>
        </section>
      )}
    </div>
  );
}

function DashboardOverviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-12 w-12 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-72" />
          </div>
        </div>
      </div>
      <Skeleton className="h-56 w-full rounded-2xl" />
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
