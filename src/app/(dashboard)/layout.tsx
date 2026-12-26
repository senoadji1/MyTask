"use client";

import { CheckSquare, Menu } from "lucide-react";
import { useState, type ReactNode } from "react";
import { CategoryFormModal } from "@/components/categories/category-form-modal";
import { CategorySidebar } from "@/components/categories/category-sidebar";
import { DeleteCategoryDialog } from "@/components/categories/delete-category-dialog";
import { DashboardProvider } from "@/components/dashboard/dashboard-context";
import type { CategoryItem } from "@/types/domain";

interface ModalState {
  open: boolean;
  mode: "create" | "edit";
  category: CategoryItem | null;
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [categoryModal, setCategoryModal] = useState<ModalState>({
    open: false,
    mode: "create",
    category: null,
  });
  const [deletingCategory, setDeletingCategory] = useState<CategoryItem | null>(
    null,
  );

  function openCreateModal() {
    setMobileMenuOpen(false);
    setCategoryModal({ open: true, mode: "create", category: null });
  }

  function openEditModal(category: CategoryItem) {
    setMobileMenuOpen(false);
    setCategoryModal({ open: true, mode: "edit", category });
  }

  function openDeleteDialog(category: CategoryItem) {
    setMobileMenuOpen(false);
    setDeletingCategory(category);
  }

  return (
    <DashboardProvider>
      <div className="flex min-h-screen bg-slate-50">
        {/* Desktop Fixed Sidebar */}
        <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-72 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
          <CategorySidebar
            onCreateCategory={openCreateModal}
            onEditCategory={openEditModal}
            onDeleteCategory={openDeleteDialog}
          />
        </aside>

        {/* Mobile Slide-Over Drawer */}
        {mobileMenuOpen ? (
          <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi kategori">
            <div
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-xl">
              <CategorySidebar
                onCreateCategory={openCreateModal}
                onEditCategory={openEditModal}
                onDeleteCategory={openDeleteDialog}
                onNavigate={() => setMobileMenuOpen(false)}
                onCloseMobile={() => setMobileMenuOpen(false)}
              />
            </aside>
          </div>
        ) : null}

        {/* Main Area */}
        <div className="flex min-w-0 flex-1 flex-col lg:pl-72">
          <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <CheckSquare className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="truncate text-sm font-semibold text-slate-900">
                Task &amp; Activity Tracker
              </span>
            </div>
          </header>

          <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </main>
        </div>

        <CategoryFormModal
          open={categoryModal.open}
          mode={categoryModal.mode}
          category={categoryModal.category}
          onClose={() =>
            setCategoryModal((prev) => ({ ...prev, open: false }))
          }
        />

        <DeleteCategoryDialog
          category={deletingCategory}
          onClose={() => setDeletingCategory(null)}
        />
      </div>
    </DashboardProvider>
  );
}
