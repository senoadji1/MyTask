"use client";

import {
  AlertCircle,
  CheckSquare,
  FolderOpen,
  Inbox,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { Skeleton } from "@/components/ui/skeleton";
import type { CategoryItem } from "@/types/domain";

export interface CategorySidebarProps {
  onCreateCategory: () => void;
  onEditCategory: (category: CategoryItem) => void;
  onDeleteCategory: (category: CategoryItem) => void;
  onNavigate?: () => void;
  onCloseMobile?: () => void;
}

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "U";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

function SidebarContent({
  onCreateCategory,
  onEditCategory,
  onDeleteCategory,
  onNavigate,
  onCloseMobile,
}: CategorySidebarProps) {
  const searchParams = useSearchParams();
  const activeCategoryId = searchParams.get("categoryId");

  const {
    user,
    isLoadingUser,
    categories,
    uncategorizedCount,
    totalTaskCount,
    isLoadingCategories,
    categoriesError,
    refetchCategories,
    logout,
  } = useDashboard();

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isAllActive = !activeCategoryId;
  const isUncategorizedActive = activeCategoryId === "uncategorized";

  function buildCategoryHref(targetCategoryId: string | null): string {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    if (targetCategoryId) {
      params.set("categoryId", targetCategoryId);
    } else {
      params.delete("categoryId");
    }
    const qs = params.toString();
    return qs ? `/?${qs}` : "/";
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-4">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex min-w-0 items-center gap-2.5"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <CheckSquare className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <span className="truncate text-sm font-semibold tracking-tight text-slate-900">
            Task &amp; Activity Tracker
          </span>
        </Link>

        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu navigasi"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Navigasi kategori">
        <div className="space-y-1">
          <Link
            href={buildCategoryHref(null)}
            onClick={onNavigate}
            aria-current={isAllActive ? "page" : undefined}
            className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isAllActive
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Inbox
                className={`h-4 w-4 shrink-0 ${
                  isAllActive ? "text-indigo-600" : "text-slate-400"
                }`}
                aria-hidden="true"
              />
              <span className="truncate">Semua Tugas</span>
            </span>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${
                isAllActive
                  ? "bg-indigo-100 text-indigo-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {isLoadingCategories ? "–" : totalTaskCount}
            </span>
          </Link>

          <Link
            href={buildCategoryHref("uncategorized")}
            onClick={onNavigate}
            aria-current={isUncategorizedActive ? "page" : undefined}
            className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isUncategorizedActive
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <FolderOpen
                className={`h-4 w-4 shrink-0 ${
                  isUncategorizedActive ? "text-indigo-600" : "text-slate-400"
                }`}
                aria-hidden="true"
              />
              <span className="truncate">Tanpa Kategori</span>
            </span>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${
                isUncategorizedActive
                  ? "bg-indigo-100 text-indigo-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {isLoadingCategories ? "–" : uncategorizedCount}
            </span>
          </Link>
        </div>

        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between px-3">
            <h2 className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Kategori
            </h2>
            <button
              type="button"
              onClick={onCreateCategory}
              aria-label="Tambah kategori baru"
              title="Tambah kategori"
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-600"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {isLoadingCategories ? (
            <div className="space-y-2 px-2 py-1">
              <Skeleton className="h-8 w-full rounded-lg" />
              <Skeleton className="h-8 w-full rounded-lg" />
              <Skeleton className="h-8 w-5/6 rounded-lg" />
              <Skeleton className="h-8 w-4/5 rounded-lg" />
            </div>
          ) : categoriesError ? (
            <div className="mx-1 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1 space-y-2">
                  <p>{categoriesError}</p>
                  <button
                    type="button"
                    onClick={() => void refetchCategories()}
                    className="inline-flex cursor-pointer items-center gap-1 font-medium text-rose-800 hover:underline"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    Coba lagi
                  </button>
                </div>
              </div>
            </div>
          ) : categories.length === 0 ? (
            <div className="mx-1 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-3 py-5 text-center">
              <Tag className="mx-auto mb-1.5 h-5 w-5 text-slate-400" aria-hidden="true" />
              <p className="text-xs font-medium text-slate-600">
                Belum ada kategori
              </p>
              <button
                type="button"
                onClick={onCreateCategory}
                className="mt-2 inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Buat kategori pertama
              </button>
            </div>
          ) : (
            <ul className="space-y-0.5">
              {categories.map((category) => {
                const isActive = activeCategoryId === category.id;
                return (
                  <li key={category.id} className="group relative flex items-center">
                    <Link
                      href={buildCategoryHref(category.id)}
                      onClick={onNavigate}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-lg py-2 pr-16 pl-3 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-indigo-50 text-indigo-700"
                          : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10"
                        style={{ backgroundColor: category.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{category.name}</span>
                      <span
                        className={`ml-auto shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
                          isActive
                            ? "bg-indigo-100 text-indigo-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {category.taskCount}
                      </span>
                    </Link>

                    <div className="absolute right-1.5 flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onEditCategory(category)}
                        aria-label={`Edit kategori ${category.name}`}
                        title="Edit kategori"
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-600"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCategory(category)}
                        aria-label={`Hapus kategori ${category.name}`}
                        title="Hapus kategori"
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </nav>

      <div className="shrink-0 border-t border-slate-200 p-3">
        {isLoadingUser ? (
          <div className="flex items-center gap-2.5 px-1 py-1">
            <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3 w-36" />
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 rounded-lg bg-slate-50 px-2.5 py-2">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700"
              aria-hidden="true"
            >
              {getUserInitials(user?.name ?? "User")}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">
                {user?.name ?? "Pengguna"}
              </p>
              <p className="truncate text-xs text-slate-500">
                {user?.email ?? ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={isLoggingOut}
              aria-label="Keluar dari akun"
              title="Keluar"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function SidebarFallback() {
  return (
    <div className="flex h-full flex-col bg-white p-4">
      <Skeleton className="mb-6 h-8 w-44" />
      <div className="space-y-2">
        <Skeleton className="h-9 w-full rounded-lg" />
        <Skeleton className="h-9 w-full rounded-lg" />
      </div>
      <div className="mt-8 space-y-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-8 w-full rounded-lg" />
        <Skeleton className="h-8 w-5/6 rounded-lg" />
      </div>
    </div>
  );
}

export function CategorySidebar(props: CategorySidebarProps) {
  return (
    <Suspense fallback={<SidebarFallback />}>
      <SidebarContent {...props} />
    </Suspense>
  );
}
