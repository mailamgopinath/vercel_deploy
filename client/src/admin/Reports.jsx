// /admin/reports -- pick a report, optionally a date range, and download it as a CSV file.
import React, { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download } from "lucide-react";
import { useApi } from "./lib/useApi";
import { rupees } from "./lib/format";
import PageHeader from "./components/PageHeader";
import DashboardCard from "./components/DashboardCard";
import DataTable from "./components/DataTable";
import EmptyState from "./components/EmptyState";

const reportTypes = [
  ["sales", "Sales"],
  ["orders", "Orders"],
  ["products", "Products"],
  ["customers", "Customers"],
  ["inventory", "Inventory"],
];

// Wrap a cell in quotes if it has a comma or quote, so Excel reads it correctly.
function csvCell(value) {
  let text = String(value ?? "");
  // Stop spreadsheet apps from running a customer-typed value as a formula.
  if (typeof value === "string" && /^[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function Reports() {
  const [type, setType] = useState("sales");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const dated = type !== "inventory";
  const { data, loading, error, reload } = useApi(`/admin/reports/${type}`, dated ? { from: from || undefined, to: to || undefined } : {});

  function downloadCsv() {
    const lines = [data.columns, ...data.rows].map((row) => row.map(csvCell).join(","));
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });

    // Make a temporary link to the file and click it.
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${type}-report.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const rows = (data?.rows || []).map((cells, index) => ({ id: index, cells }));
  const columns = (data?.columns || []).map((name, i) => ({
    key: `${type}-${i}`,
    header: name,
    sort: (row) => row.cells[i] ?? "",
    render: (row) => row.cells[i] ?? "—",
    align: typeof data.rows[0]?.[i] === "number" ? "right" : undefined,
  }));

  const sales = type === "sales" && data?.rows.length ? data.rows.map(([day, orders, total]) => ({ day, orders, total: Number(total) })) : null;
  const revenue = sales?.reduce((sum, d) => sum + d.total, 0);
  const orderCount = sales?.reduce((sum, d) => sum + Number(d.orders), 0);

  return (
    <>
      <PageHeader title="Reports & Analytics" subtitle="Filter, review and download your store's numbers."
        actions={<button type="button" className="adm-btn primary" onClick={downloadCsv} disabled={!data}><Download size={16} /> Download CSV</button>} />

      <div className="adm-card">
        <div className="adm-tabs" role="group" aria-label="Report type">
          {reportTypes.map(([value, label]) => (
            <button key={value} type="button" className={type === value ? "active" : ""} aria-pressed={type === value} onClick={() => setType(value)}>{label}</button>
          ))}
        </div>
        {dated && (
          <div className="adm-toolbar">
            <label className="adm-filter"><span>From</span><input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
            <label className="adm-filter"><span>To</span><input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
            {(from || to) && <button type="button" className="adm-btn ghost" onClick={() => { setFrom(""); setTo(""); }}>Reset dates</button>}
          </div>
        )}
      </div>

      {sales && (
        <>
          <div className="adm-stats">
            <DashboardCard label="Revenue in this period" value={rupees(revenue)} tone="green" />
            <DashboardCard label="Orders" value={orderCount} />
            <DashboardCard label="Average order" value={rupees(Math.round(revenue / (orderCount || 1)))} />
          </div>
          <section className="adm-card">
            <header className="adm-card-head"><h2>Daily sales</h2></header>
            <div className="adm-chart" role="img" aria-label="Daily sales chart. The same numbers are in the table below.">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sales} margin={{ top: 8, right: 12, left: 8, bottom: 0 }}>
                  <CartesianGrid stroke="#eceef2" vertical={false} />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#6b7280" }} minTickGap={24} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#6b7280" }} width={60} />
                  <Tooltip formatter={(v) => [rupees(v), "Sales"]} cursor={{ fill: "#f3f4f6" }} />
                  <Bar dataKey="total" fill="#2a78d6" radius={[4, 4, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}

      <div className="adm-card">
        <DataTable key={type} columns={columns} rows={rows} loading={loading} error={error} onRetry={reload} resetKey={`${from}|${to}`}
          empty={<EmptyState title="No data for this report" message="Try a wider date range." />} />
      </div>
    </>
  );
}

export default Reports;
