import { useState } from "react";
import { Package, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Table, TBody, TD, TH, THead, TR } from "../components/ui/Table";
import { StockBadge } from "../components/ui/Badge";
import { LoadingState } from "../components/ui/Spinner";
import { EmptyState, ErrorState } from "../components/ui/EmptyState";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ProductFormModal } from "../components/products/ProductFormModal";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useDeleteProduct, useProducts } from "../hooks/useProducts";
import { formatCurrency, formatDate } from "../lib/utils";

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const { data: products, isLoading, isError, error, refetch } = useProducts(debouncedSearch);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const deleteProduct = useDeleteProduct();

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (product) => {
    setEditing(product);
    setFormOpen(true);
  };

  const confirmDelete = async () => {
    try {
      await deleteProduct.mutateAsync(deleting.id);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        subtitle="Manage your inventory and stock levels."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> New product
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
              placeholder="Search by name or SKU…"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        {isLoading ? (
          <LoadingState label="Loading products…" />
        ) : isError ? (
          <ErrorState message={error.message} onRetry={refetch} />
        ) : products.length === 0 ? (
          <EmptyState
            icon={Package}
            title={search ? "No products match your search" : "No products yet"}
            description={
              search
                ? "Try a different name or SKU."
                : "Add your first product to start tracking inventory."
            }
            action={
              !search && (
                <Button onClick={openCreate}>
                  <Plus className="h-4 w-4" /> New product
                </Button>
              )
            }
          />
        ) : (
          <Table>
            <THead>
              <TH>Product</TH>
              <TH>SKU</TH>
              <TH className="text-right">Price</TH>
              <TH>Stock</TH>
              <TH>Updated</TH>
              <TH className="text-right">Actions</TH>
            </THead>
            <TBody>
              {products.map((product) => (
                <TR key={product.id}>
                  <TD>
                    <p className="font-medium text-slate-900 dark:text-slate-100">{product.name}</p>
                    {product.description && (
                      <p className="max-w-xs truncate text-xs text-slate-400">
                        {product.description}
                      </p>
                    )}
                  </TD>
                  <TD>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {product.sku}
                    </span>
                  </TD>
                  <TD className="text-right font-medium">{formatCurrency(product.price)}</TD>
                  <TD>
                    <StockBadge quantity={product.quantity} isLowStock={product.is_low_stock} />
                  </TD>
                  <TD className="text-sm text-slate-400">{formatDate(product.updated_at)}</TD>
                  <TD>
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => openEdit(product)}
                        className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-800"
                        aria-label="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleting(product)}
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

      <ProductFormModal open={formOpen} onClose={() => setFormOpen(false)} product={editing} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete product"
        message={`Delete "${deleting?.name}"? This can't be undone.`}
        confirmLabel="Delete"
        loading={deleteProduct.isPending}
      />
    </div>
  );
}
