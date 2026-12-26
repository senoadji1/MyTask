"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiClientError, apiClient } from "@/lib/api-client";
import type { PaginationMeta } from "@/types/api";
import type { TaskItem, TaskQueryParams } from "@/types/domain";

function buildTasksQueryString(params: TaskQueryParams): string {
  const search = new URLSearchParams();

  if (params.categoryId) {
    search.set("categoryId", params.categoryId);
  }
  if (params.status) {
    search.set("status", params.status);
  }
  if (params.priority) {
    search.set("priority", params.priority);
  }
  if (params.search) {
    search.set("search", params.search);
  }

  search.set("sortBy", params.sortBy);
  search.set("order", params.order);
  search.set("page", String(params.page));
  search.set("limit", String(params.limit));

  return search.toString();
}

export interface UseTasksResult {
  tasks: TaskItem[];
  meta: PaginationMeta | null;
  isInitialLoading: boolean;
  isFetching: boolean;
  error: string | null;
  refetchTasks: () => void;
}

interface TasksState {
  tasks: TaskItem[];
  meta: PaginationMeta | null;
  error: string | null;
  resolvedKey: string | null;
  hasLoadedOnce: boolean;
}

export function useTasks(
  params: TaskQueryParams,
  categoryVersion: number,
  enabled = true,
): UseTasksResult {
  const queryString = buildTasksQueryString(params);
  const [reloadTick, setReloadTick] = useState(0);
  const currentKey = `${queryString}#${categoryVersion}#${reloadTick}`;

  const [state, setState] = useState<TasksState>({
    tasks: [],
    meta: null,
    error: null,
    resolvedKey: null,
    hasLoadedOnce: false,
  });

  const requestIdRef = useRef(0);

  const refetchTasks = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const requestId = ++requestIdRef.current;
    const controller = new AbortController();

    async function fetchTasks() {
      try {
        const response = await apiClient.get<TaskItem[]>(
          `/api/tasks?${queryString}`,
          { signal: controller.signal },
        );

        if (requestId !== requestIdRef.current) {
          return;
        }

        setState({
          tasks: response.data,
          meta: response.meta ?? null,
          error: null,
          resolvedKey: currentKey,
          hasLoadedOnce: true,
        });
      } catch (err) {
        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }

        const message =
          err instanceof ApiClientError
            ? err.message
            : "Gagal memuat daftar tugas. Silakan coba lagi.";

        setState((prev) => ({
          ...prev,
          error: message,
          resolvedKey: currentKey,
        }));
      }
    }

    void fetchTasks();

    return () => {
      controller.abort();
    };
  }, [queryString, currentKey, enabled]);

  if (!enabled) {
    return {
      tasks: [],
      meta: null,
      isInitialLoading: false,
      isFetching: false,
      error: null,
      refetchTasks,
    };
  }

  const isFetching = state.resolvedKey !== currentKey;
  const isInitialLoading = !state.hasLoadedOnce && isFetching;

  return {
    tasks: state.tasks,
    meta: state.meta,
    isInitialLoading,
    isFetching,
    error: isFetching ? null : state.error,
    refetchTasks,
  };
}
