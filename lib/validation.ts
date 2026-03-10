import type { TaskCreateInput, TaskUpdateInput } from "@/types/task";

const MAX_REMINDER_MINUTES = 60 * 24 * 7;

type RawTaskPayload = Partial<
  TaskCreateInput & {
    isCompleted: boolean;
  }
>;

function parseTaskPayload(payload: unknown): {
  data?: RawTaskPayload;
  error?: string;
} {
  if (!payload || typeof payload !== "object") {
    return { error: "Invalid request body." };
  }

  const input = payload as RawTaskPayload;

  if (!input.title || typeof input.title !== "string" || !input.title.trim()) {
    return { error: "Task title is required." };
  }

  if (!input.deadline || typeof input.deadline !== "string") {
    return { error: "Deadline is required." };
  }

  const deadline = new Date(input.deadline);
  if (Number.isNaN(deadline.getTime())) {
    return { error: "Deadline must be a valid date/time." };
  }

  if (
    typeof input.description !== "string" &&
    typeof input.description !== "undefined"
  ) {
    return { error: "Description must be a string." };
  }

  if (
    typeof input.category !== "string" &&
    typeof input.category !== "undefined"
  ) {
    return { error: "Category must be a string." };
  }

  const reminder = Number(input.reminderMinutes);
  if (
    Number.isNaN(reminder) ||
    !Number.isFinite(reminder) ||
    reminder < 0 ||
    reminder > MAX_REMINDER_MINUTES
  ) {
    return {
      error: `Reminder must be between 0 and ${MAX_REMINDER_MINUTES} minutes.`,
    };
  }

  return {
    data: {
      title: input.title.trim(),
      description: input.description?.trim(),
      deadline: deadline.toISOString(),
      category: input.category?.trim(),
      reminderMinutes: Math.round(reminder),
      isCompleted: Boolean(input.isCompleted),
    },
  };
}

export function parseTaskCreateInput(payload: unknown): {
  data?: TaskCreateInput;
  error?: string;
} {
  const parsed = parseTaskPayload(payload);
  if (!parsed.data) {
    return { error: parsed.error ?? "Invalid task input." };
  }

  return {
    data: {
      title: parsed.data.title!,
      description: parsed.data.description,
      deadline: parsed.data.deadline!,
      category: parsed.data.category,
      reminderMinutes: parsed.data.reminderMinutes!,
    },
  };
}

export function parseTaskUpdateInput(payload: unknown): {
  data?: TaskUpdateInput;
  error?: string;
} {
  const parsed = parseTaskPayload(payload);
  if (!parsed.data) {
    return { error: parsed.error ?? "Invalid task input." };
  }

  return {
    data: {
      title: parsed.data.title!,
      description: parsed.data.description,
      deadline: parsed.data.deadline!,
      category: parsed.data.category,
      reminderMinutes: parsed.data.reminderMinutes!,
      isCompleted: Boolean(parsed.data.isCompleted),
    },
  };
}
