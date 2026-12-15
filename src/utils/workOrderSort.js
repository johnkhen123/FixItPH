import { PRIORITY_RANK } from '../utils/constants';

const dueValue = (order) => (order.due_date ? new Date(`${order.due_date}T00:00:00`).getTime() : Number.POSITIVE_INFINITY);
const rankValue = (order) => PRIORITY_RANK[order.report?.priority] ?? 99;

/**
 * Orders a staff work queue.
 *  - 'sla': nearest SLA deadline first (overdue items come first), then priority.
 *  - 'priority': highest priority first, then nearest deadline.
 */
export function sortWorkOrders(orders, mode = 'sla') {
  const copy = [...(orders || [])];
  if (mode === 'priority') {
    copy.sort((a, b) => rankValue(a) - rankValue(b) || dueValue(a) - dueValue(b));
  } else {
    copy.sort((a, b) => dueValue(a) - dueValue(b) || rankValue(a) - rankValue(b));
  }
  return copy;
}
