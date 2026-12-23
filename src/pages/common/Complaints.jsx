import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Search, Download } from "lucide-react";
import { Heading, Field, Result, Empty } from "../../components/ui";
import TicketCard from "../../components/TicketCard";
import StatusBadge from "../../components/StatusBadge";
import PriorityBadge from "../../components/PriorityBadge";
import { useAuth } from "../../context/AuthContext";
import { useTickets, useResource } from "../../hooks/useTickets";
import {
  categories,
  statuses,
  buildings,
  priorities,
} from "../../data/constants";
import { age, csv } from "../../utils/format";
import { overdue } from "../../utils/overdue";
export function TicketTable({ rows }) {
  return rows.length ? (
    <div className="scrolltable">
      <table>
        <thead>
          <tr>
            {["Ticket", "Location", "Priority", "Age", "Status", ""].map(
              (k, i) => (
                <th key={i}>{k}</th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id}>
              <td>
                <small>{t.id}</small>
                <strong>{t.title}</strong>
              </td>
              <td>
                {t.building || "See description"}
                <small>{t.room}</small>
              </td>
              <td>
                <PriorityBadge value={t.priority} />
              </td>
              <td>{age(t.createdAt)}</td>
              <td>
                <StatusBadge value={t.status} />
                {overdue(t) && <span className="badge urgent">Overdue</span>}
              </td>
              <td>
                <Link to={"/tickets/" + t.id}>Open</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty />
  );
}
function OtherTickets() {
  const summary = useResource("/complaints/other-summary");
  const otherTickets = useResource("/complaints/other");
  return (
    <Result resource={summary}>
      {(data) =>
        data.total === 0 ? (
          <Empty title="No other tickets" />
        ) : (
          <>
            <div className="sectionhead">
              <h2>{data.total} other tickets</h2>
            </div>
            <Result resource={otherTickets}>
              {(rows) => (
                <div className="stack">
                  {rows.map((t, i) => (
                    <article className="panel" key={i}>
                      <div className="sectiontitle">
                        <h3>{t.title}</h3>
                        <StatusBadge value={t.status} />
                      </div>
                      <p>{t.description}</p>
                      {t.building && (
                        <small>
                          {[t.building, t.floor && "Floor " + t.floor, t.room]
                            .filter(Boolean)
                            .join(" · ")}
                        </small>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </Result>
            <div className="chartgrid mt-4">
              {[
                ["Category", data.byCategory],
                ["Status", data.byStatus],
              ].map(([label, rows]) => (
                <section className="panel" key={label}>
                  <h2>By {label.toLowerCase()}</h2>
                  <table>
                    <thead>
                      <tr>
                        <th>{label}</th>
                        <th>Tickets</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.label}>
                          <td>{r.label}</td>
                          <td>{r.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              ))}
            </div>
          </>
        )
      }
    </Result>
  );
}
export default function Complaints() {
  const { user } = useAuth(),
    admin = user.role === "admin",
    reporter = user.role === "user",
    [section, setSection] = useState("My tickets"),
    [q, set] = useState({}),
    [sort, setSort] = useState("newest"),
    [page, paginate] = useState(0),
    r = useTickets(q),
    deps = useResource(admin ? "/admin/departments" : null);
  function change(k, v) {
    set({ ...q, [k]: v });
    paginate(0);
  }
  function filter(label, k, options) {
    return (
      <Field label={label}>
        <select value={q[k] || ""} onChange={(e) => change(k, e.target.value)}>
          <option value="">All</option>
          {options.map((o) => (
            <option key={o.id || o} value={o.id || o}>
              {o.name || o}
            </option>
          ))}
        </select>
      </Field>
    );
  }
  return (
    <>
      <Heading
        title={
          admin ? "All complaints" : reporter ? "Tickets" : "Department tickets"
        }
        action={
          reporter && (
            <Link className="btn primary" to="/submit">
              Submit complaint
            </Link>
          )
        }
      />
      {reporter && (
        <div className="tabs" role="group" aria-label="Ticket views">
          {["My tickets", "Other tickets"].map((label) => (
            <button
              key={label}
              type="button"
              className={label === section ? "selected" : ""}
              aria-pressed={section === label}
              onClick={() => setSection(label)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {reporter && section === "Other tickets" ? (
        <OtherTickets />
      ) : (
        <>
          <div className="panel filters">
            <Field label="Search">
              <input
                value={q.search || ""}
                onChange={(e) => change("search", e.target.value)}
                placeholder={reporter ? "Title or room" : "Title, ID or room"}
              />
            </Field>
            {filter("Status", "status", statuses)}
            {filter("Category", "category", categories)}
            {filter("Priority", "priority", priorities)}
            {admin && (
              <>
                {filter("Building", "building", buildings)}
                {filter("Department", "departmentId", deps.data || [])}
                {["from", "to"].map((k) => (
                  <Field key={k} label={k === "from" ? "From date" : "To date"}>
                    <input
                      type="date"
                      value={q[k] || ""}
                      onChange={(e) => change(k, e.target.value)}
                    />
                  </Field>
                ))}
              </>
            )}
            <Field label="Sort by">
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="newest">Newest first</option>
                <option value="priority">Highest priority</option>
              </select>
            </Field>
          </div>
          <Result resource={r}>
            {(data) => {
              const rows = [...data].sort((a, b) =>
                sort === "priority"
                  ? priorities.indexOf(b.priority) -
                      priorities.indexOf(a.priority) ||
                    b.createdAt.localeCompare(a.createdAt)
                  : b.createdAt.localeCompare(a.createdAt),
              );
              return (
                <>
                  <div className="sectionhead">
                    <h2>{rows.length} tickets</h2>
                    {admin && (
                      <button
                        disabled={!rows.length}
                        onClick={() =>
                          csv(
                            "campora-complaints",
                            rows.map(
                              ({
                                id,
                                title,
                                status,
                                category,
                                building,
                                floor,
                                room,
                                priority,
                                createdAt,
                                departmentId,
                              }) => ({
                                id,
                                title,
                                status,
                                category,
                                building,
                                floor,
                                room,
                                priority,
                                createdAt,
                                departmentId,
                              }),
                            ),
                          )
                        }
                      >
                        <Download size={16} /> Export CSV
                      </button>
                    )}
                  </div>
                  <div className="panel nopad">
                    {reporter ? (
                      rows.length ? (
                        rows.map((t) => <TicketCard key={t.id} t={t} />)
                      ) : (
                        <Empty />
                      )
                    ) : (
                      <TicketTable
                        rows={rows.slice(page * 10, page * 10 + 10)}
                      />
                    )}
                  </div>
                  {!reporter && rows.length > 10 && (
                    <div className="pager">
                      <button
                        disabled={!page}
                        onClick={() => paginate(page - 1)}
                      >
                        Previous
                      </button>{" "}
                      Page {page + 1} of {Math.ceil(rows.length / 10)}{" "}
                      <button
                        disabled={(page + 1) * 10 >= rows.length}
                        onClick={() => paginate(page + 1)}
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              );
            }}
          </Result>
        </>
      )}
    </>
  );
}
