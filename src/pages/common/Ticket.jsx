import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { MapPin, Star } from "lucide-react";
import { useResource } from "../../hooks/useTickets";
import { useAuth } from "../../context/AuthContext";
import { useNotice } from "../../context/NotificationContext";
import { api } from "../../services/api";
import { loadFile } from "../../services/media";
import { next, priorities } from "../../data/constants";
import { time } from "../../utils/format";
import { overdue } from "../../utils/overdue";
import StatusBadge from "../../components/StatusBadge";
import PriorityBadge from "../../components/PriorityBadge";
import Timeline from "../../components/Timeline";
import FileUploader from "../../components/FileUploader";
import { Result, Modal, Field } from "../../components/ui";
function GalleryItem({ file }) {
  const [src, set] = useState(""),
    [show, toggle] = useState(false);
  useEffect(() => {
    let live = true,
      url;
    loadFile(file)
      .then((v) => {
        url = v;
        if (live) set(v);
        else if (v.startsWith("blob:")) URL.revokeObjectURL(v);
      })
      .catch(() => set(""));
    return () => {
      live = false;
      if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
    };
  }, [file]);
  if (!src) return <small>{file.name} · Preview unavailable</small>;
  if (file.type.startsWith("video"))
    return <video className="gallerymedia" controls src={src} />;
  return (
    <>
      <button className="imagebtn" onClick={() => toggle(true)}>
        <img src={src} alt={file.name} />
      </button>
      {show && (
        <Modal title={file.name} onClose={() => toggle(false)}>
          <img className="lightbox" src={src} alt={file.name} />
        </Modal>
      )}
    </>
  );
}
function Detail({ t, refresh }) {
  const { user } = useAuth(),
    { alert, refresh: sync } = useNotice(),
    admin = user.role === "admin",
    staff = user.role === "staff",
    owner = t.reporterId === user.id,
    depts = useResource(admin ? "/admin/departments" : null),
    users = useResource(admin ? "/admin/users" : null);
  const [department, setDept] = useState(t.departmentId),
    [priority, setPriority] = useState(t.priority || ""),
    [tech, setTech] = useState(t.staffId || ""),
    [remarks, setRemarks] = useState(""),
    [reason, setReason] = useState(""),
    [comment, setComment] = useState(""),
    [rating, setRating] = useState(t.feedback?.rating || 0),
    [feedback, setFeedback] = useState(t.feedback?.text || ""),
    [files, setFiles] = useState([]),
    [busy, setBusy] = useState(false),
    [progress, setProgress] = useState(0);
  const operational = admin || staff,
    transition = t.status === "Resolved" && admin ? "Closed" : next[t.status],
    technicians = admin
      ? (users.data || []).filter(
          (u) =>
            u.role === "staff" && u.active && u.departmentId === department,
        )
      : t.technicians || [];
  async function act(action, data, message) {
    if (busy) return;
    setBusy(true);
    try {
      await api(
        ["status", "assign"].includes(action) ? "PATCH" : "POST",
        "/complaints/" + t.id + "/" + action,
        data,
        {},
        setProgress,
      );
      await sync();
      alert(message);
      refresh();
    } catch (e) {
      alert(e.message, true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Link className="backlink" to="/complaints">
        All my workspace tickets
      </Link>
      <div className="heading">
        <div>
          {operational && <small className="ticketid">{t.id}</small>}
          <h1>{t.title}</h1>
          <div className="actions">
            <StatusBadge value={t.status} />
            <PriorityBadge value={t.priority} />
            {overdue(t) && <span className="badge urgent">Overdue</span>}
            {t.confirmed && (
              <span className="badge resolved">Reporter confirmed</span>
            )}
          </div>
        </div>
      </div>
      <div className="detailgrid">
        <div className="stack">
          <section className="panel">
            <h2>Complaint details</h2>
            <p>{t.description}</p>
            <dl className="facts">
              {Object.entries({
                Location: t.building
                  ? t.building + " · Floor " + t.floor + " · " + t.room
                  : "See description",
                Category: t.category,
                Department: t.department,
                Technician: t.staff || "Unassigned",
                Reported: time(t.createdAt),
                Reporters: t.reporters.length,
              }).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            {[
              ["Attachments", t.attachments],
              ["Resolution proof", t.proof],
            ].map(
              ([title, items]) =>
                items?.length > 0 && (
                  <div key={title}>
                    <h3>{title}</h3>
                    <div className="previews">
                      {items.map((f, i) => (
                        <GalleryItem file={f} key={i} />
                      ))}
                    </div>
                  </div>
                ),
            )}
          </section>
          {owner && t.status === "Resolved" && (
            <section className="panel">
              <h2>Review resolution</h2>
              <p>
                {t.confirmed
                  ? "You confirmed this resolution. An admin can now close the ticket."
                  : "Review the remarks and resolution proof."}
              </p>
              {!t.confirmed && (
                <button
                  disabled={busy}
                  className="primary"
                  onClick={() =>
                    act(
                      "status",
                      { status: "Confirmed", remarks: "Reporter confirmed." },
                      "Resolution confirmed.",
                    )
                  }
                >
                  Confirm resolution
                </button>
              )}
              <Field label="Reason for reopening">
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </Field>
              <button
                disabled={busy || !reason.trim()}
                onClick={() =>
                  act(
                    "status",
                    { status: "Reopened", remarks: reason },
                    "Ticket reopened.",
                  )
                }
              >
                Reopen
              </button>
            </section>
          )}
          {owner && t.status === "Closed" && (
            <section className="panel">
              <h2>Rate the resolution</h2>
              <div className="actions stars">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    aria-label={n + " stars"}
                    aria-pressed={n === rating}
                    key={n}
                    onClick={() => setRating(n)}
                  >
                    <Star fill={n <= rating ? "currentColor" : "none"} />
                  </button>
                ))}
              </div>
              <Field label="Feedback">
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                />
              </Field>
              <button
                disabled={busy || !rating}
                onClick={() =>
                  act("feedback", { rating, text: feedback }, "Feedback saved.")
                }
              >
                Save feedback
              </button>
            </section>
          )}
          {operational && (
            <section className="panel formstack">
              <h2>Ticket management</h2>
              {admin && (
                <Field label="Department">
                  <select
                    value={department}
                    onChange={(e) => {
                      setDept(e.target.value);
                      setTech("");
                    }}
                  >
                    {(depts.data || []).map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              <Field label="Assignment priority">
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="">Choose priority</option>
                  {priorities.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </Field>
              <Field label="Technician">
                <select value={tech} onChange={(e) => setTech(e.target.value)}>
                  <option value="">Unassigned</option>
                  {technicians.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </Field>
              <div>
                <button
                  disabled={busy || !priority}
                  onClick={() =>
                    act(
                      "assign",
                      { departmentId: department, staffId: tech, priority },
                      "Assignment saved.",
                    )
                  }
                >
                  Save assignment
                </button>
              </div>
              {transition && (
                <Field label="Next status">
                  <select value={transition} onChange={() => {}}>
                    <option>{transition}</option>
                  </select>
                </Field>
              )}
              {(transition || staff) && (
                <Field label="Remarks (required)">
                  <textarea
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  />
                </Field>
              )}
              {transition === "Resolved" && (
                <>
                  <h3>Resolution proof</h3>
                  <FileUploader files={files} setFiles={setFiles} photoOnly />
                </>
              )}
              {busy && files.length > 0 && (
                <progress
                  max={100}
                  value={progress}
                  aria-label="Proof upload"
                />
              )}
              <div className="actions">
                {transition && (
                  <button
                    className="primary"
                    disabled={busy || !remarks.trim()}
                    onClick={() =>
                      act(
                        "status",
                        { status: transition, remarks, files },
                        "Status updated.",
                      )
                    }
                  >
                    {transition === "Closed" ? "Close ticket" : "Update status"}
                  </button>
                )}
                {staff && (
                  <button
                    disabled={busy || !remarks.trim()}
                    onClick={() =>
                      act(
                        "comments",
                        { text: remarks, escalate: true },
                        "Escalated to admin.",
                      )
                    }
                  >
                    Escalate to admin
                  </button>
                )}
              </div>
            </section>
          )}
          <section className="panel">
            <h2>Comments</h2>
            {t.comments.map((c, i) => (
              <div className="comment" key={i}>
                <strong>{c.actor}</strong>
                <small>{time(c.at)}</small>
                <p>{c.text}</p>
              </div>
            ))}
            <Field label="Add a comment">
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </Field>
            <button
              disabled={busy || !comment.trim()}
              onClick={() =>
                act("comments", { text: comment }, "Comment added.")
              }
            >
              Post comment
            </button>
          </section>
        </div>
        <section className="panel timelinepanel">
          <h2>{admin ? "Full audit log" : "Status timeline"}</h2>
          <Timeline items={t.history} />
        </section>
      </div>
    </>
  );
}
export default function Ticket() {
  const { id } = useParams(),
    resource = useResource("/complaints/" + id);
  return (
    <Result resource={resource}>
      {(t) => <Detail key={t.id} t={t} refresh={resource.refresh} />}
    </Result>
  );
}
