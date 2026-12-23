export const normalizeEmail = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

export function validateCollegeEmail(value) {
  const email = normalizeEmail(value);
  const parts = email.split("@");
  const local = parts[0];
  if (
    parts.length !== 2 ||
    local.length > 64 ||
    !/^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/.test(
      local,
    ) ||
    parts[1] !== "indoreinstitute.com"
  ) {
    return "Enter a valid college email ending in @indoreinstitute.com.";
  }
  return true;
}
