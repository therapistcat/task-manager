"use client";

import { formatTaskDate, formatTaskTime } from "@/lib/date";
import type { Task } from "@/types/task";

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onToggleComplete: (task: Task) => void;
  deletingTaskId?: string | null;
  updatingTaskId?: string | null;
}

export function TaskCard({
  task,
  onEdit,
  onDelete,
  onToggleComplete,
  deletingTaskId,
  updatingTaskId,
}: TaskCardProps) {
  return (
    <article
      className={`rounded-xl border border-border bg-surface p-4 shadow-sm ${
        task.isCompleted ? "opacity-80" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-foreground">{task.title}</h3>
          <p className="mt-1 text-sm text-muted">{formatTaskDate(task.deadline)}</p>
          <p className="text-sm text-muted">{formatTaskTime(task.deadline)}</p>
        </div>

        <span
          className={`rounded-full px-2 py-1 text-xs font-medium ${
            task.isCompleted
              ? "bg-emerald-100 text-emerald-700"
              : "bg-amber-100 text-amber-700"
          }`}
        >
          {task.isCompleted ? "Completed" : "Pending"}
        </span>
      </div>

      {task.category ? (
        <p className="mt-2 text-xs font-medium uppercase tracking-wide text-accent">
          {task.category}
        </p>
      ) : null}

      {task.description ? (
        <p className="mt-3 text-sm leading-6 text-foreground/90">{task.description}</p>
      ) : (
        <p className="mt-3 text-sm italic text-muted">No description provided.</p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onToggleComplete(task)}
          disabled={updatingTaskId === task.id}
          className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-60"
        >
          {updatingTaskId === task.id
            ? "Saving..."
            : task.isCompleted
              ? "Mark Pending"
              : "Mark Complete"}
        </button>

        <button
          type="button"
          onClick={() => onEdit(task)}
          className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:border-accent hover:text-accent"
        >
          Edit
        </button>

        <button
          type="button"
          onClick={() => onDelete(task)}
          disabled={deletingTaskId === task.id}
          className="rounded-lg border border-danger/40 px-3 py-2 text-sm font-medium text-danger transition hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {deletingTaskId === task.id ? "Deleting..." : "Delete"}
        </button>
      </div>
    </article>
  );
}
