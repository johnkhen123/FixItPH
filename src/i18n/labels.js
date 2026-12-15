/** Translated label for a report status, e.g. "In Progress" -> "Ginagawa Na". */
export function statusLabel(t, status) {
  const key = `status.${status}`;
  const text = t(key);
  return text === key ? status : text;
}

/** Translated label for a priority level, e.g. "High" -> "Mataas". */
export function priorityLabel(t, priority) {
  const key = `priority.${priority}`;
  const text = t(key);
  return text === key ? priority : text;
}
