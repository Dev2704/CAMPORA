import test from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import { mockRequest as request } from "../src/services/mockApi.js";
import { duplicates } from "../src/utils/duplicate.js";
import { seed } from "../src/data/mockData.js";
import { overdue, sla } from "../src/utils/overdue.js";
import { cameraFile } from "../src/utils/capture.js";
import { loadFile } from "../src/services/media.js";
const storage = new Map();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (k) => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, String(v)),
  },
});
async function login(email) {
  const auth = await request("POST", "/auth/login", {
    ...(["student", "aditi"].includes(email)
      ? { collegeId: email === "student" ? "CAMP-1001" : "CAMP-1002" }
      : { email: email + "@campora.demo" }),
    password: "Campus2026!",
  });
  localStorage.setItem("campora.auth", JSON.stringify(auth));
  return auth.user;
}
const status = (
  id,
  status,
  remarks = "Verified by service desk.",
  files = [],
) =>
  request("PATCH", "/complaints/" + id + "/status", { status, remarks, files });
const photo = cameraFile(
  new Blob([Uint8Array.from([137, 80, 78, 71])], {
    type: "image/png",
  }),
  "png",
);
const base = {
  category: "IT/Network",
  building: "Academic Block B",
  floor: "2",
  room: "Lab 204",
  description: "Projector HDMI port not working",
  title: "Projector has no signal",
  priority: "High",
};
test("private camera report, assignment priority, staff progression, notification, confirmation, closure and feedback", async () => {
  await login("admin");
  const before = await request("GET", "/admin/dashboard");
  await login("student");
  const t = await request("POST", "/complaints", { ...base, files: [photo] });
  assert.match(t.id, /^[a-f0-9-]{36}$/);
  assert.deepEqual(
    [t.building, t.floor, t.room],
    [base.building, base.floor, base.room],
  );
  await assert.rejects(request("GET", "/complaints/CMP-2026-00142"));
  assert.equal(t.departmentId, "d6");
  assert.equal(t.priority, null);
  const imageUrl = await loadFile(t.attachments[0]);
  assert.equal((await (await fetch(imageUrl)).blob()).size, photo.size);
  URL.revokeObjectURL(imageUrl);
  await login("aditi");
  await assert.rejects(request("GET", "/complaints/" + t.id));
  const query = { ...base, description: "Projector not working" };
  const matches = await request("POST", "/complaints/duplicate-check", query);
  assert(!matches.some((x) => x.id === t.id));
  assert(!(await request("GET", "/complaints")).some((x) => x.id === t.id));
  await assert.rejects(
    request("POST", "/complaints/" + t.id + "/comments", {
      ...query,
      join: true,
    }),
  );
  await assert.rejects(
    request("PATCH", "/complaints/" + t.id + "/assign", { priority: "Urgent" }),
  );
  await login("admin");
  await assert.rejects(
    request("PATCH", "/complaints/" + t.id + "/assign", { departmentId: "d2" }),
  );
  await request("PATCH", "/complaints/" + t.id + "/assign", {
    departmentId: "d2",
    priority: "Medium",
  });
  await login("staff");
  assert(
    (await request("GET", "/complaints")).every((r) => r.departmentId === "d2"),
  );
  await assert.rejects(status(t.id, "In Progress"));
  await assert.rejects(status(t.id, "Under Review", " "));
  await status(t.id, "Under Review");
  await request("PATCH", "/complaints/" + t.id + "/assign", {
    departmentId: "d2",
    staffId: "u5",
    priority: "High",
  });
  await status(t.id, "Assigned");
  await status(t.id, "In Progress");
  await status(t.id, "Resolved", "Replaced and tested HDMI socket.", [photo]);
  await assert.rejects(status(t.id, "Closed"));
  await login("aditi");
  await assert.rejects(status(t.id, "Confirmed"));
  await assert.rejects(status(t.id, "Reopened"));
  await login("student");
  let n = (await request("GET", "/notifications")).find(
    (n) => n.ticketId === t.id && n.text.endsWith("Resolved"),
  );
  assert(n);
  await request("PATCH", "/notifications/" + n.id + "/read");
  assert(
    (await request("GET", "/notifications")).find((x) => x.id === n.id).read,
  );
  await status(t.id, "Reopened", "Display still blanks.");
  await login("staff");
  await status(t.id, "In Progress");
  await status(t.id, "Resolved");
  await login("student");
  await status(t.id, "Confirmed");
  let detail = await request("GET", "/complaints/" + t.id);
  assert(detail.confirmed);
  assert.equal(detail.status, "Resolved");
  assert.equal(detail.proof.length, 1);
  await login("admin");
  await status(t.id, "Closed");
  const after = await request("GET", "/admin/dashboard");
  assert.equal(after.total, before.total + 1);
  assert.equal(after.resolved, before.resolved + 1);
  await login("student");
  const rated = await request("POST", "/complaints/" + t.id + "/feedback", {
    rating: 5,
    text: "Working again.",
  });
  assert.equal(rated.feedback.rating, 5);
});
test("duplicates use time, location, category, status and stopword-stripped keywords", () => {
  const t = seed().tickets[0],
    q = { ...base, description: "The projector is not working" };
  assert.equal(duplicates([t], q)[0].score, 0.6);
  for (const change of [
    { room: "Lab 301" },
    { category: "Other" },
    { status: "Closed" },
    { status: "Resolved" },
    { createdAt: new Date(Date.now() - 49 * 36e5).toISOString() },
  ])
    assert.equal(duplicates([{ ...t, ...change }], q).length, 0);
});
test("SLA boundaries depend on priority and exclude resolved tickets", () => {
  for (const [priority, hours] of Object.entries(sla)) {
    const t = {
      priority,
      status: "Assigned",
      createdAt: new Date(Date.now() - (hours + 1) * 36e5).toISOString(),
    };
    assert(overdue(t));
    assert(!overdue({ ...t, status: "Resolved" }));
    assert(
      !overdue({
        ...t,
        createdAt: new Date(Date.now() - (hours - 1) * 36e5).toISOString(),
      }),
    );
  }
});
test("admin user and department edits change future access and routing", async () => {
  await login("admin");
  const d = await request("POST", "/admin/departments", {
    name: "AV services",
    email: "av@campora.demo",
    categories: ["Classroom Equipment"],
  });
  const u = await request("POST", "/admin/users", {
    name: "AV technician",
    role: "staff",
    active: true,
    email: "avtech@campora.demo",
    password: "Campus2026!",
    departmentId: d.id,
  });
  await login("student");
  const t = await request("POST", "/complaints", {
    ...base,
    category: "Classroom Equipment",
  });
  assert.equal(t.departmentId, "d6");
  await login("admin");
  await request("PATCH", "/complaints/" + t.id + "/assign", {
    departmentId: d.id,
    priority: "Low",
  });
  await login("student");
  await assert.rejects(request("GET", "/admin/users"));
  await login("avtech");
  assert(
    (await request("GET", "/complaints")).some((x) => x.reporterRef === t.id),
  );
  await login("admin");
  await request("PUT", "/admin/users/" + u.id, { ...u, active: false });
  await assert.rejects(login("avtech"));
});

test("student registration and ID login enforce unique, normalized IDs; gallery files are rejected", async () => {
  const body = {
    name: "New student",
    role: "user",
    password: "Password123",
    email: "student2@indoreinstitute.com",
    collegeId: "cs-302",
  };
  const auth = await request("POST", "/auth/register", body);
  assert.equal(auth.user.collegeId, "CS-302");
  await assert.rejects(
    request("POST", "/auth/register", {
      ...body,
      email: "third@indoreinstitute.com",
      collegeId: "CS-302",
    }),
  );
  await assert.rejects(
    request("POST", "/auth/login", {
      email: body.email,
      password: body.password,
    }),
  );
  await request("POST", "/auth/login", {
    collegeId: " cs-302 ",
    password: body.password,
  });
  await login("student");
  await assert.rejects(
    request("POST", "/complaints", {
      description: base.description,
      files: [new File(["x"], "gallery.jpg", { type: "image/jpeg" })],
    }),
    /live camera/,
  );
});
test("old co-reporter memberships and notifications confer no access", async () => {
  await login("student");
  const db = JSON.parse(localStorage.getItem("campora.db.v1"));
  const foreign = db.tickets.find((t) => t.reporterId === "u4");
  foreign.reporters.push("u0");
  db.notifications.push({
    id: "legacy",
    ticketId: foreign.id,
    userId: "u0",
    text: foreign.title,
    read: false,
  });
  localStorage.setItem("campora.db.v1", JSON.stringify(db));
  await assert.rejects(request("GET", "/complaints/" + foreign.id));
  assert(
    !(await request("GET", "/notifications")).some((n) => n.id === "legacy"),
  );
  await assert.rejects(request("PATCH", "/notifications/legacy/read"));
});

test("location validation rejects missing or mismatched selections; both reporter roles get private references", async () => {
  for (const user of ["student", "faculty"]) {
    await login(user);
    await assert.rejects(
      request("POST", "/complaints", { description: base.description }),
      /building/,
    );
    await assert.rejects(
      request("POST", "/complaints", { ...base, room: "Room 101" }),
      /building/,
    );
    const rows = await request("GET", "/complaints");
    assert(rows.length);
    assert(rows.every((t) => !t.id.startsWith("CMP-")));
    assert(
      (await request("GET", "/notifications")).every(
        (n) => !JSON.stringify(n).includes("CMP-"),
      ),
    );
    const first = rows[0];
    assert.equal(
      (await request("GET", "/complaints/" + first.id)).id,
      first.id,
    );
  }
});

test("other tickets expose anonymous totals only, and admins receive the ticket number", async () => {
  await login("student");
  const before = await request("GET", "/complaints/other-summary");
  const ticket = await request("POST", "/complaints", base);
  assert.deepEqual(await request("GET", "/complaints/other-summary"), before);
  await login("aditi");
  const summary = await request("GET", "/complaints/other-summary");
  const db = JSON.parse(localStorage.getItem("campora.db.v1"));
  const expected = db.tickets.filter((t) => t.reporterId !== "u4");
  assert.equal(summary.total, expected.length);
  assert.deepEqual(Object.keys(summary).sort(), [
    "byCategory",
    "byStatus",
    "total",
  ]);
  for (const [key, field] of [
    ["byCategory", "category"],
    ["byStatus", "status"],
  ]) {
    assert.equal(
      summary[key].reduce((n, row) => n + row.count, 0),
      summary.total,
    );
    for (const row of summary[key]) {
      assert.deepEqual(Object.keys(row).sort(), ["count", "label"]);
      assert.equal(
        row.count,
        expected.filter((t) => t[field] === row.label).length,
      );
    }
  }
  await assert.rejects(request("GET", "/complaints/" + ticket.id));
  await login("admin");
  const internal = (await request("GET", "/complaints")).find(
    (t) => t.reporterRef === ticket.id,
  ).id;
  assert.match(internal, /^CMP-2026-/);
  assert(
    (await request("GET", "/notifications")).some(
      (n) => n.ticketId === internal && n.text.startsWith("New complaint:"),
    ),
  );
});

test("unified registration, legacy accounts, explicit complaint titles and community visibility", async () => {
  const data = {
    name: "One User",
    email: "one-user@indoreinstitute.com",
    collegeId: "CAMP-5900",
    password: "Campus2026!",
  };
  const auth = await request("POST", "/auth/register", data);
  assert.equal(auth.user.role, "user");
  await assert.rejects(
    request("POST", "/auth/register", {
      ...data,
      email: "admin-new@indoreinstitute.com",
      collegeId: "CAMP-5901",
      role: "admin",
    }),
  );
  const db = JSON.parse(localStorage.getItem("campora.db.v1"));
  db.users.find((x) => x.id === "u0").role = "student";
  db.users.find((x) => x.id === "u1").role = "faculty";
  localStorage.setItem("campora.db.v1", JSON.stringify(db));
  assert.equal((await login("student")).role, "user");
  const title = "New leak at the drinking fountain";
  await assert.rejects(request("POST", "/complaints", { ...base, title: " " }));
  const own = await request("POST", "/complaints", { ...base, title });
  assert.equal(own.title, title);
  assert(
    !(await request("GET", "/complaints/other")).some((t) => t.title === title),
  );
  assert.equal((await login("faculty")).role, "user");
  const shared = (await request("GET", "/complaints/other")).find(
    (t) => t.title === title,
  );
  assert.equal(shared.description, base.description);
  assert.deepEqual(Object.keys(shared).sort(), [
    "building",
    "description",
    "floor",
    "room",
    "status",
    "title",
  ]);
  await assert.rejects(request("GET", "/complaints/" + own.id));
});

test("college email must have a valid local part and exact campus domain", async () => {
  const data = {
    name: "Test user",
    collegeId: "IT-777",
    password: "Password123",
  };
  for (const email of [
    "abc@gmail.com",
    "@indoreinstitute.com",
    "a..b@indoreinstitute.com",
    "abc@indoreinstitute.com.invalid",
    "x@y@indoreinstitute.com",
    "name @indoreinstitute.com",
    "a@sub.indoreinstitute.com",
  ]) {
    await assert.rejects(
      request("POST", "/auth/register", { ...data, email }),
      /indoreinstitute/,
    );
  }
  const auth = await request("POST", "/auth/register", {
    ...data,
    email: "  Test.User@IndoreInstitute.COM ",
  });
  assert.equal(auth.user.email, "test.user@indoreinstitute.com");
  await login("admin");
  await assert.rejects(
    request("POST", "/admin/users", {
      ...data,
      role: "user",
      collegeId: "IT-778",
      email: "external@example.org",
    }),
    /indoreinstitute/,
  );
});
test("Block C accepts second floor reports and rejects third floor", async () => {
  await login("student");
  assert.ok(seed().tickets.every((t) => t.floor !== "3"));
  const payload = {
    ...base,
    building: "Academic Block C",
    room: "Room 204",
    files: [],
  };
  const result = await request("POST", "/complaints", payload);
  assert.equal(result.building, payload.building);
  await assert.rejects(
    request("POST", "/complaints", {
      ...payload,
      floor: "3",
      room: "Room 304",
    }),
    /floor/,
  );
});

test("college email alone identifies new registrations and supports repeat login", async () => {
  const form = {
    name: "Campus User",
    email: "  First.Last@IndoreInstitute.com ",
    password: "Password123",
    phone: "9999999999",
    role: "user",
  };
  const { user } = await request("POST", "/auth/register", form);
  assert.equal(user.email, "first.last@indoreinstitute.com");
  assert.equal(user.collegeId, undefined);
  await assert.rejects(
    request("POST", "/auth/register", { ...form, email: user.email }),
    /unused email/,
  );
  await assert.rejects(
    request("POST", "/auth/login", {
      email: user.email,
      password: "incorrect",
    }),
    /incorrect/,
  );
  const session = await request("POST", "/auth/login", {
    email: form.email,
    password: form.password,
  });
  assert.equal(session.user.id, user.id);
  await login("admin");
  await request("PUT", "/admin/users/" + user.id, {
    ...user,
    name: "Updated User",
  });
  assert.equal(
    (
      await request("POST", "/auth/login", {
        email: user.email,
        password: form.password,
      })
    ).user.name,
    "Updated User",
  );
});
