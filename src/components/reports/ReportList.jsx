import { FileText } from 'lucide-react';
import ReportCard from './ReportCard';
import { ListSkeleton } from '../ui/Skeleton';
import EmptyState, { ErrorState } from '../ui/EmptyState';

/** Handles loading / error / empty / list states for any list of reports. */
export default function ReportList({
  reports, loading, error, onRetry, onSelect, showReporter, renderFooter,
  emptyTitle = 'No reports found', emptyDescription, emptyAction, skeletonRows = 3,
}) {
  if (loading) return <ListSkeleton rows={skeletonRows} />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (!reports?.length) {
    return <EmptyState icon={FileText} title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }
  return (
    <div className="space-y-3">
      {reports.map((r) => (
        <ReportCard
          key={r.id}
          report={r}
          showReporter={showReporter}
          onClick={() => onSelect?.(r)}
          footer={renderFooter?.(r)}
        />
      ))}
    </div>
  );
}
