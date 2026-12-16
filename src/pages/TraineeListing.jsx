import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Archive,
  CheckCircle,
  Eye,
  GraduationCap,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  UserRound,
  X,
} from "lucide-react";
import Button from "../components/common/Button";
import DataTable from "../components/common/DataTable";
import DeleteConfirmationDialog from "../components/common/DeleteConfirmationDialog";
import { useToast } from "../components/ToastProvider";
import {
  archiveTrainee,
  completeTrainee,
  fetchBatchTimes,
  fetchTraineeById,
  fetchTrainees,
  fetchTrainers,
  getTrainingRecords,
  reopenTrainee,
  unarchiveTrainee,
} from "../redux/actions/trainingActions";

const inputClass =
  "h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10";

const relationName = (value) => {
  if (value && typeof value === "object") {
    return value.name || value.full_name || value.employee_name || value.course_name || value.title || "—";
  }
  return value || "—";
};

const money = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const parsed = Number(value);
  return Number.isFinite(parsed)
    ? parsed.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : String(value);
};

const dateLabel = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString("en-GB").replaceAll("/", "-");
};

function lookupItems(payload, keys) {
  if (Array.isArray(payload?.data)) return payload.data;
  for (const key of keys) {
    if (Array.isArray(payload?.data?.[key])) return payload.data[key];
  }
  return Array.isArray(payload) ? payload : [];
}

export default function TraineeListing() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, perPage: 25, total: 0 });
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const [archive, setArchive] = useState("0");
  const [batchTime, setBatchTime] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [trainingMode, setTrainingMode] = useState("");
  const [trainerId, setTrainerId] = useState("");
  const [trainers, setTrainers] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionTarget, setActionTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [details, setDetails] = useState(null);

  const params = useMemo(
    () => ({
      keyword: keyword.trim(),
      archive,
      ...(batchTime ? { batch_time: batchTime } : {}),
      ...(paymentStatus ? { payment_status: paymentStatus } : {}),
      ...(trainingMode ? { training_mode: trainingMode } : {}),
      ...(trainerId ? { trainer_id: trainerId } : {}),
      per_page: 25,
      page,
      sort_by: "joining_date",
      sort_order: "desc",
    }),
    [archive, batchTime, keyword, page, paymentStatus, trainerId, trainingMode],
  );

  const loadRecords = useCallback(() => {
    queueMicrotask(() => setLoading(true));
    dispatch(fetchTrainees(params))
      .unwrap()
      .then((response) => {
        const result = getTrainingRecords(response, params);
        setRecords(result.records);
        setPagination(result.pagination);
      })
      .catch((error) => {
        showToast({ type: "error", title: "Unable to load trainees", message: typeof error === "string" ? error : "Failed to load trainees." });
      })
      .finally(() => setLoading(false));
  }, [dispatch, params, showToast]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    dispatch(fetchTrainers()).unwrap()
      .then((response) => setTrainers(lookupItems(response, ["trainers", "records"])))
      .catch((error) => showToast({ type: "error", title: "Unable to load trainers", message: typeof error === "string" ? error : "Failed to load trainers." }));
    dispatch(fetchBatchTimes()).unwrap()
      .then((response) => setBatches(lookupItems(response, ["batch_times", "batchTimes", "records"])))
      .catch((error) => showToast({ type: "error", title: "Unable to load batch times", message: typeof error === "string" ? error : "Failed to load batch times." }));
  }, [dispatch, showToast]);

  const openDetails = async (record) => {
    try {
      const response = await dispatch(fetchTraineeById(record.id)).unwrap();
      setDetails(response?.data || response);
    } catch (error) {
      showToast({ type: "error", title: "Unable to load trainee", message: typeof error === "string" ? error : "Failed to load trainee details." });
    }
  };

  const runAction = async () => {
    if (!actionTarget) return;
    setActionLoading(true);
    try {
      let action;
      if (actionTarget.type === "archive") action = archiveTrainee(actionTarget.record.id);
      if (actionTarget.type === "unarchive") action = unarchiveTrainee(actionTarget.record.id);
      if (actionTarget.type === "complete") action = completeTrainee(actionTarget.record.id);
      if (actionTarget.type === "reopen") action = reopenTrainee(actionTarget.record.id);
      const response = await dispatch(action).unwrap();
      showToast({ type: "success", title: "Trainee updated", message: response?.message || "Trainee status updated." });
      setActionTarget(null);
      loadRecords();
    } catch (error) {
      showToast({ type: "error", title: "Unable to update trainee", message: typeof error === "string" ? error : "Failed to update trainee status." });
    } finally {
      setActionLoading(false);
    }
  };

  const rows = useMemo(
    () => records.map((record, index) => {
      const id = record.id ?? record.trainee_id ?? `${page}-${index}`;
      const fullName = [record.first_name, record.last_name].filter(Boolean).join(" ");
      const archived =
        record.is_archive === 1 ||
        record.is_archive === true ||
        record.is_archived === 1 ||
        record.is_archived === true ||
        String(record.status_label || "").toLowerCase() === "archived";
      const status = record.status_label || (Number(record.status) === 2 ? "Completed" : archived ? "Archived" : "Active");
      return {
        ...record,
        id,
        traineeCode: record.trainee_code || record.code || "—",
        name: fullName || record.name || "—",
        course: relationName(record.course || record.course_name),
        trainer: relationName(record.trainer || record.trainer_name),
        joiningDate: record.joining_date,
        fee: record.fee,
        paymentStatus: record.payment_status || "—",
        status,
        archived,
        completed: status.toLowerCase() === "completed",
      };
    }),
    [page, records],
  );

  const columns = [
    { field: "serialNumber", headerName: "Sr.no", render: (_, __, index) => index + 1 },
    { field: "traineeCode", headerName: "Trainee ID" },
    { field: "name", headerName: "Trainee" },
    { field: "course", headerName: "Course" },
    { field: "trainer", headerName: "Trainer" },
    { field: "joiningDate", headerName: "Joining Date", render: dateLabel },
    { field: "fee", headerName: "Fee", render: money },
    { field: "paymentStatus", headerName: "Payment" },
    {
      field: "status",
      headerName: "Status",
      render: (value) => (
        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
          value === "Active" ? "bg-emerald-100 text-emerald-800" :
          value === "Completed" ? "bg-blue-100 text-blue-800" :
          "bg-slate-100 text-slate-700"
        }`}>{value}</span>
      ),
    },
    {
      field: "actions",
      headerName: "Actions",
      render: (_, trainee) => (
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" title="View trainee" aria-label="View trainee" onClick={() => openDetails(trainee)}><Eye size={15} /></Button>
          {!trainee.archived && <Button variant="outline" size="icon" title="Edit trainee" aria-label="Edit trainee" onClick={() => navigate(`/trainee/edit/${trainee.id}`)}><Pencil size={15} /></Button>}
          {trainee.archived
            ? <Button variant="outline" size="icon" title="Unarchive trainee" aria-label="Unarchive trainee" onClick={() => setActionTarget({ type: "unarchive", record: trainee })}><RotateCcw size={15} /></Button>
            : <Button variant="outline" size="icon" title="Archive trainee" aria-label="Archive trainee" onClick={() => setActionTarget({ type: "archive", record: trainee })}><Archive size={15} /></Button>}
          {trainee.completed
            ? <Button variant="outline" size="icon" title="Reopen training" aria-label="Reopen training" onClick={() => setActionTarget({ type: "reopen", record: trainee })}><RotateCcw size={15} /></Button>
            : !trainee.archived && <Button variant="outline" size="icon" title="Mark completed" aria-label="Mark completed" onClick={() => setActionTarget({ type: "complete", record: trainee })}><CheckCircle size={15} /></Button>}
        </div>
      ),
    },
  ];

  const filtersChanged = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const detailEntries = details
    ? Object.entries(details).filter(([, value]) => value === null || ["string", "number", "boolean"].includes(typeof value))
    : [];
  const actionLabels = {
    archive: ["Archive trainee?", "The trainee will be moved to the archived list."],
    unarchive: ["Unarchive trainee?", "The trainee will become active again."],
    complete: ["Mark training completed?", "This trainee will be marked as having completed training."],
    reopen: ["Reopen training?", "The trainee's training status will return to active."],
  };
  const [confirmTitle, confirmDescription] = actionTarget ? actionLabels[actionTarget.type] : [];

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500"><span>Trigvent</span><span>/</span><span>Training</span><span>/</span><span className="text-brand-teal">Trainee Listing</span></div>
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal"><GraduationCap size={23} /></span>Trainee Listing</h1>
          <p className="mt-2 text-sm text-neutral-500">Search and manage trainees, enrollment and training status.</p>
        </div>
        <Button onClick={() => navigate("/trainee/add-trainee")}><Plus size={16} />Add Trainee</Button>
      </header>
      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <label className="relative block"><span className="sr-only">Search trainees</span><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" /><input value={keyword} onChange={(event) => filtersChanged(setKeyword)(event.target.value)} placeholder="Search trainees..." className={`${inputClass} pl-9`} /></label>
          <select aria-label="Archive status" value={archive} onChange={(event) => filtersChanged(setArchive)(event.target.value)} className={inputClass}><option value="0">Active trainees</option><option value="1">Archived trainees</option></select>
          <select aria-label="Filter by payment status" value={paymentStatus} onChange={(event) => filtersChanged(setPaymentStatus)(event.target.value)} className={inputClass}><option value="">All payment statuses</option><option value="paid">Paid</option><option value="pending">Pending</option><option value="unpaid">Unpaid</option></select>
          <select aria-label="Filter by training mode" value={trainingMode} onChange={(event) => filtersChanged(setTrainingMode)(event.target.value)} className={inputClass}><option value="">All training modes</option><option value="Online">Online</option><option value="Offline">Offline</option></select>
          <select aria-label="Filter by trainer" value={trainerId} onChange={(event) => filtersChanged(setTrainerId)(event.target.value)} className={inputClass}><option value="">All trainers</option>{trainers.map((trainer) => <option key={trainer.id ?? trainer.user_id} value={trainer.id ?? trainer.user_id}>{trainer.name || trainer.full_name || trainer.employee_name}</option>)}</select>
          <select aria-label="Filter by batch time" value={batchTime} onChange={(event) => filtersChanged(setBatchTime)(event.target.value)} className={inputClass}><option value="">All batch times</option>{batches.map((batch) => { const name = typeof batch === "string" ? batch : batch.batch_time || batch.batch_timing || batch.name || batch.time; return name ? <option key={name} value={name}>{name}</option> : null; })}</select>
        </div>
        <DataTable columns={columns} rows={rows} rowKey="id" loading={loading} minWidth={1350} pagination={{ page: pagination.page, perPage: pagination.perPage, total: pagination.total, onPageChange: setPage }} />
      </section>

      <DeleteConfirmationDialog
        open={Boolean(actionTarget)}
        onClose={() => setActionTarget(null)}
        onConfirm={runAction}
        loading={actionLoading}
        icon={actionTarget?.type === "complete" ? CheckCircle : actionTarget?.type === "unarchive" || actionTarget?.type === "reopen" ? RotateCcw : Archive}
        title={confirmTitle}
        itemName={actionTarget ? [actionTarget.record.first_name, actionTarget.record.last_name].filter(Boolean).join(" ") : ""}
        description={confirmDescription}
        confirmLabel={actionTarget?.type === "archive" ? "Archive" : actionTarget?.type === "complete" ? "Complete" : actionTarget?.type === "reopen" ? "Reopen" : "Unarchive"}
        loadingLabel="Updating..."
      />

      {details && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-brand-navy px-5 py-4 text-white"><h2 className="flex items-center gap-2 text-lg font-semibold"><UserRound size={19} />Trainee Details</h2><button type="button" onClick={() => setDetails(null)} aria-label="Close trainee details" className="rounded-lg p-2 hover:bg-white/10"><X size={20} /></button></div>
            <div className="grid gap-3 p-5 sm:grid-cols-2">{detailEntries.map(([key, value]) => <div key={key} className="rounded-xl bg-surface-subtle p-3"><p className="text-xs uppercase tracking-wide text-neutral-400">{key.replaceAll("_", " ")}</p><p className="mt-1 break-words text-sm text-brand-navy">{String(value ?? "—")}</p></div>)}</div>
          </div>
        </div>
      )}
    </main>
  );
}
