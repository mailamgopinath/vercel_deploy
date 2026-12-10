// /admin/dashboard -- totals, charts and what needs attention.
import React from "react";
import { Link } from "react-router-dom";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  AlertTriangle, Clock, IndianRupee, Package, RotateCcw, ShoppingCart, Star, UserPlus, Users,
} from "lucide-react";
import { useApi } from "./lib/useApi";
import { date, dateTime, dayKey, isSale, orderStatusLabels, rupees } from "./lib/format";
import { getLowStockLimit } from "./lib/settings";
import DashboardCard from "./components/DashboardCard";
import PageHeader from "./components/PageHeader";
import StatusBadge from "./components/StatusBadge";
import EmptyState, { ErrorState } from "./components/EmptyState";
import { Skeleton } from "./components/LoadingSpinner";

const BLUE = "#2a78d6";
const axis = { tickLine: false, axisLine: false, tick: { fontSize: 12, fill: "#6b7280" } };
const compact = (n) => new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(n);

// The last 6 months, including months with no sales.
function lastSixMonths(byMonth) {
  const today = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() - 5 + i, 1);
    const key = dayKey(d).slice(0, 7);
    const found = byMonth.find((m) => m.month === key);
    return { label: d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }), revenue: found?.sales || 0 };
  });
}

// Sales for each of the last 7 days.
function lastSevenDays(orders) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    const key = dayKey(d);
    const sales = orders.filter((o) => isSale(o) && dayKey(o.created_at) === key).reduce((sum, o) => sum + Number(o.total), 0);
    return { label: d.toLocaleDateString("en-IN", { weekday: "short" }), sales };
  });
}

// The newest things that happened in the store.
function recentActivity(orders, customers, returns, reviews) {
  return [
    ...orders.slice(0, 8).map((o) => ({ id: `o${o.id}`, at: o.created_at, icon: ShoppingCart, text: `${o.customer_name} placed order #${o.id} (${rupees(o.total)})`, to: `/admin/orders/${o.id}` })),
    ...customers.slice(0, 8).map((c) => ({ id: `c${c.id}`, at: c.created_at, icon: UserPlus, text: `${c.name} created an account`, to: `/admin/customers/${c.id}` })),
    ...returns.slice(0, 8).map((r) => ({ id: `r${r.id}`, at: r.created_at, icon: RotateCcw, text: `${r.customer_name} asked to return order #${r.order_id}`, to: "/admin/returns" })),
    ...reviews.slice(0, 8).map((r) => ({ id: `v${r.id}`, at: r.created_at, icon: Star, text: `${r.user_name} rated ${r.product_name} ${r.rating}/5`, to: "/admin/reviews" })),
  ]
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 7);
}

function Panel({ title, link, children }) {
  return (
    <section className="adm-card">
      <header className="adm-card-head">
        <h2>{title}</h2>
        {link && <Link to={link}>View all</Link>}
      </header>
      {children}
    </section>
  );
}

function Chart({ children, label }) {
  return (
    <div className="adm-chart" role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
    </div>
  );
}

// A labelled horizontal bar list. rows: [{ key, label, value, to? }]
function BarList({ rows }) {
  const biggest = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="adm-barlist">
      {rows.map((row) => (
        <li key={row.key}>
          <div>
            {row.to ? <Link to={row.to}>{row.label}</Link> : <span>{row.label}</span>}
            <strong>{row.value}</strong>
          </div>
          <span className="adm-bar-track"><i style={{ width: `${(row.value / biggest) * 100}%` }} /></span>
        </li>
      ))}
    </ul>
  );
}

function Dashboard() {
  const summary = useApi("/admin/dashboard");
  const orders = useApi("/admin/orders");
  const customers = useApi("/admin/customers");
  const products = useApi("/admin/products");
  const returns = useApi("/admin/returns");
  const reviews = useApi("/admin/reviews");

  const all = [summary, orders, customers, products, returns, reviews];
  const failed = all.find((r) => r.error);
  const header = <PageHeader title="Dashboard" subtitle="How your store is doing today." />;

  if (failed) return <>{header}<div className="adm-card"><ErrorState message={failed.error} onRetry={() => all.forEach((r) => r.reload())} /></div></>;
  if (all.some((r) => r.loading)) {
    return (
      <>
        {header}
        <div className="adm-stats">{Array.from({ length: 6 }, (_, i) => <div className="adm-stat" key={i}><Skeleton rows={2} /></div>)}</div>
        <div className="adm-card adm-pad"><Skeleton rows={6} height={30} /></div>
      </>
    );
  }

  const data = summary.data;
  const limit = getLowStockLimit();
  const lowStock = products.data.filter((p) => p.status === "active" && p.stock < limit).sort((a, b) => a.stock - b.stock);
  const monthly = lastSixMonths(data.byMonth);
  const weekly = lastSevenDays(orders.data);
  const statuses = Object.entries(orderStatusLabels).map(([key, label]) => ({
    key, label, value: orders.data.filter((o) => o.status === key).length, to: `/admin/orders?status=${key}`,
  }));
  const activity = recentActivity(orders.data, customers.data, returns.data, reviews.data);

  return (
    <>
      {header}

      <div className="adm-stats">
        <DashboardCard label="Total Revenue" value={rupees(data.totalSales)} icon={IndianRupee} tone="green" note="Excludes cancelled and returned" to="/admin/reports" />
        <DashboardCard label="Total Orders" value={data.totalOrders} icon={ShoppingCart} tone="blue" note={`${data.deliveredOrders} delivered`} to="/admin/orders" />
        <DashboardCard label="Total Products" value={data.totalProducts} icon={Package} tone="violet" to="/admin/products" />
        <DashboardCard label="Total Customers" value={data.totalCustomers} icon={Users} tone="blue" to="/admin/customers" />
        <DashboardCard label="Pending Orders" value={data.pendingOrders} icon={Clock} tone="amber" note="Waiting for you to confirm" to="/admin/orders?status=placed" />
        <DashboardCard label="Low Stock Products" value={lowStock.length} icon={AlertTriangle} tone="red" note={`Fewer than ${limit} left`} to="/admin/inventory/low-stock" />
      </div>

      <div className="adm-grid wide-left">
        <Panel title="Monthly revenue">
          <Chart label={`Revenue for the last 6 months: ${monthly.map((m) => `${m.label} ${rupees(m.revenue)}`).join(", ")}`}>
            <AreaChart data={monthly} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#eceef2" vertical={false} />
              <XAxis dataKey="label" {...axis} />
              <YAxis {...axis} width={52} tickFormatter={compact} />
              <Tooltip formatter={(v) => [rupees(v), "Revenue"]} />
              <Area type="monotone" dataKey="revenue" stroke={BLUE} strokeWidth={2} fill={BLUE} fillOpacity={0.1} />
            </AreaChart>
          </Chart>
        </Panel>

        <Panel title="Weekly sales">
          <Chart label={`Sales for the last 7 days: ${weekly.map((d) => `${d.label} ${rupees(d.sales)}`).join(", ")}`}>
            <BarChart data={weekly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#eceef2" vertical={false} />
              <XAxis dataKey="label" {...axis} />
              <YAxis {...axis} width={48} tickFormatter={compact} />
              <Tooltip formatter={(v) => [rupees(v), "Sales"]} cursor={{ fill: "#f3f4f6" }} />
              <Bar dataKey="sales" fill={BLUE} radius={[4, 4, 0, 0]} maxBarSize={32} />
            </BarChart>
          </Chart>
        </Panel>
      </div>

      <div className="adm-grid two">
        <Panel title="Order status distribution">
          {orders.data.length === 0 ? <EmptyState title="No orders yet" /> : <BarList rows={statuses} />}
        </Panel>
        <Panel title="Top selling products">
          {data.topProducts.length === 0 ? (
            <EmptyState title="No sales yet" message="Best sellers show up after your first order." />
          ) : (
            <BarList rows={data.topProducts.map((p) => ({ key: p.id, label: p.name, value: p.sold, to: `/admin/products/${p.id}/edit` }))} />
          )}
        </Panel>
      </div>

      <div className="adm-grid wide-left">
        <Panel title="Recent orders" link="/admin/orders">
          {orders.data.length === 0 ? <EmptyState title="No orders yet" /> : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th className="right">Total</th></tr></thead>
                <tbody>
                  {orders.data.slice(0, 6).map((o) => (
                    <tr key={o.id}>
                      <td><Link className="adm-link" to={`/admin/orders/${o.id}`}>#{o.id}</Link></td>
                      <td>{o.customer_name}</td>
                      <td className="nowrap">{date(o.created_at)}</td>
                      <td><StatusBadge status={o.status} /></td>
                      <td className="right">{rupees(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Recent customers" link="/admin/customers">
          {customers.data.length === 0 ? <EmptyState title="No customers yet" /> : (
            <ul className="adm-list">
              {customers.data.slice(0, 5).map((c) => (
                <li key={c.id}>
                  <i className="adm-avatar" aria-hidden="true">{c.name[0]?.toUpperCase()}</i>
                  <div><Link to={`/admin/customers/${c.id}`}>{c.name}</Link><small>{c.email}</small></div>
                  <small>{date(c.created_at)}</small>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="adm-grid two">
        <Panel title="Low stock alerts" link="/admin/inventory/low-stock">
          {lowStock.length === 0 ? <EmptyState title="Stock looks healthy" message={`Every active product has ${limit} or more.`} /> : (
            <ul className="adm-list">
              {lowStock.slice(0, 6).map((p) => (
                <li key={p.id}>
                  {p.image ? <img src={p.image} alt="" /> : <i className="adm-avatar"><Package size={16} /></i>}
                  <div><Link to={`/admin/products/${p.id}/edit`}>{p.name}</Link><small>{p.category}</small></div>
                  <StatusBadge status={p.stock === 0 ? "out" : "low"} label={p.stock === 0 ? "Out of stock" : `${p.stock} left`} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent activity">
          {activity.length === 0 ? <EmptyState title="Nothing has happened yet" /> : (
            <ul className="adm-list">
              {activity.map(({ id, icon: Icon, text, at, to }) => (
                <li key={id}>
                  <i className="adm-avatar" aria-hidden="true"><Icon size={15} /></i>
                  <div><Link to={to}>{text}</Link><small>{dateTime(at)}</small></div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}

export default Dashboard;
