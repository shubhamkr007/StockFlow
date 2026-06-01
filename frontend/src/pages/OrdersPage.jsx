import { useState } from "react";
import { Eye, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Table, TBody, TD, TH, THead, TR } from "../components/ui/Table";
import { OrderStatusBadge } from "../components/ui/Badge";
import { LoadingState } from "../components/ui/Spinner";
import { EmptyState, ErrorState } from "../components/ui/EmptyState";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { OrderFormModal } from "../components/orders/OrderFormModal";
import { OrderDetailModal } from "../components/orders/OrderDetailModal";
import { useDeleteOrder, useOrders } from "../hooks/useOrders";
import { formatCurrency, formatDate, initials } from "../lib/utils";

export default function OrdersPage() {
  const { data: orders, isLoading, isError, error, refetch } = useOrders();
  const [formOpen, setFormOpen] = useState(false);
  const [detailId, setDetailId] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const deleteOrder = useDeleteOrder();

  const confirmDelete = async () => {
    try {
      await deleteOrder.mutateAsync(deleting.id);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders"
        subtitle="Create orders and track fulfilment."
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="h-4 w-4" /> Create order
          </Button>
        }
      />

      <Card>
        {isLoading ? (
          <LoadingState label="Loading orders…" />
        ) : isError ? (
          <ErrorState message={error.message} onRetry={refetch} />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="No orders yet"
            description="Create your first order. Stock is reserved automatically."
            action={
              <Button onClick={() => setFormOpen(true)}>
                <Plus className="h-4 w-4" /> Create order
              </Button>
            }
          />
        ) : (
          <Table>
            <THead>
              <TH>Order</TH>
              <TH>Customer</TH>
              <TH className="text-center">Items</TH>
              <TH className="text-right">Total</TH>
              <TH>Status</TH>
              <TH>Date</TH>
              <TH className="text-right">Actions</TH>
            </THead>
            <TBody>
              {orders.map((order) => (
                <TR
                  key={order.id}
                  className="cursor-pointer"
                  onClick={() => setDetailId(order.id)}
                >
                  <TD className="font-semibold text-slate-900 dark:text-slate-100">#{order.id}</TD>
                  <TD>
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-[11px] font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                        {initials(order.customer.full_name)}
                      </div>
                      <div className="leading-tight">
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {order.customer.full_name}
                        </p>
                        <p className="text-xs text-slate-400">{order.customer.email}</p>
                      </div>
                    </div>
                  </TD>
                  <TD className="text-center">{order.item_count}</TD>
                  <TD className="text-right font-semibold">{formatCurrency(order.total_amount)}</TD>
                  <TD>
                    <OrderStatusBadge status={order.status} />
                  </TD>
                  <TD className="text-sm text-slate-400">{formatDate(order.created_at)}</TD>
                  <TD onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setDetailId(order.id)}
                        className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-800"
                        aria-label="View"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleting(order)}
                        className="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                        aria-label="Cancel order"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      <OrderFormModal open={formOpen} onClose={() => setFormOpen(false)} />
      <OrderDetailModal
        open={Boolean(detailId)}
        orderId={detailId}
        onClose={() => setDetailId(null)}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Cancel order"
        message={`Cancel order #${deleting?.id}? The reserved stock will be returned to inventory.`}
        confirmLabel="Cancel order"
        loading={deleteOrder.isPending}
      />
    </div>
  );
}
