// Edit a customer's details.
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import api, { errorMessage } from "../api";
import { applyServerErrors, customerSchema } from "./lib/schemas";
import Modal from "./components/Modal";
import FormInput from "./components/FormInput";
import FormSelect from "./components/FormSelect";
import LoadingSpinner from "./components/LoadingSpinner";
import { useToast } from "./components/ToastNotification";

export default function CustomerModal({ customer, onClose, onSaved }) {
  const toast = useToast();
  const [formError, setFormError] = useState("");
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: customer.name,
      email: customer.email,
      phone: customer.phone || "",
      status: customer.status === "inactive" ? "inactive" : "active",
    },
  });

  async function save(values) {
    setFormError("");
    try {
      await api.put(`/admin/customers/${customer.id}`, values);
      toast.success("Customer updated");
      await onSaved();
      onClose();
    } catch (err) {
      applyServerErrors(err, setError);
      setFormError(errorMessage(err));
    }
  }

  return (
    <Modal title="Edit customer" onClose={onClose}>
      <form onSubmit={handleSubmit(save)} noValidate>
        {formError && <div className="adm-alert error" role="alert">{formError}</div>}
        <FormInput label="Name" required error={errors.name?.message} {...register("name")} />
        <FormInput label="Email" required type="email" hint="The customer logs in with this." error={errors.email?.message} {...register("email")} />
        <FormInput label="Phone" type="tel" placeholder="+91 98765 43210" error={errors.phone?.message} {...register("phone")} />
        <FormSelect label="Account status" options={[["active", "Active"], ["inactive", "Inactive (can't log in)"]]} error={errors.status?.message} {...register("status")} />
        <div className="adm-modal-actions">
          <button type="button" className="adm-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="adm-btn primary" disabled={isSubmitting}>
            {isSubmitting && <LoadingSpinner size={15} label="Saving" />} Save changes
          </button>
        </div>
      </form>
    </Modal>
  );
}
