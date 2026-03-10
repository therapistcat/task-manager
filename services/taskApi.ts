"use client";

import type { Task, TaskCreateInput, TaskUpdateInput } from "@/types/task";

interface TaskListResponse {
  tasks: Task[];
}

interface TaskResponse {
  task: Task;
}

interface ErrorResponse {
  error?: string;
}

async function parseApiResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as T | ErrorResponse;

  if (!response.ok) {
    const errorMessage =
      (payload as ErrorResponse).error ?? "Unexpected API error.";
    throw new Error(errorMessage);
  }

  return payload as T;
}

export async function getTasks(): Promise<Task[]> {
  const response = await fetch("/api/tasks", {
    method: "GET",
    cache: "no-store",
  });

  const data = await parseApiResponse<TaskListResponse>(response);
  return data.tasks;
}

export async function createTask(input: TaskCreateInput): Promise<Task> {
  const response = await fetch("/api/tasks", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const data = await parseApiResponse<TaskResponse>(response);
  return data.task;
}

export async function updateTask(id: string, input: TaskUpdateInput): Promise<Task> {
  const response = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const data = await parseApiResponse<TaskResponse>(response);
  return data.task;
}

export async function deleteTask(id: string): Promise<void> {
  const response = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const payload = (await response.json()) as ErrorResponse;
    throw new Error(payload.error ?? "Failed to delete task.");
  }
}
