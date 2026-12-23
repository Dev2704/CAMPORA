import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CircleCheck, Bell } from "lucide-react";
import { useNotice } from "../../context/NotificationContext";
import { useAuth } from "../../context/AuthContext";
import { destination } from "../../data/constants";
import { Heading, Empty } from "../../components/ui";
import { time } from "../../utils/format";
export function Success() {
  const { id } = useParams();
  return (
    <section className="panel success">
      <CircleCheck size={50} />
      <h1>Complaint submitted</h1>
      <p>Your report is ready for assignment by the service desk.</p>
      <Link className="btn primary" to={"/tickets/" + id}>
        Track ticket
      </Link>
    </section>
  );
}
export function Notifications() {
  const { user } = useAuth();
  const operational = ["admin", "staff"].includes(user.role);
  const { items, read, alert } = useNotice(),
    nav = useNavigate();
  return (
    <>
      <Heading
        title="Notifications"
        subtitle="Updates on your campus tickets."
      />
      <div className="panel nopad">
        {items.length ? (
          items.map((n) => (
            <div className="notice" key={n.id}>
              <span className="tile mint">
                <Bell size={18} />
              </span>
              <button
                className="noticebody"
                onClick={async () => {
                  try {
                    await read(n.id);
                    nav("/tickets/" + n.ticketId);
                  } catch (e) {
                    alert(e.message, true);
                  }
                }}
              >
                <strong>{n.text}</strong>
                <small>
                  {operational && n.ticketId + " · "}
                  {time(n.at)}
                </small>
              </button>
              {!n.read && (
                <button
                  onClick={() =>
                    read(n.id).catch((e) => alert(e.message, true))
                  }
                >
                  Mark as read
                </button>
              )}
            </div>
          ))
        ) : (
          <Empty title="You're all caught up" />
        )}
      </div>
    </>
  );
}
export function ErrorPage({ denied }) {
  const { user } = useAuth();
  return (
    <div className="panel success">
      <h1>{denied ? "Access restricted" : "Page not found"}</h1>
      <p>
        {denied
          ? "Your role does not have access to this page."
          : "This page could not be found."}
      </p>
      <Link className="btn primary" to={user ? destination(user.role) : "/"}>
        Back to overview
      </Link>
    </div>
  );
}
