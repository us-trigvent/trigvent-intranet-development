import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Download, Eye, FileText, Pencil, Plus, X } from "lucide-react";
import DataTable from "../components/common/DataTable";
import Button from "../components/common/Button";
import { useToast } from "../components/ToastProvider";
import { formatDateTime } from "../utils/dateUtils";
import { fetchEmployees } from "../redux/actions/employeeActions";
import {
  calculateWorkingDays,
  createPaySlip,
  downloadMyPaySlip,
  fetchMyPaySlipById,
  fetchMyPaySlips,
  fetchPaySlipById,
  fetchPaySlips,
  listRecords,
  previewPaySlip,
  updatePaySlip,
} from "../redux/actions/financeActions";

const inputClass =
  "h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10";

const currentMonth = new Date().toISOString().slice(0, 7);
const emptyForm = {
  employee_id: "",
  month: currentMonth,
  ctc: "",
  basic_salary: "",
  hra: "",
  conveyance: "",
  da: "",
  pf: "",
  total_working_days: "",
  unpaid_leaves: "0",
  other_allowances: "0",
  tds: "0",
  other_deductions: "0",
  notes: "",
};

const errorMessage = (error, fallback) =>
  typeof error === "string" ? error : fallback;

const displayValue = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
};

export default function PaySlips() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const user = useSelector((state) => state.auth.user);
  const role = String(user?.role_label || user?.role || "").toLowerCase();
  const management = ["admin", "hr", "0", "1"].includes(role);
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, perPage: 25, total: 0 });
  const [page, setPage] = useState(1);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [month, setMonth] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [loading, setLoading] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [details, setDetails] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [workingDaysLoading, setWorkingDaysLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState(null);
  const [employees, setEmployees] = useState([]);

  const params = useMemo(
    () => ({
      ...(month ? { month: management ? month : undefined } : {}),
      ...(year ? { year: Number(year) } : {}),
      ...(management && employeeId ? { employee_id: Number(employeeId) } : {}),
      per_page: 25,
      page,
    }),
    [employeeId, management, month, page, year],
  );

  useEffect(() => {
    if (management) {
      dispatch(fetchEmployees({ page: 1, per_page: 100 }))
        .unwrap()
        .then((response) => {
          setEmployees(Array.isArray(response?.data) ? response.data : response?.data?.data || []);
        })
        .catch((error) => {
          showToast({ type: "error", title: "Unable to load employees", message: errorMessage(error, "Failed to load employees.") });
        });
    }
  }, [dispatch, management, showToast]);

  useEffect(() => {
    queueMicrotask(() => setLoading(true));
    const fetchAction = management ? fetchPaySlips(params) : fetchMyPaySlips(params);
    dispatch(fetchAction)
      .unwrap()
      .then((response) => {
        const result = listRecords(response, params);
        setRecords(result.records);
        setPagination(result.pagination);
      })
      .catch((error) => {
        showToast({
          type: "error",
          title: "Unable to load pay slips",
          message: errorMessage(error, "Failed to load pay slips."),
        });
      })
      .finally(() => setLoading(false));
  }, [dispatch, management, params, showToast]);

  const reload = () => {
    const fetchAction = management ? fetchPaySlips(params) : fetchMyPaySlips(params);
    dispatch(fetchAction)
      .unwrap()
      .then((response) => {
        const result = listRecords(response, params);
        setRecords(result.records);
        setPagination(result.pagination);
      })
      .catch((error) => {
        showToast({ type: "error", title: "Unable to refresh pay slips", message: errorMessage(error, "Failed to refresh pay slips.") });
      });
  };

  const openDetails = async (record) => {
    try {
      const action = management
        ? fetchPaySlipById(record.id)
        : fetchMyPaySlipById(record.id);
      const result = await dispatch(action).unwrap();
      setDetails(result?.data || result);
    } catch (error) {
      showToast({ type: "error", title: "Unable to load pay slip", message: errorMessage(error, "Failed to load pay slip details.") });
    }
  };

  const download = async (record) => {
    try {
      const result = await dispatch(downloadMyPaySlip(record.id)).unwrap();
      const url = URL.createObjectURL(result.blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = result.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      showToast({ type: "error", title: "Unable to download pay slip", message: errorMessage(error, "Failed to download pay slip.") });
    }
  };

  const openCreate = () => {
    setForm({ ...emptyForm, month: currentMonth });
    setPreview(null);
    setDialog({ mode: "create" });
  };

  const openEdit = async (record) => {
    try {
      const response = await dispatch(fetchPaySlipById(record.id)).unwrap();
      const slip = response?.data || response;
      const selectedMonth = String(slip.month || currentMonth);
      setForm({
        ...emptyForm,
        employee_id: String(slip.employee_id ?? slip.emp_id ?? ""),
        month: selectedMonth.length > 7 ? selectedMonth.slice(0, 7) : selectedMonth,
        ctc: String(slip.ctc ?? ""),
        basic_salary: String(slip.basic_salary ?? slip.basic ?? ""),
        hra: String(slip.hra ?? ""),
        conveyance: String(slip.conveyance ?? ""),
        da: String(slip.da ?? ""),
        pf: String(slip.pf ?? ""),
        total_working_days: String(slip.total_working_days ?? slip.working_days ?? ""),
        unpaid_leaves: String(slip.unpaid_leaves ?? "0"),
        other_allowances: String(slip.other_allowances ?? "0"),
        tds: String(slip.tds ?? "0"),
        other_deductions: String(slip.other_deductions ?? "0"),
        notes: String(slip.notes ?? ""),
      });
      setPreview(null);
      setDialog({ mode: "edit", id: record.id });
    } catch (error) {
      showToast({ type: "error", title: "Unable to load pay slip", message: errorMessage(error, "Failed to load pay slip.") });
    }
  };

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setPreview(null);
  };

  const paySlipPayload = (includeEmployee = dialog?.mode === "create") => {
    const [slipYear, slipMonth] = form.month.split("-");
    const payload = {
      month: slipMonth,
      year: Number(slipYear),
      ctc: form.ctc,
      basic_salary: form.basic_salary,
      hra: form.hra,
      conveyance: form.conveyance,
      da: form.da,
      pf: form.pf,
      total_working_days: Number(form.total_working_days),
      unpaid_leaves: Number(form.unpaid_leaves),
      other_allowances: form.other_allowances || "0",
      tds: form.tds || "0",
      other_deductions: form.other_deductions || "0",
      notes: form.notes.trim(),
    };
    if (includeEmployee) payload.employee_id = Number(form.employee_id);
    return payload;
  };

  const calculateDays = async () => {
    if (!form.month) return;
    const [calcYear, calcMonth] = form.month.split("-");
    setWorkingDaysLoading(true);
    try {
      const response = await dispatch(calculateWorkingDays({
        month: calcMonth,
        year: Number(calcYear),
      })).unwrap();
      const data = response?.data || {};
      const days = data.total_working_days ?? data.working_days ?? data.days;
      if (days === undefined) throw new Error("The working-days API returned no working-day count.");
      updateForm("total_working_days", String(days));
    } catch (error) {
      showToast({ type: "error", title: "Unable to calculate working days", message: errorMessage(error, "Failed to calculate working days.") });
    } finally {
      setWorkingDaysLoading(false);
    }
  };

  const handlePreview = async () => {
    setSubmitting(true);
    try {
      const response = await dispatch(previewPaySlip(paySlipPayload(true))).unwrap();
      setPreview(response?.data || response);
    } catch (error) {
      showToast({ type: "error", title: "Unable to preview pay slip", message: errorMessage(error, "Failed to preview pay slip.") });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.month || !form.employee_id && dialog.mode === "create" || !form.total_working_days) {
      showToast({ type: "error", title: "Required details missing", message: "Select an employee and month, then calculate working days." });
      return;
    }
    setSubmitting(true);
    try {
      const action = dialog.mode === "edit"
        ? updatePaySlip({ id: dialog.id, data: paySlipPayload() })
        : createPaySlip(paySlipPayload());
      const response = await dispatch(action).unwrap();
      showToast({
        type: "success",
        title: dialog.mode === "edit" ? "Pay slip updated" : "Pay slip created",
        message: response?.message || "Pay slip saved successfully.",
      });
      setDialog(null);
      reload();
    } catch (error) {
      showToast({ type: "error", title: "Unable to save pay slip", message: errorMessage(error, "Failed to save pay slip.") });
    } finally {
      setSubmitting(false);
    }
  };

  const rows = useMemo(
    () =>
      records.map((record, index) => ({
        ...record,
        id: record.id ?? record.pay_slip_id ?? `${page}-${index}`,
        employeeName: record.employee_name || record.employee?.name || record.name || "—",
        period: record.month || record.period || "—",
        salaryAmount: record.net_salary ?? record.salary ?? record.amount,
        status: record.status || "Issued",
      })),
    [page, records],
  );

  const columns = [
    { field: "serialNumber", headerName: "Sr.no", render: (_, __, index) => index + 1 },
    ...(management ? [{ field: "employeeName", headerName: "Employee" }] : []),
    { field: "period", headerName: "Pay Period" },
    { field: "salaryAmount", headerName: "Net Salary" },
    { field: "status", headerName: "Status" },
    {
      field: "actions",
      headerName: "Actions",
      render: (_, record) => (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" title="View details" aria-label="View pay slip details" onClick={() => openDetails(record)}>
            <Eye size={15} />
          </Button>
          {!management && (
            <Button variant="outline" size="icon" title="Download PDF" aria-label="Download pay slip PDF" onClick={() => download(record)}>
              <Download size={15} />
            </Button>
          )}
          {management && (
            <Button variant="outline" size="icon" title="Edit pay slip" aria-label="Edit pay slip" onClick={() => openEdit(record)}>
              <Pencil size={15} />
            </Button>
          )}
        </div>
      ),
    },
  ];

  const detailEntries = details
    ? Object.entries(details).filter(([, value]) => value === null || ["string", "number", "boolean"].includes(typeof value))
    : [];

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
        <span>Trigvent</span><span>/</span><span>Financial</span><span>/</span>
        <span className="text-brand-teal">{management ? "Pay Slips" : "My Pay Slips"}</span>
      </div>
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal"><FileText size={23} /></span>
            {management ? "Pay Slips" : "My Pay Slips"}
          </h1>
          <p className="mt-2 text-sm text-neutral-500">{management ? "Manage employee pay slips and salary calculations." : "View and download your monthly pay slips."}</p>
        </div>
        {management && <Button onClick={openCreate}><Plus size={16} />Create Pay Slip</Button>}
      </header>
      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="text-sm font-medium text-text-secondary">Year
            <input type="number" min="2000" value={year} onChange={(event) => { setYear(event.target.value); setPage(1); }} className={`${inputClass} mt-2`} />
          </label>
          <label className="text-sm font-medium text-text-secondary">Month
            <input type="month" value={month} onChange={(event) => { setMonth(event.target.value); setPage(1); }} className={`${inputClass} mt-2`} />
          </label>
          {management && (
            <label className="text-sm font-medium text-text-secondary">Employee
              <select value={employeeId} onChange={(event) => { setEmployeeId(event.target.value); setPage(1); }} className={`${inputClass} mt-2`}>
                <option value="">All employees</option>
                {employees.map((employee) => <option key={employee.id ?? employee.employee_id} value={employee.id ?? employee.employee_id}>{employee.name || employee.full_name || employee.employee_name}</option>)}
              </select>
            </label>
          )}
        </div>
        <DataTable columns={columns} rows={rows} rowKey="id" loading={loading} minWidth={management ? 1000 : 800} pagination={{ page: pagination.page, perPage: pagination.perPage, total: pagination.total, onPageChange: setPage }} />
      </section>

      {dialog && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true">
          <form onSubmit={handleSubmit} className="max-h-[calc(100vh-3rem)] w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-brand-navy px-5 py-4 text-white">
              <div><h2 className="text-lg font-semibold">{dialog.mode === "edit" ? "Update Pay Slip" : "Create Pay Slip"}</h2><p className="mt-0.5 text-xs text-white/70">Pay details and deductions for the selected period</p></div>
              <button type="button" onClick={() => setDialog(null)} aria-label="Close dialog" className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10"><X size={20} /></button>
            </div>
            <div className="max-h-[calc(100vh-12rem)] overflow-y-auto p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {dialog.mode === "create" && <label className="text-sm font-medium text-text-secondary">Employee<select required value={form.employee_id} onChange={(event) => updateForm("employee_id", event.target.value)} className={`${inputClass} mt-2`}><option value="">Choose employee</option>{employees.map((employee) => <option key={employee.id ?? employee.employee_id} value={employee.id ?? employee.employee_id}>{employee.name || employee.full_name || employee.employee_name}</option>)}</select></label>}
                <label className="text-sm font-medium text-text-secondary">Pay month<input required type="month" value={form.month} onChange={(event) => updateForm("month", event.target.value)} className={`${inputClass} mt-2`} /></label>
                {[
                  ["ctc", "CTC"], ["basic_salary", "Basic Salary"], ["hra", "HRA"], ["conveyance", "Conveyance"], ["da", "DA"], ["pf", "PF"],
                  ["total_working_days", "Total Working Days"], ["unpaid_leaves", "Unpaid Leaves"], ["other_allowances", "Other Allowances"], ["tds", "TDS"], ["other_deductions", "Other Deductions"],
                ].map(([field, label]) => <label key={field} className="text-sm font-medium text-text-secondary">{label}<input required={["ctc", "basic_salary", "hra", "conveyance", "da", "pf", "total_working_days"].includes(field)} type="number" min="0" step={field.includes("days") || field === "unpaid_leaves" ? "1" : "0.01"} value={form[field]} onChange={(event) => updateForm(field, event.target.value)} className={`${inputClass} mt-2`} /></label>)}
                <div className="flex items-end"><Button type="button" variant="outline" onClick={calculateDays} disabled={workingDaysLoading} className="w-full">{workingDaysLoading ? "Calculating..." : "Calculate Working Days"}</Button></div>
              </div>
              <label className="mt-4 block text-sm font-medium text-text-secondary">Notes<textarea rows={3} maxLength={1000} value={form.notes} onChange={(event) => updateForm("notes", event.target.value)} className={`${inputClass} mt-2 h-auto py-2.5`} /></label>
              {preview && <div className="mt-5 rounded-xl border border-brand-teal/20 bg-brand-teal-soft/50 p-4"><h3 className="font-semibold text-brand-navy">Pay Slip Preview</h3><div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">{Object.entries(preview).filter(([, value]) => value === null || ["string", "number", "boolean"].includes(typeof value)).map(([key, value]) => <p key={key} className="text-neutral-600"><span className="block text-xs capitalize text-neutral-400">{key.replaceAll("_", " ")}</span>{displayValue(value)}</p>)}</div></div>}
            </div>
            <div className="flex flex-wrap justify-end gap-3 border-t border-border-default px-5 py-4">
              <Button type="button" variant="outline" onClick={() => setDialog(null)}>Cancel</Button>
              <Button type="button" variant="outline" onClick={handlePreview} disabled={submitting}>Preview</Button>
              <Button type="submit" disabled={submitting}>{dialog.mode === "edit" ? "Save Changes" : "Create Pay Slip"}</Button>
            </div>
          </form>
        </div>
      )}

      {details && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-brand-navy px-5 py-4 text-white"><h2 className="text-lg font-semibold">Pay Slip Details</h2><button type="button" onClick={() => setDetails(null)} aria-label="Close details" className="rounded-lg p-2 hover:bg-white/10"><X size={20} /></button></div>
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">{detailEntries.map(([key, value]) => <div key={key} className="rounded-xl bg-surface-subtle p-3"><p className="text-xs font-medium uppercase tracking-wide text-neutral-400">{key.replaceAll("_", " ")}</p><p className="mt-1 break-words text-sm text-brand-navy">{key === "created_at" ? formatDateTime(value) : displayValue(value)}</p></div>)}</div>
          </div>
        </div>
      )}
    </main>
  );
}
