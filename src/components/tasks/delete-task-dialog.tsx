"use client";

import { AlertTriangle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { ApiClientError, apiClient } from "@/lib/api-client";
import type { TaskItem } from "@/types/domain";

export interface DeleteTaskDialogProps {
  task: TaskItem | null;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteTaskDialog({
  task,
  onClose,
  onDeleted,
}: DeleteTaskDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleConfirmDelete() {
    if (!task) {
      return;
    }

    setIsDeleting(true);
    try {
      await apiClient.delete<{ id: string }>(`/api/tasks/${task.id}`);
      toast.success(`Tugas "${task.title}" berhasil dihapus permanen.`);
      onClose();
      onDeleted();
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "Gagal menghapus tugas. Silakan coba lagi.";
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Modal
      open={Boolean(task)}
      onClose={onClose}
      preventClose={isDeleting}
      title="Hapus Tugas Permanen"
      maxWidthClassName="max-w-md"
    >
      {task ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 space-y-2 text-sm text-slate-600">
              <p>Anda yakin ingin menghapus tugas berikut secara permanen?</p>
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-medium text-slate-900 break-words">
                {task.title}
              </p>
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-700">
                Seluruh <strong>riwayat aktivitas (timeline log)</strong> pada
                tugas ini juga akan ikut terhapus permanen dan tidak dapat
                dipulihkan.
              </p>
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
              {isDeleting ? "Menghapus..." : "Hapus Permanen"}
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
