export type AgendaViewMode = "DAY" | "MONTH";

export type ScheduledService = {
  id: number;
  description: string;
  scheduledDate: string;
  status: string;
  clientId?: number;
  client: { name: string; email: string };
  oficio: { titulo: string };
  notificationPreferences?: string | null;
};
