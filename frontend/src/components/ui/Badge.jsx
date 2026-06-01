import { cn } from "../../lib/utils";

const TONES = {
  neutral: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  brand: "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300",
  success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  warning: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  danger: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
};

export function Badge({ tone = "neutral", className, children }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StockBadge({ quantity, isLowStock }) {
  if (quantity <= 0) return <Badge tone="danger">Out of stock</Badge>;
  if (isLowStock) return <Badge tone="warning">Low · {quantity}</Badge>;
  return <Badge tone="success">{quantity} in stock</Badge>;
}

export function OrderStatusBadge({ status }) {
  const tone = status === "cancelled" ? "danger" : status === "pending" ? "warning" : "success";
  return <Badge tone={tone}>{status[0].toUpperCase() + status.slice(1)}</Badge>;
}
