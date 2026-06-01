import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  DollarSign,
  Package,
  ShoppingCart,
  Users,
} from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { StatCard } from "../components/ui/StatCard";
import { Card, CardBody, CardHeader, CardTitle } from "../components/ui/Card";
import { Badge, OrderStatusBadge, StockBadge } from "../components/ui/Badge";
import { EmptyState, ErrorState } from "../components/ui/EmptyState";
import { useDashboard } from "../hooks/useDashboard";
import { useProducts } from "../hooks/useProducts";
import { formatCurrency, formatDate, formatNumber, initials } from "../lib/utils";

const HEALTH_COLORS = { Healthy: "#10b981", Low: "#f59e0b", Out: "#f43f5e" };

export default function DashboardPage() {
  const { data: stats, isLoading, isError, error, refetch } = useDashboard();
  const { data: products = [] } = useProducts();

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader title="Dashboard" subtitle="Overview of your store." />
        <Card>
          <ErrorState message={error.message} onRetry={refetch} />
        </Card>
      </div>
    );
  }

  const chartData = [...products]
    .map((p) => ({
      name: p.name.length > 18 ? `${p.name.slice(0, 17)}…` : p.name,
      value: Number((p.price * p.quantity).toFixed(2)),
    }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 6)
    .reverse();

  const healthy = stats ? Math.max(stats.total_products - stats.low_stock_count, 0) : 0;
  const low = stats ? Math.max(stats.low_stock_count - stats.out_of_stock_count, 0) : 0;
  const out = stats?.out_of_stock_count ?? 0;
  const healthData = [
    { name: "Healthy", value: healthy },
    { name: "Low", value: low },
    { name: "Out", value: out },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle="A quick overview of inventory, customers and orders."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Package}
          label="Total products"
          value={formatNumber(stats?.total_products)}
          hint={stats ? `${stats.low_stock_count} low · ${stats.out_of_stock_count} out of stock` : ""}
          accent="brand"
          loading={isLoading}
        />
        <StatCard
          icon={Users}
          label="Total customers"
          value={formatNumber(stats?.total_customers)}
          accent="sky"
          loading={isLoading}
        />
        <StatCard
          icon={ShoppingCart}
          label="Total orders"
          value={formatNumber(stats?.total_orders)}
          hint={stats ? `${formatCurrency(stats.total_revenue)} in revenue` : ""}
          accent="emerald"
          loading={isLoading}
        />
        <StatCard
          icon={DollarSign}
          label="Inventory value"
          value={formatCurrency(stats?.total_inventory_value)}
          accent="amber"
          loading={isLoading}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Top products by inventory value</CardTitle>
            <Boxes className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardBody>
            {chartData.length === 0 ? (
              <EmptyState icon={Boxes} title="No inventory data" description="Add products to see this chart." />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={chartData} layout="vertical" margin={{ left: 12, right: 16 }}>
                  <XAxis
                    type="number"
                    tickFormatter={(v) => `$${formatNumber(v)}`}
                    tick={{ fontSize: 12, fill: "#94a3b8" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={120}
                    tick={{ fontSize: 12, fill: "#94a3b8" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(99,102,241,0.08)" }}
                    formatter={(value) => [formatCurrency(value), "Value"]}
                    contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 13 }}
                  />
                  <Bar dataKey="value" fill="#6366f1" radius={[0, 6, 6, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Low stock alerts</CardTitle>
            {stats?.low_stock_count > 0 && <Badge tone="warning">{stats.low_stock_count}</Badge>}
          </CardHeader>
          <CardBody className="p-0">
            {isLoading ? (
              <div className="space-y-3 p-5">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-10 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
                ))}
              </div>
            ) : stats.low_stock_products.length === 0 ? (
              <EmptyState
                icon={AlertTriangle}
                title="All good"
                description="No products are running low on stock."
              />
            ) : (
              <ul className="max-h-[280px] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                {stats.low_stock_products.map((product) => (
                  <li key={product.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                        {product.name}
                      </p>
                      <p className="font-mono text-xs text-slate-400">{product.sku}</p>
                    </div>
                    <StockBadge quantity={product.quantity} isLowStock={product.is_low_stock} />
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent orders</CardTitle>
            <Link
              to="/orders"
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardBody className="p-0">
            {isLoading ? (
              <div className="space-y-3 p-5">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
                ))}
              </div>
            ) : stats.recent_orders.length === 0 ? (
              <EmptyState icon={ShoppingCart} title="No orders yet" description="New orders will show up here." />
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {stats.recent_orders.map((order) => (
                  <li key={order.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                        {initials(order.customer.full_name)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                          {order.customer.full_name}
                        </p>
                        <p className="text-xs text-slate-400">
                          #{order.id} · {order.item_count} item{order.item_count === 1 ? "" : "s"} ·{" "}
                          {formatDate(order.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <OrderStatusBadge status={order.status} />
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                        {formatCurrency(order.total_amount)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Stock health</CardTitle>
          </CardHeader>
          <CardBody>
            {isLoading || healthData.length === 0 ? (
              <EmptyState icon={Package} title="No data" description="Add products to see stock health." />
            ) : (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={healthData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {healthData.map((entry) => (
                        <Cell key={entry.name} fill={HEALTH_COLORS[entry.name]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => [`${value} products`, name]}
                      contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 13 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-2 flex justify-center gap-4">
                  {healthData.map((entry) => (
                    <div key={entry.name} className="flex items-center gap-1.5 text-xs text-slate-500">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: HEALTH_COLORS[entry.name] }}
                      />
                      {entry.name} ({entry.value})
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
