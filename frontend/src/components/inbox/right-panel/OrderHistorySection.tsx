import type { OrderSummary } from '@/types/customer';
import { formatRelativeTime } from '@/lib/utils/time';

interface OrderHistorySectionProps {
  orders: OrderSummary[];
}

const ORDER_STATUS_STYLES: Record<string, string> = {
  delivered: 'bg-green-100 text-green-700',
  shipped: 'bg-blue-100 text-blue-700',
  processing: 'bg-yellow-100 text-yellow-700',
  cancelled: 'bg-red-100 text-red-700',
  pending: 'bg-slate-100 text-slate-600',
};

function getStatusStyle(status: string): string {
  return ORDER_STATUS_STYLES[status.toLowerCase()] ?? 'bg-slate-100 text-slate-600';
}

export function OrderHistorySection({ orders }: OrderHistorySectionProps) {
  return (
    <div className="px-4 py-4">
      <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        Order History
      </h3>
      {orders.length === 0 ? (
        <p className="text-xs text-slate-400">No orders</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {orders.map((order) => (
            <div
              key={order.orderId}
              className="flex flex-col gap-0.5 rounded-md border border-slate-100 bg-slate-50 px-2.5 py-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="truncate text-[11px] font-medium text-slate-700"
                  title={order.orderId}
                >
                  #{order.orderId.slice(-8)}
                </span>
                <span
                  className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold capitalize ${getStatusStyle(order.status)}`}
                >
                  {order.status}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-900">
                  {order.currency} {order.totalAmount.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-400">
                  {formatRelativeTime(order.createdAt)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
