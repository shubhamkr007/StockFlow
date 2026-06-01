import { apiClient } from "../lib/apiClient";

export const productsApi = {
  list: async (params = {}) => (await apiClient.get("/products", { params })).data,
  get: async (id) => (await apiClient.get(`/products/${id}`)).data,
  create: async (payload) => (await apiClient.post("/products", payload)).data,
  update: async (id, payload) => (await apiClient.put(`/products/${id}`, payload)).data,
  remove: async (id) => (await apiClient.delete(`/products/${id}`)).data,
};
