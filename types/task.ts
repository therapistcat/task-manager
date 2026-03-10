export interface Task {
  id: string;
  title: string;
  description: string | null;
  deadline: string;
  isCompleted: boolean;
  category: string | null;
  googleEventId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskCreateInput {
  title: string;
  description?: string;
  deadline: string;
  category?: string;
  reminderMinutes: number;
}

export type TaskFormInput = TaskCreateInput;

export interface TaskUpdateInput {
  title: string;
  description?: string;
  deadline: string;
  category?: string;
  isCompleted: boolean;
  reminderMinutes: number;
}
