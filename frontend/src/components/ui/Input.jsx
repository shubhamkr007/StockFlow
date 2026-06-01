import { forwardRef, useId } from "react";
import { cn } from "../../lib/utils";

const baseControl =
  "w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 transition-colors placeholder:text-slate-400 " +
  "focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 disabled:cursor-not-allowed disabled:bg-slate-50 " +
  "dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500";

function controlClasses(hasError) {
  return cn(
    baseControl,
    hasError
      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/30"
      : "border-slate-300 dark:border-slate-700",
  );
}

export const Input = forwardRef(function Input(
  { label, error, hint, className, id, ...props },
  ref,
) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="field-label">
          {label}
        </label>
      )}
      <input id={inputId} ref={ref} className={controlClasses(Boolean(error))} {...props} />
      {error ? (
        <p className="field-error">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
});

export const Textarea = forwardRef(function Textarea(
  { label, error, className, id, ...props },
  ref,
) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="field-label">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        ref={ref}
        className={cn(controlClasses(Boolean(error)), "min-h-[84px] resize-y")}
        {...props}
      />
      {error && <p className="field-error">{error}</p>}
    </div>
  );
});

export const Select = forwardRef(function Select(
  { label, error, className, id, children, ...props },
  ref,
) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="field-label">
          {label}
        </label>
      )}
      <select id={inputId} ref={ref} className={controlClasses(Boolean(error))} {...props}>
        {children}
      </select>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
});
