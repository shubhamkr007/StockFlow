import { cn } from "../../lib/utils";

export function Table({ className, ...props }) {
  return (
    <div className="w-full overflow-x-auto">
      <table className={cn("w-full border-collapse text-sm", className)} {...props} />
    </div>
  );
}

export function THead({ children }) {
  return (
    <thead className="border-b border-slate-200 text-left dark:border-slate-800">
      <tr className="text-xs uppercase tracking-wide text-slate-400">{children}</tr>
    </thead>
  );
}

export function TH({ className, ...props }) {
  return <th className={cn("px-4 py-3 font-medium", className)} {...props} />;
}

export function TBody({ children }) {
  return (
    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">{children}</tbody>
  );
}

export function TR({ className, ...props }) {
  return (
    <tr
      className={cn("transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40", className)}
      {...props}
    />
  );
}

export function TD({ className, ...props }) {
  return (
    <td className={cn("px-4 py-3 text-slate-700 dark:text-slate-300", className)} {...props} />
  );
}
