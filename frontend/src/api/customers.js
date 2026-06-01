import { apiClient } from "../lib/apiClient";

export const customersApi = {
  list: async (params = {}) => (await apiClient.get("/customers", { params })).data,
  get: async (id) => (await apiClient.get(`/customers/${id}`)).data,
  create: async (payload) => (await apiClient.post("/customers", payload)).data,
  remove: async (id) => (await apiClient.delete(`/customers/${id}`)).data,
};
