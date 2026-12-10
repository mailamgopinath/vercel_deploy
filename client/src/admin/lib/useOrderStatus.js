// Changing an order's status, with a confirmation before cancelling.
import { useState } from "react";
import api, { errorMessage } from "../../api";
import { orderStatusLabels } from "./format";
import { useToast } from "../components/ToastNotification";
import { useConfirm } from "../components/ConfirmationModal";

export function useOrderStatus(onDone) {
  const toast = useToast();
  const confirm = useConfirm();
  const [busyId, setBusyId] = useState(null);

  async function setStatus(order, status) {
    if (status === "cancelled") {
      const yes = await confirm({
        title: `Cancel order #${order.id}?`,
        message: "The items go back into stock. A cancelled order can't be changed again.",
        confirmLabel: "Cancel order",
        danger: true,
      });
      if (!yes) return;
    }
    setBusyId(order.id);
    try {
      await api.put(`/admin/orders/${order.id}/status`, { status });
      toast.success(`Order #${order.id} is now ${orderStatusLabels[status].toLowerCase()}`);
      await onDone();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  return { setStatus, busyId };
}
