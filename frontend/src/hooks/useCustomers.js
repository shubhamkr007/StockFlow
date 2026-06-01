import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { customersApi } from "../api/customers";

export const customerKeys = {
  all: ["customers"],
  list: (search) => ["customers", "list", search ?? ""],
};

export function useCustomers(search) {
  return useQuery({
    queryKey: customerKeys.list(search),
    queryFn: () => customersApi.list(search ? { search } : {}),
  });
}

function useInvalidateCustomers() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: customerKeys.all });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };
}

export function useCreateCustomer() {
  const invalidate = useInvalidateCustomers();
  return useMutation({
    mutationFn: customersApi.create,
    onSuccess: () => {
      invalidate();
      toast.success("Customer added");
    },
  });
}

export function useDeleteCustomer() {
  const invalidate = useInvalidateCustomers();
  return useMutation({
    mutationFn: customersApi.remove,
    onSuccess: () => {
      invalidate();
      toast.success("Customer deleted");
    },
    onError: (error) => toast.error(error.message),
  });
}
