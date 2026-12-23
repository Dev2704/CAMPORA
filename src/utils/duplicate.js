const stop = new Set(
  "a an the is are in on of for to at it this that and with has have been was does our".split(
    " ",
  ),
);
function keys(s) {
  return new Set(
    (s.toLowerCase().match(/[a-z0-9]+/g) || []).filter((w) => !stop.has(w)),
  );
}
export function duplicates(tickets, input, now = Date.now()) {
  const a = keys(input.description);
  return tickets
    .filter(
      (t) =>
        !["Resolved", "Closed"].includes(t.status) &&
        now - new Date(t.createdAt) <= 48 * 3600000 &&
        ["category", "building", "room"].every(
          (k) => !input[k] || t[k] === input[k],
        ),
    )
    .map((t) => {
      const b = keys(t.description),
        union = new Set([...a, ...b]);
      const score = [...a].filter((x) => b.has(x)).length / (union.size || 1);
      return { id: t.id, title: t.title, status: t.status, score };
    })
    .filter((x) => x.score >= 0.5)
    .sort((a, b) => b.score - a.score);
}
