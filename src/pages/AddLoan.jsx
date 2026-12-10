import { useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useFormik } from "formik";
import {
  CalendarDays,
  HandCoins,
  Loader2,
  Save,
  UserRound,
} from "lucide-react";
import { useToast } from "../components/ToastProvider";
import { fetchEmployees } from "../redux/actions/employeeActions";
import { addLoan } from "../redux/actions/loanActions";
import { clearLoanStatus } from "../redux/slices/loanSlice";
import { loanValidationSchema } from "../validations/loanValidation";

const inputClass =
  "w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none transition placeholder:text-neutral-400 focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10 disabled:cursor-not-allowed disabled:bg-surface-muted";

const initialValues = {
  emp_id: "",
  start_date: "",
  end_date: "",
  amount: "",
  remarks: "",
};

const apiId = (value) =>
  /^\d+$/.test(String(value)) ? Number(value) : String(value);

function Field({ label, name, required, error, children }) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-medium text-text-secondary"
      >
        {label}
        {required && <span className="ml-1 text-danger">*</span>}
      </label>
      {children}
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}

export default function AddLoan() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const {
    records: employeeRecords = [],
    loading: employeesLoading,
    error: employeesError,
  } = useSelector((state) => state.employees);
  const { submitting } = useSelector((state) => state.loans);

  const employees = useMemo(
    () =>
      employeeRecords
        .map((employee) => {
          const id = employee.id ?? employee.employee_id;
          const name =
            employee.name ||
            employee.full_name ||
            employee.employee_name ||
            [employee.first_name, employee.last_name]
              .filter(Boolean)
              .join(" ") ||
            "Unnamed employee";
          const code = employee.employee_code || employee.code;

          return id === undefined || id === null
            ? null
            : {
                id: String(id),
                name: code ? `${name} — ${code}` : name,
              };
        })
        .filter(Boolean),
    [employeeRecords],
  );

  useEffect(() => {
    dispatch(clearLoanStatus());
    dispatch(fetchEmployees({ page: 1, per_page: 100 }));
  }, [dispatch]);

  useEffect(() => {
    if (employeesError) {
      showToast({
        type: "error",
        title: "Unable to load employees",
        message: employeesError,
      });
    }
  }, [employeesError, showToast]);

  const formik = useFormik({
    initialValues,
    validationSchema: loanValidationSchema,
    onSubmit: async (values, { resetForm }) => {
      const payload = {
        emp_id: apiId(values.emp_id),
        amount: values.amount.trim(),
        start_date: values.start_date,
        end_date: values.end_date,
        remarks: values.remarks.trim(),
      };

      try {
        const response = await dispatch(addLoan(payload)).unwrap();

        showToast({
          type: "success",
          title: "Loan added",
          message: response?.message || "Loan added successfully.",
        });
        resetForm();
      } catch (error) {
        showToast({
          type: "error",
          title: "Unable to add loan",
          message: typeof error === "string" ? error : "Failed to add loan.",
        });
      }
    },
  });

  const fieldError = (field) =>
    formik.touched[field] && formik.errors[field]
      ? formik.errors[field]
      : "";

  return (
    <div className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <header className="mb-6">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <span>Trigvent</span>
          <span className="text-neutral-300">/</span>
          <span>Financial</span>
          <span className="text-neutral-300">/</span>
          <span className="text-brand-teal">Add Loan</span>
        </div>

        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <HandCoins size={23} />
          </span>
          Add Loan
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Record a new loan for an employee.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        <div className="border-b border-border-default bg-surface-subtle/70 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
              <HandCoins size={20} />
            </span>
            <div>
              <h2 className="text-base font-semibold text-brand-navy">
                Loan Information
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                Enter the employee, loan period and amount.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={formik.handleSubmit} noValidate>
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 p-5 sm:p-6 lg:grid-cols-2 lg:p-7">
            <Field
              label="Select Employee"
              name="emp_id"
              required
              error={fieldError("emp_id")}
            >
              <div className="relative">
                <UserRound
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
                />
                <select
                  id="emp_id"
                  name="emp_id"
                  value={formik.values.emp_id}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  disabled={employeesLoading || Boolean(employeesError)}
                  className={`${inputClass} pl-10`}
                >
                  <option value="">
                    {employeesLoading ? "Loading employees..." : "Select Employee"}
                  </option>
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.name}
                    </option>
                  ))}
                </select>
              </div>
            </Field>

            <Field
              label="Start Date"
              name="start_date"
              required
              error={fieldError("start_date")}
            >
              <div className="relative">
                <CalendarDays
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
                />
                <input
                  id="start_date"
                  name="start_date"
                  type="date"
                  value={formik.values.start_date}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  className={`${inputClass} pl-10`}
                />
              </div>
            </Field>

            <Field
              label="End Date"
              name="end_date"
              required
              error={fieldError("end_date")}
            >
              <div className="relative">
                <CalendarDays
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
                />
                <input
                  id="end_date"
                  name="end_date"
                  type="date"
                  min={formik.values.start_date || undefined}
                  value={formik.values.end_date}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  className={`${inputClass} pl-10`}
                />
              </div>
            </Field>

            <Field
              label="Amount"
              name="amount"
              required
              error={fieldError("amount")}
            >
              <input
                id="amount"
                name="amount"
                type="number"
                min="0"
                step="0.01"
                value={formik.values.amount}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Enter amount"
                className={inputClass}
              />
            </Field>

            <div className="lg:col-span-2">
              <Field label="Remarks" name="remarks" error={fieldError("remarks")}>
                <textarea
                  id="remarks"
                  name="remarks"
                  rows={5}
                  value={formik.values.remarks}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="Remarks here..."
                  className={`${inputClass} resize-y`}
                />
              </Field>
            </div>
          </div>

          <div className="flex justify-end border-t border-border-default px-5 py-4 sm:px-7">
            <button
              type="submit"
              disabled={submitting || employeesLoading}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-teal-dark focus:outline-none focus:ring-4 focus:ring-brand-teal/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              {submitting ? "Adding Loan..." : "Add Loan"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
