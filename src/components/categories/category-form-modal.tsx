"use client";

import { Check } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { ApiClientError } from "@/lib/api-client";
import type { CategoryItem } from "@/types/domain";

const COLOR_SWATCHES = [
  { name: "Indigo", hex: "#6366F1" },
  { name: "Biru", hex: "#3B82F6" },
  { name: "Langit", hex: "#0EA5E9" },
  { name: "Toska", hex: "#14B8A6" },
  { name: "Zamrud", hex: "#10B981" },
  { name: "Amber", hex: "#F59E0B" },
  { name: "Oranye", hex: "#F97316" },
  { name: "Mawar", hex: "#F43F5E" },
  { name: "Merah", hex: "#EF4444" },
  { name: "Ungu", hex: "#8B5CF6" },
] as const;

const HEX_COLOR_PATTERN = /^#[0-9A-F]{6}$/;
const DEFAULT_COLOR = "#6366F1";
const MAX_NAME_LENGTH = 50;

export interface CategoryFormModalProps {
  open: boolean;
  mode: "create" | "edit";
  category: CategoryItem | null;
  onClose: () => void;
  onSuccess?: (category: CategoryItem) => void;
  zIndexClassName?: string;
}

interface CategoryFormFieldsProps {
  mode: "create" | "edit";
  initialName: string;
  initialColor: string;
  categoryId: string | null;
  onClose: () => void;
  onSuccess?: (category: CategoryItem) => void;
  onSubmittingChange: (submitting: boolean) => void;
}

function CategoryFormFields({
  mode,
  initialName,
  initialColor,
  categoryId,
  onClose,
  onSuccess,
  onSubmittingChange,
}: CategoryFormFieldsProps) {
  const { createCategory, updateCategory } = useDashboard();

  const [name, setName] = useState(initialName);
  const [hexInput, setHexInput] = useState(initialColor.toUpperCase());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const normalizedHex = hexInput.trim().toUpperCase();
  const isHexValid = HEX_COLOR_PATTERN.test(normalizedHex);
  const previewColor = isHexValid ? normalizedHex : DEFAULT_COLOR;
  const trimmedName = name.trim();
  const isUnchanged =
    mode === "edit" &&
    trimmedName === initialName.trim() &&
    normalizedHex === initialColor.toUpperCase();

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

  function handleColorPick(nextHex: string) {
    const upper = nextHex.toUpperCase();
    setHexInput(upper);
    clearFieldError("color");
  }

  function handleHexTextChange(raw: string) {
    let cleaned = raw.toUpperCase();
    if (cleaned.length > 0 && !cleaned.startsWith("#")) {
      cleaned = `#${cleaned}`;
    }
    setHexInput(cleaned.slice(0, 7));
    clearFieldError("color");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGeneralError(null);

    const errors: Record<string, string> = {};
    if (trimmedName.length === 0) {
      errors.name = "Nama kategori wajib diisi";
    } else if (trimmedName.length > MAX_NAME_LENGTH) {
      errors.name = `Nama kategori maksimal ${MAX_NAME_LENGTH} karakter`;
    }

    if (!isHexValid) {
      errors.color = "Gunakan format hex yang valid, contoh #6366F1";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmittingState(true);

    try {
      if (mode === "create") {
        const created = await createCategory({
          name: trimmedName,
          color: normalizedHex,
        });
        toast.success(`Kategori "${trimmedName}" berhasil ditambahkan.`);
        onSuccess?.(created);
      } else if (categoryId) {
        const updated = await updateCategory(categoryId, {
          name: trimmedName,
          color: normalizedHex,
        });
        toast.success(`Kategori "${trimmedName}" berhasil diperbarui.`);
        onSuccess?.(updated);
      }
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
        setGeneralError("Tidak dapat menyimpan kategori. Silakan coba lagi.");
      }
    } finally {
      setSubmittingState(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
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
            htmlFor="category-name-input"
            className="text-sm font-medium text-slate-700"
          >
            Nama Kategori
          </label>
          <span
            className={`text-xs tabular-nums ${
              name.length > MAX_NAME_LENGTH
                ? "font-medium text-rose-600"
                : "text-slate-400"
            }`}
          >
            {name.length}/{MAX_NAME_LENGTH}
          </span>
        </div>
        <Input
          id="category-name-input"
          type="text"
          placeholder="Contoh: Pekerjaan, Belajar, Olahraga"
          maxLength={MAX_NAME_LENGTH}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            clearFieldError("name");
          }}
          error={fieldErrors.name}
          disabled={isSubmitting}
          autoFocus
        />
      </div>

      <div className="space-y-3">
        <span className="block text-sm font-medium text-slate-700">
          Warna Kategori
        </span>

        <div className="grid grid-cols-5 gap-2.5 sm:grid-cols-10">
          {COLOR_SWATCHES.map((swatch) => {
            const isSelected = normalizedHex === swatch.hex;
            return (
              <button
                key={swatch.hex}
                type="button"
                onClick={() => handleColorPick(swatch.hex)}
                disabled={isSubmitting}
                aria-label={`Pilih warna ${swatch.name} (${swatch.hex})`}
                aria-pressed={isSelected}
                title={`${swatch.name} (${swatch.hex})`}
                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full ring-offset-2 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 ${
                  isSelected ? "ring-2 ring-slate-900" : "ring-1 ring-black/10"
                }`}
                style={{ backgroundColor: swatch.hex }}
              >
                {isSelected ? (
                  <Check className="h-4 w-4 text-white drop-shadow-xs" aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex items-start gap-3">
          <label className="relative flex h-10 w-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-slate-300 bg-white shadow-xs">
            <span className="sr-only">Pemilih warna kustom</span>
            <input
              type="color"
              value={previewColor}
              onChange={(event) => handleColorPick(event.target.value)}
              disabled={isSubmitting}
              className="absolute inset-0 h-full w-full cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
          <div className="flex-1">
            <Input
              aria-label="Kode warna hex"
              type="text"
              placeholder="#6366F1"
              value={hexInput}
              onChange={(event) => handleHexTextChange(event.target.value)}
              error={fieldErrors.color}
              disabled={isSubmitting}
              className="font-mono uppercase"
              maxLength={7}
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3">
        <p className="mb-2 text-[11px] font-medium tracking-wider text-slate-400 uppercase">
          Pratinjau Badge
        </p>
        <div
          className="inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium"
          style={{
            backgroundColor: `${previewColor}1A`,
            borderColor: `${previewColor}40`,
            color: previewColor,
          }}
        >
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: previewColor }}
            aria-hidden="true"
          />
          <span className="truncate">{trimmedName || "Nama kategori"}</span>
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
              ? "Buat Kategori"
              : "Simpan Perubahan"}
        </Button>
      </div>
    </form>
  );
}

export function CategoryFormModal({
  open,
  mode,
  category,
  onClose,
  onSuccess,
  zIndexClassName,
}: CategoryFormModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initialName = mode === "edit" && category ? category.name : "";
  const initialColor =
    mode === "edit" && category ? category.color.toUpperCase() : DEFAULT_COLOR;
  const formKey = `${mode}-${category?.id ?? "new"}-${open ? "open" : "closed"}`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      preventClose={isSubmitting}
      zIndexClassName={zIndexClassName}
      title={mode === "create" ? "Tambah Kategori Baru" : "Edit Kategori"}
      description={
        mode === "create"
          ? "Buat kategori kustom dengan warna pilihan untuk mengelompokkan tugas."
          : "Perbarui nama atau warna kategori ini."
      }
    >
      {open ? (
        <CategoryFormFields
          key={formKey}
          mode={mode}
          initialName={initialName}
          initialColor={initialColor}
          categoryId={category?.id ?? null}
          onClose={onClose}
          onSuccess={onSuccess}
          onSubmittingChange={setIsSubmitting}
        />
      ) : null}
    </Modal>
  );
}
