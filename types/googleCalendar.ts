export interface GoogleCalendarEvent {
  id: string;
}

export interface GoogleCalendarEventPayload {
  summary: string;
  description: string;
  start: {
    dateTime: string;
  };
  end: {
    dateTime: string;
  };
  reminders: {
    useDefault: boolean;
    overrides: Array<{
      method: "popup";
      minutes: number;
    }>;
  };
}
