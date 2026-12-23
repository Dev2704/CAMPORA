export function date(s) {
  return new Date(s).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
export function time(s) {
  return new Date(s).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
export function age(s) {
  const h = Math.max(0, Math.floor((Date.now() - Date.parse(s)) / 36e5));
  return h < 1 ? "Just now" : h < 24 ? h + "h" : Math.floor(h / 24) + "d";
}
export function csv(name, rows) {
  if (!rows.length) return;
  const escape = (v) =>
    '"' +
    String(v ?? "")
      .replace(/^[=+@\-\t\r]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  const url = URL.createObjectURL(
    new Blob(
      [
        "\uFEFF" +
          [Object.keys(rows[0]), ...rows.map(Object.values)]
            .map((r) => r.map(escape).join(","))
            .join("\r\n"),
      ],
      { type: "text/csv;charset=utf-8" },
    ),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
