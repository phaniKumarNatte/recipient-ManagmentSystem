import { useState } from 'react';
import Table from '../ui/Table';
import Pagination from '../ui/Pagination';
import Spinner from '../ui/Spinner';
import Alert from '../ui/Alert';
import { recipientHistoryColumns } from '../deliveries/deliveryColumns';
import { useDeliveries } from '../../hooks/useDeliveries';

const PAGE_SIZE = 10;

/** The delivery history of one recipient, shown on the details page (Step 207). */
function DeliveryHistory({ recipientId }: { recipientId: string }) {
  const [page, setPage] = useState(1);
  const { items, totalPages, isLoading, error } = useDeliveries({ page, limit: PAGE_SIZE, recipientId });

  return (
    <section aria-labelledby="delivery-history-heading" className="mt-8">
      <h2 id="delivery-history-heading" className="text-lg font-semibold">
        Delivery history
      </h2>
      <div className="mt-3 space-y-3">
        {isLoading && items.length === 0 ? (
          <Spinner label="Loading delivery history…" />
        ) : error ? (
          <Alert variant="error">{error}</Alert>
        ) : items.length === 0 ? (
          <p className="text-sm text-slate-500">No messages have been sent to this recipient yet.</p>
        ) : (
          <Table caption="Delivery history" columns={recipientHistoryColumns} rows={items} getRowKey={(log) => log.id} />
        )}
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </div>
    </section>
  );
}

export default DeliveryHistory;
