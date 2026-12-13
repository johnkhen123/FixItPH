import { PRIORITY_STYLES, STATUS_STYLES } from '../../utils/constants';

export function StatusBadge({ status }) {
  return (
    <span className={`text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap ${STATUS_STYLES[status]?.badge || 'bg-slate-100 text-slate-600'}`}>
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${PRIORITY_STYLES[priority]?.badge || 'bg-slate-100 text-slate-600'}`}>
      {priority}
    </span>
  );
}
