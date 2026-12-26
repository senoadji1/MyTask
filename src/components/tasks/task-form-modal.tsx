"use client";

import { Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { CategoryFormModal } from "@/components/categories/category-form-modal";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { ApiClientError, apiClient } from "@/lib/api-client";
import {
  TASK_PRIORITY_OPTIONS,
  TASK_STATUS_OPTIONS,
  fromDateInputValue,
  isUuid,
  toDateInputValue,
} from "@/lib/task-utils";
import type {
  CategoryItem,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from "@/types/domain";

const MAX_TITLE_LENGTH = 150;
const MAX_DESCRIPTION_LENGTH = 5000;

export interface TaskFormModalProps {
  open: boolean;
  mode: "create" | "edit";
  task: TaskItem | null;
  defaultCategoryId?: string | null;
  onClose: () => void;
  onSaved: () => void;
}

interface TaskFormFieldsProps {
  mode: "create" | "edit";
  task: TaskItem | null;
  initialCategoryId: string;
  onClose: () => void;
  onSaved: () => void;
  onOpenCreateCategory: () => void;
  selectedOverrideCategoryId: string | null;
  onSubmittingChange: (submitting: boolean) => void;
}

const CONTROL_CLASS_NAME =
  "block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

function TaskFormFields({
  mode,
  task,
  initialCategoryId,
  onClose,
  onSaved,
  onOpenCreateCategory,
  selectedOverrideCategoryId,
  onSubmittingChange,
}: TaskFormFieldsProps) {
  const { categories, refetchCategories } = useDashboard();

  const initialTitle = mode === "edit" && task ? task.title : "";
  const initialDescription =
    mode === "edit" && task?.description ? task.description : "";
  const initialStatus: TaskStatus =
    mode === "edit" && task ? task.status : "TODO";
  const initialPriority: TaskPriority =
    mode === "edit" && task ? task.priority : "MEDIUM";
  const initialDueDate =
    mode === "edit" && task ? toDateInputValue(task.dueDate) : "";

  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [status, setStatus] = useState<TaskStatus>(initialStatus);
  const [priority, setPriority] = useState<TaskPriority>(initialPriority);
  const [dueDate, setDueDate] = useState(initialDueDate);
  const [categoryId, setCategoryId] = useState(initialCategoryId);
  const [lastOverrideId, setLastOverrideId] = useState<string | null>(null);

  if (
    selectedOverrideCategoryId &&
    selectedOverrideCategoryId !== lastOverrideId
  ) {
    setLastOverrideId(selectedOverrideCategoryId);
    setCategoryId(selectedOverrideCategoryId);
  }

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const trimmedTitle = title.trim();
  const trimmedDescription = description.trim();
  const isUnchanged =
    mode === "edit" &&
    trimmedTitle === initialTitle.trim() &&
    trimmedDescription === initialDescription.trim() &&
    status === initialStatus &&
    priority === initialPriority &&
    dueDate === initialDueDate &&
    categoryId === initialCategoryId;

  function setSubmittingState(value: boolean) {
    setIsSubmitting(value);
    onSubmittingChange(value);
  }

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGeneralError(null);

    const errors: Record<string, string> = {};
    if (trimmedTitle.length === 0) {
      errors.title = "Judul tugas wajib diisi";
    } else if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      errors.title = `Judul tugas maksimal ${MAX_TITLE_LENGTH} karakter`;
    }

    if (trimmedDescription.length > MAX_DESCRIPTION_LENGTH) {
      errors.description = `Deskripsi maksimal ${MAX_DESCRIPTION_LENGTH} karakter`;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const payload = {
      title: trimmedTitle,
      description: trimmedDescription === "" ? null : trimmedDescription,
      status,
      priority,
      dueDate: fromDateInputValue(dueDate),
      categoryId: categoryId === "" ? null : categoryId,
    };

    setFieldErrors({});
    setSubmittingState(true);

    try {
      if (mode === "create") {
        await apiClient.post<TaskItem>("/api/tasks", payload);
        toast.success(`Tugas "${trimmedTitle}" berhasil ditambahkan.`);
      } else if (task) {
        await apiClient.patch<TaskItem>(`/api/tasks/${task.id}`, payload);
        toast.success(`Tugas "${trimmedTitle}" berhasil diperbarui.`);
      }

      onSaved();
      void refetchCategories();
      onClose();
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.fields) {
          const mapped: Record<string, string> = {};
          for (const [key, messages] of Object.entries(error.fields)) {
            if (messages[0]) {
              mapped[key] = messages[0];
            }
          }
          setFieldErrors(mapped);
        }

        if (!error.fields || Object.keys(error.fields).length === 0) {
          setGeneralError(error.message);
        }
      } else {
        setGeneralError("Tidak dapat menyimpan tugas. Silakan coba lagi.");
      }
    } finally {
      setSubmittingState(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {generalError ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700"
        >
          {generalError}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="task-title-input"
            className="text-sm font-medium text-slate-700"
          >
            Judul Tugas <span className="text-rose-500">*</span>
          </label>
          <span
            className={`text-xs tabular-nums ${
              title.length > MAX_TITLE_LENGTH
                ? "font-medium text-rose-600"
                : "text-slate-400"
            }`}
          >
            {title.length}/{MAX_TITLE_LENGTH}
          </span>
        </div>
        <Input
          id="task-title-input"
          type="text"
          placeholder="Contoh: Siapkan materi presentasi sprint"
          maxLength={MAX_TITLE_LENGTH}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            clearFieldError("title");
          }}
          error={fieldErrors.title}
          disabled={isSubmitting}
          autoFocus
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="task-description-input"
          className="block text-sm font-medium text-slate-700"
        >
          Deskripsi
        </label>
        <textarea
          id="task-description-input"
          rows={3}
          maxLength={MAX_DESCRIPTION_LENGTH}
          placeholder="Tambahkan detail, catatan, atau kriteria selesai (opsional)"
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            clearFieldError("description");
          }}
          disabled={isSubmitting}
          className={`block w-full resize-y rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:ring-2 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
            fieldErrors.description
              ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
              : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20"
          }`}
        />
        {fieldErrors.description ? (
          <p role="alert" className="text-xs font-medium text-rose-600">
            {fieldErrors.description}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="task-status-select"
            className="block text-sm font-medium text-slate-700"
          >
            Status
          </label>
          <select
            id="task-status-select"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as TaskStatus);
              clearFieldError("status");
            }}
            disabled={isSubmitting}
            className={CONTROL_CLASS_NAME}
          >
            {TASK_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {fieldErrors.status ? (
            <p role="alert" className="text-xs font-medium text-rose-600">
              {fieldErrors.status}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="task-priority-select"
            className="block text-sm font-medium text-slate-700"
          >
            Prioritas
          </label>
          <select
            id="task-priority-select"
            value={priority}
            onChange={(event) => {
              setPriority(event.target.value as TaskPriority);
              clearFieldError("priority");
            }}
            disabled={isSubmitting}
            className={CONTROL_CLASS_NAME}
          >
            {TASK_PRIORITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {fieldErrors.priority ? (
            <p role="alert" className="text-xs font-medium text-rose-600">
              {fieldErrors.priority}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="task-duedate-input"
            className="block text-sm font-medium text-slate-700"
          >
            Tenggat Waktu
          </label>
          <div className="relative flex items-center gap-1.5">
            <input
              id="task-duedate-input"
              type="date"
              value={dueDate}
              onChange={(event) => {
                setDueDate(event.target.value);
                clearFieldError("dueDate");
              }}
              disabled={isSubmitting}
              className={CONTROL_CLASS_NAME}
            />
            {dueDate ? (
              <button
                type="button"
                onClick={() => {
                  setDueDate("");
                  clearFieldError("dueDate");
                }}
                disabled={isSubmitting}
                aria-label="Hapus tanggal tenggat"
                title="Hapus tanggal"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-500 transition-colors hover:bg-slate-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          {fieldErrors.dueDate ? (
            <p role="alert" className="text-xs font-medium text-rose-600">
              {fieldErrors.dueDate}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="task-category-select"
              className="text-sm font-medium text-slate-700"
            >
              Kategori
            </label>
            <button
              type="button"
              onClick={onOpenCreateCategory}
              disabled={isSubmitting}
              className="inline-flex cursor-pointer items-center gap-0.5 text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-700 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              Kategori Baru
            </button>
          </div>
          <select
            id="task-category-select"
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value);
              clearFieldError("categoryId");
            }}
            disabled={isSubmitting}
            className={CONTROL_CLASS_NAME}
          >
            <option value="">Tanpa Kategori</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {fieldErrors.categoryId ? (
            <p role="alert" className="text-xs font-medium text-rose-600">
              {fieldErrors.categoryId}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
        <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
          Batal
        </Button>
        <Button
          type="submit"
          isLoading={isSubmitting}
          disabled={isUnchanged || isSubmitting}
        >
          {isSubmitting
            ? "Menyimpan..."
            : mode === "create"
              ? "Tambah Tugas"
              : "Simpan Perubahan"}
        </Button>
      </div>
    </form>
  );
}

export function TaskFormModal({
  open,
  mode,
  task,
  defaultCategoryId,
  onClose,
  onSaved,
}: TaskFormModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [createdCategoryId, setCreatedCategoryId] = useState<string | null>(
    null,
  );

  const initialCategoryId =
    mode === "edit" && task
      ? (task.categoryId ?? "")
      : isUuid(defaultCategoryId)
        ? defaultCategoryId
        : "";

  const formKey = `${mode}-${task?.id ?? "new"}-${initialCategoryId}-${open ? "open" : "closed"}`;

  function handleCategoryCreated(category: CategoryItem) {
    setCreatedCategoryId(category.id);
  }

  function handleCloseTaskModal() {
    setCreatedCategoryId(null);
    setIsCategoryModalOpen(false);
    onClose();
  }

  return (
    <>
      <Modal
        open={open}
        onClose={handleCloseTaskModal}
        preventClose={isSubmitting || isCategoryModalOpen}
        title={mode === "create" ? "Tambah Tugas Baru" : "Edit Tugas"}
        description={
          mode === "create"
            ? "Catat tugas baru lengkap dengan prioritas, tenggat, dan kategori."
            : "Perbarui detail tugas Anda. Perubahan status akan tercatat otomatis."
        }
        maxWidthClassName="max-w-lg"
      >
        {open ? (
          <TaskFormFields
            key={formKey}
            mode={mode}
            task={task}
            initialCategoryId={initialCategoryId}
            onClose={handleCloseTaskModal}
            onSaved={onSaved}
            onOpenCreateCategory={() => setIsCategoryModalOpen(true)}
            selectedOverrideCategoryId={createdCategoryId}
            onSubmittingChange={setIsSubmitting}
          />
        ) : null}
      </Modal>

      <CategoryFormModal
        open={open && isCategoryModalOpen}
        mode="create"
        category={null}
        zIndexClassName="z-[60]"
        onClose={() => setIsCategoryModalOpen(false)}
        onSuccess={handleCategoryCreated}
      />
    </>
  );
}
