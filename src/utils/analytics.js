import { PRIORITIES, PRIORITY_RANK } from './constants';

export function computeAnalytics(reports = []) {
  const total = reports.length;
  const count = (s) => reports.filter((r) => r.status === s).length;
  const unassigned = reports.filter((r) => !r.work_order && r.status !== 'Resolved').length;

  const resolved = reports.filter((r) => r.status === 'Resolved' && r.resolved_at);
  const avgResolutionMs = resolved.length
    ? resolved.reduce((sum, r) => sum + (new Date(r.resolved_at) - new Date(r.created_at)), 0) / resolved.length
    : null;

  const catMap = new Map();
  reports.forEach((r) => {
    const name = r.category?.name || 'Uncategorized';
    catMap.set(name, (catMap.get(name) || 0) + 1);
  });
  const byCategory = [...catMap.entries()]
    .map(([name, n]) => ({ name, count: n }))
    .sort((a, b) => b.count - a.count);

  const byPriority = PRIORITIES.map((p) => ({ name: p, count: reports.filter((r) => r.priority === p).length }));

  const last7 = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - i);
    last7.push({
      label: day.toLocaleDateString('en-PH', { weekday: 'short' }),
      count: reports.filter((r) => new Date(r.created_at).toDateString() === day.toDateString()).length,
    });
  }

  const loadMap = new Map();
  reports.forEach((r) => {
    const a = r.work_order?.assignee;
    if (!a) return;
    const row = loadMap.get(a.id) || { name: a.full_name, active: 0, resolved: 0 };
    if (r.status === 'Resolved') row.resolved += 1;
    else row.active += 1;
    loadMap.set(a.id, row);
  });
  const workload = [...loadMap.values()].sort((a, b) => b.active - a.active);

  const needsAttention = reports
    .filter((r) => !r.work_order && r.status !== 'Resolved')
    .sort((a, b) =>
      PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
      new Date(a.created_at) - new Date(b.created_at))
    .slice(0, 5);

  return {
    total, pending: count('Pending'), inProgress: count('In Progress'), reopened: count('Reopened'),
    resolved: count('Resolved'),
    unassigned, avgResolutionMs, byCategory, byPriority, last7, workload, needsAttention,
  };
}
