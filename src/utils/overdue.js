import { activeTicket } from "../data/constants.js";
export const sla = { Urgent: 24, High: 48, Medium: 72, Low: 120 };
export function overdue(t) {
  return (
    activeTicket(t) &&
    (Date.now() - Date.parse(t.createdAt)) / 36e5 > sla[t.priority]
  );
}
