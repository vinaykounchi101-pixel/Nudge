import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { getActiveDb, type DbClient } from "@/lib/db";
import {
  getTasksSchemaForTarget,
  type DbSchemaTarget,
  type TaskRow,
} from "@/lib/db/schema";
import type {
  CreateTaskInput,
  ListTasksQuery,
  UpdateTaskInput,
} from "@/validation/task.schema";

export interface TaskRepositoryContract {
  create(userId: string, input: CreateTaskInput): Promise<TaskRow>;
  findById(userId: string, id: string): Promise<TaskRow | null>;
  list(userId: string, query: ListTasksQuery): Promise<TaskRow[]>;
  update(
    userId: string,
    id: string,
    input: UpdateTaskInput,
  ): Promise<TaskRow | null>;
  delete(userId: string, id: string): Promise<boolean>;
}

function escapeLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, (match) => `\\${match}`);
}

export class TaskRepository implements TaskRepositoryContract {
  private readonly injectedDb?: DbClient;
  private readonly injectedTarget?: DbSchemaTarget;

  constructor(options?: { db?: DbClient; target?: DbSchemaTarget }) {
    this.injectedDb = options?.db;
    this.injectedTarget = options?.target;
  }

  private resolveDbAndTable() {
    if (this.injectedDb && this.injectedTarget) {
      return {
        db: this.injectedDb,
        table: getTasksSchemaForTarget(this.injectedTarget).tasks,
      };
    }

    const active = getActiveDb();
    return {
      db: this.injectedDb ?? active.db,
      table: getTasksSchemaForTarget(this.injectedTarget ?? active.target)
        .tasks,
    };
  }

  async create(userId: string, input: CreateTaskInput): Promise<TaskRow> {
    const { db, table } = this.resolveDbAndTable();
    const [created] = await db
      .insert(table)
      .values({
        userId,
        title: input.title,
        description: input.description ?? null,
        dueDate: input.dueDate ?? null,
        priority: input.priority ?? "MEDIUM",
      })
      .returning();

    if (!created) {
      throw new Error("Failed to insert task row.");
    }

    return created;
  }

  async findById(userId: string, id: string): Promise<TaskRow | null> {
    const { db, table } = this.resolveDbAndTable();
    const [row] = await db
      .select()
      .from(table)
      .where(and(eq(table.id, id), eq(table.userId, userId)))
      .limit(1);

    return row ?? null;
  }

  async list(userId: string, query: ListTasksQuery): Promise<TaskRow[]> {
    const { db, table } = this.resolveDbAndTable();
    const conditions: SQL[] = [eq(table.userId, userId)];

    if (query.status === "pending") {
      conditions.push(eq(table.completed, false));
    } else if (query.status === "completed") {
      conditions.push(eq(table.completed, true));
    }

    if (query.priority) {
      conditions.push(eq(table.priority, query.priority));
    }

    if (query.dueBefore) {
      conditions.push(lte(table.dueDate, query.dueBefore));
    }

    if (query.dueAfter) {
      conditions.push(gte(table.dueDate, query.dueAfter));
    }

    if (query.q && query.q.length > 0) {
      const pattern = `%${escapeLikePattern(query.q)}%`;
      const searchFilter = or(
        ilike(table.title, pattern),
        ilike(table.description, pattern),
      );
      if (searchFilter) {
        conditions.push(searchFilter);
      }
    }

    const orderClauses: SQL[] = [];
    if (query.sortBy === "dueDate") {
      orderClauses.push(
        query.sortOrder === "asc"
          ? sql`${table.dueDate} ASC NULLS LAST`
          : sql`${table.dueDate} DESC NULLS LAST`,
      );
      orderClauses.push(desc(table.createdAt));
    } else if (query.sortBy === "priority") {
      const priorityRank = sql`CASE ${table.priority} WHEN 'HIGH' THEN 3 WHEN 'MEDIUM' THEN 2 WHEN 'LOW' THEN 1 END`;
      orderClauses.push(
        query.sortOrder === "asc" ? asc(priorityRank) : desc(priorityRank),
      );
      orderClauses.push(desc(table.createdAt));
    } else {
      orderClauses.push(
        query.sortOrder === "asc"
          ? asc(table.createdAt)
          : desc(table.createdAt),
      );
    }

    const baseQuery = db
      .select()
      .from(table)
      .where(and(...conditions))
      .orderBy(...orderClauses);

    if (query.limit !== undefined) {
      return baseQuery.limit(query.limit);
    }

    return baseQuery;
  }

  async update(
    userId: string,
    id: string,
    input: UpdateTaskInput,
  ): Promise<TaskRow | null> {
    const { db, table } = this.resolveDbAndTable();

    const patch: Partial<{
      title: string;
      description: string | null;
      dueDate: Date | null;
      priority: "LOW" | "MEDIUM" | "HIGH";
      completed: boolean;
      updatedAt: Date;
    }> = {
      updatedAt: new Date(),
    };

    if (input.title !== undefined) {
      patch.title = input.title;
    }
    if (input.description !== undefined) {
      patch.description = input.description;
    }
    if (input.dueDate !== undefined) {
      patch.dueDate = input.dueDate;
    }
    if (input.priority !== undefined) {
      patch.priority = input.priority;
    }
    if (input.completed !== undefined) {
      patch.completed = input.completed;
    }

    const [updated] = await db
      .update(table)
      .set(patch)
      .where(and(eq(table.id, id), eq(table.userId, userId)))
      .returning();

    return updated ?? null;
  }

  async delete(userId: string, id: string): Promise<boolean> {
    const { db, table } = this.resolveDbAndTable();
    const deleted = await db
      .delete(table)
      .where(and(eq(table.id, id), eq(table.userId, userId)))
      .returning({ id: table.id });

    return deleted.length > 0;
  }
}

export const taskRepository = new TaskRepository();
