import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { productsApi } from "../api/products";

export const productKeys = {
  all: ["products"],
  list: (search) => ["products", "list", search ?? ""],
};

export function useProducts(search) {
  return useQuery({
    queryKey: productKeys.list(search),
    queryFn: () => productsApi.list(search ? { search } : {}),
  });
}

function useInvalidateProducts() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: productKeys.all });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };
}

export function useCreateProduct() {
  const invalidate = useInvalidateProducts();
  return useMutation({
    mutationFn: productsApi.create,
    onSuccess: () => {
      invalidate();
      toast.success("Product created");
    },
  });
}

export function useUpdateProduct() {
  const invalidate = useInvalidateProducts();
  return useMutation({
    mutationFn: ({ id, payload }) => productsApi.update(id, payload),
    onSuccess: () => {
      invalidate();
      toast.success("Product updated");
    },
  });
}

export function useDeleteProduct() {
  const invalidate = useInvalidateProducts();
  return useMutation({
    mutationFn: productsApi.remove,
    onSuccess: () => {
      invalidate();
      toast.success("Product deleted");
    },
    onError: (error) => toast.error(error.message),
  });
}
