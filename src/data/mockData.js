import {
  categories,
  routing,
  buildings,
  floors,
  rooms,
  statuses,
  priorities,
  demos,
} from "./constants.js";
export function seed() {
  const departments = [...new Set(Object.values(routing))].map((name, i) => ({
    id: "d" + i,
    name,
    email: "desk" + i + "@campora.demo",
    categories: categories.filter((k) => routing[k] === name),
  }));
  const names = [
    "Dev Sakalley",
    "Mira Shah",
    "Arjun Patel",
    "Nina Roy",
    "Aditi Jain",
    "Kabir Das",
  ];
  const users = ["user", "user", "staff", "admin", "user", "staff"].map(
    (role, i) => ({
      id: "u" + i,
      name: names[i],
      role,
      collegeId: i === 0 ? "CAMP-1001" : i === 4 ? "CAMP-1002" : undefined,
      email:
        i === 1
          ? "faculty@campora.demo"
          : i < 4
            ? demos[role]
            : i === 4
              ? "aditi@campora.demo"
              : "kabir@campora.demo",
      password: "Campus2026!",
      phone: "",
      active: true,
      departmentId: role === "staff" ? "d2" : "",
    }),
  );
  const titles = [
    "Corridor lights flickering",
    "Water tap leaking",
    "Wi-Fi connection drops",
    "Projector remote missing",
    "Reading area needs cleaning",
    "Damaged desk in classroom",
    "Hostel door latch broken",
    "Campus sign needs repair",
  ];
  const tickets = Array.from({ length: 32 }, (_, i) => {
    const category = categories[i % 8],
      building = buildings[i % buildings.length],
      floor = floors[Math.floor(i / 2) % floors.length],
      room = rooms(building, floor)[i % 5],
      status = statuses[i % 7],
      title = titles[i % 8],
      reporterId = ["u0", "u1", "u4"][i % 3];
    const createdAt = new Date(
      Date.now() - (i === 4 ? 4 : i * 16 + 2) * 36e5,
    ).toISOString();
    const steps =
      status === "Reopened"
        ? [...statuses.slice(0, 5), "Reopened"]
        : statuses.slice(0, statuses.indexOf(status) + 1);
    const history = steps.map((s, j) => ({
      status: s,
      at: new Date(
        +new Date(createdAt) +
          j *
            Math.min(
              (Date.now() - Date.parse(createdAt)) / (steps.length + 1),
              (2 + (i % 32)) * 36e5,
            ),
      ).toISOString(),
      actor: j
        ? "Campus service desk"
        : users.find((u) => u.id === reporterId).name,
      remarks: j
        ? "Ticket moved to " + s.toLowerCase() + "."
        : "Complaint received.",
    }));
    return {
      id: "CMP-2026-" + String(141 - i).padStart(5, "0"),
      title,
      description: title + " during regular campus hours.",
      category,
      building,
      floor,
      room,
      priority: priorities[i % 4],
      status,
      reporterId,
      reporters: [reporterId],
      departmentId: departments.find((d) => d.categories.includes(category)).id,
      staffId: "",
      createdAt,
      history,
      attachments: [],
      proof: [],
      comments: [
        {
          id: "c" + i,
          actor: "Campus service desk",
          text: "Your report has been routed to the department.",
          at: createdAt,
        },
      ],
    };
  });
  Object.assign(tickets[0], {
    title: "Projector HDMI port not working",
    category: "IT/Network",
    description: "Projector HDMI port not working",
    building: buildings[1],
    floor: "2",
    room: "Lab 204",
    departmentId: "d2",
    priority: "High",
  });
  for (const i of [8, 16, 24])
    Object.assign(tickets[i], {
      building: buildings[0],
      floor: "1",
      room: "Room 101",
    });
  return {
    users,
    departments,
    tickets,
    serial: 142,
    notifications: tickets.slice(0, 8).map((t, i) => ({
      id: "n" + i,
      userId: t.reporterId,
      ticketId: t.id,
      text: t.title + " · " + t.status,
      read: i > 3,
      at: t.createdAt,
    })),
  };
}
