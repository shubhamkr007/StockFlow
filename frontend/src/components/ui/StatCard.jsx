import { cn } from "../../lib/utils";
import { Card } from "./Card";

const ACCENTS = {
  brand: "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300",
  emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
  amber: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
  sky: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
};

export function StatCard({ icon: Icon, label, value, hint, accent = "brand", loading }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
        {Icon && (
          <span className={cn("flex h-9 w-9 items-center justify-center rounded-lg", ACCENTS[accent])}>
            <Icon className="h-5 w-5" />
          </span>
        )}
      </div>
      <div className="mt-3">
        {loading ? (
          <div className="h-8 w-20 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        ) : (
          <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {value}
          </p>
        )}
        {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      </div>
    </Card>
  );
}
