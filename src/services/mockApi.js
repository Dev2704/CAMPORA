import { normalizeEmail, validateCollegeEmail } from "../utils/collegeEmail.js";
import { seed } from "../data/mockData.js";
import {
  next,
  categories,
  buildings,
  floors,
  rooms,
  priorities,
  statuses,
  roles,
} from "../data/constants.js";
import { validateCapture } from "../utils/capture.js";
import { duplicates } from "../utils/duplicate.js";
import { filterTickets, metrics } from "./metrics.js";
import { keepFile } from "./media.js";
const KEY = "campora.db.v1";
function ensure(ok, message) {
  if (!ok) throw Error(message);
}
const safe = ({ password, ...user }) => user;
const now = () => new Date().toISOString();
const tokenFor = (u) =>
  [
    btoa('{"alg":"none","typ":"JWT"}'),
    btoa(JSON.stringify({ sub: u.id })),
    "demo",
  ].join(".");
export async function mockRequest(method, path, p = {}, query = {}) {
  const run = async () => {
    const db = JSON.parse(localStorage.getItem(KEY) || "null") || seed();
    // Preserve existing browser data when upgrading the demo.
    // Only the original demo tickets use sequential IDs. Keep real reports unchanged.
    for (const t of db.tickets) {
      if (
        t.floor === "3" &&
        /^CMP-2026-00(11[0-9]|12[0-9]|13[0-9]|14[01])$/.test(t.id)
      ) {
        t.floor = "2";
        t.room = t.room.replace(/ 3(\d{2})$/, " 2$1");
      }
    }
    for (const user of db.users) {
      if (user.role === "student" && !user.collegeId)
        user.collegeId =
          user.id === "u0"
            ? "CAMP-1001"
            : user.id === "u4"
              ? "CAMP-1002"
              : "CAMP-" + user.id.toUpperCase();
      if (["student", "faculty"].includes(user.role)) user.role = "user";
    }
    function checkedId(value, existingId) {
      const id = String(value || "")
        .trim()
        .toUpperCase();
      ensure(
        /^[A-Z0-9][A-Z0-9/-]{1,63}$/.test(id),
        "Enter a valid college ID.",
      );
      ensure(
        !db.users.some(
          (x) => x.id !== existingId && x.collegeId?.toUpperCase() === id,
        ),
        "College ID already registered.",
      );
      return id;
    }
    function save(value) {
      localStorage.setItem(KEY, JSON.stringify(db));
      return value;
    }
    if (path === "/auth/login" || path === "/auth/register") {
      const email = normalizeEmail(p.email),
        collegeId = (p.collegeId || "").trim().toUpperCase();
      let user = db.users.find((x) =>
        x.role === "user" && x.collegeId
          ? collegeId && x.collegeId === collegeId
          : email && x.email.toLowerCase() === email,
      );
      if (path.endsWith("register")) {
        const validation = validateCollegeEmail(email);
        ensure(validation === true, validation);
        ensure(
          email && !db.users.some((x) => x.email.toLowerCase() === email),
          "Enter an unused email.",
        );
        ensure(
          !p.role || ["user", "student", "faculty"].includes(p.role),
          "Use public registration for a User account.",
        );
        p = { ...p, role: "user" };
        if (p.collegeId) p.collegeId = checkedId(p.collegeId);
        ensure(
          p.role === "user" && p.name.trim() && p.password.length >= 8,
          "Check your registration details.",
        );
        user = {
          ...p,
          email,
          id: crypto.randomUUID(),
          active: true,
        };
        db.users.push(user);
      }
      ensure(
        user && user.password === p.password && user.active,
        "College ID, email or password is incorrect, or account is inactive.",
      );
      return save({ user: safe(user), token: tokenFor(user) });
    }
    const token = JSON.parse(
        localStorage.getItem("campora.auth") || "null",
      )?.token,
      u = db.users.find((x) => x.active && tokenFor(x) === token);
    if (!u) {
      const err = Error("Please log in again.");
      err.status = 401;
      throw err;
    }
    const admin = u.role === "admin",
      staff = u.role === "staff",
      reporter = !admin && !staff;
    // Use stable, random references for reporter links, including older saved tickets.
    if (db.tickets.some((t) => !t.reporterRef)) {
      for (const ticket of db.tickets)
        ticket.reporterRef ||= crypto.randomUUID();
      save(null);
    }
    const present = (t) => (reporter ? { ...t, id: t.reporterRef } : t);
    const visible = (t) =>
      admin ||
      (staff ? t.departmentId === u.departmentId : t.reporterId === u.id);
    const notify = (t, text, ids = [t.reporterId]) => {
      for (const userId of new Set(ids))
        db.notifications.unshift({
          userId,
          id: crypto.randomUUID(),
          ticketId: t.id,
          text,
          read: false,
          at: now(),
        });
    };
    const audit = (t, remarks, status = t.status) =>
      t.history.push({ status, actor: u.name, remarks, at: now() });
    if (path.startsWith("/notifications")) {
      const ownNotice = (n) =>
        n.userId === u.id &&
        db.tickets.some((t) => t.id === n.ticketId && visible(t));
      function presentNotice(n) {
        if (!reporter) return n;
        const ticket = db.tickets.find((t) => t.id === n.ticketId);
        return {
          ...n,
          ticketId: ticket.reporterRef,
          text: n.text.replaceAll(ticket.id, "your request"),
        };
      }
      if (method === "GET")
        return db.notifications.filter(ownNotice).map(presentNotice);
      const n = db.notifications.find(
        (n) => n.id === path.split("/")[2] && ownNotice(n),
      );
      ensure(n, "Notification missing.");
      n.read = true;
      return save(presentNotice(n));
    }
    if (path.startsWith("/admin/")) {
      ensure(admin, "Admin access required.");
      const [, , key, id] = path.split("/");
      if (["dashboard", "reports"].includes(key))
        return metrics(filterTickets(db.tickets, query), db.departments);
      ensure(["users", "departments"].includes(key), "Unknown resource.");
      const list = db[key];
      if (method === "GET") return key === "users" ? list.map(safe) : list;
      if (key === "users" && p.role === "user") {
        p = { ...p, email: normalizeEmail(p.email) };
        const previous = list.find((x) => x.id === id);
        if (
          previous?.role !== "user" ||
          normalizeEmail(previous.email) !== p.email
        ) {
          const validation = validateCollegeEmail(p.email);
          ensure(validation === true, validation);
        }
      }
      ensure(
        p.name?.trim() && p.email?.includes("@"),
        "Enter a name and email.",
      );
      ensure(
        !list.some(
          (x) => x.id !== id && x.email.toLowerCase() === p.email.toLowerCase(),
        ),
        "Email already in use.",
      );
      if (key === "users") {
        if (
          p.role === "user" &&
          (p.collegeId ||
            !id ||
            list.find((x) => x.id === id)?.role !== "user" ||
            list.find((x) => x.id === id)?.collegeId)
        )
          p = { ...p, collegeId: checkedId(p.collegeId, id) };
        ensure(roles.includes(p.role), "Choose a valid role.");
        ensure(
          id !== u.id || (p.active !== false && p.role === "admin"),
          "Keep your own administrator access.",
        );
        if (!id)
          ensure(p.password?.length >= 8, "Password must have 8 characters.");
        if (p.role === "staff")
          ensure(
            db.departments.some((d) => d.id === p.departmentId),
            "Choose a department.",
          );
      } else {
        ensure(
          !list.some(
            (d) => d.id !== id && d.name.toLowerCase() === p.name.toLowerCase(),
          ),
          "Department name already used.",
        );
        ensure(Array.isArray(p.categories), "Select categories.");
      }
      let item = id
        ? list.find((x) => x.id === id)
        : { id: crypto.randomUUID(), active: true };
      ensure(item, "Record missing.");
      Object.assign(
        item,
        Object.fromEntries(
          Object.entries(p).filter(
            ([k, v]) => k !== "id" && (k !== "password" || v),
          ),
        ),
      );
      if (!id) list.push(item);
      if (key === "departments")
        for (const d of list)
          if (d.id !== item.id)
            d.categories = d.categories.filter(
              (c) => !item.categories.includes(c),
            );
      return save(key === "users" ? safe(item) : item);
    }
    if (method === "GET" && path === "/complaints/other") {
      ensure(reporter, "User access required.");
      return db.tickets
        .filter((t) => t.reporterId !== u.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(({ title, description, building, floor, room, status }) => ({
          title,
          description,
          building,
          floor,
          room,
          status,
        }));
    }
    if (method === "GET" && path === "/complaints/other-summary") {
      ensure(reporter, "Reporter access required.");
      const others = db.tickets.filter((t) => t.reporterId !== u.id);
      const counts = (field, labels) =>
        labels.map((label) => ({
          label,
          count: others.filter((t) => t[field] === label).length,
        }));
      return {
        total: others.length,
        byCategory: counts("category", categories),
        byStatus: counts("status", statuses),
      };
    }
    if (path === "/complaints/duplicate-check") {
      ensure(reporter, "Reporter access required.");
      return duplicates(db.tickets.filter(visible).map(present), p);
    }
    if (path === "/complaints" && method === "GET")
      return filterTickets(db.tickets.filter(visible).map(present), query);
    if (path === "/complaints" && method === "POST") {
      ensure(reporter, "Reporter access required.");
      const description = p.description?.trim();
      ensure(
        description && description.length >= 20,
        "Describe the issue in at least 20 characters.",
      );
      validateCapture(p.files);
      ensure(
        buildings.includes(p.building) &&
          floors.includes(p.floor) &&
          rooms(p.building, p.floor).includes(p.room),
        "Choose a valid building, floor and room.",
      );
      ensure(
        typeof p.title === "string" &&
          p.title.trim().length > 0 &&
          p.title.trim().length <= 80,
        "Enter a title of up to 80 characters.",
      );
      const t = {
        title: p.title.trim(),
        description,
        category: "Other",
        building: p.building,
        floor: p.floor,
        room: p.room,
        reporterRef: crypto.randomUUID(),
        priority: null,
        id: "CMP-2026-" + String(db.serial++).padStart(5, "0"),
        createdAt: now(),
        status: "Submitted",
        reporterId: u.id,
        reporters: [u.id],
        departmentId: "d6",
        staffId: "",
        history: [],
        comments: [],
        proof: [],
        attachments: await Promise.all((p.files || []).map(keepFile)),
      };
      delete t.files;
      audit(t, "Complaint received.");
      db.tickets.unshift(t);
      notify(t, "Your complaint was submitted.");
      notify(
        t,
        "New complaint: " + t.title,
        db.users
          .filter((person) => person.active && person.role === "admin")
          .map((person) => person.id),
      );
      return save(present(t));
    }
    const [, , id, action] = path.split("/"),
      t = db.tickets.find(
        (x) => x.reporterRef === id || (!reporter && x.id === id),
      );
    ensure(t && visible(t), "Ticket unavailable.");
    ensure(!p.join, "Each reporter manages their own private request.");
    if (method === "GET")
      return {
        ...present(t),
        department: db.departments.find((d) => d.id === t.departmentId)?.name,
        staff: db.users.find((x) => x.id === t.staffId)?.name,
        technicians:
          staff || admin
            ? db.users
                .filter(
                  (x) =>
                    x.active &&
                    x.role === "staff" &&
                    x.departmentId === t.departmentId,
                )
                .map(safe)
            : [],
      };
    if (action === "status") {
      ensure(p.remarks?.trim(), "Remarks are required.");
      if (p.status === "Confirmed") {
        ensure(
          t.status === "Resolved" && t.reporterId === u.id && !t.confirmed,
          "Only the original reporter can confirm a resolution.",
        );
        t.confirmed = true;
        audit(t, "Reporter confirmed the resolution.");
        notify(
          t,
          "Resolution confirmed. Ready for closure.",
          db.users.filter((x) => x.role === "admin").map((x) => x.id),
        );
      } else {
        const ok =
          p.status === "Reopened"
            ? t.reporterId === u.id && t.status === "Resolved"
            : p.status === "Closed"
              ? admin && t.status === "Resolved"
              : (admin || staff) && next[t.status] === p.status;
        ensure(ok && statuses.includes(p.status), "Invalid status transition.");
        ensure(
          p.status !== "Assigned" || priorities.includes(t.priority),
          "Save a priority with the assignment first.",
        );
        validateCapture(p.files);
        if (p.files?.length)
          t.proof.push(...(await Promise.all(p.files.map(keepFile))));
        t.status = p.status;
        t.confirmed = false;
        audit(t, p.remarks);
        notify(t, t.title + " · " + t.status);
      }
    } else if (action === "assign") {
      ensure(admin || staff, "Staff access required.");
      const dep = p.departmentId || t.departmentId;
      ensure(
        db.departments.some((d) => d.id === dep) &&
          (admin || dep === u.departmentId),
        "Invalid department.",
      );
      ensure(
        !p.staffId ||
          db.users.some(
            (x) =>
              x.id === p.staffId &&
              x.active &&
              x.role === "staff" &&
              x.departmentId === dep,
          ),
        "Choose a technician in this department.",
      );
      ensure(priorities.includes(p.priority), "Choose an assignment priority.");
      t.priority = p.priority;
      t.departmentId = dep;
      t.staffId = p.staffId || "";
      audit(
        t,
        "Priority: " +
          t.priority +
          ". Assigned to " +
          db.departments.find((d) => d.id === dep).name +
          (t.staffId
            ? " · " + db.users.find((x) => x.id === t.staffId).name
            : ""),
      );
      notify(t, "Ticket assignment updated.");
    } else if (action === "comments") {
      ensure(p.text?.trim(), "Enter a comment.");
      if (p.escalate) {
        ensure(staff, "Department staff access required.");
        notify(
          t,
          "Escalated: " + t.title,
          db.users.filter((x) => x.role === "admin").map((x) => x.id),
        );
        audit(t, "Escalated to admin: " + p.text);
      }
      if (!p.escalate) audit(t, "Added a comment.");
      t.comments.push({ actor: u.name, text: p.text.trim(), at: now() });
      notify(
        t,
        "New comment on " + t.id,
        [t.reporterId].filter((id) => id !== u.id),
      );
    } else if (action === "feedback") {
      ensure(
        t.reporterId === u.id &&
          t.status === "Closed" &&
          Number.isInteger(p.rating) &&
          p.rating >= 1 &&
          p.rating <= 5,
        "Feedback is available to the original reporter after closure.",
      );
      t.feedback = { rating: p.rating, text: p.text };
      audit(t, "Reporter rated the resolution " + p.rating + "/5.");
    } else throw Error("Unsupported operation.");
    return save(present(t));
  };
  return globalThis.navigator?.locks
    ? navigator.locks.request(KEY, run)
    : run();
}
