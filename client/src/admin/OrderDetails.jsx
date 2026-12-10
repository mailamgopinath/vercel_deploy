// /admin/orders/:id -- products, customer, payment, and status of one order.
import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FileText } from "lucide-react";
import { useApi } from "./lib/useApi";
import { useOrderStatus } from "./lib/useOrderStatus";
import { allowedStatuses, dateTime, orderStatusLabels, paymentMethod, rupees } from "./lib/format";
import PageHeader from "./components/PageHeader";
import StatusBadge from "./components/StatusBadge";
import { ErrorState } from "./components/EmptyState";
import LoadingSpinner, { Skeleton } from "./components/LoadingSpinner";

const steps = ["placed", "confirmed", "processing", "shipped", "delivered"];

function OrderDetails() {
  const { id } = useParams();
  const { data: order, loading, error, reload } = useApi(`/admin/orders/${id}`);
  const { setStatus, busyId } = useOrderStatus(reload);
  const [choice, setChoice] = useState("");

  if (error) return <div className="adm-card"><ErrorState message={error} onRetry={reload} /></div>;
  if (loading || !order) return <div className="adm-card adm-pad"><Skeleton rows={8} height={30} /></div>;

  const options = allowedStatuses(order.status);
  const selected = options.includes(choice) ? choice : options[0] || "";
  const reached = steps.indexOf(order.status);

  return (
    <>
      <PageHeader
        title={`Order #${order.id}`}
        subtitle={`Placed ${dateTime(order.created_at)}`}
        crumbs={[["Orders", "/admin/orders"]]}
        actions={<Link className="adm-btn" to={`/admin/orders/${order.id}/invoice`}><FileText size={16} /> Invoice PDF</Link>}
      />

      {reached >= 0 && (
        <ol className="adm-steps adm-card" aria-label="Order progress">
          {steps.map((step, i) => (
            <li key={step} className={i <= reached ? "done" : ""} aria-current={i === reached ? "step" : undefined}>
              <i>{i + 1}</i>{orderStatusLabels[step]}
            </li>
          ))}
        </ol>
      )}

      <div className="adm-grid wide-left align-start">
        <section className="adm-card">
          <header className="adm-card-head"><h2>Ordered products</h2><StatusBadge status={order.status} /></header>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Product</th><th>Size / Color</th><th className="right">Price</th><th className="right">Qty</th><th className="right">Amount</th></tr></thead>
              <tbody>
                {order.items.map((item, i) => (
                  <tr key={i}>
                    <td>{item.name}</td>
                    <td>{[item.size, item.color].filter(Boolean).join(" / ") || "—"}</td>
                    <td className="right">{rupees(item.price)}</td>
                    <td className="right">{item.quantity}</td>
                    <td className="right">{rupees(item.price * item.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="adm-totals">
            <div><span>Subtotal</span><span>{rupees(order.subtotal)}</span></div>
            {order.discount > 0 && <div><span>Discount ({order.coupon_code})</span><span>−{rupees(order.discount)}</span></div>}
            <div><span>Delivery</span><span>{Number(order.delivery) === 0 ? "Free" : rupees(order.delivery)}</span></div>
            <div className="total"><span>Total</span><span>{rupees(order.total)}</span></div>
          </div>
        </section>

        <div>
          <section className="adm-card adm-form-section">
            <h2>Update status</h2>
            {options.length === 0 ? (
              <p className="adm-hint">This order is {orderStatusLabels[order.status]?.toLowerCase()}, so its status can't be changed.</p>
            ) : (
              <div className="adm-inline-form">
                <select className="adm-input" aria-label="New status" value={selected} onChange={(e) => setChoice(e.target.value)}>
                  {options.map((s) => <option key={s} value={s}>{orderStatusLabels[s]}</option>)}
                </select>
                <button type="button" className="adm-btn primary" disabled={busyId === order.id} onClick={() => setStatus(order, selected)}>
                  {busyId === order.id && <LoadingSpinner size={15} label="Saving" />} Update
                </button>
              </div>
            )}
          </section>

          <section className="adm-card adm-form-section">
            <h2>Customer</h2>
            <dl className="adm-details one">
              <div><dt>Name</dt><dd><Link className="adm-link" to={`/admin/customers/${order.user_id}`}>{order.customer_name}</Link></dd></div>
              <div><dt>Email</dt><dd><a href={`mailto:${order.customer_email}`}>{order.customer_email}</a></dd></div>
              <div><dt>Delivery address</dt><dd>{order.address}</dd></div>
            </dl>
          </section>

          <section className="adm-card adm-form-section">
            <h2>Payment</h2>
            <dl className="adm-details one">
              <div><dt>Method</dt><dd>{paymentMethod(order.payment_method)}</dd></div>
              <div><dt>Status</dt><dd><StatusBadge status={order.payment_status} label={order.payment_status} /></dd></div>
              {order.razorpay_payment_id && <div><dt>Payment ID</dt><dd><code>{order.razorpay_payment_id}</code></dd></div>}
              {order.razorpay_order_id && <div><dt>Razorpay order</dt><dd><code>{order.razorpay_order_id}</code></dd></div>}
              <div><dt>Amount</dt><dd>{rupees(order.total)}</dd></div>
            </dl>
          </section>
        </div>
      </div>
    </>
  );
}

export default OrderDetails;
