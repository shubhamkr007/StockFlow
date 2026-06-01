import { useEffect, useMemo } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input, Select } from "../ui/Input";
import { applyApiError } from "../../lib/formErrors";
import { formatCurrency } from "../../lib/utils";
import { useProducts } from "../../hooks/useProducts";
import { useCustomers } from "../../hooks/useCustomers";
import { useCreateOrder } from "../../hooks/useOrders";

const emptyLine = () => ({ product_id: "", quantity: 1 });

export function OrderFormModal({ open, onClose }) {
  const { data: products = [] } = useProducts();
  const { data: customers = [] } = useCustomers();
  const createOrder = useCreateOrder();

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    setError,
    formState: { errors },
  } = useForm({ defaultValues: { customer_id: "", items: [emptyLine()] } });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  useEffect(() => {
    if (open) reset({ customer_id: "", items: [emptyLine()] });
  }, [open, reset]);

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const watchedItems = watch("items");
  const selectedIds = watchedItems.map((it) => Number(it.product_id)).filter(Boolean);

  const total = watchedItems.reduce((sum, item) => {
    const product = productById.get(Number(item.product_id));
    const qty = Number(item.quantity) || 0;
    return sum + (product ? product.price * qty : 0);
  }, 0);

  const onSubmit = async (values) => {
    const payload = {
      customer_id: Number(values.customer_id),
      items: values.items.map((item) => ({
        product_id: Number(item.product_id),
        quantity: Number(item.quantity),
      })),
    };
    try {
      await createOrder.mutateAsync(payload);
      onClose();
    } catch (error) {
      applyApiError(error, setError);
    }
  };

  const noCustomers = customers.length === 0;
  const noProducts = products.length === 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create order"
      description="Select a customer and add the products they're ordering."
      size="lg"
    >
      {noCustomers || noProducts ? (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
          You need at least one {noCustomers ? "customer" : "product"} before creating an order.
        </p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <Select
            label="Customer"
            error={errors.customer_id?.message}
            {...register("customer_id", { required: "Please select a customer" })}
          >
            <option value="">Select a customer…</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.full_name} · {customer.email}
              </option>
            ))}
          </Select>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Line items</p>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => append(emptyLine())}
              >
                <Plus className="h-4 w-4" /> Add item
              </Button>
            </div>

            {fields.map((field, index) => {
              const currentId = Number(watchedItems[index]?.product_id);
              const options = products.filter(
                (p) => p.id === currentId || !selectedIds.includes(p.id),
              );
              const selected = productById.get(currentId);
              return (
                <div
                  key={field.id}
                  className="grid grid-cols-12 items-start gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                >
                  <Select
                    className="col-span-7"
                    error={errors.items?.[index]?.product_id?.message}
                    {...register(`items.${index}.product_id`, { required: "Select a product" })}
                  >
                    <option value="">Select a product…</option>
                    {options.map((p) => (
                      <option key={p.id} value={p.id} disabled={p.quantity <= 0}>
                        {p.name} — {formatCurrency(p.price)} ({p.quantity} in stock)
                      </option>
                    ))}
                  </Select>
                  <Input
                    className="col-span-3"
                    type="number"
                    min="1"
                    step="1"
                    error={errors.items?.[index]?.quantity?.message}
                    {...register(`items.${index}.quantity`, {
                      required: "Qty",
                      min: { value: 1, message: "Min 1" },
                      valueAsNumber: true,
                      validate: (value, formValues) => {
                        const pid = Number(formValues.items[index]?.product_id);
                        const product = productById.get(pid);
                        if (product && value > product.quantity) {
                          return `Only ${product.quantity} left`;
                        }
                        return true;
                      },
                    })}
                  />
                  <div className="col-span-2 flex h-10 items-center justify-end gap-2">
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                      {selected
                        ? formatCurrency(selected.price * (Number(watchedItems[index]?.quantity) || 0))
                        : "—"}
                    </span>
                    {fields.length > 1 && (
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/50">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Order total
            </span>
            <span className="text-lg font-bold text-slate-900 dark:text-slate-50">
              {formatCurrency(total)}
            </span>
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={onClose} disabled={createOrder.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={createOrder.isPending}>
              Place order
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
