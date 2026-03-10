import type { Task as PrismaTask } from "@prisma/client";

import type { Task } from "@/types/task";

export function serializeTask(task: PrismaTask): Task {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    deadline: task.deadline.toISOString(),
    isCompleted: task.isCompleted,
    category: task.category,
    googleEventId: task.googleEventId,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}
