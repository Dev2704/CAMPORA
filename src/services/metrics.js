import { statuses, categories, buildings } from "../data/constants.js";
import { overdue, sla } from "../utils/overdue.js";
export function filterTickets(rows, q = {}) {
  return rows.filter(
    (t) =>
      ["status", "category", "building", "departmentId", "priority"].every(
        (k) => !q[k] || q[k] === t[k],
      ) &&
      (!q.search ||
        [t.title, t.id, t.room]
          .join(" ")
          .toLowerCase()
          .includes(q.search.toLowerCase())) &&
      (!q.from || t.createdAt.slice(0, 10) >= q.from) &&
      (!q.to || t.createdAt.slice(0, 10) <= q.to),
  );
}
export function metrics(rows, depts) {
  const resolvedAt = (t) =>
    [...t.history].reverse().find((h) => h.status === "Resolved")?.at;
  const duration = (t) =>
    (Date.parse(resolvedAt(t)) - Date.parse(t.createdAt)) / 36e5;
  const done = rows.filter((t) => ["Resolved", "Closed"].includes(t.status)),
    avg = (list) =>
      list.length
        ? Number(
            (list.reduce((a, t) => a + duration(t), 0) / list.length).toFixed(
              1,
            ),
          )
        : 0;
  const countBy = (field, values) =>
    values.map((name) => ({
      name,
      value: rows.filter((t) => t[field] === name).length,
    }));
  const locations = {};
  for (const t of rows) {
    if (!t.room || !t.building) continue;
    const key = [t.building, t.floor, t.room].join("|");
    locations[key] ??= {
      building: t.building,
      floor: t.floor,
      room: t.room,
      count: 0,
    };
    locations[key].count++;
  }
  return {
    total: rows.length,
    pending: rows.filter((t) =>
      ["Submitted", "Under Review", "Assigned"].includes(t.status),
    ).length,
    inProgress: rows.filter((t) => t.status === "In Progress").length,
    resolved: done.length,
    overdue: rows.filter(overdue).length,
    average: avg(done),
    byStatus: countBy("status", statuses),
    byCategory: countBy("category", categories),
    byBuilding: countBy("building", buildings),
    trend: Array.from({ length: 30 }, (_, i) => {
      const day = new Date(Date.now() - (29 - i) * 864e5)
        .toISOString()
        .slice(0, 10);
      return {
        name: day.slice(5),
        value: rows.filter((t) => t.createdAt.startsWith(day)).length,
      };
    }),
    hotspots: Object.values(locations)
      .filter((h) => h.count >= 3)
      .sort((a, b) => b.count - a.count),
    departments: depts.map((d) => {
      const group = rows.filter((t) => t.departmentId === d.id);
      return {
        department: d.name,
        tickets: group.length,
        averageHours: avg(done.filter((t) => t.departmentId === d.id)),
        breaches: group.filter(
          (t) => overdue(t) || duration(t) > sla[t.priority],
        ).length,
      };
    }),
  };
}
