export const routing = {
  Electrical: "Electrical Dept",
  Plumbing: "Plumbing Dept",
  "IT/Network": "IT Support",
  "Classroom Equipment": "IT Support",
  Housekeeping: "Housekeeping",
  Furniture: "Civil Maintenance",
  Hostel: "Hostel Administration",
  Other: "Admin triage",
};
export const categories = Object.keys(routing);
export const buildings = [
  "Academic Block A",
  "Academic Block B",
  "Academic Block C",
  "Library",
  "Hostel 1",
  "Hostel 2",
  "Labs",
];
export const floors = ["Ground", "1", "2"];
export function rooms(building, floor) {
  if (!buildings.includes(building) || !floors.includes(floor)) return [];
  const prefix =
    building === "Labs" || building === "Academic Block B"
      ? "Lab"
      : building.startsWith("Hostel")
        ? "Residence"
        : "Room";
  return Array.from(
    { length: 5 },
    (_, i) => prefix + " " + (floor === "Ground" ? "G" : floor) + "0" + (i + 1),
  );
}
export const statuses = [
  "Submitted",
  "Under Review",
  "Assigned",
  "In Progress",
  "Resolved",
  "Closed",
  "Reopened",
];
export const next = {
  Submitted: "Under Review",
  "Under Review": "Assigned",
  Assigned: "In Progress",
  "In Progress": "Resolved",
  Reopened: "In Progress",
};
export const priorities = ["Low", "Medium", "High", "Urgent"];
export const roles = ["user", "admin", "staff"];
export const demos = {
  user: "student@campora.demo",
  admin: "admin@campora.demo",
  staff: "staff@campora.demo",
};
export const activeTicket = (t) => !["Closed", "Resolved"].includes(t.status);
export const destination = (role) =>
  role === "admin" ? "/admin" : role === "staff" ? "/staff" : "/home";
