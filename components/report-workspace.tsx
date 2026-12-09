"use client";

import { useState, type FormEvent } from "react";
import { FileSpreadsheet, FileText, LoaderCircle } from "lucide-react";
import { Money } from "./currency-provider";

type ReportItem = { name: string; quantity: number; unitPrice: number; total: number };
type ReportOrder = { id: string; status: string; date: string; customer: string; email: string; total: number; items: ReportItem[] };

export function ReportWorkspace({ products }: { products: { id: string; name: string }[] }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState<{ shop: { name: string }; generatedAt: string; orders: ReportOrder[] } | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    if (body.startDate && body.endDate && body.startDate > body.endDate) {
      setError("Start date cannot be after end date.");
      return;
    }
    setBusy(true);
    setError("");
    setFilters(body);
    try {
      const response = await fetch("/api/seller-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, format: "json" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not generate report.");
      setReport(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate report.");
    } finally {
      setBusy(false);
    }
  }

  async function exportReport(format: "pdf" | "xlsx") {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/seller-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...filters, format }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({ error: "Export failed." }));
        throw new Error(data.error);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `haritrip-sales-report.${format === "pdf" ? "pdf" : "xlsx"}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed.");
    } finally {
      setBusy(false);
    }
  }

  const totalValue = report?.orders.reduce((sum, order) => sum + order.total, 0) ?? 0;
  const quantities = report?.orders.reduce((sum, order) => sum + order.items.reduce((count, item) => count + item.quantity, 0), 0) ?? 0;

  return (
    <section className="report-workspace stack">
      <form className="panel report-filter-form" onSubmit={generate}>
        <div className="section-head">
          <div><span className="eyebrow">Business reporting</span><h1>Sales reports</h1></div>
        </div>
        <div className="grid report-filter-grid">
          <label>Start date<input type="date" name="startDate" /></label>
          <label>End date<input type="date" name="endDate" /></label>
          <label>Order status
            <select name="status" defaultValue="CONFIRMED">
              <option value="">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="PROCESSING">Processing</option>
              <option value="SHIPPED">Shipped</option>
              <option value="DELIVERED">Delivered</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </label>
          <label>Product
            <select name="product" defaultValue="">
              <option value="">All products</option>
              {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
            </select>
          </label>
        </div>
        <button className="button" disabled={busy} type="submit">
          {busy && <LoaderCircle size={16} className="button-spinner" />}
          Generate report
        </button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {report && (
        <section className="panel report-preview">
          <div className="section-head">
            <div>
              <span className="eyebrow">{report.shop.name}</span>
              <h2>Report preview</h2>
              <small>Generated {new Date(report.generatedAt).toLocaleString("en-MM")}</small>
            </div>
            <div className="report-export-actions">
              <button type="button" className="button" disabled={busy} onClick={() => exportReport("pdf")}><FileText size={16} /> Export PDF</button>
              <button type="button" className="button secondary" disabled={busy} onClick={() => exportReport("xlsx")}><FileSpreadsheet size={16} /> Export Excel</button>
            </div>
          </div>
          <div className="grid cards report-summary">
            <div className="panel"><span>Matching orders</span><strong>{report.orders.length}</strong></div>
            <div className="panel"><span>Total value</span><strong><Money amount={totalValue} /></strong></div>
            <div className="panel"><span>Product quantity</span><strong>{quantities}</strong></div>
          </div>
          {report.orders.length ? (
            <div className="table-scroll">
              <table className="seller-data-table">
                <thead><tr><th>Order ID</th><th>Customer</th><th>Date</th><th>Products</th><th>Quantity</th><th>Status</th><th>Total</th></tr></thead>
                <tbody>
                  {report.orders.map((order) => (
                    <tr key={order.id}>
                      <td>{order.id.slice(-8).toUpperCase()}</td>
                      <td>{order.customer}</td>
                      <td>{order.date.slice(0, 10)}</td>
                      <td>{order.items.map((item) => item.name).join(", ")}</td>
                      <td>{order.items.reduce((sum, item) => sum + item.quantity, 0)}</td>
                      <td>{order.status}</td>
                      <td><Money amount={order.total} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="empty">No orders match the selected filters.</p>}
        </section>
      )}
    </section>
  );
}
