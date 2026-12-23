import React, { useState } from "react";
import { useResource } from "../../hooks/useTickets";
import { Result, Heading, Field, Empty } from "../../components/ui";
import StatCard from "../../components/StatCard";
import Charts from "../../components/charts/DashboardCharts";
import { csv } from "../../utils/format";
function Hotspots({ items }) {
  return (
    <section className="panel">
      <h2>Recurring issue hotspots</h2>
      {items.length ? (
        <div className="scrolltable">
          <table>
            <thead>
              <tr>
                <th>Building</th>
                <th>Floor</th>
                <th>Room</th>
                <th>Tickets</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.building + r.floor + r.room}>
                  <td>{r.building}</td>
                  <td>{r.floor}</td>
                  <td>{r.room}</td>
                  <td>{r.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="No rooms with three or more tickets" />
      )}
    </section>
  );
}
export default function Dashboard() {
  const r = useResource("/admin/dashboard");
  return (
    <>
      <Heading
        title="Admin dashboard"
        subtitle="Campus-wide maintenance and service performance."
      />
      <Result resource={r}>
        {(m) => (
          <div className="stack">
            <div className="stats">
              {Object.entries({
                Total: m.total,
                Pending: m.pending,
                "In progress": m.inProgress,
                Resolved: m.resolved,
                Overdue: m.overdue,
                "Avg resolution": m.average + " h",
              }).map(([k, v]) => (
                <StatCard key={k} label={k} value={v} />
              ))}
            </div>
            <Charts m={m} />
            <Hotspots items={m.hotspots} />
          </div>
        )}
      </Result>
    </>
  );
}
export function Reports() {
  const [q, set] = useState({ from: "", to: "" }),
    r = useResource("/admin/reports", q);
  return (
    <>
      <Heading
        title="Reports"
        subtitle="Resolution times, SLA breaches and recurring campus issues."
      />
      <div className="panel filters">
        {["from", "to"].map((k) => (
          <Field label={k === "from" ? "From date" : "To date"} key={k}>
            <input
              type="date"
              min={k === "to" ? q.from : undefined}
              max={k === "from" ? q.to : undefined}
              value={q[k]}
              onChange={(e) => set({ ...q, [k]: e.target.value })}
            />
          </Field>
        ))}
      </div>
      <Result resource={r}>
        {(m) => (
          <div className="stack">
            <div className="sectionhead">
              <h2>Department performance</h2>
              <button
                onClick={() =>
                  csv("campora-report", [
                    ...m.departments.map((d) => ({
                      section: "Department",
                      name: d.department,
                      tickets: d.tickets,
                      averageHours: d.averageHours,
                      breaches: d.breaches,
                    })),
                    ...m.hotspots.map((h) => ({
                      section: "Hotspot",
                      name: h.building + " · " + h.room,
                      tickets: h.count,
                      averageHours: "",
                      breaches: "",
                    })),
                  ])
                }
              >
                Export report
              </button>
            </div>
            <div className="panel nopad scrolltable">
              <table>
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>Tickets</th>
                    <th>Avg resolution (h)</th>
                    <th>SLA breaches</th>
                  </tr>
                </thead>
                <tbody>
                  {m.departments.map((d) => (
                    <tr key={d.department}>
                      <td>{d.department}</td>
                      <td>{d.tickets}</td>
                      <td>{d.averageHours}</td>
                      <td>{d.breaches}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Hotspots items={m.hotspots} />
          </div>
        )}
      </Result>
    </>
  );
}
