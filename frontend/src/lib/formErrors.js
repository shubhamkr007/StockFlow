import { toast } from "sonner";

/**
 * Push a normalised ApiError onto a react-hook-form. Field-level validation
 * errors (422) are attached to their inputs; anything else (conflicts, network,
 * server) is surfaced as a toast.
 */
export function applyApiError(error, setError, knownFields = []) {
  if (error?.fields && Object.keys(error.fields).length) {
    for (const [name, message] of Object.entries(error.fields)) {
      if (!knownFields.length || knownFields.includes(name)) {
        setError(name, { type: "server", message });
      }
    }
    return;
  }
  toast.error(error?.message || "Something went wrong.");
}
