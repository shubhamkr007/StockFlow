import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input, Textarea } from "../ui/Input";
import { applyApiError } from "../../lib/formErrors";
import { useCreateProduct, useUpdateProduct } from "../../hooks/useProducts";

const EMPTY = { name: "", sku: "", price: "", quantity: "", description: "" };

export function ProductFormModal({ open, onClose, product }) {
  const isEdit = Boolean(product);
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({ defaultValues: EMPTY });

  useEffect(() => {
    if (!open) return;
    reset(
      product
        ? {
            name: product.name,
            sku: product.sku,
            price: product.price,
            quantity: product.quantity,
            description: product.description ?? "",
          }
        : EMPTY,
    );
  }, [open, product, reset]);

  const onSubmit = async (values) => {
    const payload = {
      name: values.name.trim(),
      sku: values.sku.trim(),
      price: Number(values.price),
      quantity: Number(values.quantity),
      description: values.description?.trim() || null,
    };
    try {
      if (isEdit) {
        await updateProduct.mutateAsync({ id: product.id, payload });
      } else {
        await createProduct.mutateAsync(payload);
      }
      onClose();
    } catch (error) {
      applyApiError(error, setError, ["name", "sku", "price", "quantity", "description"]);
    }
  };

  const saving = createProduct.isPending || updateProduct.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit product" : "New product"}
      description={isEdit ? "Update the product details below." : "Add a product to your inventory."}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Product name"
          placeholder="e.g. Wireless Headphones"
          error={errors.name?.message}
          {...register("name", {
            required: "Name is required",
            maxLength: { value: 255, message: "Name is too long" },
          })}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="SKU / code"
            placeholder="e.g. AUD-001"
            error={errors.sku?.message}
            {...register("sku", {
              required: "SKU is required",
              maxLength: { value: 64, message: "SKU is too long" },
            })}
          />
          <Input
            label="Price (USD)"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            error={errors.price?.message}
            {...register("price", {
              required: "Price is required",
              min: { value: 0, message: "Price can't be negative" },
              valueAsNumber: true,
            })}
          />
        </div>
        <Input
          label="Quantity in stock"
          type="number"
          min="0"
          step="1"
          placeholder="0"
          error={errors.quantity?.message}
          {...register("quantity", {
            required: "Quantity is required",
            min: { value: 0, message: "Quantity can't be negative" },
            validate: (value) => Number.isInteger(Number(value)) || "Must be a whole number",
            valueAsNumber: true,
          })}
        />
        <Textarea
          label="Description (optional)"
          placeholder="Short description of the product"
          error={errors.description?.message}
          {...register("description", {
            maxLength: { value: 1000, message: "Description is too long" },
          })}
        />

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {isEdit ? "Save changes" : "Create product"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
