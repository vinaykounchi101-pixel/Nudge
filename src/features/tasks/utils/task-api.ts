import type {
  ApiErrorShape,
  CreateTaskPayload,
  ListTasksFilters,
  TaskDto,
  UpdateTaskPayload,
} from "@/features/tasks/types/task";

export class TaskApiError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly details?: Record<string, string[] | undefined>;

  constructor(
    message: string,
    code: string,
    status: number,
    details?: Record<string, string[] | undefined>,
  ) {
    super(message);
    this.name = "TaskApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    if (!response.ok) {
      throw new TaskApiError(
        "Unexpected server response.",
        "INTERNAL",
        response.status,
      );
    }
  }

  if (!response.ok) {
    const errBody = body as Partial<ApiErrorShape> | null;
    throw new TaskApiError(
      errBody?.error?.message ?? "Request failed.",
      errBody?.error?.code ?? "INTERNAL",
      response.status,
      errBody?.error?.details,
    );
  }

  return body as T;
}

export async function fetchTasks(
  filters: ListTasksFilters,
): Promise<TaskDto[]> {
  const params = new URLSearchParams();
  params.set("status", filters.status);
  params.set("sortBy", filters.sortBy);
  params.set("sortOrder", filters.sortOrder);

  if (filters.priority && filters.priority !== "ALL") {
    params.set("priority", filters.priority);
  }
  if (filters.q && filters.q.trim().length > 0) {
    params.set("q", filters.q.trim());
  }
  if (filters.dueAfter) {
    params.set("dueAfter", filters.dueAfter);
  }
  if (filters.dueBefore) {
    params.set("dueBefore", filters.dueBefore);
  }

  const response = await fetch(`/api/tasks?${params.toString()}`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  const data = await parseResponse<{ tasks: TaskDto[] }>(response);
  return data.tasks;
}

export async function createTask(payload: CreateTaskPayload): Promise<TaskDto> {
  const response = await fetch("/api/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseResponse<{ task: TaskDto }>(response);
  return data.task;
}

export async function updateTask(
  id: string,
  payload: UpdateTaskPayload,
): Promise<TaskDto> {
  const response = await fetch(`/api/tasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseResponse<{ task: TaskDto }>(response);
  return data.task;
}

export async function completeTask(id: string): Promise<TaskDto> {
  const response = await fetch(`/api/tasks/${id}/complete`, {
    method: "POST",
  });
  const data = await parseResponse<{ task: TaskDto }>(response);
  return data.task;
}

export async function deleteTask(id: string): Promise<void> {
  const response = await fetch(`/api/tasks/${id}`, {
    method: "DELETE",
  });
  await parseResponse<void>(response);
}
