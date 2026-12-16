import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Banknote, Eye, Pencil, ReceiptText, X } from "lucide-react";
import DataTable from "../components/common/DataTable";
import Button from "../components/common/Button";
import { useToast } from "../components/ToastProvider";
import { fetchEmployees } from "../redux/actions/employeeActions";
import { fetchLoans } from "../redux/actions/loanActions";
import {
  clearLoan,
  fetchLoanById,
  fetchLoanPayments,
  fetchMyLoans,
  listRecords,
  recordLoanPayment,
  updateLoan,
} from "../redux/actions/financeActions";

const inputClass =
  "h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-GB").replaceAll("/", "-");
};

const formatAmount = (value) => {
  if (value === undefined || value === null || value === "") return "—";
  const amount = Number(value);
  return Number.isNaN(amount)
    ? String(value)
    : amount.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
};

const employeeName = (value) => {
  if (value && typeof value === "object") {
    return (
      value.name ||
      value.full_name ||
      value.employee_name ||
      [value.first_name, value.last_name].filter(Boolean).join(" ") ||
      "—"
    );
  }
  return value || "—";
};

const statusInfo = (value) => {
  const status = String(value ?? "").toLowerCase();
  if (status === "active" || status === "0") {
    return { label: "Active", className: "bg-emerald-100 text-emerald-800" };
  }
  if (status === "cleared") {
    return { label: "Cleared", className: "bg-slate-100 text-slate-700" };
  }
  if (status === "1" || status === "inactive") {
    return {
      label: status === "1" ? "Cleared" : "Inactive",
      className: "bg-slate-100 text-slate-700",
    };
  }
  return {
    label: value ? String(value) : "—",
    className: "bg-slate-100 text-slate-700",
  };
};

export default function LoanListing() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const user = useSelector((state) => state.auth.user);
  const role = String(user?.role_label || user?.role || "").toLowerCase();
  const management = ["admin", "hr", "0", "1"].includes(role);
  const [activeOnly, setActiveOnly] = useState(true);
  const [personal, setPersonal] = useState(!management);
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [myLoans, setMyLoans] = useState([]);
  const [myPagination, setMyPagination] = useState({ page: 1, perPage: 23, total: 0 });
  const [myLoading, setMyLoading] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [dialogData, setDialogData] = useState({});
  const [dialogLoading, setDialogLoading] = useState(false);
  const [loanDetails, setLoanDetails] = useState(null);
  const [payments, setPayments] = useState([]);
  const { records, pagination, loading, listError } = useSelector(
    (state) => state.loans,
  );
  const employeeRecords = useSelector((state) => state.employees.records || []);

  const params = useMemo(
    () => ({
      ...(activeOnly ? { status: "0" } : {}),
      ...(employeeFilter ? { employee: employeeFilter } : {}),
      per_page: 23,
      page,
    }),
    [activeOnly, employeeFilter, page],
  );

  useEffect(() => {
    if (management) dispatch(fetchEmployees({ page: 1, per_page: 100 }));
  }, [dispatch, management]);

  useEffect(() => {
    if (!personal) {
      dispatch(fetchLoans(params));
      return;
    }
    queueMicrotask(() => setMyLoading(true));
    dispatch(fetchMyLoans({ page, per_page: 23 }))
      .unwrap()
      .then((response) => {
        const result = listRecords(response, { page, per_page: 23 });
        setMyLoans(result.records);
        setMyPagination(result.pagination);
      })
      .catch((error) => showToast({
        type: "error",
        title: "Unable to load your loans",
        message: typeof error === "string" ? error : "Failed to load your loans.",
      }))
      .finally(() => setMyLoading(false));
  }, [dispatch, page, params, personal, showToast]);

  useEffect(() => {
    if (listError) {
      showToast({
        type: "error",
        title: "Unable to load loans",
        message: listError,
      });
    }
  }, [listError, showToast]);

  const rows = useMemo(
    () =>
      (personal ? myLoans : records).map((loan, index) => ({
        id: loan.id ?? loan.loan_id ?? loan.loan_number ?? `${page}-${index}`,
        loanId:
          loan.loan_number ||
          loan.loan_no ||
          loan.loan_code ||
          loan.loan_id ||
          loan.id,
        employee: employeeName(
          loan.employee || loan.employee_name || loan.name,
        ),
        startDate: loan.start_date,
        endDate: loan.end_date,
        loanAmount: loan.loan_amount ?? loan.amount,
        amountPaid: loan.paid ?? loan.amount_paid ?? loan.paid_amount,
        remainingBalance: loan.outstanding ?? loan.remaining_balance,
        monthlyInstallment: loan.monthly_installment,
        remarks: loan.remarks,
        status: loan.status_label || loan.status,
      })),
    [myLoans, page, personal, records],
  );

  const refreshLoans = () => {
    if (personal) {
      dispatch(fetchMyLoans({ page, per_page: 23 }))
        .unwrap()
        .then((response) => {
          const result = listRecords(response, { page, per_page: 23 });
          setMyLoans(result.records);
          setMyPagination(result.pagination);
        })
        .catch((error) => showToast({ type: "error", title: "Unable to refresh loans", message: typeof error === "string" ? error : "Failed to refresh loans." }));
    } else {
      dispatch(fetchLoans(params));
    }
  };

  const openDetails = async (loan) => {
    try {
      const response = await dispatch(fetchLoanById(loan.id)).unwrap();
      setLoanDetails(response?.data || response);
      setDialog({ mode: "details" });
    } catch (error) {
      showToast({ type: "error", title: "Unable to load loan", message: typeof error === "string" ? error : "Failed to load loan details." });
    }
  };

  const openPayments = async (loan) => {
    try {
      const response = await dispatch(fetchLoanPayments(loan.id)).unwrap();
      const result = listRecords(response);
      setPayments(result.records);
      setDialog({ mode: "payments", loan });
    } catch (error) {
      showToast({ type: "error", title: "Unable to load repayments", message: typeof error === "string" ? error : "Failed to load loan repayments." });
    }
  };

  const submitDialog = async (event) => {
    event.preventDefault();
    setDialogLoading(true);
    try {
      if (dialog.mode === "edit") {
        await dispatch(updateLoan({
          id: dialog.loan.id,
          data: {
            amount: dialogData.amount,
            start_date: dialogData.start_date,
            end_date: dialogData.end_date,
            remarks: dialogData.remarks,
          },
        })).unwrap();
        showToast({ type: "success", title: "Loan updated", message: "Loan details updated successfully." });
      } else if (dialog.mode === "payment") {
        await dispatch(recordLoanPayment({
          id: dialog.loan.id,
          data: {
            amount: dialogData.amount,
            payment_date: dialogData.payment_date,
            payment_mode: dialogData.payment_mode,
          },
        })).unwrap();
        showToast({ type: "success", title: "Payment recorded", message: "Loan repayment recorded successfully." });
      } else {
        await dispatch(clearLoan({
          id: dialog.loan.id,
          data: {
            remarks: dialogData.remarks || "",
            confirm_write_off: Boolean(dialogData.confirm_write_off),
          },
        })).unwrap();
        showToast({ type: "success", title: "Loan cleared", message: "Loan was settled successfully." });
      }
      setDialog(null);
      refreshLoans();
    } catch (error) {
      showToast({ type: "error", title: "Unable to save loan action", message: typeof error === "string" ? error : "The loan request failed." });
    } finally {
      setDialogLoading(false);
    }
  };

  const columns = [
      {
        field: "serialNumber",
        headerName: "Sr.no",
        render: (_, __, index) => index + 1,
      },
      { field: "loanId", headerName: "Loan ID" },
      { field: "employee", headerName: "Employee" },
      {
        field: "startDate",
        headerName: "Start Date",
        render: formatDate,
      },
      {
        field: "endDate",
        headerName: "End Date",
        render: formatDate,
      },
      {
        field: "loanAmount",
        headerName: "Loan Amount",
        render: formatAmount,
      },
      {
        field: "amountPaid",
        headerName: "Amount Paid",
        render: formatAmount,
      },
      { field: "remarks", headerName: "Remarks" },
      {
        field: "status",
        headerName: "Status",
        render: (value) => {
          const item = statusInfo(value);
          return (
            <span
              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${item.className}`}
            >
              {item.label}
            </span>
          );
        },
      },
      {
        field: "action",
        headerName: "Actions",
        render: (_, loan) => (
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" title="View loan" aria-label="View loan" onClick={() => openDetails(loan)}><Eye size={15} /></Button>
            <Button variant="outline" size="icon" title="Repayment history" aria-label="Repayment history" onClick={() => openPayments(loan)}><ReceiptText size={15} /></Button>
            {!personal && String(loan.status).toLowerCase() === "active" && (
              <>
                <Button variant="outline" size="icon" title="Edit loan" aria-label="Edit loan" onClick={() => { setDialogData({ amount: String(loan.loanAmount ?? ""), start_date: String(loan.startDate ?? "").slice(0, 10), end_date: String(loan.endDate ?? "").slice(0, 10), remarks: loan.remarks || "" }); setDialog({ mode: "edit", loan }); }}><Pencil size={15} /></Button>
                <Button variant="outline" size="sm" onClick={() => { setDialogData({ amount: "", payment_date: new Date().toISOString().slice(0, 10), payment_mode: "Salary Deduction" }); setDialog({ mode: "payment", loan }); }}>Record payment</Button>
                <Button variant="outline" size="sm" onClick={() => { setDialogData({ remarks: "", confirm_write_off: false }); setDialog({ mode: "clear", loan }); }}>Clear</Button>
              </>
            )}
          </div>
        ),
      },
  ];

  const handleActiveOnlyChange = (event) => {
    setActiveOnly(event.target.checked);
    setPage(1);
  };

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
        <span>Trigvent</span>
        <span>/</span>
        <span>Financial</span>
        <span>/</span>
        <span className="text-brand-teal">Loan Listings</span>
      </div>

      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal"><Banknote size={23} /></span>
            {personal ? "My Loans" : "Loan Listings"}
          </h1>
          <p className="mt-2 text-sm text-neutral-500">View loans, repayment transactions and outstanding balances.</p>
        </div>
        <div className="flex gap-2">
          {management && (
            <>
              <Button variant={personal ? "default" : "outline"} onClick={() => { setPersonal(true); setPage(1); }}>My Loans</Button>
              <Button variant={!personal ? "default" : "outline"} onClick={() => { setPersonal(false); setPage(1); }}>All Loans</Button>
              {!personal && <Button onClick={() => navigate("/financial/add-loan")}>Add Loan</Button>}
            </>
          )}
        </div>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5">
        {!personal && <div className="mb-4 flex flex-col justify-end gap-3 sm:flex-row sm:items-end">
          <label className="w-full text-sm font-medium text-text-secondary sm:max-w-xs">
            Filter by employee
            <select
              value={employeeFilter}
              onChange={(event) => {
                setEmployeeFilter(event.target.value);
                setPage(1);
              }}
              className={`${inputClass} mt-2`}
            >
              <option value="">All employees</option>
              {employeeRecords.map((employee) => {
                const id = employee.id ?? employee.employee_id;
                const name =
                  employee.name ||
                  employee.full_name ||
                  employee.employee_name ||
                  [employee.first_name, employee.last_name].filter(Boolean).join(" ") ||
                  `Employee ${id}`;
                return id == null ? null : <option key={id} value={id}>{name}</option>;
              })}
            </select>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-text-secondary">
            <input
              type="checkbox"
              checked={activeOnly}
              onChange={handleActiveOnlyChange}
              className="h-4 w-4 rounded border-border-default accent-brand-teal"
            />
            Show Active Only
          </label>
        </div>}
        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={personal ? myLoading : loading}
          minWidth={1350}
          pagination={{
            page: personal ? myPagination.page : pagination.page,
            perPage: personal ? myPagination.perPage : pagination.perPage,
            total: personal ? myPagination.total : pagination.total,
            onPageChange: setPage,
          }}
        />
      </section>

      {dialog?.mode === "details" && loanDetails && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-brand-navy px-5 py-4 text-white"><h2 className="text-lg font-semibold">Loan Details</h2><button type="button" onClick={() => setDialog(null)} aria-label="Close details" className="rounded-lg p-2 hover:bg-white/10"><X size={20} /></button></div>
            <div className="grid gap-3 p-5 sm:grid-cols-2">{Object.entries(loanDetails).filter(([, value]) => value === null || ["string", "number", "boolean"].includes(typeof value)).map(([key, value]) => <div key={key} className="rounded-xl bg-surface-subtle p-3"><p className="text-xs uppercase tracking-wide text-neutral-400">{key.replaceAll("_", " ")}</p><p className="mt-1 text-sm text-brand-navy">{String(value ?? "—")}</p></div>)}</div>
          </div>
        </div>
      )}

      {dialog?.mode === "payments" && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-brand-navy px-5 py-4 text-white"><h2 className="text-lg font-semibold">Repayment History</h2><button type="button" onClick={() => setDialog(null)} aria-label="Close payments" className="rounded-lg p-2 hover:bg-white/10"><X size={20} /></button></div>
            <div className="space-y-3 p-5">{payments.length ? payments.map((payment, index) => <div key={payment.id ?? index} className="grid grid-cols-1 gap-2 rounded-xl border border-border-default p-4 text-sm sm:grid-cols-4"><span>{formatDate(payment.payment_date || payment.date)}</span><span>{formatAmount(payment.amount ?? payment.paid_amount)}</span><span>{payment.payment_mode || "—"}</span><span>{payment.remarks || "—"}</span></div>) : <p className="py-8 text-center text-sm text-neutral-500">No repayment transactions found.</p>}</div>
          </div>
        </div>
      )}

      {dialog && ["edit", "payment", "clear"].includes(dialog.mode) && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true">
          <form onSubmit={submitDialog} className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-brand-navy px-5 py-4 text-white"><h2 className="text-lg font-semibold">{dialog.mode === "edit" ? "Update Loan" : dialog.mode === "payment" ? "Record Loan Payment" : "Clear Loan"}</h2><button type="button" onClick={() => setDialog(null)} aria-label="Close dialog" className="rounded-lg p-2 hover:bg-white/10"><X size={20} /></button></div>
            <div className="grid gap-4 p-5">
              {dialog.mode === "edit" && <>
                <label className="text-sm font-medium text-text-secondary">Amount<input required type="number" min="0.01" step="0.01" value={dialogData.amount} onChange={(event) => setDialogData({ ...dialogData, amount: event.target.value })} className={`${inputClass} mt-2`} /></label>
                <label className="text-sm font-medium text-text-secondary">Start Date<input required type="date" value={dialogData.start_date} onChange={(event) => setDialogData({ ...dialogData, start_date: event.target.value })} className={`${inputClass} mt-2`} /></label>
                <label className="text-sm font-medium text-text-secondary">End Date<input required type="date" min={dialogData.start_date || undefined} value={dialogData.end_date} onChange={(event) => setDialogData({ ...dialogData, end_date: event.target.value })} className={`${inputClass} mt-2`} /></label>
                <label className="text-sm font-medium text-text-secondary">Remarks<textarea maxLength={2000} value={dialogData.remarks} onChange={(event) => setDialogData({ ...dialogData, remarks: event.target.value })} className={`${inputClass} mt-2 h-auto py-2.5`} /></label>
              </>}
              {dialog.mode === "payment" && <>
                <label className="text-sm font-medium text-text-secondary">Payment Amount<input required type="number" min="0.01" step="0.01" value={dialogData.amount} onChange={(event) => setDialogData({ ...dialogData, amount: event.target.value })} className={`${inputClass} mt-2`} /></label>
                <label className="text-sm font-medium text-text-secondary">Payment Date<input required type="date" value={dialogData.payment_date} onChange={(event) => setDialogData({ ...dialogData, payment_date: event.target.value })} className={`${inputClass} mt-2`} /></label>
                <label className="text-sm font-medium text-text-secondary">Payment Mode<select value={dialogData.payment_mode} onChange={(event) => setDialogData({ ...dialogData, payment_mode: event.target.value })} className={`${inputClass} mt-2`}>{["Salary Deduction", "Cash", "Bank Transfer", "Cheque"].map((mode) => <option key={mode}>{mode}</option>)}</select></label>
              </>}
              {dialog.mode === "clear" && <>
                <p className="text-sm text-neutral-600">Settle this loan or confirm a write-off when a balance remains.</p>
                <label className="text-sm font-medium text-text-secondary">Remarks<textarea maxLength={2000} value={dialogData.remarks} onChange={(event) => setDialogData({ ...dialogData, remarks: event.target.value })} className={`${inputClass} mt-2 h-auto py-2.5`} /></label>
                <label className="flex items-center gap-2 text-sm text-text-secondary"><input type="checkbox" checked={dialogData.confirm_write_off} onChange={(event) => setDialogData({ ...dialogData, confirm_write_off: event.target.checked })} />Confirm balance write-off</label>
              </>}
            </div>
            <div className="flex justify-end gap-3 border-t border-border-default px-5 py-4"><Button variant="outline" onClick={() => setDialog(null)} disabled={dialogLoading}>Cancel</Button><Button type="submit" disabled={dialogLoading}>{dialogLoading ? "Saving..." : dialog.mode === "edit" ? "Save Changes" : dialog.mode === "payment" ? "Record Payment" : "Clear Loan"}</Button></div>
          </form>
        </div>
      )}
    </main>
  );
}
