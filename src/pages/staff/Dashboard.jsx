import React, { useState } from "react";
import { useTickets } from "../../hooks/useTickets";
import { Result, Heading } from "../../components/ui";
import StatCard from "../../components/StatCard";
import { TicketTable } from "../common/Complaints";
import { overdue } from "../../utils/overdue";
const tests = {
  New: (t) => ["Submitted", "Under Review"].includes(t.status),
  Assigned: (t) => t.status === "Assigned",
  "In Progress": (t) => ["In Progress", "Reopened"].includes(t.status),
  Overdue: overdue,
  Resolved: (t) => ["Resolved", "Closed"].includes(t.status),
};
export default function Staff() {
  const r = useTickets(),
    [tab, set] = useState("New");
  return (
    <>
      <Heading
        title="Department dashboard"
        subtitle="Manage your department’s maintenance tickets."
      />
      <Result resource={r}>
        {(rows) => (
          <>
            <div className="stats">
              {Object.entries(tests).map(([n, fn]) => (
                <StatCard
                  key={n}
                  label={n === "Resolved" ? "Resolved today" : n}
                  value={
                    rows.filter(
                      (t) =>
                        fn(t) &&
                        (n !== "Resolved" ||
                          t.history.some(
                            (h) =>
                              h.status === "Resolved" &&
                              new Date(h.at).toDateString() ===
                                new Date().toDateString(),
                          )),
                    ).length
                  }
                />
              ))}
            </div>
            <div className="tabs">
              {Object.keys(tests).map((n) => (
                <button
                  aria-pressed={tab === n}
                  className={tab === n ? "selected" : ""}
                  key={n}
                  onClick={() => set(n)}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="panel nopad">
              <TicketTable rows={rows.filter(tests[tab])} />
            </div>
          </>
        )}
      </Result>
    </>
  );
}
