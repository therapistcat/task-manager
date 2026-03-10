"use client";

import { useEffect, useMemo, useState } from "react";

import { toLocalDateTimeInputValue } from "@/lib/date";
import type { Task, TaskFormInput } from "@/types/task";

interface TaskFormProps {
  editingTask?: Task | null;
  onSubmit: (input: TaskFormInput) => Promise<void>;
  onCancelEdit: () => void;
}

interface FormState {
  title: string;
  description: string;
  deadline: string;
  category: string;
  reminderMinutes: number;
}

const defaultFormState: FormState = {
  title: "",
  description: "",
  deadline: "",
  category: "",
  reminderMinutes: 10,
};

function toFormState(task: Task | null | undefined): FormState {
  if (!task) {
    return defaultFormState;
  }

  return {
    title: task.title,
    description: task.description ?? "",
    deadline: toLocalDateTimeInputValue(task.deadline),
    category: task.category ?? "",
    reminderMinutes: 10,
  };
}

export function TaskForm({ editingTask, onSubmit, onCancelEdit }: TaskFormProps) {
  const [formState, setFormState] = useState<FormState>(defaultFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = useMemo(() => Boolean(editingTask), [editingTask]);

  useEffect(() => {
    setFormState(toFormState(editingTask));
    setError(null);
  }, [editingTask]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const deadline = new Date(formState.deadline);
    if (Number.isNaN(deadline.getTime())) {
      setError("Please enter a valid deadline.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: formState.title.trim(),
        description: formState.description.trim(),
        deadline: formState.deadline,
        category: formState.category.trim(),
        reminderMinutes: Number(formState.reminderMinutes),
      });

      if (!isEditing) {
        setFormState(defaultFormState);
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Failed to save task.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <h2 className="text-lg font-semibold text-foreground">
        {isEditing ? "Edit Task" : "Create Task"}
      </h2>

      <form onSubmit={handleSubmit} className="mt-4 grid gap-4">
        <label className="grid gap-2">
          <span className="text-sm font-medium text-foreground">Title</span>
          <input
            required
            value={formState.title}
            onChange={(event) =>
              setFormState((prev) => ({ ...prev, title: event.target.value }))
            }
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition focus:border-accent"
            placeholder="Finish feature spec"
          />
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-medium text-foreground">Description</span>
          <textarea
            rows={3}
            value={formState.description}
            onChange={(event) =>
              setFormState((prev) => ({
                ...prev,
                description: event.target.value,
              }))
            }
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition focus:border-accent"
            placeholder="Optional details about this task"
          />
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-medium text-foreground">Deadline</span>
          <input
            required
            type="datetime-local"
            value={formState.deadline}
            onChange={(event) =>
              setFormState((prev) => ({
                ...prev,
                deadline: event.target.value,
              }))
            }
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition focus:border-accent"
          />
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-medium text-foreground">Category</span>
          <input
            value={formState.category}
            onChange={(event) =>
              setFormState((prev) => ({ ...prev, category: event.target.value }))
            }
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition focus:border-accent"
            placeholder="Work, Personal, Health..."
          />
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-medium text-foreground">
            Reminder (minutes before deadline)
          </span>
          <input
            required
            min={0}
            type="number"
            value={formState.reminderMinutes}
            onChange={(event) =>
              setFormState((prev) => ({
                ...prev,
                reminderMinutes: Number(event.target.value),
              }))
            }
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition focus:border-accent sm:max-w-[220px]"
          />
        </label>

        {error ? <p className="text-sm text-danger">{error}</p> : null}

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting
              ? "Saving..."
              : isEditing
                ? "Update Task"
                : "Create Task"}
          </button>

          {isEditing ? (
            <button
              type="button"
              onClick={onCancelEdit}
              className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground transition hover:border-accent hover:text-accent"
            >
              Cancel edit
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
