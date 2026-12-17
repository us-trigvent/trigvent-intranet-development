import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  CalendarDays,
  Clock3,
  UserRound,
  UsersRound,
} from "lucide-react";
import Button from "../components/common/Button";
import DataTable from "../components/common/DataTable";
import { fetchAttendanceView } from "../redux/actions/attendanceActions";
import { fetchEmployeeOptions } from "../redux/actions/lookupActions";
import { formatDate } from "../utils/dateUtils";

const getLocalDate = (date = new Date()) => {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
};

const getCurrentMonth = () => getLocalDate().slice(0, 7);

const getName = (value) => {
  if (value && typeof value === "object") {
    return (
      value.name ||
      value.full_name ||
      value.employee_name ||
      value.user_name ||
      value.email ||
      "—"
    );
  }
  return value || "—";
};

const getIntervals = (record) =>
  Array.isArray(record.intervals)
    ? record.intervals
    : Array.isArray(record.punches)
      ? record.punches
      : [];

const getStatus = (record) => {
  const rawStatus =
    record.attendance_status ??
    record.attendance_status_name ??
    record.status_name ??
    record.status;
  const status = getName(rawStatus);
  if (status !== "—" && !/^\d+$/.test(String(status))) return String(status);

  const isAbsent =
    record.is_absent === true ||
    record.is_absent === 1 ||
    ["1", "true"].includes(String(record.is_absent).toLowerCase());
  if (isAbsent) return "Absent";

  return getIntervals(record).length ||
    record.in_time ||
    record.check_in ||
    record.time_in
    ? "Present"
    : "—";
};

const getTimes = (record) => {
  const intervals = getIntervals(record);
  const firstIn =
    record.first_in ??
    record.check_in ??
    record.in_time ??
    record.time_in ??
    intervals[0]?.in ??
    intervals[0]?.in_time;
  const lastInterval = intervals[intervals.length - 1];
  const lastOut =
    record.last_out ??
    record.check_out ??
    record.out_time ??
    record.time_out ??
    lastInterval?.out ??
    lastInterval?.out_time;
  const allIntervals = intervals
    .map((interval) => {
      const start = interval.in ?? interval.in_time;
      const end = interval.out ?? interval.out_time;
      return start && end ? `${start} - ${end}` : "";
    })
    .filter(Boolean)
    .join(", ");

  return {
    firstIn: firstIn || "—",
    lastOut: lastOut || "—",
    intervals: allIntervals || "—",
  };
};

const formatHours = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "number") return `${value.toFixed(2)} h`;
  return String(value);
};

function SummaryCard({ label, value, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-neutral-500">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-brand-navy">
            {value}
          </p>
        </div>
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
          <Icon size={21} />
        </span>
      </div>
    </div>
  );
}

export default function AttendanceView() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const {
    records: employeeOptions,
    loading: employeesLoading,
    error: employeesError,
  } = useSelector((state) => state.lookups.employeeOptions);
  const [range, setRange] = useState(() => {
    const today = getLocalDate();
    return { from: `${today.slice(0, 7)}-01`, to: today, employeeId: "" };
  });
  const [appliedRange, setAppliedRange] = useState(range);
  const [month, setMonth] = useState(getCurrentMonth);
  const [appliedMonth, setAppliedMonth] = useState(getCurrentMonth);
  const [filterError, setFilterError] = useState("");
  const [records, setRecords] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const role = String(user?.role_label ?? user?.role ?? "").toLowerCase();
  const canViewRoster =
    ["0", "1", "admin", "hr"].includes(role);

  useEffect(() => {
    if (canViewRoster) dispatch(fetchEmployeeOptions());
  }, [canViewRoster, dispatch]);

  const request = useMemo(
    () =>
      canViewRoster
        ? {
            scope: "management",
            params: {
              from: appliedRange.from,
              to: appliedRange.to,
              ...(appliedRange.employeeId
                ? { employee_id: appliedRange.employeeId }
                : {}),
              per_page: 100,
            },
          }
        : {
            scope: "own",
            params: { month: appliedMonth, per_page: 100 },
          },
    [appliedMonth, appliedRange, canViewRoster]
  );

  useEffect(() => {
    let active = true;
    const fetchRequest = dispatch(fetchAttendanceView(request));

    queueMicrotask(() => {
      if (active) {
        setLoading(true);
        setError("");
      }
    });
    fetchRequest
      .unwrap()
      .then((result) => {
        if (!active) return;
        setRecords(result.records);
        setTotal(result.pagination.total);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            typeof requestError === "string"
              ? requestError
              : "Unable to load attendance records."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      fetchRequest.abort();
    };
  }, [dispatch, refreshKey, request]);

  const rows = useMemo(
    () =>
      records.map((record, index) => {
        const times = getTimes(record);
        const employeeId =
          record.employee_id ??
          record.user_id ??
          record.employee?.id ??
          record.user?.id;
        return {
          id:
            record.id ??
            `${employeeId ?? "attendance"}-${record.date || record.attendance_date || index}`,
          employee:
            getName(record.employee) ||
            getName(record.user) ||
            getName(record.employee_name),
          date: record.date || record.attendance_date || record.created_at,
          status: getStatus(record),
          firstIn: times.firstIn,
          lastOut: times.lastOut,
          intervals: times.intervals,
          hours: formatHours(
            record.total_hours ?? record.hours_worked ?? record.totalHours
          ),
        };
      }),
    [records]
  );

  const presentCount = rows.filter(
    (row) => row.status.toLowerCase() !== "absent" && row.status !== "—"
  ).length;
  const absentCount = rows.filter(
    (row) => row.status.toLowerCase() === "absent"
  ).length;

  const handleApplyFilters = (event) => {
    event.preventDefault();
    if (canViewRoster) {
      if (!range.from || !range.to) {
        setFilterError("Select both a start and end date.");
        return;
      }
      if (range.to < range.from) {
        setFilterError("The end date must be on or after the start date.");
        return;
      }
      setAppliedRange(range);
    } else {
      if (!month) {
        setFilterError("Select a month.");
        return;
      }
      setAppliedMonth(month);
    }
    setFilterError("");
  };

  const columns = [
    {
      field: "serialNumber",
      headerName: "Sr.no",
      render: (_, __, index) => index + 1,
    },
    ...(canViewRoster
      ? [{ field: "employee", headerName: "Employee" }]
      : []),
    {
      field: "date",
      headerName: "Date",
      cellSx: { whiteSpace: "nowrap" },
      render: formatDate,
    },
    {
      field: "status",
      headerName: "Status",
      render: (value) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
            String(value).toLowerCase() === "absent"
              ? "bg-danger-soft text-danger"
              : value === "—"
                ? "bg-slate-100 text-slate-700"
                : "bg-success-soft text-success-dark"
          }`}
        >
          {value}
        </span>
      ),
    },
    { field: "firstIn", headerName: "First In" },
    { field: "lastOut", headerName: "Last Out" },
    { field: "hours", headerName: "Total Hours" },
    {
      field: "intervals",
      headerName: "Punches",
      cellSx: { minWidth: 180, maxWidth: 320, whiteSpace: "normal" },
      render: (value) => (
        <span className="block whitespace-normal break-words">{value}</span>
      ),
    },
  ];

  return (
    <div className="min-h-screen space-y-5 bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <header>
        <p className="mb-2 text-xs font-medium text-neutral-500">
          Trigvent / Attendance / View Attendance
        </p>
        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <CalendarDays size={23} />
          </span>
          View Attendance
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          {canViewRoster
            ? "Review attendance records across the company."
            : "Review your attendance records."}
        </p>
      </header>

      <form
        onSubmit={handleApplyFilters}
        className="grid gap-3 rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
      >
        {canViewRoster ? (
          <>
            <label className="text-sm font-medium text-text-secondary">
              Employee
              <select
                value={range.employeeId}
                onChange={(event) =>
                  setRange((current) => ({
                    ...current,
                    employeeId: event.target.value,
                  }))
                }
                disabled={employeesLoading}
                className="mt-2 h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm text-brand-navy outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10 disabled:cursor-not-allowed disabled:bg-surface-muted"
              >
                <option value="">
                  {employeesLoading ? "Loading employees..." : "All Employees"}
                </option>
                {employeeOptions.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name}
                  </option>
                ))}
              </select>
              {employeesError && (
                <span className="mt-1 block text-xs text-danger" role="alert">
                  {employeesError}
                </span>
              )}
            </label>
            <label className="text-sm font-medium text-text-secondary">
              From date
              <input
                type="date"
                value={range.from}
                onChange={(event) =>
                  setRange((current) => ({
                    ...current,
                    from: event.target.value,
                  }))
                }
                className="mt-2 h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm text-brand-navy outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10"
              />
            </label>
            <label className="text-sm font-medium text-text-secondary">
              To date
              <input
                type="date"
                value={range.to}
                onChange={(event) =>
                  setRange((current) => ({
                    ...current,
                    to: event.target.value,
                  }))
                }
                className="mt-2 h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm text-brand-navy outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10"
              />
            </label>
          </>
        ) : (
          <label className="text-sm font-medium text-text-secondary">
            Month
            <input
              type="month"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              className="mt-2 h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm text-brand-navy outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10"
            />
          </label>
        )}
        <div className="flex items-end">
          <Button type="submit" className="w-full">
            Apply Filters
          </Button>
        </div>
        {filterError && (
          <p className="text-sm text-danger sm:col-span-2 lg:col-span-4" role="alert">
            {filterError}
          </p>
        )}
      </form>

      <section className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Attendance records"
          value={total}
          icon={UsersRound}
        />
        <SummaryCard label="Present" value={presentCount} icon={UserRound} />
        <SummaryCard label="Absent" value={absentCount} icon={Clock3} />
      </section>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5">
        {error && (
          <div
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
            role="alert"
          >
            <span>{error}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRefreshKey((current) => current + 1)}
            >
              Retry
            </Button>
          </div>
        )}
        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          rowsPerPage={25}
          search
          searchPlaceholder="Search attendance..."
          minWidth={canViewRoster ? 1200 : 1050}
          loading={loading}
        />
      </section>
    </div>
  );
}
