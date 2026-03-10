import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

import { getGoogleAccessToken, authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serializeTask } from "@/lib/task";
import { parseTaskUpdateInput } from "@/lib/validation";
import { deleteEvent, updateEvent } from "@/services/googleCalendar";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

function unauthorizedResponse() {
  return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
}

function normalizeOptional(value?: string): string | null {
  if (!value || !value.trim()) {
    return null;
  }

  return value.trim();
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return unauthorizedResponse();
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Task ID is required." }, { status: 400 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = parseTaskUpdateInput(payload);
  if (!parsed.data) {
    return NextResponse.json(
      { error: parsed.error ?? "Invalid task input." },
      { status: 400 },
    );
  }

  try {
    const existingTask = await prisma.task.findUnique({
      where: { id },
    });

    if (!existingTask) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }

    // Requirement order: update DB first, then sync corresponding Google event.
    const updatedTask = await prisma.task.update({
      where: { id },
      data: {
        title: parsed.data.title,
        description: normalizeOptional(parsed.data.description),
        deadline: new Date(parsed.data.deadline),
        category: normalizeOptional(parsed.data.category),
        isCompleted: parsed.data.isCompleted,
      },
    });

    if (existingTask.googleEventId) {
      const accessToken = await getGoogleAccessToken(session.user.id);
      await updateEvent(accessToken, existingTask.googleEventId, parsed.data);
    }

    return NextResponse.json({ task: serializeTask(updatedTask) });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update task and sync Google Calendar.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return unauthorizedResponse();
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Task ID is required." }, { status: 400 });
  }

  try {
    const existingTask = await prisma.task.findUnique({
      where: { id },
    });

    if (!existingTask) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }

    // Requirement order: delete DB first, then delete linked Google event.
    await prisma.task.delete({
      where: { id },
    });

    if (existingTask.googleEventId) {
      const accessToken = await getGoogleAccessToken(session.user.id);
      await deleteEvent(accessToken, existingTask.googleEventId);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to delete task and sync Google Calendar.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
