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
