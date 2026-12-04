import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useFormik } from "formik";
import { ArrowLeft, Flag, Loader2 } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import axiosInstance from "../api/axiosInstance";
import Button from "../components/common/Button";
import { useToast } from "../components/ToastProvider";
import { fetchProjectById } from "../redux/actions/projectActions";
import { projectMilestoneValidationSchema } from "../validations/projectMilestoneValidation";

const inputClass =
  "w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none transition placeholder:text-neutral-400 focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10";

const Field = ({ label, name, required = false, error, children }) => (
  <div className="grid gap-2 md:grid-cols-[200px_minmax(0,1fr)] md:items-start md:gap-6">
    <label
      htmlFor={name}
      className="pt-2.5 text-sm font-medium text-text-secondary"
    >
      {label}
      {required && <span className="ml-1 text-danger">*</span>}
    </label>
    <div>
      {children}
      {error && (
        <p className="mt-1.5 text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  </div>
);

export default function AddProjectMilestone() {
  const { projectId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const { projectDetail } = useSelector((state) => state.projects);

  useEffect(() => {
    const request = dispatch(fetchProjectById(projectId));
    return () => request.abort();
  }, [dispatch, projectId]);

  const projectName =
    location.state?.projectName ||
    projectDetail?.name ||
    projectDetail?.project_name ||
    "Project";
  const milestonesPath = `/projects/${encodeURIComponent(projectId)}/milestones`;

  const formik = useFormik({
    initialValues: {
      milestoneNumber: "",
      description: "",
      amount: "",
      paymentReceived: false,
      paymentMode: "bank",
      receivingDate: "",
      invoiceNumber: "",
    },
    validationSchema: projectMilestoneValidationSchema,
    onSubmit: async (values) => {
      try {
        const { data } = await axiosInstance.post(
          `/projects/${encodeURIComponent(projectId)}/milestones`,
          {
            description: values.description.trim(),
            amount: Number(values.amount).toFixed(2),
            payment_received: values.paymentReceived,
            payment_mode: values.paymentMode,
            receiving_date: values.receivingDate,
            invoice_number: values.invoiceNumber.trim(),
          },
        );

        if (data?.success === false) {
          throw new Error(data.message || "Failed to add project milestone.");
        }

        showToast({
          type: "success",
          title: "Milestone Added",
          message: data?.message || "Project milestone created successfully.",
        });
        navigate(`${milestonesPath}?archive=0`);
      } catch (requestError) {
        const responseData = requestError.response?.data;
        const validationMessage = responseData?.errors
          ? Object.values(responseData.errors).flat().filter(Boolean).join(" ")
          : "";

        showToast({
          type: "error",
          title: "Failed to Add Milestone",
          message:
            responseData?.message ||
            validationMessage ||
            requestError.message ||
            "Failed to add project milestone.",
        });
      }
    },
  });

  const fieldError = (name) =>
    formik.touched[name] ? formik.errors[name] : undefined;

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mx-auto w-full max-w-7xl">
        <header className="mb-6">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(milestonesPath)}
          >
            <ArrowLeft size={16} />
            Project milestones
          </Button>
          <p className="mt-5 text-xs font-medium text-neutral-500">
            Trigvent / Projects / Milestones / Add
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
            Add milestone for {projectName}
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            Enter the milestone details and payment status.
          </p>
        </header>

        <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
          <div className="border-b border-border-default bg-surface-subtle/70 px-5 py-4 sm:px-7">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
                <Flag size={20} />
              </span>
              <div>
                <h2 className="text-base font-semibold text-brand-navy">
                  Milestone Information
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Fields marked with * are required.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={formik.handleSubmit} noValidate>
            <div className="space-y-5 p-5 sm:p-6 lg:p-7">
              <Field
                label="Milestone Number"
                name="milestoneNumber"
                error={fieldError("milestoneNumber")}
              >
                <input
                  {...formik.getFieldProps("milestoneNumber")}
                  id="milestoneNumber"
                  readOnly
                  placeholder="Assigned automatically when saved"
                  className={`${inputClass} bg-surface-muted`}
                />
              </Field>

              <Field
                label="Description"
                name="description"
                required
                error={fieldError("description")}
              >
                <textarea
                  {...formik.getFieldProps("description")}
                  id="description"
                  rows={3}
                  placeholder="Describe the milestone..."
                  className={`${inputClass} resize-y`}
                />
              </Field>

              <Field
                label="Amount"
                name="amount"
                required
                error={fieldError("amount")}
              >
                <input
                  {...formik.getFieldProps("amount")}
                  id="amount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Enter amount"
                  className={inputClass}
                />
              </Field>

              <Field
                label="Payment Received"
                name="paymentReceived"
                required
                error={fieldError("paymentReceived")}
              >
                <select
                  id="paymentReceived"
                  name="paymentReceived"
                  value={formik.values.paymentReceived ? "true" : "false"}
                  onChange={(event) =>
                    formik.setFieldValue(
                      "paymentReceived",
                      event.target.value === "true",
                    )
                  }
                  onBlur={formik.handleBlur}
                  className={inputClass}
                >
                  <option value="false">No</option>
                  <option value="true">Yes</option>
                </select>
              </Field>

              <Field
                label="Payment Mode"
                name="paymentMode"
                required
                error={fieldError("paymentMode")}
              >
                <select
                  {...formik.getFieldProps("paymentMode")}
                  id="paymentMode"
                  className={inputClass}
                >
                  <option value="bank">Bank</option>
                  <option value="paypal">PayPal</option>
                </select>
              </Field>

              <Field
                label="Receiving Date"
                name="receivingDate"
                required
                error={fieldError("receivingDate")}
              >
                <input
                  {...formik.getFieldProps("receivingDate")}
                  id="receivingDate"
                  type="date"
                  className={inputClass}
                />
              </Field>

              <Field
                label="Invoice Number"
                name="invoiceNumber"
                required
                error={fieldError("invoiceNumber")}
              >
                <input
                  {...formik.getFieldProps("invoiceNumber")}
                  id="invoiceNumber"
                  placeholder="Enter invoice number"
                  className={inputClass}
                />
              </Field>

              <div className="flex flex-wrap justify-end gap-3 pt-2 md:pl-[224px]">
                <Button
                  variant="outline"
                  onClick={() => navigate(milestonesPath)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={formik.isSubmitting}
                  className="min-w-36"
                >
                  {formik.isSubmitting && (
                    <Loader2 size={16} className="animate-spin" />
                  )}
                  Add Milestone
                </Button>
              </div>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
