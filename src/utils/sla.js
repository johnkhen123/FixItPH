const pad = (n) => String(n).padStart(2, '0');

/**
 * Due date (YYYY-MM-DD) for a new work order, from the SLA target hours of its
 * priority level. Returns '' when the level has no usable target.
 */
export function slaDueDate(priority, hours, from = new Date()) {
  const value = Number(hours?.[priority]);
  if (!Number.isFinite(value) || value <= 0) return '';
  const due = new Date(from.getTime() + value * 3_600_000);
  return `${due.getFullYear()}-${pad(due.getMonth() + 1)}-${pad(due.getDate())}`;
}
