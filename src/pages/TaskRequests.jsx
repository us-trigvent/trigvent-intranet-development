import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Inbox } from "lucide-react";
import DataTable from "../components/common/DataTable";
import { useToast } from "../components/ToastProvider";
import { fetchEmployees } from "../redux/actions/employeeActions";
import { fetchTaskRequests } from "../redux/actions/taskActions";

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
  const [range, setRange] = useState("today");
  const [status, setStatus] = useState("0");
  const [employeeId, setEmployeeId] = useState("");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [page, setPage] = useState(1);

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
      ...(employeeId ? { employee_id: employeeId } : {}),
      per_page: 25,
      page,
    }),
    [dateParams, employeeId, page, range, status],
  );

  useEffect(() => {
    dispatch(fetchEmployees({ page: 1, per_page: 100 }));
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchTaskRequests(params));
  }, [dispatch, params]);

  useEffect(() => {
    if (employeesError) {
      showToast({
        type: "error",
        title: "Unable to load employees",
        message: employeesError,
      });
    }
  }, [employeesError, showToast]);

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
    () =>
      taskRequests.map((request, index) => ({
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
        decisionDate:
          request.approved_rejected_on ||
          request.approved_rejected_at ||
          request.approved_at ||
          request.rejected_at ||
          request.approved_on ||
          request.rejected_on,
      })),
    [page, taskRequests],
  );

  const columns = useMemo(
    () => [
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
      { field: "action", headerName: "Action", render: () => "—" },
    ],
    [],
  );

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

      <header className="mb-6">
        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <Inbox size={23} />
          </span>
          Task Requests
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Review task requests submitted by employees.
        </p>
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
          loading={taskRequestsLoading}
          minWidth={1200}
          pagination={{
            page: taskRequestsPagination.page,
            perPage: taskRequestsPagination.perPage,
            total: taskRequestsPagination.total,
            onPageChange: setPage,
          }}
        />
      </section>
    </main>
  );
}
