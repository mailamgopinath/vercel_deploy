// Small helpers used all over the admin panel.

export const rupees = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

export const date = (value) =>
  value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

export const dateTime = (value) =>
  value ? new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—";

// "2026-10-03" in the admin's own time zone (matches what <input type="date"> gives).
export function dayKey(value) {
  const d = new Date(value);
  const two = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

// Products have no SKU column, so we make a stable one from the id.
export const sku = (id) => `SH-${String(id).padStart(5, "0")}`;

// What the admin sees for each order status. The database keeps the key.
export const orderStatusLabels = {
  placed: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};

// An order moves forward along this line.
const flow = ["placed", "confirmed", "processing", "shipped", "delivered"];

export const nextStatus = (status) => {
  const index = flow.indexOf(status);
  return index >= 0 ? flow[index + 1] : undefined;
};

// Every status this order may be changed to.
export function allowedStatuses(status) {
  const index = flow.indexOf(status);
  if (index < 0 || status === "delivered") return [];
  return [...flow.slice(index + 1), "cancelled"];
}

export const paymentMethod = (method) => (method === "razorpay" ? "Online (Razorpay)" : "Cash on delivery");

// Orders that count as sales (the same rule the server uses).
export const isSale = (order) => !["cancelled", "returned", "awaiting_payment"].includes(order.status);
