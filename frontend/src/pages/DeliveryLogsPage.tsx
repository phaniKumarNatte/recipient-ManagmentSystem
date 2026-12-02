import { useSearchParams } from 'react-router-dom';
import Table from '../components/ui/Table';
import Pagination from '../components/ui/Pagination';
import Spinner from '../components/ui/Spinner';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { deliveryColumns } from '../components/deliveries/deliveryColumns';
import { useDeliveries } from '../hooks/useDeliveries';
import type { Channel } from '../types/message.types';
import type { DeliveryStatus } from '../types/delivery.types';

const PAGE_SIZE = 20;
const CHANNEL_OPTIONS: Channel[] = ['email', 'sms'];
const STATUS_OPTIONS: DeliveryStatus[] = ['sent', 'failed', 'skipped'];

function isChannel(value: string | null): value is Channel {
  return value !== null && (CHANNEL_OPTIONS as string[]).includes(value);
}
function isStatus(value: string | null): value is DeliveryStatus {
  return value !== null && (STATUS_OPTIONS as string[]).includes(value);
}

const selectClass =
  'block rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200';

/** Every send attempt, filterable by channel and status (Step 206). Filters live in the URL. */
function DeliveryLogsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const pageParam = Number(searchParams.get('page'));
  const page = Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1;
  const channelParam = searchParams.get('channel');
  const statusParam = searchParams.get('status');
  const channel = isChannel(channelParam) ? channelParam : '';
  const status = isStatus(statusParam) ? statusParam : '';

  const { items, total, totalPages, isLoading, error, reload } = useDeliveries({
    page,
    limit: PAGE_SIZE,
    channel,
    status,
  });

  function updateParam(key: string, value: string) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== 'page') next.delete('page');
      return next;
    });
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Delivery logs</h1>
      <p className="mt-1 text-sm text-slate-600">{error ? '' : `${total} send attempts`}</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <div>
          <label htmlFor="filter-channel" className="block text-xs font-medium text-slate-600">
            Channel
          </label>
          <select
            id="filter-channel"
            value={channel}
            onChange={(event) => updateParam('channel', event.target.value)}
            className={selectClass}
          >
            <option value="">All channels</option>
            <option value="email">Email</option>
            <option value="sms">SMS</option>
          </select>
        </div>
        <div>
          <label htmlFor="filter-status" className="block text-xs font-medium text-slate-600">
            Status
          </label>
          <select
            id="filter-status"
            value={status}
            onChange={(event) => updateParam('status', event.target.value)}
            className={selectClass}
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {isLoading && items.length === 0 ? (
          <div className="flex justify-center py-12">
            <Spinner label="Loading delivery logs…" className="h-5 w-5" />
          </div>
        ) : error ? (
          <div className="space-y-3">
            <Alert variant="error">{error}</Alert>
            <Button variant="secondary" onClick={reload}>
              Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No delivery logs"
            description={channel || status ? 'Nothing matches these filters.' : 'Send a message to see it here.'}
          />
        ) : (
          <Table caption="Delivery logs" columns={deliveryColumns} rows={items} getRowKey={(log) => log.id} />
        )}
        <Pagination page={page} totalPages={totalPages} onPageChange={(next) => updateParam('page', String(next))} />
      </div>
    </div>
  );
}

export default DeliveryLogsPage;
