import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

import DashboardClient from "@/components/DashboardClient";
import { Navbar } from "@/components/Navbar";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serializeTask } from "@/lib/task";
import type { Task } from "@/types/task";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  let initialTasks: Task[] = [];
  let initialError: string | null = null;

  try {
    const tasks = await prisma.task.findMany({
      orderBy: {
        deadline: "asc",
      },
    });
    initialTasks = tasks.map(serializeTask);
  } catch (error) {
    initialError =
      error instanceof Error
        ? error.message
        : "Could not load tasks from the database.";
  }

  return (
    <div className="min-h-screen">
      <Navbar
        userName={session.user.name ?? "Google User"}
        userEmail={session.user.email ?? ""}
      />

      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
        <DashboardClient initialTasks={initialTasks} initialError={initialError} />
      </main>
    </div>
  );
}
