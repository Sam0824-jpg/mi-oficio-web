export type RequestActor = "owner" | "client";

const ALLOWED: Record<string, { from: string[]; actors: RequestActor[] }[]> = {
  PROPOSED: [{ from: ["PENDING"], actors: ["owner"] }],
  REJECTED: [
    { from: ["PENDING", "PROPOSED"], actors: ["owner"] },
    { from: ["PROPOSED"], actors: ["client"] },
  ],
  SCHEDULED: [{ from: ["PROPOSED"], actors: ["client"] }],
  CANCELLED: [
    { from: ["PENDING", "PROPOSED", "SCHEDULED"], actors: ["owner"] },
    { from: ["PROPOSED", "SCHEDULED"], actors: ["client"] },
  ],
  COMPLETED: [{ from: ["SCHEDULED"], actors: ["owner", "client"] }],
  ACCEPTED: [{ from: ["PENDING"], actors: ["owner"] }],
};

export function canTransitionRequest(
  from: string,
  to: string,
  actor: RequestActor
): boolean {
  if (from === to) return true;
  return (ALLOWED[to] ?? []).some(
    (rule) => rule.from.includes(from) && rule.actors.includes(actor)
  );
}
