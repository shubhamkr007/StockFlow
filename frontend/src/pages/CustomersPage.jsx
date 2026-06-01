import { useState } from "react";
import { Mail, Phone, Plus, Search, Trash2, Users } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Table, TBody, TD, TH, THead, TR } from "../components/ui/Table";
import { LoadingState } from "../components/ui/Spinner";
import { EmptyState, ErrorState } from "../components/ui/EmptyState";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { CustomerFormModal } from "../components/customers/CustomerFormModal";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useCustomers, useDeleteCustomer } from "../hooks/useCustomers";
import { formatDate, initials } from "../lib/utils";

export default function CustomersPage() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const { data: customers, isLoading, isError, error, refetch } = useCustomers(debouncedSearch);

  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const deleteCustomer = useDeleteCustomer();

  const confirmDelete = async () => {
    try {
      await deleteCustomer.mutateAsync(deleting.id);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        subtitle="Your customer directory."
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="h-4 w-4" /> New customer
          </Button>
        }
      />

      <Card>
        <div className="border-b border-slate-100 p-4 dark:border-slate-800">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email…"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        {isLoading ? (
          <LoadingState label="Loading customers…" />
        ) : isError ? (
          <ErrorState message={error.message} onRetry={refetch} />
        ) : customers.length === 0 ? (
          <EmptyState
            icon={Users}
            title={search ? "No customers match your search" : "No customers yet"}
            description={
              search ? "Try a different name or email." : "Add your first customer to get started."
            }
            action={
              !search && (
                <Button onClick={() => setFormOpen(true)}>
                  <Plus className="h-4 w-4" /> New customer
                </Button>
              )
            }
          />
        ) : (
          <Table>
            <THead>
              <TH>Customer</TH>
              <TH>Contact</TH>
              <TH>Added</TH>
              <TH className="text-right">Actions</TH>
            </THead>
            <TBody>
              {customers.map((customer) => (
                <TR key={customer.id}>
                  <TD>
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                        {initials(customer.full_name)}
                      </div>
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {customer.full_name}
                      </span>
                    </div>
                  </TD>
                  <TD>
                    <div className="space-y-1">
                      <p className="flex items-center gap-1.5 text-sm">
                        <Mail className="h-3.5 w-3.5 text-slate-400" /> {customer.email}
                      </p>
                      <p className="flex items-center gap-1.5 text-sm text-slate-500">
                        <Phone className="h-3.5 w-3.5 text-slate-400" /> {customer.phone}
                      </p>
                    </div>
                  </TD>
                  <TD className="text-sm text-slate-400">{formatDate(customer.created_at)}</TD>
                  <TD>
                    <div className="flex justify-end">
                      <button
                        onClick={() => setDeleting(customer)}
                        className="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                        aria-label="Delete"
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

      <CustomerFormModal open={formOpen} onClose={() => setFormOpen(false)} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete customer"
        message={`Delete "${deleting?.full_name}"? Their orders will also be removed.`}
        confirmLabel="Delete"
        loading={deleteCustomer.isPending}
      />
    </div>
  );
}
