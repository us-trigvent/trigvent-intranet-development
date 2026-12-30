import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Check,
  CreditCard,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import Button from "../components/common/Button";
import DataTable from "../components/common/DataTable";
import { useToast } from "../components/ToastProvider";
import { isAdminUser } from "../utils/roleAccess";
import {
  approveTrainingPayment,
  deleteTrainingPayment,
  fetchTrainees,
  fetchTrainingPaymentById,
  fetchTrainingPayments,
  getTrainingRecords,
  submitTrainingPayment,
  withdrawTrainingPayment,
} from "../redux/actions/trainingActions";

const inputClass =
  "h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10";

const formatMoney = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const amount = Number(value);
  return Number.isFinite(amount)
    ? amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : String(value);
};

const traineeName = (trainee) => {
  if (trainee && typeof trainee === "object") {
    return [trainee.first_name, trainee.last_name].filter(Boolean).join(" ") ||
      trainee.name || trainee.trainee_name || "—";
  }
  return trainee || "—";
};

const dateLabel = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString("en-GB").replaceAll("/", "-");
};

const paymentStatus = (payment) => {
  if (payment.admin_approval_status === "approved") return "Approved";
  const label = payment.status_label || payment.status_name;
  if (typeof label === "string" && Number.isNaN(Number(label))) return label;
  return Number(payment.status) === 1 ? "Submitted" : "Waiting";
};

const paymentMode = (mode) => {
  if (String(mode) === "1") return "Online";
  if (String(mode) === "2") return "Offline";
  return mode || "—";
};

export default function TrainingPaymentLogs() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const authUser = useSelector((state) => state.auth.user);
  const canManageApproval = isAdminUser(authUser);
  const [records, setRecords] = useState([]);
  const [trainees, setTrainees] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, perPage: 25, total: 0 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [approvalStatus, setApprovalStatus] = useState("");
  const [traineeId, setTraineeId] = useState("");
  const [mode, setMode] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [details, setDetails] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const params = useMemo(
    () => ({
      ...(status ? { status } : {}),
      ...(approvalStatus ? { admin_approval_status: approvalStatus } : {}),
      ...(traineeId ? { trainee_id: traineeId } : {}),
      ...(mode ? { mode } : {}),
      ...(startDate ? { start_date: startDate } : {}),
      ...(endDate ? { end_date: endDate } : {}),
      per_page: 25,
      page,
      sort_by: "created_at",
      sort_order: "desc",
    }),
    [approvalStatus, endDate, mode, page, startDate, status, traineeId],
  );

  const loadRecords = useCallback(() => {
    queueMicrotask(() => setLoading(true));
    dispatch(fetchTrainingPayments(params))
      .unwrap()
      .then((response) => {
        const result = getTrainingRecords(response, params);
        setRecords(result.records);
        setPagination(result.pagination);
      })
      .catch((error) => showToast({ type: "error", title: "Unable to load payment logs", message: typeof error === "string" ? error : "Failed to load payment logs." }))
      .finally(() => setLoading(false));
  }, [dispatch, params, showToast]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    dispatch(fetchTrainees({ page: 1, per_page: 100 }))
      .unwrap()
      .then((response) => setTrainees(getTrainingRecords(response, { page: 1, per_page: 100 }).records))
      .catch((error) => showToast({ type: "error", title: "Unable to load trainees", message: typeof error === "string" ? error : "Failed to load trainees." }));
  }, [dispatch, showToast]);

  const runPaymentAction = async (action, record) => {
    if (
      !canManageApproval &&
      (action === approveTrainingPayment || action === withdrawTrainingPayment)
    ) {
      return;
    }
    setActionLoading(true);
    try {
      const response = await dispatch(action(record.id)).unwrap();
      showToast({ type: "success", title: "Payment updated", message: response?.message || "Payment status updated successfully." });
      loadRecords();
    } catch (error) {
      showToast({ type: "error", title: "Unable to update payment", message: typeof error === "string" ? error : "Failed to update payment status." });
    } finally {
      setActionLoading(false);
    }
  };

  const viewPayment = async (record) => {
    try {
      const response = await dispatch(fetchTrainingPaymentById(record.id)).unwrap();
      setDetails(response?.data?.data || response?.data || response);
    } catch (error) {
      showToast({ type: "error", title: "Unable to load payment", message: typeof error === "string" ? error : "Failed to load payment details." });
    }
  };

  const confirmDelete = async () => {
    const reason = deleteReason.trim();
    if (!reason) {
      setDeleteError("A reason is required.");
      return;
    }
    setActionLoading(true);
    try {
      const response = await dispatch(deleteTrainingPayment({ id: deleteTarget.id, reason })).unwrap();
      showToast({ type: "success", title: "Payment deleted", message: response?.message || "Payment deleted successfully." });
      setDeleteTarget(null);
      setDeleteReason("");
      setDeleteError("");
      loadRecords();
    } catch (error) {
      showToast({ type: "error", title: "Unable to delete payment", message: typeof error === "string" ? error : "Failed to delete payment." });
    } finally {
      setActionLoading(false);
    }
  };

  const rows = useMemo(
    () => records.map((payment, index) => {
      const id = payment.id ?? payment.payment_id ?? `${page}-${index}`;
      const statusText = paymentStatus(payment);
      return {
        ...payment,
        id,
        traineeLabel: traineeName(payment.trainee || payment.trainee_name),
        paymentDate: payment.date || payment.payment_date,
        paymentAmount: payment.amount,
        paymentModeLabel: paymentMode(payment.mode),
        receivedByLabel: traineeName(payment.received_by || payment.receivedby_name || payment.receivedby),
        statusText,
        statusKey: statusText.toLowerCase(),
      };
    }),
    [page, records],
  );

  const columns = [
    { field: "serialNumber", headerName: "Sr.no", render: (_, __, index) => index + 1 },
    { field: "traineeLabel", headerName: "Trainee" },
    { field: "paymentDate", headerName: "Date", render: dateLabel },
    { field: "paymentAmount", headerName: "Amount", render: formatMoney },
    { field: "paymentModeLabel", headerName: "Mode" },
    { field: "receivedByLabel", headerName: "Received By" },
    {
      field: "statusText",
      headerName: "Status",
      render: (value) => <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
        value.toLowerCase() === "approved" ? "bg-emerald-100 text-emerald-800" :
        value.toLowerCase() === "rejected" ? "bg-red-100 text-red-700" :
        value.toLowerCase() === "submitted" ? "bg-blue-100 text-blue-800" :
        "bg-amber-100 text-amber-800"
      }`}>{value}</span>,
    },
    {
      field: "actions",
      headerName: "Actions",
      render: (_, payment) => (
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" title="View payment" aria-label="View payment" onClick={() => viewPayment(payment)}><Eye size={15} /></Button>
          <Button variant="outline" size="icon" title="Edit payment" aria-label="Edit payment" onClick={() => navigate(`/trainee/payment/${payment.id}/edit`)}><Pencil size={15} /></Button>
          {payment.statusKey === "waiting" && <Button variant="outline" size="icon" title="Submit to admin" aria-label="Submit to admin" disabled={actionLoading} onClick={() => runPaymentAction(submitTrainingPayment, payment)}><Send size={15} /></Button>}
          {canManageApproval && payment.statusKey === "submitted" && payment.admin_approval_status !== "approved" && <>
            <Button variant="outline" size="icon" title="Approve payment" aria-label="Approve payment" disabled={actionLoading} onClick={() => runPaymentAction(approveTrainingPayment, payment)}><Check size={15} /></Button>
            <Button variant="outline" size="icon" title="Withdraw submission" aria-label="Withdraw submission" disabled={actionLoading} onClick={() => runPaymentAction(withdrawTrainingPayment, payment)}><RotateCcw size={15} /></Button>
          </>}
          <Button variant="outline" size="icon" title="Delete payment" aria-label="Delete payment" disabled={actionLoading} onClick={() => { setDeleteTarget(payment); setDeleteReason(""); setDeleteError(""); }}><Trash2 size={15} /></Button>
        </div>
      ),
    },
  ];

  const updateFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const totalAmount = pagination.totalAmount;
  const detailEntries = details
    ? Object.entries(details).filter(([, value]) => value === null || ["string", "number", "boolean"].includes(typeof value))
    : [];

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500"><span>Trigvent</span><span>/</span><span>Training</span><span>/</span><span className="text-brand-teal">Payment Logs</span></div>
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal"><CreditCard size={23} /></span>Payment Logs</h1><p className="mt-2 text-sm text-neutral-500">Review training payments and manage submissions and approvals.</p></div>
        <Button onClick={() => navigate("/trainee/add-payment")}><Plus size={16} />Add Payment</Button>
      </header>
      {totalAmount !== undefined && <div className="mb-4 inline-flex items-center gap-2 rounded-xl border border-brand-teal-soft bg-brand-teal-soft px-4 py-3 text-sm text-brand-teal-dark"><CreditCard size={17} /><span>Total payments:</span><strong>{formatMoney(totalAmount)}</strong></div>}
      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <select aria-label="Filter by payment status" value={status} onChange={(event) => updateFilter(setStatus)(event.target.value)} className={inputClass}><option value="">All payment statuses</option><option value="0">Waiting</option><option value="1">Submitted</option></select>
          <select aria-label="Filter by admin approval status" value={approvalStatus} onChange={(event) => updateFilter(setApprovalStatus)(event.target.value)} className={inputClass}><option value="">All approval statuses</option><option value="pending">Awaiting approval</option><option value="approved">Approved</option></select>
          <select aria-label="Filter by trainee" value={traineeId} onChange={(event) => updateFilter(setTraineeId)(event.target.value)} className={inputClass}><option value="">All trainees</option>{trainees.map((trainee) => <option key={trainee.id} value={trainee.id}>{traineeName(trainee)}</option>)}</select>
          <select aria-label="Filter by payment mode" value={mode} onChange={(event) => updateFilter(setMode)(event.target.value)} className={inputClass}><option value="">All payment modes</option><option value="1">Online</option><option value="2">Offline</option></select>
          <label className="text-xs font-medium text-neutral-500">From date<input aria-label="Start date" type="date" value={startDate} onChange={(event) => updateFilter(setStartDate)(event.target.value)} className={`${inputClass} mt-1`} /></label>
          <label className="text-xs font-medium text-neutral-500">To date<input aria-label="End date" type="date" min={startDate || undefined} value={endDate} onChange={(event) => updateFilter(setEndDate)(event.target.value)} className={`${inputClass} mt-1`} /></label>
        </div>
        <DataTable columns={columns} rows={rows} rowKey="id" loading={loading} minWidth={1100} pagination={{ page: pagination.page, perPage: pagination.perPage, total: pagination.total, onPageChange: setPage }} />
      </section>

      {details && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true"><div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"><div className="flex items-center justify-between bg-brand-navy px-5 py-4 text-white"><h2 className="flex items-center gap-2 text-lg font-semibold"><UserRound size={19} />Payment Details</h2><button type="button" onClick={() => setDetails(null)} aria-label="Close payment details" className="rounded-lg p-2 hover:bg-white/10"><X size={20} /></button></div><div className="grid gap-3 p-5 sm:grid-cols-2">{detailEntries.map(([key, value]) => <div key={key} className="rounded-xl bg-surface-subtle p-3"><p className="text-xs uppercase tracking-wide text-neutral-400">{key.replaceAll("_", " ")}</p><p className="mt-1 break-words text-sm text-brand-navy">{String(value ?? "—")}</p></div>)}</div></div></div>}

      {deleteTarget && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-dark/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="delete-payment-title"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-danger-soft text-danger"><Trash2 size={22} /></div><h2 id="delete-payment-title" className="mt-4 text-lg font-semibold text-brand-navy">Delete payment?</h2><p className="mt-2 text-sm leading-6 text-neutral-500">Provide a reason for deleting this training payment. This action cannot be undone.</p><label htmlFor="delete-reason" className="mt-4 block text-sm font-medium text-text-secondary">Reason<span className="ml-1 text-danger">*</span></label><textarea id="delete-reason" rows={3} value={deleteReason} onChange={(event) => { setDeleteReason(event.target.value); setDeleteError(""); }} className={`${inputClass} mt-2 h-auto py-3`} placeholder="Enter reason for deletion" />{deleteError && <p className="mt-1 text-xs text-danger">{deleteError}</p>}<div className="mt-6 flex justify-end gap-3"><Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={actionLoading}>Cancel</Button><Button variant="destructive" onClick={confirmDelete} disabled={actionLoading}><Trash2 size={15} />{actionLoading ? "Deleting..." : "Delete Payment"}</Button></div></div></div>}
    </main>
  );
}
