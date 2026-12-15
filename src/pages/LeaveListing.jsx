import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarCheck, MessageCircle, Plus, Trash2, X } from "lucide-react";

import Button from "../components/common/Button";
import DataTable from "../components/common/DataTable";
import DeleteConfirmationDialog from "../components/common/DeleteConfirmationDialog";
import { useToast } from "../components/ToastProvider";

const initialLeaveRecords = [
  {
    id: 1,
    employee: "Kamakshi Chawla",
    category: "Birthday Leave",
    leaveType: "Full",
    managers: ["Ratnajot Kaur", "Puja Mavi"],
    appliedOn: "2026-12-09",
    fromDate: "2026-12-09",
    toDate: "2026-12-09",
    reason: "Veniam est Nam esse fugiat",
    accruedLeave: 1,
    status: "Approved",
    doubleDeduction: "No",
    comments: "",
  },
];

const inputClass =
  "h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-GB").replaceAll("/", "-");
};

const isInSelectedRange = (value, range) => {
  if (range === "all") return true;

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return false;

  const today = new Date();
  if (range === "this_month") {
    return (
      date.getFullYear() === today.getFullYear() &&
      date.getMonth() === today.getMonth()
    );
  }
  if (range === "last_month") {
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    return (
      date.getFullYear() === lastMonth.getFullYear() &&
      date.getMonth() === lastMonth.getMonth()
    );
  }
  return date.getFullYear() === today.getFullYear();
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
  const [records, setRecords] = useState(initialLeaveRecords);
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [leaveType, setLeaveType] = useState("");
  const [employee, setEmployee] = useState("");
  const [dateRange, setDateRange] = useState("this_month");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [commentsTarget, setCommentsTarget] = useState(null);

  const categories = useMemo(
    () => [...new Set(records.map((record) => record.category))],
    [records],
  );
  const employees = useMemo(
    () => [...new Set(records.map((record) => record.employee))],
    [records],
  );
  const filteredRecords = useMemo(
    () =>
      records.filter(
        (record) =>
          (!category || record.category === category) &&
          (!status || record.status === status) &&
          (!leaveType || record.leaveType === leaveType) &&
          (!employee || record.employee === employee) &&
          isInSelectedRange(record.appliedOn, dateRange),
      ),
    [category, dateRange, employee, leaveType, records, status],
  );
  const tableColumns = useMemo(
    () => [
      {
        field: "serialNumber",
        headerName: "Sr.no",
        cellSx: { width: 70, color: "var(--color-neutral-400)" },
        render: (_, __, index) => index + 1,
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
      { field: "status", headerName: "Status" },
      { field: "doubleDeduction", headerName: "Double Deduction" },
      {
        field: "actions",
        headerName: "Action",
        align: "center",
        render: (_, record) => (
          <div className="flex items-center justify-center gap-1.5">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setDeleteTarget(record)}
              aria-label={`Delete leave for ${record.employee}`}
              title="Delete leave"
              className="text-danger hover:bg-danger-soft"
            >
              <Trash2 size={15} />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCommentsTarget(record)}
              aria-label={`View comments for ${record.employee}`}
              title="View comments"
              className="text-info hover:bg-info-soft"
            >
              <MessageCircle size={15} fill="currentColor" />
            </Button>
          </div>
        ),
      },
    ],
    [],
  );

  const handleDelete = () => {
    if (!deleteTarget) return;

    setRecords((current) =>
      current.filter((record) => record.id !== deleteTarget.id),
    );
    setDeleteTarget(null);
    showToast({
      type: "success",
      title: "Leave request removed",
      message: "The leave request was removed from this list.",
    });
  };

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
            onChange={setCategory}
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
            onChange={setStatus}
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
            onChange={setLeaveType}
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
            onChange={setEmployee}
            label="Filter by employee"
          >
            <option value="">All Employees</option>
            {employees.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect
            value={dateRange}
            onChange={setDateRange}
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
          />
        </div>
      </section>

      <DeleteConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Remove leave request?"
        itemName={deleteTarget?.employee}
        description="This removes the leave request from the current listing."
        confirmLabel="Remove"
      />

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
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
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
                aria-label="Close comments"
                className="rounded-lg p-2 text-neutral-400 transition hover:bg-surface-subtle hover:text-brand-navy"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-5 rounded-xl bg-surface-subtle p-4 text-sm leading-6 text-text-secondary">
              {commentsTarget.comments || "No comments have been added."}
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
