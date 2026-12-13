import { ClipboardList } from 'lucide-react';
import WorkOrderCard from './WorkOrderCard';
import { ListSkeleton } from '../ui/Skeleton';
import EmptyState, { ErrorState } from '../ui/EmptyState';

/** Loading / error / empty / list states for work orders. */
export default function WorkOrderListView({
  orders, loading, error, reload, busyId, startWork, openResolve, openDetail,
  readOnly = false, showAssignee = false, emptyTitle = 'No work orders', emptyDescription,
}) {
  if (loading) return <ListSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!orders.length) return <EmptyState icon={ClipboardList} title={emptyTitle} description={emptyDescription} />;
  return (
    <div className="space-y-3">
      {orders.map((o) => (
        <WorkOrderCard
          key={o.id}
          order={o}
          readOnly={readOnly}
          showAssignee={showAssignee}
          busy={busyId === o.id}
          onOpen={() => openDetail(o)}
          onStart={() => startWork?.(o)}
          onResolve={() => openResolve?.(o)}
        />
      ))}
    </div>
  );
}
