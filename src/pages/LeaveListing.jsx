import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Ban,
  CalendarCheck,
  CheckCircle,
  MessageCircle,
  Pencil,
  Plus,
  X,
} from "lucide-react";

import Button from "../components/common/Button";
import DataTable from "../components/common/DataTable";
import { useToast } from "../components/ToastProvider";
import axiosInstance from "../api/axiosInstance";

const inputClass =
  "h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-GB").replaceAll("/", "-");
};

const dateOnly = (value) => {
  if (!value) return "";
  const date = String(value).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "";
};

const textValue = (value, fallback = "—") => {
  if (value === undefined || value === null || value === "") return fallback;
  return String(value);
};

const normalizeLeave = (record) => {
  const employee =
    record.employee && typeof record.employee === "object"
      ? record.employee
      : record.user && typeof record.user === "object"
        ? record.user
        : {};
  const employeeId =
    record.employee_id ?? record.user_id ?? employee.id ?? "";
  const employeeName =
    record.employee_name ??
    (typeof record.employee === "string" ? record.employee : undefined) ??
    employee.name ??
    employee.full_name ??
    [employee.first_name, employee.last_name].filter(Boolean).join(" ") ??
    "—";
  const managers = Array.isArray(record.managers)
    ? record.managers.map((manager) =>
        typeof manager === "object"
          ? manager.name ?? manager.full_name ?? manager.employee_name ?? "—"
          : String(manager),
      )
    : record.manager_name
      ? [record.manager_name]
      : [];
  const rawStatus = record.status_label ?? record.status_name ?? record.status;
  const status =
    rawStatus === 1 || rawStatus === "1"
      ? "Approved"
      : rawStatus === 2 || rawStatus === "2"
        ? "Rejected"
        : rawStatus === 0 || rawStatus === "0" || !rawStatus
          ? "Pending"
          : rawStatus;
  const category =
    record.leave_category ?? record.category_name ?? record.category ?? "—";
  const leaveType =
    record.leave_type_label ?? record.leave_type_name ??
    record.leave_type ?? record.type ?? "—";
  const statusText = String(status);
  const normalizedStatus = statusText
    ? `${statusText.charAt(0).toUpperCase()}${statusText.slice(1).toLowerCase()}`
    : "Pending";
  const doubleDeduction =
    record.double_deduction === true || record.double_deduction === 1 ||
    record.double_deduction === "1"
      ? "Yes"
      : "No";

  return {
    id: record.id,
    employeeId: String(employeeId),
    employee: textValue(employeeName),
    category: textValue(category),
    leaveType: textValue(leaveType),
    managers,
    appliedOn: dateOnly(record.created_at ?? record.applied_on ?? record.appliedAt),
    fromDate: dateOnly(record.from_date ?? record.fromDate),
    toDate: dateOnly(record.to_date ?? record.toDate),
    reason: textValue(record.reason, ""),
    accruedLeave:
      record.accrued_leave ?? record.accruedLeave ??
      record.number_of_days ?? record.days ?? "—",
    status: normalizedStatus,
    doubleDeduction,
    comments: record.comments ?? record.internal_comments ?? "",
    raw: record,
  };
};

const recordsFromPayload = (payload) => {
  const candidates = [
    payload?.data?.data,
    payload?.data?.leaves,
    payload?.data?.records,
    payload?.data,
    payload?.leaves,
    payload?.records,
  ];
  return candidates.find(Array.isArray) ?? [];
};

const paginationFromPayload = (payload, fallbackPerPage) => {
  const metadata =
    payload?.meta ??
    payload?.pagination ??
    payload?.data?.meta ??
    payload?.data?.pagination ??
    payload?.data ??
    {};
  return {
    page: Number(metadata.current_page ?? metadata.page ?? 1),
    perPage: Number(metadata.per_page ?? metadata.perPage ?? fallbackPerPage),
    total: Number(metadata.total ?? metadata.total_count ?? 0),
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

export default function LeaveListing() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    perPage: 10,
    total: 0,
  });
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [leaveType, setLeaveType] = useState("");
  const [employee, setEmployee] = useState("");
  const [dateRange, setDateRange] = useState("this_month");
  const [commentsTarget, setCommentsTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionRefresh, setActionRefresh] = useState(0);
  const [editForm, setEditForm] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [commentsValue, setCommentsValue] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const loadLeaves = async () => {
      setLoading(true);
      setLoadError("");

      const today = new Date();
      let from;
      let to;
      if (dateRange === "this_month") {
        from = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-01`;
        const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
        to = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
      } else if (dateRange === "last_month") {
        const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const lastDay = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
        from = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, "0")}-01`;
        to = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
      } else if (dateRange === "this_year") {
        from = `${today.getFullYear()}-01-01`;
        to = `${today.getFullYear()}-12-31`;
      }

      try {
        const response = await axiosInstance.get("/leaves", {
          params: {
            page,
            per_page: 10,
            ...(employee ? { employee_id: Number(employee) || employee } : {}),
            ...(category ? { category } : {}),
            ...(status ? { status: status.toLowerCase() } : {}),
            ...(leaveType ? { type: leaveType.toLower() } : {}),
            ...(from ? { from } : {}),
            ...(to ? { to } : {}),
            ...(keyword ? { keyword } : {}),
            sort: "created_at",
            direction: "desc",
          },
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (response.data?.success === false) {
          throw new Error(response.data.message || "Unable to load leave requests.");
        }
        const rows = recordsFromPayload(response.data).map(normalizeLeave);
        setRecords(rows);
        setPagination(paginationFromPayload(response.data, 10));
      } catch (error) {
        if (controller.signal.aborted) return;
        const message =
          error.response?.data?.message ||
          error.response?.data?.errors &&
            Object.values(error.response.data.errors).flat().filter(Boolean).join(" ") ||
          error.message ||
          "Unable to load leave requests.";
        setRecords([]);
        setPagination({ page: 1, perPage: 10, total: 0 });
        setLoadError(message);
        showToast({
          type: "error",
          title: "Unable to load leaves",
          message,
        });
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadLeaves();
    return () => controller.abort();
  }, [actionRefresh, category, dateRange, employee, keyword, leaveType, page, showToast, status]);

  const categories = useMemo(
    () => [...new Set(records.map((record) => record.category))],
    [records],
  );
  const employees = useMemo(
    () =>
      records
        .filter((record) => record.employeeId)
        .filter(
          (record, index, all) =>
            all.findIndex((item) => item.employeeId === record.employeeId) === index,
        )
        .map((record) => ({ id: record.employeeId, name: record.employee })),
    [records],
  );
  const filteredRecords = useMemo(
    () => records,
    [records],
  );

  const runLeaveAction = async (url, method, data, successMessage) => {
    setActionLoading(true);
    setActionError("");
    try {
      const response = await axiosInstance.request({ url, method, data });
      if (response.data?.success === false) {
        throw new Error(response.data.message || "Unable to update leave request.");
      }
      showToast({
        type: "success",
        title: "Leave request updated",
        message: response.data?.message || successMessage,
      });
      setCommentsTarget(null);
      setEditTarget(null);
      setRejectTarget(null);
      setActionRefresh((value) => value + 1);
      return true;
    } catch (error) {
      const message =
        error.response?.data?.message ||
        (error.response?.data?.errors &&
          Object.values(error.response.data.errors).flat().filter(Boolean).join(" ")) ||
        error.message ||
        "Unable to update leave request.";
      setActionError(message);
      showToast({ type: "error", title: "Leave action failed", message });
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  const tableColumns = [
      {
        field: "serialNumber",
        headerName: "Sr.no",
        cellSx: { width: 70, color: "var(--color-neutral-400)" },
        render: (_, __, index) => (page - 1) * pagination.perPage + index + 1,
      },
      { field: "employee", headerName: "Name" },
      { field: "category", headerName: "Category" },
      { field: "leaveType", headerName: "Type" },
      {
        field: "managers",
        headerName: "Managers",
        cellSx: { whiteSpace: "nowrap" },
        render: (value) => value.join(", "),
      },
      {
        field: "appliedOn",
        headerName: "Applied On",
        cellSx: { whiteSpace: "nowrap" },
        render: (value) => formatDate(value),
      },
      {
        field: "fromDate",
        headerName: "From Date",
        cellSx: { whiteSpace: "nowrap" },
        render: (value) => formatDate(value),
      },
      {
        field: "toDate",
        headerName: "To Date",
        cellSx: { whiteSpace: "nowrap" },
        render: (value) => formatDate(value),
      },
      {
        field: "reason",
        headerName: "Reason",
        cellSx: { maxWidth: 220 },
        render: (value) => (
          <span className="block max-w-56 truncate" title={value}>
            {value}
          </span>
        ),
      },
      { field: "accruedLeave", headerName: "Accrued Leave" },
      {
        field: "status",
        headerName: "Status",
        render: (value) => (
          <span
            className={`font-medium ${
              value === "Approved"
                ? "text-success"
                : value === "Rejected"
                  ? "text-danger"
                  : "text-warning-dark"
            }`}
          >
            {value}
          </span>
        ),
      },
      { field: "doubleDeduction", headerName: "Double Deduction" },
      {
        field: "actions",
        headerName: "Action",
        align: "center",
        render: (_, record) => {
          const isPending = record.status.toLowerCase() === "pending";
          return (
            <div className="flex min-w-32 flex-wrap items-center justify-center gap-1.5">
              {isPending ? (
                <>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      setEditTarget(record);
                      setEditForm({
                        leaveType: String(record.leaveType).toLowerCase(),
                        category: record.category,
                        fromDate: record.fromDate,
                        toDate: record.toDate,
                        reason: record.reason,
                        updateRemarks: "",
                      });
                      setActionError("");
                    }}
                    aria-label={`Edit leave for ${record.employee}`}
                    title="Edit leave"
                    className="text-info hover:bg-info-soft"
                  >
                    <Pencil size={17} />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() =>
                      runLeaveAction(
                        `/leaves/${record.id}/approve`,
                        "post",
                        undefined,
                        "Leave approved.",
                      )
                    }
                    disabled={actionLoading}
                    aria-label={`Approve leave for ${record.employee}`}
                    title="Approve leave"
                    className="text-success hover:bg-success-soft"
                  >
                    <CheckCircle size={18} />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      setRejectTarget(record);
                      setRejectReason("");
                      setActionError("");
                    }}
                    aria-label={`Reject leave for ${record.employee}`}
                    title="Reject leave"
                    className="text-warning-dark hover:bg-warning-soft"
                  >
                    <Ban size={17} />
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    setCommentsTarget(record);
                    setCommentsValue(record.comments || "");
                    setActionError("");
                  }}
                  aria-label={`View comments for ${record.employee}`}
                  title="View comments"
                  className="text-info hover:bg-info-soft"
                >
                  <MessageCircle size={16} fill="currentColor" />
                </Button>
              )}
            </div>
          );
        },
      },
    ];

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
        <span>Trigvent</span>
        <span className="text-neutral-300">/</span>
        <span>Leave Management</span>
        <span className="text-neutral-300">/</span>
        <span className="text-brand-teal">Leaves Listing</span>
      </div>

      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
              <CalendarCheck size={23} />
            </span>
            Leave Listing
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            View and manage employee leave applications.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/leaves/add")}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-teal-dark"
        >
          <Plus size={18} />
          Add Leave
        </button>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        <div className="grid grid-cols-1 gap-3 border-b border-border-light p-4 sm:grid-cols-2 lg:grid-cols-[1.1fr_1.1fr_1.1fr_1fr_2.2fr] lg:items-center lg:gap-5 lg:px-5">
          <FilterSelect
            value={category}
            onChange={(value) => {
              setPage(1);
              setCategory(value);
            }}
            label="Filter by leave category"
          >
            <option value="">All Category</option>
            {categories.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect
            value={status}
            onChange={(value) => {
              setPage(1);
              setStatus(value);
            }}
            label="Filter by leave status"
          >
            <option value="">All Status</option>
            {["Approved", "Pending", "Rejected"].map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect
            value={leaveType}
            onChange={(value) => {
              setPage(1);
              setLeaveType(value);
            }}
            label="Filter by leave type"
          >
            <option value="">All Type</option>
            {[...new Set(records.map((record) => record.leaveType))].map(
              (option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ),
            )}
          </FilterSelect>

          <FilterSelect
            value={employee}
            onChange={(value) => {
              setPage(1);
              setEmployee(value);
            }}
            label="Filter by employee"
          >
            <option value="">All Employees</option>
            {employees.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect
            value={dateRange}
            onChange={(value) => {
              setPage(1);
              setDateRange(value);
            }}
            label="Filter by date range"
          >
            <option value="this_month">This Month</option>
            <option value="last_month">Last Month</option>
            <option value="this_year">This Year</option>
            <option value="all">All Time</option>
          </FilterSelect>
        </div>

        <div className="p-4 sm:p-6">
          <DataTable
            columns={tableColumns}
            rows={filteredRecords}
            rowKey="id"
            rowsPerPage={10}
            minWidth={1450}
            search
            searchPlaceholder="Search leave requests..."
            loading={loading}
            onSearch={(value) => {
              setPage(1);
              setKeyword(value);
            }}
            pagination={{
              page: pagination.page,
              perPage: pagination.perPage,
              total: pagination.total,
              onPageChange: setPage,
            }}
          />
          {loadError && (
            <p className="mt-3 rounded-lg border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
              {loadError}
            </p>
          )}
        </div>
      </section>

      {editTarget && editForm && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-dark/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-leave-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !actionLoading) {
              setEditTarget(null);
            }
          }}
        >
          <form
            className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"
            onSubmit={(event) => {
              event.preventDefault();
              runLeaveAction(`/leaves/${editTarget.id}`, "put", {
                update_remarks: editForm.updateRemarks.trim(),
                leave_type: editForm.leaveType,
                from_date: editForm.fromDate,
                to_date: editForm.toDate,
                reason: editForm.reason.trim(),
                leave_category: editForm.category.trim(),
                comments: editTarget.comments || "",
              }, "Leave details updated.");
            }}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="edit-leave-title" className="text-lg font-semibold text-brand-navy">
                  Edit leave request
                </h2>
                <p className="mt-1 text-sm text-neutral-500">{editTarget.employee}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                disabled={actionLoading}
                aria-label="Close edit leave"
                className="rounded-lg p-2 text-neutral-400 hover:bg-surface-subtle hover:text-brand-navy"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-text-secondary">
                Leave type
                <select
                  required
                  value={editForm.leaveType}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, leaveType: event.target.value }))
                  }
                  className={`${inputClass} mt-1`}
                >
                  {["full", "half", "short"].map((type) => (
                    <option key={type} value={type}>{type[0].toUpperCase() + type.slice(1)}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-text-secondary">
                Leave category
                <input
                  required
                  value={editForm.category === "—" ? "" : editForm.category}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, category: event.target.value }))
                  }
                  className={`${inputClass} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-text-secondary">
                From date
                <input
                  type="date"
                  required
                  value={editForm.fromDate}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, fromDate: event.target.value }))
                  }
                  className={`${inputClass} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-text-secondary">
                To date
                <input
                  type="date"
                  required
                  min={editForm.fromDate}
                  value={editForm.toDate}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, toDate: event.target.value }))
                  }
                  className={`${inputClass} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-text-secondary sm:col-span-2">
                Reason
                <textarea
                  required
                  maxLength={255}
                  value={editForm.reason}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, reason: event.target.value }))
                  }
                  className={`${inputClass} mt-1 h-20 py-2`}
                />
              </label>
              <label className="text-sm font-medium text-text-secondary sm:col-span-2">
                Update remarks (required)
                <textarea
                  required
                  maxLength={500}
                  value={editForm.updateRemarks}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, updateRemarks: event.target.value }))
                  }
                  className={`${inputClass} mt-1 h-20 py-2`}
                />
              </label>
            </div>
            {actionError && <p className="mt-3 text-sm text-danger" role="alert">{actionError}</p>}
            <div className="mt-5 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setEditTarget(null)} disabled={actionLoading}>
                Cancel
              </Button>
              <Button type="submit" disabled={actionLoading || !editForm.updateRemarks.trim()}>
                {actionLoading ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {rejectTarget && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-dark/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-leave-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !actionLoading) {
              setRejectTarget(null);
            }
          }}
        >
          <form
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onSubmit={(event) => {
              event.preventDefault();
              runLeaveAction(
                `/leaves/${rejectTarget.id}/reject`,
                "post",
                { reason: rejectReason.trim() },
                "Leave rejected.",
              );
            }}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 id="reject-leave-title" className="text-lg font-semibold text-brand-navy">
                  Reject leave request
                </h2>
                <p className="mt-1 text-sm text-neutral-500">{rejectTarget.employee}</p>
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                disabled={actionLoading}
                aria-label="Close reject dialog"
                className="rounded-lg p-2 text-neutral-400 hover:bg-surface-subtle"
              >
                <X size={18} />
              </button>
            </div>
            <label className="block text-sm font-medium text-text-secondary">
              Rejection reason
              <textarea
                required
                maxLength={500}
                value={rejectReason}
                onChange={(event) => setRejectReason(event.target.value)}
                className={`${inputClass} mt-1 h-24 py-2`}
              />
            </label>
            {actionError && <p className="mt-3 text-sm text-danger" role="alert">{actionError}</p>}
            <div className="mt-5 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setRejectTarget(null)} disabled={actionLoading}>
                Cancel
              </Button>
              <Button variant="destructive" type="submit" disabled={actionLoading || !rejectReason.trim()}>
                {actionLoading ? "Rejecting..." : "Reject leave"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {commentsTarget && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-dark/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-comments-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCommentsTarget(null);
          }}
        >
          <form
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onSubmit={(event) => {
              event.preventDefault();
              runLeaveAction(
                `/leaves/${commentsTarget.id}/comments`,
                "patch",
                { comments: commentsValue.trim() },
                "Comments saved.",
              );
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="leave-comments-title"
                  className="text-lg font-semibold text-brand-navy"
                >
                  Leave comments
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  {commentsTarget.employee}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCommentsTarget(null)}
                disabled={actionLoading}
                aria-label="Close comments"
                className="rounded-lg p-2 text-neutral-400 transition hover:bg-surface-subtle hover:text-brand-navy"
              >
                <X size={18} />
              </button>
            </div>
            <label className="mt-5 block text-sm font-medium text-text-secondary">
              Internal comments
              <textarea
                maxLength={500}
                value={commentsValue}
                onChange={(event) => setCommentsValue(event.target.value)}
                className={`${inputClass} mt-1 h-28 py-2`}
              />
            </label>
            {actionError && <p className="mt-3 text-sm text-danger" role="alert">{actionError}</p>}
            <div className="mt-5 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setCommentsTarget(null)} disabled={actionLoading}>
                Close
              </Button>
              <Button type="submit" disabled={actionLoading}>
                {actionLoading ? "Saving..." : "Save comments"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
