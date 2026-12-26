"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { ApiClientError, apiClient } from "@/lib/api-client";
import type { AuthUser, CategoriesPayload, CategoryItem } from "@/types/domain";

export interface CategoryMutationInput {
  name: string;
  color: string;
}

export interface DashboardContextValue {
  user: AuthUser | null;
  isLoadingUser: boolean;
  categories: CategoryItem[];
  uncategorizedCount: number;
  totalTaskCount: number;
  isLoadingCategories: boolean;
  categoriesError: string | null;
  categoryVersion: number;
  refetchCategories: () => Promise<void>;
  createCategory: (input: CategoryMutationInput) => Promise<CategoryItem>;
  updateCategory: (
    id: string,
    input: Partial<CategoryMutationInput>,
  ) => Promise<CategoryItem>;
  deleteCategory: (id: string) => Promise<void>;
  logout: () => Promise<void>;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [uncategorizedCount, setUncategorizedCount] = useState(0);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [categoryVersion, setCategoryVersion] = useState(0);

  const refetchCategories = useCallback(async () => {
    setIsLoadingCategories(true);
    setCategoriesError(null);
    try {
      const response = await apiClient.get<CategoriesPayload>("/api/categories");
      setCategories(response.data.categories);
      setUncategorizedCount(response.data.uncategorizedCount);
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "Gagal memuat daftar kategori.";
      setCategoriesError(message);
    } finally {
      setIsLoadingCategories(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      const [meResult, categoriesResult] = await Promise.allSettled([
        apiClient.get<AuthUser>("/api/auth/me"),
        apiClient.get<CategoriesPayload>("/api/categories"),
      ]);

      if (!active) {
        return;
      }

      if (meResult.status === "fulfilled") {
        setUser(meResult.value.data);
      }
      setIsLoadingUser(false);

      if (categoriesResult.status === "fulfilled") {
        setCategories(categoriesResult.value.data.categories);
        setUncategorizedCount(categoriesResult.value.data.uncategorizedCount);
        setCategoriesError(null);
      } else {
        const reason: unknown = categoriesResult.reason;
        const message =
          reason instanceof ApiClientError
            ? reason.message
            : "Gagal memuat daftar kategori.";
        setCategoriesError(message);
      }
      setIsLoadingCategories(false);
    }

    void loadInitialData();

    return () => {
      active = false;
    };
  }, []);

  const createCategory = useCallback(
    async (input: CategoryMutationInput): Promise<CategoryItem> => {
      const response = await apiClient.post<CategoryItem>("/api/categories", input);
      await refetchCategories();
      return response.data;
    },
    [refetchCategories],
  );

  const updateCategory = useCallback(
    async (
      id: string,
      input: Partial<CategoryMutationInput>,
    ): Promise<CategoryItem> => {
      const response = await apiClient.patch<CategoryItem>(
        `/api/categories/${id}`,
        input,
      );
      await refetchCategories();
      setCategoryVersion((prev) => prev + 1);
      return response.data;
    },
    [refetchCategories],
  );

  const deleteCategory = useCallback(
    async (id: string): Promise<void> => {
      await apiClient.delete<{ id: string }>(`/api/categories/${id}`);
      await refetchCategories();
      setCategoryVersion((prev) => prev + 1);
    },
    [refetchCategories],
  );

  const logout = useCallback(async () => {
    try {
      await apiClient.post<null>("/api/auth/logout");
      setUser(null);
      setCategories([]);
      setUncategorizedCount(0);
      toast.success("Anda telah keluar.");
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Gagal keluar. Silakan coba lagi.");
    }
  }, [router]);

  const totalTaskCount = useMemo(
    () =>
      categories.reduce((sum, category) => sum + category.taskCount, 0) +
      uncategorizedCount,
    [categories, uncategorizedCount],
  );

  const value = useMemo<DashboardContextValue>(
    () => ({
      user,
      isLoadingUser,
      categories,
      uncategorizedCount,
      totalTaskCount,
      isLoadingCategories,
      categoriesError,
      categoryVersion,
      refetchCategories,
      createCategory,
      updateCategory,
      deleteCategory,
      logout,
    }),
    [
      user,
      isLoadingUser,
      categories,
      uncategorizedCount,
      totalTaskCount,
      isLoadingCategories,
      categoriesError,
      categoryVersion,
      refetchCategories,
      createCategory,
      updateCategory,
      deleteCategory,
      logout,
    ],
  );

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard(): DashboardContextValue {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error("useDashboard wajib digunakan di dalam DashboardProvider");
  }
  return context;
}
