import React from "react";
import { Link } from "react-router-dom";
import { Plus, Bell, Rows3, Sparkle } from "lucide-react";
import { Result, Empty } from "../../components/ui";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { useTickets } from "../../hooks/useTickets";
import { date } from "../../utils/format";
import { overdue } from "../../utils/overdue";
const shortcuts = [
  [Plus, "Submit Complaint", "/submit"],
  [Rows3, "Track Requests", "/complaints"],
  [Bell, "Notifications", "/notifications"],
  [Sparkle, "Campus Assistant", "/assistant"],
];
function Dashboard({ rows, guest = false }) {
  const recent = [...rows]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 4);
  const count = (...states) =>
    rows.filter((t) => states.includes(t.status)).length;
  const metrics = {
    "Total Requests": rows.length,
    "In Progress": count("In Progress", "Assigned"),
    Resolved: count("Resolved", "Closed"),
    "Pending Review": count("Submitted", "Under Review", "Reopened"),
  };
  return (
    <>
      <dl className="metrics">
        {Object.entries(metrics).map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="desk-columns">
        <section className="desk-panel">
          <header>
            <h2>{guest ? "Sample Complaints" : "My Recent Complaints"}</h2>
            <Link to={guest ? "/login" : "/complaints"}>View all →</Link>
          </header>
          {recent.length ? (
            <div className="desk-list">
              <div className="desk-line">
                <span>Date</span>
                <span>Issue</span>
                <span>Status</span>
              </div>
              {recent.map((t) => (
                <Link
                  key={t.id}
                  className="desk-line"
                  to={guest ? "/login" : "/tickets/" + t.id}
                >
                  <time dateTime={t.createdAt}>{date(t.createdAt)}</time>
                  <span>{t.title}</span>
                  <span>
                    <StatusBadge value={t.status} />
                    {overdue(t) && (
                      <span className="badge urgent">Overdue</span>
                    )}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <Empty title="No complaints yet">
              <Link to="/submit">Submit your first complaint</Link>
            </Empty>
          )}
        </section>
        <section className="desk-panel">
          <h2>Quick Actions</h2>
          <div className="desk-links">
            {shortcuts.map(([Icon, label, path]) => (
              <Link key={path} to={path}>
                <Icon size={15} />
                {label}
              </Link>
            ))}
          </div>
          <div className="desk-news">
            <h3>Campus announcements</h3>
            <p>No new announcements from IIST Indore.</p>
          </div>
        </section>
      </div>
    </>
  );
}
function Personal() {
  const resource = useTickets();
  return (
    <Result resource={resource}>{(rows) => <Dashboard rows={rows} />}</Result>
  );
}
export default function Overview() {
  const { user } = useAuth();
  return (
    <div className="desk">
      <header className="desk-head">
        <div>
          <div className="eyeline">CAMPUS OPERATIONS</div>
          <h1>
            {user
              ? "Good day, " + user.name.split(" ")[0]
              : "Welcome to CAMPORA"}
          </h1>
          <p>
            {user
              ? "Here is your CAMPORA workspace overview."
              : "Report. Track. Resolve. Log in to view your campus requests."}
          </p>
        </div>
        <span>{user ? "User workspace" : "Demo workspace"}</span>
      </header>
      {user ? (
        <Personal />
      ) : (
        <Dashboard
          guest
          rows={[
            {
              id: "example",
              title: "Projector not working",
              status: "Submitted",
              createdAt: new Date().toISOString(),
            },
          ]}
        />
      )}
    </div>
  );
}
export function Assistant() {
  return (
    <section className="desk-panel guide">
      <h1>Campus Assistant</h1>
      <p>Choose a question for help with your request.</p>
      {[
        [
          "How do I report an issue?",
          "Enter a short title, select the building, floor and room, then describe what happened. You can capture evidence with your camera.",
          0,
        ],
        [
          "Where can I check progress?",
          "Open My Tickets and select your complaint to see its timeline, comments and latest status.",
          1,
        ],
        [
          "How do I know when work is complete?",
          "Check notifications for a resolution update. Open the complaint to confirm the fix or reopen it with a reason.",
          2,
        ],
        [
          "Who decides priority?",
          "The administrator or department staff set priority when assigning your complaint. Add a comment to your ticket if conditions change.",
          1,
        ],
      ].map(([question, answer, index]) => (
        <details key={question}>
          <summary>{question}</summary>
          <p>{answer}</p>
          <Link to={shortcuts[index][2]}>{shortcuts[index][1]} →</Link>
        </details>
      ))}
    </section>
  );
}
