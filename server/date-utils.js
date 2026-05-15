export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function defaultPeriodStart(reference = new Date()) {
  return toISODate(new Date(reference.getFullYear(), reference.getMonth(), 1));
}

export function defaultPeriodEnd(reference = new Date()) {
  const end = new Date(reference.getFullYear(), reference.getMonth() + 4, 0);
  return toISODate(end);
}

export function defaultPeriod() {
  return {
    start: defaultPeriodStart(),
    end: defaultPeriodEnd(),
  };
}
