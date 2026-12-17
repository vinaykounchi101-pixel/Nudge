export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";
export type TaskStatusFilter = "all" | "pending" | "completed";
export type TaskSortField = "createdAt" | "dueDate" | "priority";
export type SortOrder = "asc" | "desc";

export interface TaskDto {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  completed: boolean;
  dueDate: string | null;
  priority: TaskPriority;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskPayload {
  title: string;
  description?: string | null;
  dueDate?: string | null;
  priority?: TaskPriority;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string | null;
  dueDate?: string | null;
  priority?: TaskPriority;
  completed?: boolean;
}

export interface ListTasksFilters {
  status: TaskStatusFilter;
  priority?: TaskPriority | "ALL";
  q?: string;
  dueAfter?: string;
  dueBefore?: string;
  sortBy: TaskSortField;
  sortOrder: SortOrder;
}

export interface ApiErrorShape {
  error: {
    code: string;
    message: string;
    details?: Record<string, string[] | undefined>;
  };
}
