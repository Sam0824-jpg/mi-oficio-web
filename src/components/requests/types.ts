export interface ServiceRequest {
  id: number;
  description: string;
  status: string;
  createdAt: string;
  proposedDates?: string;
  scheduledDate?: string;
  oficio: { titulo: string };
  client: { name: string; email: string };
}

export type RequestRole = "USER" | "OWNER";
