import { Modal } from "../ui/Modal";
import { LoadingState } from "../ui/Spinner";
import { OrderStatusBadge } from "../ui/Badge";
import { Table, TBody, TD, TH, THead, TR } from "../ui/Table";
import { formatCurrency, formatDate, initials } from "../../lib/utils";
import { useOrder } from "../../hooks/useOrders";

export function OrderDetailModal({ open, onClose, orderId }) {
  const { data: order, isLoading } = useOrder(orderId, open);

  return (
    <Modal open={open} onClose={onClose} title={orderId ? `Order #${orderId}` : "Order"} size="lg">
      {isLoading || !order ? (
        <LoadingState label="Loading order…" />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                {initials(order.customer.full_name)}
              </div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {order.customer.full_name}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{order.customer.email}</p>
              </div>
            </div>
            <div className="text-right">
              <OrderStatusBadge status={order.status} />
              <p className="mt-1 text-xs text-slate-400">{formatDate(order.created_at)}</p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <Table>
              <THead>
                <TH>Product</TH>
                <TH className="text-right">Unit price</TH>
                <TH className="text-right">Qty</TH>
                <TH className="text-right">Subtotal</TH>
              </THead>
              <TBody>
                {order.items.map((item) => (
                  <TR key={item.id}>
                    <TD className="font-medium text-slate-800 dark:text-slate-200">
                      {item.product_name}
                    </TD>
                    <TD className="text-right">{formatCurrency(item.unit_price)}</TD>
                    <TD className="text-right">{item.quantity}</TD>
                    <TD className="text-right font-medium">{formatCurrency(item.subtotal)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/50">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Total</span>
            <span className="text-xl font-bold text-slate-900 dark:text-slate-50">
              {formatCurrency(order.total_amount)}
            </span>
          </div>
        </div>
      )}
    </Modal>
  );
}
