import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { CalendarDays, CheckCircle2, CreditCard, Save, UserRound, UsersRound } from "lucide-react";
import { fetchEmployees } from "../redux/actions/employeeActions";
import {
  createTrainingPayment,
  fetchTrainees,
  fetchTrainingPaymentById,
  getTrainingRecords,
  submitTrainingPayment,
  updateTrainingPayment,
} from "../redux/actions/trainingActions";
import { useToast } from "../components/ToastProvider";

const inputClass =
  "w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none transition placeholder:text-neutral-400 focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10";

const initialForm = {
  trainee: "",
  amount: "",
  date: "",
  mode: "",
  receivedBy: "",
  submittedToAdmin: "No",
};

const nameOf = (record) =>
  [record.first_name, record.last_name].filter(Boolean).join(" ") ||
  record.name ||
  record.trainee_name ||
  "Unnamed trainee";

const responseRecord = (response) => response?.data?.data || response?.data || response;

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

function Field({ label, name, required = false, error, children }) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-medium text-text-secondary">
        {label}{required && <span className="ml-1 text-danger">*</span>}
      </label>
      {children}
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}

export default function AddPayment() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { paymentId } = useParams();
  const { showToast } = useToast();
  const { records: employeeRecords = [] } = useSelector((state) => state.employees);
  const [form, setForm] = useState(initialForm);
  const [trainees, setTrainees] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchTrainees({ page: 1, per_page: 100, archive: 0 }))
      .unwrap()
      .then((response) => setTrainees(getTrainingRecords(response, { page: 1, per_page: 100 }).records))
      .catch((error) => showToast({ type: "error", title: "Unable to load trainees", message: typeof error === "string" ? error : "Failed to load trainees." }));
    dispatch(fetchEmployees({ page: 1, per_page: 100 }))
      .unwrap()
      .catch((error) => showToast({ type: "error", title: "Unable to load employees", message: typeof error === "string" ? error : "Failed to load employees." }));

    if (paymentId) {
      queueMicrotask(() => setLoading(true));
      dispatch(fetchTrainingPaymentById(paymentId))
        .unwrap()
        .then((response) => {
          const payment = responseRecord(response);
          setForm({
            trainee: String(payment.trainee_id ?? payment.trainee?.id ?? ""),
            amount: String(payment.amount ?? ""),
            date: String(payment.date || payment.payment_date || "").slice(0, 10),
            mode: String(payment.mode ?? ""),
            receivedBy: String(payment.receivedby ?? payment.received_by?.id ?? payment.received_by ?? ""),
            submittedToAdmin: "",
          });
        })
        .catch((error) => showToast({ type: "error", title: "Unable to load payment", message: typeof error === "string" ? error : "Failed to load payment details." }))
        .finally(() => setLoading(false));
    }
  }, [dispatch, paymentId, showToast]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    ["trainee", "amount", "date", "mode"].forEach((field) => {
      if (!form[field]) nextErrors[field] = "This field is required.";
    });
    if (form.amount && (!/^\d{1,8}(?:\.00)?$/.test(form.amount) || Number(form.amount) <= 0)) {
      nextErrors.amount = "Enter a positive amount up to 8 digits, optionally ending in .00.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const payload = {
      amount: form.amount,
      date: form.date,
      mode: form.mode,
      ...(form.receivedBy ? { receivedby: Number(form.receivedBy) } : {}),
    };
    setSaving(true);
    try {
      const response = await dispatch(paymentId
        ? updateTrainingPayment({ id: paymentId, data: payload })
        : createTrainingPayment({ ...payload, trainee_id: Number(form.trainee) })).unwrap();

      if (!paymentId && form.submittedToAdmin === "Yes") {
        const payment = responseRecord(response);
        const createdPaymentId = payment?.id ?? payment?.payment_id;
        if (!createdPaymentId) {
          showToast({
            type: "error",
            title: "Payment saved, but not submitted",
            message: "The API did not return the new payment ID, so it could not be submitted to admin.",
          });
          navigate("/trainee/payment-logs");
          return;
        }
        try {
          await dispatch(submitTrainingPayment(createdPaymentId)).unwrap();
        } catch (error) {
          showToast({
            type: "error",
            title: "Payment saved, but not submitted",
            message: typeof error === "string" ? error : "Failed to submit the saved payment to admin.",
          });
          navigate("/trainee/payment-logs");
          return;
        }
      }

      showToast({
        type: "success",
        title: paymentId ? "Payment updated" : "Payment recorded",
        message: "Training payment saved successfully.",
      });
      navigate("/trainee/payment-logs");
    } catch (error) {
      showToast({
        type: "error",
        title: paymentId ? "Unable to update payment" : "Unable to save payment",
        message: typeof error === "string" ? error : error?.message || "Failed to save training payment.",
      });
    } finally {
      setSaving(false);
    }
  };

  const employees = Array.isArray(employeeRecords) ? employeeRecords : [];

  return (
    <div className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <header className="mb-6">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <span>Trigvent</span><span className="text-neutral-300">/</span><span>Training</span><span className="text-neutral-300">/</span><span className="text-brand-teal">{paymentId ? "Edit Payment" : "Add Payment"}</span>
        </div>
        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal"><CreditCard size={23} /></span>
          {paymentId ? "Edit Payment" : "Add Payment"}
        </h1>
        <p className="mt-2 text-sm text-neutral-500">Record a training payment and manage its approval workflow.</p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        <div className="border-b border-border-default bg-surface-subtle/70 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal"><CreditCard size={20} /></span><div><h2 className="text-base font-semibold text-brand-navy">Payment Details</h2><p className="mt-1 text-sm text-neutral-500">Enter the trainee and transaction information.</p></div></div>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 p-5 sm:p-6 lg:grid-cols-2 lg:p-7">
            <Field label="Select Trainee" name="trainee" required error={errors.trainee}>
              <div className="relative"><UserRound size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" /><select id="trainee" value={form.trainee} disabled={Boolean(paymentId)} onChange={(event) => updateField("trainee", event.target.value)} className={`${inputClass} pl-10 disabled:cursor-not-allowed disabled:bg-surface-muted`}><option value="">Select Trainee</option>{trainees.map((trainee) => <option key={trainee.id} value={trainee.id}>{nameOf(trainee)}</option>)}</select></div>
            </Field>
            <Field label="Amount" name="amount" required error={errors.amount}><input id="amount" type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => updateField("amount", event.target.value)} placeholder="Enter amount (e.g. 15000 or 15000.00)" className={inputClass} /></Field>
            <Field label="Date" name="date" required error={errors.date}>
              <div className="relative"><CalendarDays size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" /><input id="date" type="date" max={today()} value={form.date} onChange={(event) => updateField("date", event.target.value)} className={`${inputClass} pl-10`} /></div>
            </Field>
            <Field label="Payment Mode" name="mode" required error={errors.mode}><select id="mode" value={form.mode} onChange={(event) => updateField("mode", event.target.value)} className={inputClass}><option value="">Select Mode</option><option value="1">Online</option><option value="2">Offline</option></select></Field>
            <Field label="Received By" name="receivedBy"><div className="relative"><UsersRound size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" /><select id="receivedBy" value={form.receivedBy} onChange={(event) => updateField("receivedBy", event.target.value)} className={`${inputClass} pl-10`}><option value="">Not specified</option>{employees.map((employee) => <option key={employee.id ?? employee.employee_id} value={employee.id ?? employee.employee_id}>{employee.name || employee.full_name || employee.employee_name}</option>)}</select></div></Field>
            {!paymentId && <Field label="Submit To Admin" name="submittedToAdmin"><select id="submittedToAdmin" value={form.submittedToAdmin} onChange={(event) => updateField("submittedToAdmin", event.target.value)} className={inputClass}><option value="No">No</option><option value="Yes">Yes</option></select></Field>}
          </div>

          <div className="flex justify-end border-t border-border-default px-5 py-4 sm:px-7">
            <button type="submit" disabled={saving || loading} className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-teal-dark disabled:cursor-not-allowed disabled:opacity-60"><Save size={17} />{saving ? "Saving..." : paymentId ? "Update Payment" : "Save Payment"}</button>
          </div>
        </form>
      </section>
      {loading && <p role="status" className="mt-3 flex items-center gap-2 text-sm text-neutral-500"><CheckCircle2 size={16} />Loading payment...</p>}
    </div>
  );
}
