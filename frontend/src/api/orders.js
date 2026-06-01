import { apiClient } from "../lib/apiClient";

export const ordersApi = {
  list: async (params = {}) => (await apiClient.get("/orders", { params })).data,
  get: async (id) => (await apiClient.get(`/orders/${id}`)).data,
  create: async (payload) => (await apiClient.post("/orders", payload)).data,
  remove: async (id) => (await apiClient.delete(`/orders/${id}`)).data,
};
