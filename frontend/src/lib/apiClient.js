import axios from "axios";

// In production set VITE_API_URL to the deployed backend, e.g.
// https://stockflow-api.onrender.com/api/v1
// In development we fall back to "/api/v1", which Vite proxies to the backend.
const baseURL = import.meta.env.VITE_API_URL || "/api/v1";

export const apiClient = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
  timeout: 20000,
});

/**
 * Normalises any axios failure into a consistent Error whose `.message` is safe
 * to show in a toast and whose `.code`/`.fields` carry structured detail.
 */
export class ApiError extends Error {
  constructor(message, { code, status, fields } = {}) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      const payload = data?.error ?? {};
      const fields = mapValidationFields(payload.details);
      const message =
        payload.message ||
        (status >= 500
          ? "Something went wrong on the server. Please try again."
          : "Request failed.");
      return Promise.reject(new ApiError(message, { code: payload.code, status, fields }));
    }
    if (error.request) {
      return Promise.reject(
        new ApiError("Cannot reach the server. Check your connection and try again.", {
          code: "NETWORK_ERROR",
        }),
      );
    }
    return Promise.reject(new ApiError(error.message || "Unexpected error."));
  },
);

// Turn FastAPI validation detail into a { fieldName: message } map for forms.
function mapValidationFields(details) {
  if (!Array.isArray(details)) return undefined;
  const fields = {};
  for (const item of details) {
    const location = Array.isArray(item?.loc) ? item.loc : [];
    const name = location[location.length - 1];
    if (name && !(name in fields)) fields[name] = item.msg;
  }
  return Object.keys(fields).length ? fields : undefined;
}
