import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Check, Edit2, Inbox, Plus, Trash2, X } from "lucide-react";
import DataTable from "../components/common/DataTable";
import Button from "../components/common/Button";
import { useToast } from "../components/ToastProvider";
import { fetchEmployees } from "../redux/actions/employeeActions";
import { isEmployeeUser } from "../utils/roleAccess";
import {
  approveTaskRequest,
  fetchTaskRequests,
  fetchTaskRequestsOwn,
  rejectTaskRequest,
  submitTaskRequest,
  updateTaskRequest,
  withdrawTaskRequest,
} from "../redux/actions/taskActions";

const inputClass =
  "h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10";

const dateOnly = (date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

const getDateRange = (range, customFrom, customTo) => {
  if (range === "custom") {
    return {
      ...(customFrom ? { from: customFrom } : {}),
      ...(customTo ? { to: customTo } : {}),
    };
  }

  const today = new Date();
  let from = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let to = new Date(from);

  if (range === "yesterday") {
    from.setDate(from.getDate() - 1);
    to = new Date(from);
  } else if (range === "this_week") {
    const day = from.getDay() || 7;
    from.setDate(from.getDate() - day + 1);
    to.setDate(from.getDate() + 6);
  } else if (range === "this_month") {
    from = new Date(today.getFullYear(), today.getMonth(), 1);
    to = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  }

  return { from: dateOnly(from), to: dateOnly(to) };
};

const displayDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-GB").replaceAll("/", "-");
};

const displayDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString("en-GB", {
        dateStyle: "short",
        timeStyle: "short",
      });
};

const relationName = (value) => {
  if (value && typeof value === "object") {
    return (
      value.name ||
      value.full_name ||
      value.employee_name ||
      value.first_name ||
      "—"
    );
  }
  return value || "—";
};

const displayRequestedDates = (request) => {
  const requestedDates =
    request.requested_dates || request.dates || request.leave_dates;

  if (Array.isArray(requestedDates)) {
    return requestedDates.map(displayDate).join(", ");
  }
  if (requestedDates) return String(requestedDates);

  const from = request.from_date || request.start_date || request.date;
  const to = request.to_date || request.end_date || from;
  if (!from) return "—";
  return from === to
    ? displayDate(from)
    : `${displayDate(from)} - ${displayDate(to)}`;
};

const statusInfo = (value) => {
  const status = String(value ?? "").toLowerCase();
  if (status === "0" || status === "pending") {
    return { label: "Pending", className: "bg-amber-100 text-amber-800" };
  }
  if (status === "1" || status === "approved") {
    return { label: "Approved", className: "bg-emerald-100 text-emerald-800" };
  }
  if (status === "2" || status === "rejected") {
    return { label: "Rejected", className: "bg-red-100 text-red-800" };
  }
  return {
    label: value ? String(value) : "—",
    className: "bg-slate-100 text-slate-700",
  };
};

function FilterSelect({ value, onChange, label, children }) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={label}
      className={inputClass}
    >
      {children}
    </select>
  );
}

export default function TaskRequests() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const user = useSelector((state) => state.auth.user);
  const isEmployee = isEmployeeUser(user);
  const [range, setRange] = useState("today");
  const [status, setStatus] = useState("0");
  const [employeeId, setEmployeeId] = useState("");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [page, setPage] = useState(1);
  const [scope, setScope] = useState("all");
  const requestScope = isEmployee ? "my" : scope;
  const [ownRecords, setOwnRecords] = useState([]);
  const [ownPagination, setOwnPagination] = useState({ page: 1, perPage: 25, total: 0 });
  const [ownLoading, setOwnLoading] = useState(false);
  const [requestDialog, setRequestDialog] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [confirmOverlap, setConfirmOverlap] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const {
    taskRequests,
    taskRequestsPagination,
    taskRequestsLoading,
    taskRequestsError,
  } = useSelector((state) => state.tasks);
  const {
    records: employeeRecords = [],
    loading: employeesLoading,
    error: employeesError,
  } = useSelector((state) => state.employees);

  const employees = useMemo(
    () =>
      employeeRecords
        .map((employee) => {
          const id = employee.employee_id ?? employee.id;
          const name =
            employee.name ||
            employee.full_name ||
            employee.employee_name ||
            [employee.first_name, employee.last_name]
              .filter(Boolean)
              .join(" ") ||
            "Unnamed employee";
          return id === undefined || id === null
            ? null
            : { id: String(id), name };
        })
        .filter(Boolean),
    [employeeRecords],
  );

  const dateParams = useMemo(
    () => getDateRange(range, customFrom, customTo),
    [customFrom, customTo, range],
  );
  const params = useMemo(
    () => ({
      range,
      ...dateParams,
      ...(status !== "" ? { status } : {}),
      ...(employeeId && requestScope === "all" ? { employee_id: employeeId } : {}),
      per_page: 25,
      page,
    }),
    [dateParams, employeeId, page, range, requestScope, status],
  );

  useEffect(() => {
    if (isEmployee) return;
    dispatch(fetchEmployees({ page: 1, per_page: 100 }));
  }, [dispatch, isEmployee]);

  useEffect(() => {
    if (requestScope === "all") {
      dispatch(fetchTaskRequests(params));
      return;
    }
    queueMicrotask(() => setOwnLoading(true));
    dispatch(fetchTaskRequestsOwn(params))
      .unwrap()
      .then((result) => {
        setOwnRecords(result.records);
        setOwnPagination(result.pagination);
      })
      .catch((error) => {
        showToast({
          type: "error",
          title: "Unable to load task requests",
          message: typeof error === "string" ? error : "Failed to load task requests.",
        });
      })
      .finally(() => setOwnLoading(false));
  }, [dispatch, params, requestScope, showToast]);

  useEffect(() => {
    if (!isEmployee && employeesError) {
      showToast({
        type: "error",
        title: "Unable to load employees",
        message: employeesError,
      });
    }
  }, [employeesError, isEmployee, showToast]);

  useEffect(() => {
    if (taskRequestsError) {
      showToast({
        type: "error",
        title: "Unable to load task requests",
        message: taskRequestsError,
      });
    }
  }, [showToast, taskRequestsError]);

  const rows = useMemo(
    () => {
      const source = requestScope === "all" ? taskRequests : ownRecords;
      return source.map((request, index) => ({
        id: request.id ?? request.task_request_id ?? `${page}-${index}`,
        name: relationName(
          request.employee ||
            request.employee_name ||
            request.name ||
            request.user,
        ),
        requestDate: request.request_date || request.created_at || request.date,
        requestedDates: displayRequestedDates(request),
        reason: request.reason || request.description || "—",
        status: request.status,
        fromDate: request.from_date || request.start_date,
        toDate: request.to_date || request.end_date,
        decisionDate:
          request.approved_rejected_on ||
          request.approved_rejected_at ||
          request.approved_at ||
          request.rejected_at ||
          request.approved_on ||
          request.rejected_on,
      }));
    },
    [ownRecords, page, requestScope, taskRequests],
  );

  const refreshRequests = () => {
    if (requestScope === "all") {
      dispatch(fetchTaskRequests(params));
    } else {
      dispatch(fetchTaskRequestsOwn(params))
        .unwrap()
        .then((result) => {
          setOwnRecords(result.records);
          setOwnPagination(result.pagination);
        });
    }
  };

  const handleApprove = async (request) => {
    setActionLoading(true);
    try {
      await dispatch(approveTaskRequest(request.id)).unwrap();
      showToast({ type: "success", title: "Request approved", message: "The task request was approved." });
      refreshRequests();
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to approve request",
        message: typeof error === "string" ? error : "Failed to approve request.",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget || !rejectReason.trim()) {
      showToast({ type: "error", title: "Reason required", message: "Enter a rejection reason." });
      return;
    }
    setActionLoading(true);
    try {
      await dispatch(rejectTaskRequest({
        id: rejectTarget.id,
        reason: rejectReason.trim(),
        confirm_overlap: confirmOverlap,
      })).unwrap();
      showToast({ type: "success", title: "Request rejected", message: "The task request was rejected." });
      setRejectTarget(null);
      setRejectReason("");
      setConfirmOverlap(false);
      refreshRequests();
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to reject request",
        message: typeof error === "string" ? error : "Failed to reject request.",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitRequest = async (event) => {
    event.preventDefault();
    if (!requestDialog?.from_date || !requestDialog?.to_date || !requestDialog?.reason?.trim()) {
      showToast({ type: "error", title: "Incomplete request", message: "Complete all request fields." });
      return;
    }
    setActionLoading(true);
    try {
      const payload = {
        from_date: requestDialog.from_date,
        to_date: requestDialog.to_date,
        reason: requestDialog.reason.trim(),
      };
      if (requestDialog.id) {
        await dispatch(updateTaskRequest({ id: requestDialog.id, requestData: payload })).unwrap();
        showToast({ type: "success", title: "Request updated", message: "The task request was updated." });
      } else {
        await dispatch(submitTaskRequest(payload)).unwrap();
        showToast({ type: "success", title: "Request submitted", message: "The task request was submitted." });
      }
      setRequestDialog(null);
      setScope("my");
      refreshRequests();
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to save request",
        message: typeof error === "string" ? error : "Failed to save request.",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleWithdraw = async (request) => {
    setActionLoading(true);
    try {
      await dispatch(withdrawTaskRequest(request.id)).unwrap();
      showToast({ type: "success", title: "Request withdrawn", message: "The task request was withdrawn." });
      refreshRequests();
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to withdraw request",
        message: typeof error === "string" ? error : "Failed to withdraw request.",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
      {
        field: "serialNumber",
        headerName: "Sr.no",
        render: (_, __, index) => index + 1,
      },
      { field: "name", headerName: "Name" },
      {
        field: "requestDate",
        headerName: "Request Date",
        render: displayDate,
      },
      { field: "requestedDates", headerName: "Requested Dates" },
      {
        field: "reason",
        headerName: "Reason",
        cellSx: { maxWidth: 280 },
        render: (value) => (
          <span className="block max-w-[17rem] truncate" title={value}>
            {value}
          </span>
        ),
      },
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
        field: "decisionDate",
        headerName: "Approved/Rejected On",
        render: displayDateTime,
      },
      {
        field: "action",
        headerName: "Action",
        align: "center",
        render: (_, request) => {
          const pending =
            String(request.status ?? "").toLowerCase() === "0" ||
            String(request.status ?? "").toLowerCase() === "pending";
          if (requestScope === "all") {
            if (!pending) return "—";
            return (
              <div className="flex items-center justify-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handleApprove(request)}
                  disabled={actionLoading}
                  aria-label="Approve request"
                  title="Approve"
                  className="text-emerald-700"
                >
                  <Check size={15} />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    setRejectTarget(request);
                    setRejectReason("");
                  }}
                  disabled={actionLoading}
                  aria-label="Reject request"
                  title="Reject"
                  className="text-danger"
                >
                  <X size={15} />
                </Button>
              </div>
            );
          }
          if (!pending) return "—";
          return (
            <div className="flex items-center justify-center gap-1.5">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setRequestDialog({
                  id: request.id,
                  from_date: request.fromDate ? String(request.fromDate).slice(0, 10) : "",
                  to_date: request.toDate ? String(request.toDate).slice(0, 10) : "",
                  reason: request.reason === "—" ? "" : request.reason,
                })}
                aria-label="Edit request"
                title="Edit"
                className="text-brand-teal"
              >
                <Edit2 size={15} />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setRejectTarget({ ...request, withdraw: true })}
                aria-label="Withdraw request"
                title="Withdraw"
                className="text-danger"
              >
                <Trash2 size={15} />
              </Button>
            </div>
          );
        },
      },
  ];

  const changeFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
        <span>Trigvent</span>
        <span>/</span>
        <span>Tasks</span>
        <span>/</span>
        <span className="text-brand-teal">Task Requests</span>
      </div>

      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
              <Inbox size={23} />
            </span>
            Task Requests
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            Submit, review and manage past-date task access requests.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!isEmployee && (
            <div className="flex rounded-xl border border-border-default bg-white p-1">
              <button
                type="button"
                onClick={() => setScope("all")}
                className={`rounded-lg px-3 py-2 text-sm font-medium ${requestScope === "all" ? "bg-brand-teal-soft text-brand-teal" : "text-neutral-500"}`}
              >
                All Requests
              </button>
              <button
                type="button"
                onClick={() => setScope("my")}
                className={`rounded-lg px-3 py-2 text-sm font-medium ${requestScope === "my" ? "bg-brand-teal-soft text-brand-teal" : "text-neutral-500"}`}
              >
                My Requests
              </button>
            </div>
          )}
          <Button onClick={() => setRequestDialog({ id: null, from_date: "", to_date: "", reason: "" })}>
            <Plus size={16} />
            Submit Request
          </Button>
        </div>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <FilterSelect
            value={status}
            onChange={changeFilter(setStatus)}
            label="Filter task requests by status"
          >
            <option value="0">Pending</option>
            <option value="">All Statuses</option>
            <option value="1">Approved</option>
            <option value="2">Rejected</option>
          </FilterSelect>

          {!isEmployee && requestScope === "all" && (
            <FilterSelect
              value={employeeId}
              onChange={changeFilter(setEmployeeId)}
              label="Filter task requests by employee"
            >
              <option value="">
                {employeesLoading ? "Loading employees..." : "All Employees"}
              </option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name}
                </option>
              ))}
            </FilterSelect>
          )}

          <FilterSelect
            value={range}
            onChange={changeFilter(setRange)}
            label="Filter task requests by date range"
          >
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="this_week">This Week</option>
            <option value="this_month">This Month</option>
            <option value="custom">Custom Range</option>
          </FilterSelect>
        </div>

        {range === "custom" && (
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-text-secondary">
                From
              </span>
              <input
                type="date"
                value={customFrom}
                onChange={(event) => {
                  setCustomFrom(event.target.value);
                  setPage(1);
                }}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-text-secondary">
                To
              </span>
              <input
                type="date"
                min={customFrom || undefined}
                value={customTo}
                onChange={(event) => {
                  setCustomTo(event.target.value);
                  setPage(1);
                }}
                className={inputClass}
              />
            </label>
          </div>
        )}

        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={requestScope === "all" ? taskRequestsLoading : ownLoading}
          minWidth={1200}
          pagination={{
            page: requestScope === "all" ? taskRequestsPagination.page : ownPagination.page,
            perPage: requestScope === "all" ? taskRequestsPagination.perPage : ownPagination.perPage,
            total: requestScope === "all" ? taskRequestsPagination.total : ownPagination.total,
            onPageChange: setPage,
          }}
        />
      </section>

      {requestDialog && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !actionLoading) setRequestDialog(null);
          }}
        >
          <form onSubmit={handleSubmitRequest} className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-brand-navy px-5 py-4 text-white">
              <div>
                <h2 className="text-lg font-semibold">{requestDialog.id ? "Edit Task Request" : "Submit Task Request"}</h2>
                <p className="mt-0.5 text-xs text-white/70">Request permission for past-date task logging</p>
              </div>
              <button type="button" onClick={() => setRequestDialog(null)} disabled={actionLoading} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:bg-white/10">
                <X size={20} />
              </button>
            </div>
            <div className="grid gap-4 p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-text-secondary">
                  From date
                  <input type="date" value={requestDialog.from_date} onChange={(event) => setRequestDialog((current) => ({ ...current, from_date: event.target.value }))} className={`${inputClass} mt-2`} />
                </label>
                <label className="text-sm font-medium text-text-secondary">
                  To date
                  <input type="date" min={requestDialog.from_date || undefined} value={requestDialog.to_date} onChange={(event) => setRequestDialog((current) => ({ ...current, to_date: event.target.value }))} className={`${inputClass} mt-2`} />
                </label>
              </div>
              <label className="text-sm font-medium text-text-secondary">
                Reason
                <textarea rows={5} maxLength={500} value={requestDialog.reason} onChange={(event) => setRequestDialog((current) => ({ ...current, reason: event.target.value }))} placeholder="Explain why past-date access is required" className={`${inputClass} mt-2 h-auto resize-y py-2.5`} />
              </label>
            </div>
            <div className="flex justify-end gap-3 border-t border-border-default px-5 py-4">
              <Button variant="outline" onClick={() => setRequestDialog(null)} disabled={actionLoading}>Cancel</Button>
              <Button type="submit" disabled={actionLoading}>{requestDialog.id ? "Update Request" : "Submit Request"}</Button>
            </div>
          </form>
        </div>
      )}

      {rejectTarget && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-semibold text-brand-navy">{rejectTarget.withdraw ? "Withdraw task request?" : "Reject task request?"}</h2>
            {rejectTarget.withdraw ? (
              <p className="mt-2 text-sm text-neutral-500">This pending request will be withdrawn.</p>
            ) : (
              <div className="mt-4">
                <label className="text-sm font-medium text-text-secondary">
                  Rejection reason
                  <textarea rows={4} maxLength={255} value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} className={`${inputClass} mt-2 h-auto py-2.5`} />
                </label>
                <label className="mt-3 flex items-center gap-2 text-sm text-neutral-600">
                  <input type="checkbox" checked={confirmOverlap} onChange={(event) => setConfirmOverlap(event.target.checked)} />
                  Confirm overlap with existing tasks
                </label>
              </div>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setRejectTarget(null)} disabled={actionLoading}>Cancel</Button>
              {rejectTarget.withdraw ? (
                <Button variant="destructive" onClick={() => handleWithdraw(rejectTarget)} disabled={actionLoading}>Withdraw</Button>
              ) : (
                <Button variant="destructive" onClick={handleReject} disabled={actionLoading || !rejectReason.trim()}>Reject</Button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
