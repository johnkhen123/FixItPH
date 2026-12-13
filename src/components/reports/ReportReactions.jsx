import { useState } from 'react';
import { Angry, Heart, Laugh, ThumbsUp } from 'lucide-react';
import { useReactions } from '../../context/ReactionsContext';
import { useToast } from '../../context/ToastContext';

const REACTIONS = [
  {
    key: 'like',
    label: 'Like',
    Icon: ThumbsUp,
    on: 'border-blue-300 bg-blue-50 text-blue-700',
  },
  {
    key: 'heart',
    label: 'Heart',
    Icon: Heart,
    on: 'border-rose-300 bg-rose-50 text-rose-700',
  },
  {
    key: 'wow',
    label: 'Wow',
    Icon: Laugh,
    on: 'border-amber-300 bg-amber-50 text-amber-700',
  },
  {
    key: 'angry',
    label: 'Angry',
    Icon: Angry,
    on: 'border-red-300 bg-red-50 text-red-700',
  },
];

const OFF = 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50';
const EMPTY = { like: 0, heart: 0, wow: 0, angry: 0, total: 0 };

/**
 * Community reaction bar for resolved reports.
 * `readOnly` renders the Admin/Staff breakdown only (and stays hidden while empty).
 */
export default function ReportReactions({ report, readOnly = false, variant = 'card' }) {
  const { counts, mine, error, toggle } = useReactions();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const reportId = report?.id;
  const tally = counts.get(reportId) || EMPTY;
  const activeType = mine.get(reportId);

  if (!reportId || report?.status !== 'Resolved' || error) return null;
  if (readOnly && !tally.total) return null;

  const react = async (event, type) => {
    // Huwag patamaan ang card/row click kapag pinindot ang reaction.
    event.stopPropagation();
    if (readOnly || busy) return;
    setBusy(true);
    try {
      await toggle(reportId, type);
    } catch {
      toast.error('Could not save your reaction. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const pills = REACTIONS.map(({ key, label, Icon, on }) => {
    const count = tally[key] || 0;
    const active = activeType === key;
    // 44px tall on phones, trimmed on wider screens; pills wrap instead of scrolling sideways.
    const className = `inline-flex min-h-11 sm:min-h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
      active ? on : OFF
    }`;

    if (readOnly) {
      return (
        <span key={key} className={`${className} cursor-default`} title={`${count} ${label} reaction${count === 1 ? '' : 's'}`}>
          <Icon className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
          <span>{label}</span>
          <span className="tabular-nums">{count}</span>
        </span>
      );
    }

    return (
      <button
        key={key}
        type="button"
        onClick={(event) => react(event, key)}
        disabled={busy}
        aria-pressed={active}
        aria-label={`${label}${count ? `, ${count} reaction${count === 1 ? '' : 's'}` : ''}`}
        title={active ? `Remove your ${label} reaction` : `React with ${label}`}
        className={className}
      >
        <Icon className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
        <span>{label}</span>
        <span className="tabular-nums">{count}</span>
      </button>
    );
  });

  return (
    <div className={variant === 'detail' ? 'rounded-xl border border-slate-200 bg-slate-50/70 p-3' : ''}>
      {variant === 'detail' && (
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Community reaction</p>
      )}
      <div className="flex flex-wrap items-center gap-2">{pills}</div>
      {variant === 'detail' && !readOnly && (
        <p className="text-[11px] text-slate-400 mt-2">
          Tell the community how you feel about this fix. Tap a reaction again to remove it.
        </p>
      )}
    </div>
  );
}
