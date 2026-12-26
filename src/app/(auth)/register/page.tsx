"use client";

import { AlertCircle, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiClientError, apiClient } from "@/lib/api-client";
import type { AuthUser } from "@/types/domain";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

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

  function validateClient(): Record<string, string> {
    const errors: Record<string, string> = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      errors.name = "Nama minimal 2 karakter";
    } else if (trimmedName.length > 100) {
      errors.name = "Nama maksimal 100 karakter";
    }

    if (!trimmedEmail) {
      errors.email = "Email wajib diisi";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = "Format email tidak valid";
    } else if (trimmedEmail.length > 255) {
      errors.email = "Email maksimal 255 karakter";
    }

    if (password.length < 8) {
      errors.password = "Password minimal 8 karakter";
    } else if (password.length > 72) {
      errors.password = "Password maksimal 72 karakter";
    }

    if (confirmPassword !== password) {
      errors.confirmPassword = "Konfirmasi password tidak cocok";
    }

    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGeneralError(null);

    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await apiClient.post<AuthUser>("/api/auth/register", {
        name: name.trim(),
        email: email.trim(),
        password,
      });

      toast.success("Akun berhasil dibuat. Silakan masuk!");
      router.replace("/login?registered=1");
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

        if (error.status === 429) {
          const waitText = error.retryAfter
            ? ` Silakan coba lagi dalam ${error.retryAfter} detik.`
            : " Silakan tunggu sebentar sebelum mencoba lagi.";
          setGeneralError(`${error.message}${waitText}`);
        } else if (!error.fields || Object.keys(error.fields).length === 0) {
          setGeneralError(error.message);
        }
      } else {
        setGeneralError("Tidak dapat terhubung ke server. Periksa koneksi Anda.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Buat Akun Baru</h2>
        <p className="mt-1 text-sm text-slate-500">
          Daftar untuk mulai mengelola tugas dan kategori kustom Anda.
        </p>
      </div>

      {generalError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{generalError}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Nama Lengkap"
          type="text"
          name="name"
          autoComplete="name"
          placeholder="Contoh: Budi Santoso"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            clearFieldError("name");
          }}
          error={fieldErrors.name}
          disabled={isSubmitting}
          required
        />

        <Input
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="nama@contoh.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            clearFieldError("email");
          }}
          error={fieldErrors.email}
          disabled={isSubmitting}
          required
        />

        <Input
          label="Password"
          type={showPassword ? "text" : "password"}
          name="password"
          autoComplete="new-password"
          placeholder="Minimal 8 karakter"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearFieldError("password");
          }}
          error={fieldErrors.password}
          disabled={isSubmitting}
          required
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          }
        />

        <Input
          label="Konfirmasi Password"
          type={showConfirmPassword ? "text" : "password"}
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Ulangi password"
          value={confirmPassword}
          onChange={(event) => {
            setConfirmPassword(event.target.value);
            clearFieldError("confirmPassword");
          }}
          error={fieldErrors.confirmPassword}
          disabled={isSubmitting}
          required
          rightElement={
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? "Sembunyikan konfirmasi password"
                  : "Lihat konfirmasi password"
              }
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          }
        />

        <Button type="submit" isLoading={isSubmitting} className="w-full">
          {isSubmitting ? "Mendaftarkan..." : "Daftar"}
        </Button>
      </form>

      <p className="text-center text-sm text-slate-500">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
        >
          Masuk di sini
        </Link>
      </p>
    </div>
  );
}
