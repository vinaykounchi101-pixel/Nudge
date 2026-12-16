// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DeleteTaskDialog } from "@/features/tasks/components/DeleteTaskDialog";
import { TaskFilters } from "@/features/tasks/components/TaskFilters";
import { TaskForm } from "@/features/tasks/components/TaskForm";
import { TaskItem } from "@/features/tasks/components/TaskItem";
import { TaskList } from "@/features/tasks/components/TaskList";
import type { ListTasksFilters, TaskDto } from "@/features/tasks/types/task";

afterEach(() => {
  cleanup();
});

function makeTask(overrides: Partial<TaskDto> = {}): TaskDto {
  return {
    id: "550e8400-e29b-41d4-a716-446655440000",
    userId: "local-user",
    title: "Review architecture",
    description: "Check Phase 1B UI",
    completed: false,
    dueDate: "2099-01-01T12:00:00.000Z",
    priority: "MEDIUM",
    createdAt: "2026-12-16T00:00:00.000Z",
    updatedAt: "2026-12-16T00:00:00.000Z",
    ...overrides,
  };
}

describe("Classic TODO UI components (FR-UI-001..007)", () => {
  it("renders TaskList loading, error with retry, and empty states (FR-UI-006)", () => {
    const onRetry = vi.fn();
    const onCreateFirst = vi.fn();

    const { rerender } = render(
      <TaskList
        tasks={[]}
        isLoading={true}
        errorMessage={null}
        hasActiveFilters={false}
        busyTaskId={null}
        onRetry={onRetry}
        onCreateFirst={onCreateFirst}
        onToggleComplete={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByRole("status", { name: "Loading tasks" })).toBeTruthy();

    rerender(
      <TaskList
        tasks={[]}
        isLoading={false}
        errorMessage="Network error"
        hasActiveFilters={false}
        busyTaskId={null}
        onRetry={onRetry}
        onCreateFirst={onCreateFirst}
        onToggleComplete={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByRole("alert").textContent).toContain("Network error");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(
      <TaskList
        tasks={[]}
        isLoading={false}
        errorMessage={null}
        hasActiveFilters={false}
        busyTaskId={null}
        onRetry={onRetry}
        onCreateFirst={onCreateFirst}
        onToggleComplete={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText("No tasks yet")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Add a task" }));
    expect(onCreateFirst).toHaveBeenCalledTimes(1);
  });

  it("highlights overdue pending tasks and triggers item actions (FR-UI-001, FR-UI-004)", () => {
    const overdueTask = makeTask({
      dueDate: "2020-01-01T10:00:00.000Z",
      priority: "HIGH",
      completed: false,
    });
    const onToggle = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();

    const { rerender } = render(
      <ul>
        <TaskItem
          task={overdueTask}
          onToggleComplete={onToggle}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </ul>,
    );

    const item = screen.getByTestId(`task-item-${overdueTask.id}`);
    expect(item.getAttribute("data-overdue")).toBe("true");
    expect(screen.getByText("Overdue")).toBeTruthy();
    expect(screen.getByText("High")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: `Complete "${overdueTask.title}"`,
      }),
    );
    expect(onToggle).toHaveBeenCalledWith(overdueTask);

    fireEvent.click(
      screen.getByRole("button", { name: `Edit "${overdueTask.title}"` }),
    );
    expect(onEdit).toHaveBeenCalledWith(overdueTask);

    fireEvent.click(
      screen.getByRole("button", { name: `Delete "${overdueTask.title}"` }),
    );
    expect(onDelete).toHaveBeenCalledWith(overdueTask);

    // Completed tasks are not highlighted as overdue
    rerender(
      <ul>
        <TaskItem
          task={{ ...overdueTask, completed: true }}
          onToggleComplete={onToggle}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </ul>,
    );
    expect(item.getAttribute("data-overdue")).toBe("false");
  });

  it("validates TaskForm title and submits valid task creation (FR-UI-002)", async () => {
    const onCreate = vi.fn().mockResolvedValue(undefined);
    render(
      <TaskForm
        open={true}
        task={null}
        isSubmitting={false}
        serverError={null}
        onClose={vi.fn()}
        onCreate={onCreate}
        onUpdate={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Create task" }));
    expect(screen.getByRole("alert").textContent).toContain(
      "Title is required.",
    );
    expect(onCreate).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Title/i), {
      target: { value: "Buy coffee beans" },
    });
    fireEvent.change(screen.getByLabelText("Priority"), {
      target: { value: "HIGH" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create task" }));

    expect(onCreate).toHaveBeenCalledWith({
      title: "Buy coffee beans",
      description: null,
      priority: "HIGH",
      dueDate: null,
    });
  });

  it("requires confirmation in DeleteTaskDialog before deleting (FR-UI-005)", () => {
    const task = makeTask();
    const onCancel = vi.fn();
    const onConfirm = vi.fn().mockResolvedValue(undefined);

    render(
      <DeleteTaskDialog
        task={task}
        isDeleting={false}
        errorMessage={null}
        onCancel={onCancel}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByRole("dialog").textContent).toContain(task.title);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onConfirm).toHaveBeenCalledWith(task);
  });

  it("updates filters in TaskFilters (FR-UI-003)", () => {
    const onChange = vi.fn();
    const filters: ListTasksFilters = {
      status: "all",
      priority: "ALL",
      q: "",
      sortBy: "createdAt",
      sortOrder: "desc",
    };

    render(<TaskFilters filters={filters} onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Pending" }));
    expect(onChange).toHaveBeenCalledWith({ ...filters, status: "pending" });

    fireEvent.change(screen.getByLabelText("Search tasks"), {
      target: { value: "milk" },
    });
    expect(onChange).toHaveBeenCalledWith({ ...filters, q: "milk" });
  });

  it("handles rejected TaskForm submission without unhandled rejection and prevents duplicate submits (AUD-CLASSIC-02)", async () => {
    const onCreate = vi.fn().mockRejectedValue(new Error("Server error"));
    const { rerender } = render(
      <TaskForm
        open={true}
        task={null}
        isSubmitting={false}
        serverError={null}
        onClose={vi.fn()}
        onCreate={onCreate}
        onUpdate={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Title/i), {
      target: { value: "Resilient task" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create task" }));
    await Promise.resolve();
    expect(onCreate).toHaveBeenCalledTimes(1);

    rerender(
      <TaskForm
        open={true}
        task={null}
        isSubmitting={true}
        serverError={null}
        onClose={vi.fn()}
        onCreate={onCreate}
        onUpdate={vi.fn()}
      />,
    );
    fireEvent.submit(
      screen.getByRole("button", { name: "Creating..." }).closest("form")!,
    );
    expect(onCreate).toHaveBeenCalledTimes(1);
  });
});
