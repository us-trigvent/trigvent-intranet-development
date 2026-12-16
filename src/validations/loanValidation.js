import * as Yup from "yup";

export const loanValidationSchema = Yup.object({
  emp_id: Yup.string().required("Please select an employee."),
  start_date: Yup.string().required("Please select a start date."),
  end_date: Yup.string()
    .required("Please select an end date.")
    .test(
      "end-date-after-start-date",
      "End date cannot be before start date.",
      function (value) {
        return !value || !this.parent.start_date || value >= this.parent.start_date;
      },
    ),
  amount: Yup.number()
    .transform((value, originalValue) =>
      originalValue === "" ? undefined : value,
    )
    .typeError("Please enter a valid amount.")
    .test(
      "valid-loan-amount-format",
      "Amount must have up to 8 whole digits and 2 decimal places.",
      (value) => value === undefined || /^\d{1,8}(?:\.\d{1,2})?$/.test(String(value)),
    )
    .moreThan(0, "Amount must be greater than zero.")
    .required("Please enter a loan amount."),
  remarks: Yup.string().trim().nullable(),
});
