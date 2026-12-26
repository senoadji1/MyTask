export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  color: string;
  taskCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoriesPayload {
  categories: CategoryItem[];
  uncategorizedCount: number;
}

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";

export type TaskLogAction = "CREATED" | "STATUS_CHANGED";

export type TaskSortBy = "createdAt" | "dueDate" | "priority";

export type SortOrder = "asc" | "desc";

export interface TaskCategorySummary {
  id: string;
  name: string;
  color: string;
}

export interface TaskLogItem {
  id: string;
  taskId: string;
  userId: string;
  action: TaskLogAction;
  fromStatus: TaskStatus | null;
  toStatus: TaskStatus;
  createdAt: string;
}

export interface TaskItem {
  id: string;
  userId: string;
  categoryId: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  category: TaskCategorySummary | null;
}

export interface TaskDetail extends TaskItem {
  logs: TaskLogItem[];
}

export interface TaskQueryParams {
  categoryId?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  search?: string;
  sortBy: TaskSortBy;
  order: SortOrder;
  page: number;
  limit: number;
}
