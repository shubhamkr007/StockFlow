import { apiClient } from "../lib/apiClient";

export const dashboardApi = {
  stats: async () => (await apiClient.get("/dashboard/stats")).data,
};
