"use client";

import { useMemo, useState } from "react";

import { TaskCard } from "@/components/TaskCard";
import { TaskForm } from "@/components/TaskForm";
import { createTask, deleteTask, getTasks, updateTask } from "@/services/taskApi";
import type { Task, TaskFormInput, TaskUpdateInput } from "@/types/task";

interface DashboardClientProps {
  initialTasks: Task[];
  initialError?: string | null;
}

function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((first, second) => {
    if (first.isCompleted !== second.isCompleted) {
      return first.isCompleted ? 1 : -1;
    }

    return new Date(first.deadline).getTime() - new Date(second.deadline).getTime();
  });
}

function toUpdatePayload(task: Task, reminderMinutes: number): TaskUpdateInput {
  return {
    title: task.title,
    description: task.description ?? "",
    deadline: task.deadline,
    category: task.category ?? "",
    isCompleted: task.isCompleted,
    reminderMinutes,
  };
}

export default function DashboardClient({
  initialTasks,
  initialError = null,
}: DashboardClientProps) {
  const [tasks, setTasks] = useState<Task[]>(sortTasks(initialTasks));
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(initialError);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const hasTasks = useMemo(() => tasks.length > 0, [tasks]);

  async function handleCreate(input: TaskFormInput) {
    const createdTask = await createTask(input);
    setTasks((prev) => sortTasks([createdTask, ...prev]));
    setStatusMessage("Task created and synced to Google Calendar.");
  }

  async function handleUpdate(input: TaskFormInput) {
    if (!editingTask) {
      return;
    }

    setUpdatingTaskId(editingTask.id);
    try {
      const updatedTask = await updateTask(editingTask.id, {
        ...input,
        isCompleted: editingTask.isCompleted,
      });
      setTasks((prev) =>
        sortTasks(prev.map((task) => (task.id === updatedTask.id ? updatedTask : task))),
      );
      setEditingTask(null);
      setStatusMessage("Task updated in database and Google Calendar.");
    } finally {
      setUpdatingTaskId(null);
    }
  }

  async function handleTaskSubmit(input: TaskFormInput) {
    if (editingTask) {
      await handleUpdate(input);
      return;
    }

    await handleCreate(input);
  }

  async function handleDelete(task: Task) {
    const confirmed = window.confirm(
      `Delete "${task.title}" from the database and Google Calendar?`,
    );
    if (!confirmed) {
      return;
    }

    setDeletingTaskId(task.id);
    try {
      await deleteTask(task.id);
      setTasks((prev) => prev.filter((item) => item.id !== task.id));
      if (editingTask?.id === task.id) {
        setEditingTask(null);
      }
      setStatusMessage("Task deleted from database and Google Calendar.");
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Failed to delete task.",
      );
    } finally {
      setDeletingTaskId(null);
    }
  }

  async function handleToggleComplete(task: Task) {
    setUpdatingTaskId(task.id);
    try {
      const updatedTask = await updateTask(task.id, {
        ...toUpdatePayload(task, 10),
        isCompleted: !task.isCompleted,
      });

      setTasks((prev) =>
        sortTasks(prev.map((item) => (item.id === updatedTask.id ? updatedTask : item))),
      );
      if (editingTask?.id === updatedTask.id) {
        setEditingTask(updatedTask);
      }
      setStatusMessage(
        updatedTask.isCompleted ? "Task marked complete." : "Task marked pending.",
      );
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Failed to update task status.",
      );
    } finally {
      setUpdatingTaskId(null);
    }
  }

  async function refreshTasks() {
    setIsRefreshing(true);
    try {
      const latestTasks = await getTasks();
      setTasks(sortTasks(latestTasks));
      setStatusMessage("Task list refreshed from database.");
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Failed to refresh tasks.",
      );
    } finally {
      setIsRefreshing(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(320px,380px),1fr]">
      <TaskForm
        editingTask={editingTask}
        onSubmit={handleTaskSubmit}
        onCancelEdit={() => setEditingTask(null)}
      />

      <section className="rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground">Tasks</h2>
          <button
            type="button"
            onClick={refreshTasks}
            disabled={isRefreshing}
            className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isRefreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {statusMessage ? (
          <p className="mt-3 rounded-lg bg-background px-3 py-2 text-sm text-muted">
            {statusMessage}
          </p>
        ) : null}

        {hasTasks ? (
          <div className="mt-4 grid gap-3">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={setEditingTask}
                onDelete={handleDelete}
                onToggleComplete={handleToggleComplete}
                deletingTaskId={deletingTaskId}
                updatingTaskId={updatingTaskId}
              />
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted">
            No tasks found. Create one to store it in Supabase and sync to Google
            Calendar.
          </p>
        )}
      </section>
    </div>
  );
}
