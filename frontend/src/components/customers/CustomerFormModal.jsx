import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { applyApiError } from "../../lib/formErrors";
import { useCreateCustomer } from "../../hooks/useCustomers";

const EMPTY = { full_name: "", email: "", phone: "" };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-()\s]{7,32}$/;

export function CustomerFormModal({ open, onClose }) {
  const createCustomer = useCreateCustomer();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({ defaultValues: EMPTY });

  useEffect(() => {
    if (open) reset(EMPTY);
  }, [open, reset]);

  const onSubmit = async (values) => {
    try {
      await createCustomer.mutateAsync({
        full_name: values.full_name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
      });
      onClose();
    } catch (error) {
      applyApiError(error, setError, ["full_name", "email", "phone"]);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New customer"
      description="Add a customer to your directory."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Full name"
          placeholder="e.g. Jane Doe"
          error={errors.full_name?.message}
          {...register("full_name", { required: "Full name is required" })}
        />
        <Input
          label="Email address"
          type="email"
          placeholder="jane@example.com"
          error={errors.email?.message}
          {...register("email", {
            required: "Email is required",
            pattern: { value: EMAIL_RE, message: "Enter a valid email address" },
          })}
        />
        <Input
          label="Phone number"
          placeholder="+1 555 0100"
          error={errors.phone?.message}
          {...register("phone", {
            required: "Phone number is required",
            pattern: { value: PHONE_RE, message: "Enter a valid phone number" },
          })}
        />

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={createCustomer.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={createCustomer.isPending}>
            Add customer
          </Button>
        </div>
      </form>
    </Modal>
  );
}
