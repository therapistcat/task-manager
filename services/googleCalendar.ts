import type { GoogleCalendarEvent, GoogleCalendarEventPayload } from "@/types/googleCalendar";
import type { TaskCreateInput, TaskUpdateInput } from "@/types/task";

const GOOGLE_CALENDAR_EVENTS_URL =
  "https://www.googleapis.com/calendar/v3/calendars/primary/events";
const DEFAULT_EVENT_DURATION_MINUTES = 60;

interface GoogleCalendarApiError {
  error?: {
    message?: string;
  };
}

function buildGoogleEventPayload(task: TaskCreateInput | TaskUpdateInput): GoogleCalendarEventPayload {
  const deadline = new Date(task.deadline);
  if (Number.isNaN(deadline.getTime())) {
    throw new Error("Invalid deadline value.");
  }

  const endDateTime = new Date(
    deadline.getTime() + DEFAULT_EVENT_DURATION_MINUTES * 60 * 1000,
  );

  const descriptionParts = [task.description?.trim() ?? ""];
  if (task.category?.trim()) {
    descriptionParts.push(`Category: ${task.category.trim()}`);
  }

  return {
    summary: task.title,
    description: descriptionParts.filter(Boolean).join("\n"),
    start: { dateTime: deadline.toISOString() },
    end: { dateTime: endDateTime.toISOString() },
    reminders: {
      useDefault: false,
      overrides: [{ method: "popup", minutes: task.reminderMinutes }],
    },
  };
}

async function googleCalendarRequest<T>(
  url: string,
  accessToken: string,
  init: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Google Calendar request failed with status ${response.status}.`;

    try {
      const errorBody = (await response.json()) as GoogleCalendarApiError;
      if (errorBody.error?.message) {
        message = errorBody.error.message;
      }
    } catch {
      // Keep fallback message.
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function createEvent(
  accessToken: string,
  task: TaskCreateInput,
): Promise<string> {
  const payload = buildGoogleEventPayload(task);
  const createdEvent = await googleCalendarRequest<GoogleCalendarEvent>(
    GOOGLE_CALENDAR_EVENTS_URL,
    accessToken,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );

  if (!createdEvent.id) {
    throw new Error("Google Calendar did not return an event ID.");
  }

  return createdEvent.id;
}

export async function updateEvent(
  accessToken: string,
  eventId: string,
  task: TaskUpdateInput,
): Promise<void> {
  const payload = buildGoogleEventPayload(task);
  await googleCalendarRequest<GoogleCalendarEvent>(
    `${GOOGLE_CALENDAR_EVENTS_URL}/${encodeURIComponent(eventId)}`,
    accessToken,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteEvent(
  accessToken: string,
  eventId: string,
): Promise<void> {
  await googleCalendarRequest<void>(
    `${GOOGLE_CALENDAR_EVENTS_URL}/${encodeURIComponent(eventId)}`,
    accessToken,
    { method: "DELETE" },
  );
}
