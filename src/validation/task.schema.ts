import { z } from "zod";
import { parseDateSafe } from "@/lib/dates";

export const TASK_PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;
export const TASK_STATUS_FILTERS = ["all", "pending", "completed"] as const;
export const TASK_SORT_FIELDS = ["dueDate", "priority", "createdAt"] as const;
export const SORT_ORDERS = ["asc", "desc"] as const;

export const taskPrioritySchema = z.enum(TASK_PRIORITIES);
export const taskStatusFilterSchema = z.enum(TASK_STATUS_FILTERS);
export const taskSortFieldSchema = z.enum(TASK_SORT_FIELDS);
export const sortOrderSchema = z.enum(SORT_ORDERS);

const ISO_DATE_PATTERN =
  /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;

/**
 * Validates an ISO 8601 date/datetime string and converts it to a UTC Date.
 */
export const isoDateInputSchema = z
  .string()
  .trim()
  .refine(
    (value) => ISO_DATE_PATTERN.test(value) && parseDateSafe(value) !== null,
    {
      message: "Must be a valid ISO 8601 date or datetime string.",
    },
  )
  .transform((value) => parseDateSafe(value) as Date);

export const taskIdParamSchema = z.object({
  id: z.string().uuid("Invalid task id."),
});

export const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required.")
    .max(200, "Title must be at most 200 characters."),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be at most 2000 characters.")
    .nullable()
    .optional(),
  dueDate: isoDateInputSchema.nullable().optional(),
  priority: taskPrioritySchema.optional().default("MEDIUM"),
});

export const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title cannot be empty.")
      .max(200, "Title must be at most 200 characters.")
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, "Description must be at most 2000 characters.")
      .nullable()
      .optional(),
    dueDate: isoDateInputSchema.nullable().optional(),
    priority: taskPrioritySchema.optional(),
    completed: z.boolean().optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field must be provided for update.",
  });

export const listTasksQuerySchema = z.object({
  status: taskStatusFilterSchema.optional().default("all"),
  priority: taskPrioritySchema.optional(),
  dueBefore: isoDateInputSchema.optional(),
  dueAfter: isoDateInputSchema.optional(),
  q: z.string().trim().max(200, "Search query is too long.").optional(),
  sortBy: taskSortFieldSchema.optional().default("createdAt"),
  sortOrder: sortOrderSchema.optional().default("desc"),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export type TaskPriority = z.infer<typeof taskPrioritySchema>;
export type TaskStatusFilter = z.infer<typeof taskStatusFilterSchema>;
export type TaskSortField = z.infer<typeof taskSortFieldSchema>;
export type SortOrder = z.infer<typeof sortOrderSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
