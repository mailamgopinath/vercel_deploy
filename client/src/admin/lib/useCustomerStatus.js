// Activate or deactivate a customer account.
import api, { errorMessage } from "../../api";
import { useToast } from "../components/ToastNotification";
import { useConfirm } from "../components/ConfirmationModal";

export function useCustomerStatus(onDone) {
  const toast = useToast();
  const confirm = useConfirm();

  return async function toggle(customer) {
    const deactivate = customer.status !== "inactive";
    if (deactivate) {
      const yes = await confirm({
        title: `Deactivate ${customer.name}?`,
        message: "They will be logged out and can't log in until you activate the account again.",
        confirmLabel: "Deactivate",
        danger: true,
      });
      if (!yes) return;
    }
    try {
      await api.put(`/admin/customers/${customer.id}`, { status: deactivate ? "inactive" : "active" });
      toast.success(deactivate ? "Account deactivated" : "Account activated");
      await onDone();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };
}
