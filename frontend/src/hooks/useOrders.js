import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ordersApi } from "../api/orders";

export const orderKeys = {
  all: ["orders"],
  list: ["orders", "list"],
  detail: (id) => ["orders", "detail", id],
};

export function useOrders() {
  return useQuery({ queryKey: orderKeys.list, queryFn: () => ordersApi.list() });
}

export function useOrder(id, enabled = true) {
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: () => ordersApi.get(id),
    enabled: Boolean(id) && enabled,
  });
}

function useInvalidateOrders() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: orderKeys.all });
    // Orders move stock, so products and dashboard must refresh too.
    queryClient.invalidateQueries({ queryKey: ["products"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };
}

export function useCreateOrder() {
  const invalidate = useInvalidateOrders();
  return useMutation({
    mutationFn: ordersApi.create,
    onSuccess: () => {
      invalidate();
      toast.success("Order placed");
    },
  });
}

export function useDeleteOrder() {
  const invalidate = useInvalidateOrders();
  return useMutation({
    mutationFn: ordersApi.remove,
    onSuccess: () => {
      invalidate();
      toast.success("Order cancelled and stock restored");
    },
    onError: (error) => toast.error(error.message),
  });
}
