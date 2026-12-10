// /admin/orders/:id/invoice -- a printable invoice. "Save as PDF" uses the browser's print window.
import React from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Printer } from "lucide-react";
import { useApi } from "./lib/useApi";
import { date, paymentMethod, rupees } from "./lib/format";
import StatusBadge from "./components/StatusBadge";
import { ErrorState } from "./components/EmptyState";
import { Skeleton } from "./components/LoadingSpinner";

function Invoice() {
  const { id } = useParams();
  const { data: order, loading, error, reload } = useApi(`/admin/orders/${id}`);

  if (error) return <div className="adm-card"><ErrorState message={error} onRetry={reload} /></div>;
  if (loading || !order) return <div className="adm-card adm-pad"><Skeleton rows={8} height={28} /></div>;

  return (
    <>
      <div className="adm-title-row adm-no-print adm-invoice-bar">
        <Link to={`/admin/orders/${order.id}`} className="adm-btn"><ArrowLeft size={16} /> Back to order</Link>
        <button type="button" className="adm-btn primary" onClick={() => window.print()}><Printer size={16} /> Print / save as PDF</button>
      </div>

      <div className="adm-card adm-invoice">
        <div className="adm-title-row">
          <div>
            <h1>INVOICE</h1>
            <p>StyleHub</p>
          </div>
          <div className="right">
            <strong>Invoice #{order.id}</strong>
            <p>{date(order.created_at)}</p>
            <StatusBadge status={order.status} />
          </div>
        </div>

        <div className="adm-title-row">
          <p><strong>Bill to</strong><br />{order.customer_name}<br />{order.customer_email}<br />{order.address}</p>
          <p className="right"><strong>Payment</strong><br />{paymentMethod(order.payment_method)}<br />Status: {order.payment_status}</p>
        </div>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Item</th><th>Size / Color</th><th className="right">Price</th><th className="right">Qty</th><th className="right">Amount</th></tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={index}>
                  <td>{item.name}</td>
                  <td>{[item.size, item.color].filter(Boolean).join(" / ") || "-"}</td>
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
      </div>
    </>
  );
}

export default Invoice;
