"use client";

import { AlertTriangle } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { ApiClientError } from "@/lib/api-client";
import type { CategoryItem } from "@/types/domain";

export interface DeleteCategoryDialogProps {
  category: CategoryItem | null;
  onClose: () => void;
}

function DeleteCategoryContent({
  category,
  onClose,
}: DeleteCategoryDialogProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { deleteCategory } = useDashboard();
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleConfirmDelete() {
    if (!category) {
      return;
    }

    const activeCategoryId = searchParams.get("categoryId");
    const deletingActive = activeCategoryId === category.id;

    setIsDeleting(true);
    try {
      await deleteCategory(category.id);
      toast.success(`Kategori "${category.name}" berhasil dihapus.`);
      onClose();
      if (deletingActive) {
        router.replace("/");
      }
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "Gagal menghapus kategori. Silakan coba lagi.";
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Modal
      open={Boolean(category)}
      onClose={onClose}
      preventClose={isDeleting}
      title="Hapus Kategori"
      maxWidthClassName="max-w-md"
    >
      {category ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 space-y-2 text-sm text-slate-600">
              <p>
                Anda yakin ingin menghapus kategori berikut?
              </p>
              <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-medium text-slate-900">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10"
                  style={{ backgroundColor: category.color }}
                  aria-hidden="true"
                />
                <span className="truncate">{category.name}</span>
              </div>

              {category.taskCount > 0 ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
                  <strong>{category.taskCount} tugas</strong> dalam kategori ini
                  tidak akan dihapus, melainkan otomatis dipindahkan ke{" "}
                  <strong>Tanpa Kategori</strong>.
                </p>
              ) : (
                <p className="text-xs text-slate-500">
                  Kategori ini belum memiliki tugas. Tindakan ini tidak dapat
                  dibatalkan.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <Button
              variant="secondary"
              onClick={onClose}
              disabled={isDeleting}
            >
              Batal
            </Button>
            <Button
              variant="danger"
              isLoading={isDeleting}
              onClick={() => void handleConfirmDelete()}
            >
              {isDeleting ? "Menghapus..." : "Hapus Kategori"}
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

export function DeleteCategoryDialog(props: DeleteCategoryDialogProps) {
  return (
    <Suspense fallback={null}>
      <DeleteCategoryContent {...props} />
    </Suspense>
  );
}
