import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

import { getGoogleAccessToken, authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serializeTask } from "@/lib/task";
import { parseTaskCreateInput } from "@/lib/validation";
import { createEvent, deleteEvent } from "@/services/googleCalendar";

function unauthorizedResponse() {
  return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
}

function normalizeOptional(value?: string): string | null {
  if (!value || !value.trim()) {
    return null;
  }

  return value.trim();
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return unauthorizedResponse();
  }

  try {
    const tasks = await prisma.task.findMany({
      orderBy: {
        deadline: "asc",
      },
    });

    return NextResponse.json({ tasks: tasks.map(serializeTask) });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch tasks.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return unauthorizedResponse();
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = parseTaskCreateInput(payload);
  if (!parsed.data) {
    return NextResponse.json(
      { error: parsed.error ?? "Invalid task input." },
      { status: 400 },
    );
  }

  let createdEventId: string | null = null;
  let accessToken: string | null = null;

  try {
    accessToken = await getGoogleAccessToken(session.user.id);
    createdEventId = await createEvent(accessToken, parsed.data);

    const task = await prisma.task.create({
      data: {
        title: parsed.data.title,
        description: normalizeOptional(parsed.data.description),
        deadline: new Date(parsed.data.deadline),
        category: normalizeOptional(parsed.data.category),
        googleEventId: createdEventId,
      },
    });

    return NextResponse.json({ task: serializeTask(task) }, { status: 201 });
  } catch (error) {
    // If DB write fails after creating the Google event, roll back the event.
    if (createdEventId && accessToken) {
      try {
        await deleteEvent(accessToken, createdEventId);
      } catch {
        // Ignore rollback failure and return the primary error.
      }
    }

    const message =
      error instanceof Error ? error.message : "Failed to create task.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
