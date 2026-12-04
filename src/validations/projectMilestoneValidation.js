import * as Yup from "yup";

export const projectMilestoneValidationSchema = Yup.object({
  description: Yup.string()
    .trim()
    .required("Description is required."),
  amount: Yup.number()
    .transform((value, originalValue) =>
      originalValue === "" ? undefined : value,
    )
    .typeError("Amount must be a number.")
    .min(0, "Amount cannot be negative.")
    .required("Amount is required."),
  paymentReceived: Yup.boolean().required("Select a payment status."),
  paymentMode: Yup.string()
    .oneOf(["bank", "paypal"], "Select a valid payment mode.")
    .required("Payment mode is required."),
  receivingDate: Yup.string()
    .required("Receiving date is required."),
  invoiceNumber: Yup.string()
    .trim()
    .required("Invoice number is required."),
});
