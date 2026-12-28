import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  ArrowLeft,
  ArrowRight,
  Cake,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Clock3,
  Wallet,
} from "lucide-react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import axiosInstance from "../api/axiosInstance";
import { isAdminUser } from "../utils/roleAccess";
import "./MyLeaves.css";

const monthNames = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const valueFrom = (objects, keys) => {
  for (const object of objects) {
    if (!object || typeof object !== "object") continue;
    for (const key of keys) {
      if (object[key] !== undefined && object[key] !== null && object[key] !== "") {
        return object[key];
      }
    }
  }
  return undefined;
};

const recordsFrom = (payload, names) => {
  const candidates = [
    payload?.data?.data,
    ...names.map((name) => payload?.data?.[name]),
    payload?.data,
    ...names.map((name) => payload?.[name]),
  ];
  return candidates.find(Array.isArray);
};

const unwrapResponse = (payload, names, errorMessage) => {
  if (payload?.success === false) {
    throw new Error(payload.message || errorMessage);
  }
  const records = recordsFrom(payload, names);
  if (!records) throw new Error(errorMessage);
  return records;
};

const dateOnly = (value) => {
  if (!value) return "";
  const date = String(value).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "";
};

const leaveStatus = (leave) =>
  String(leave.status_label ?? leave.status_name ?? leave.status ?? "Pending").toLowerCase();

const leaveTypeLabel = (leave) => {
  const value =
    leave.leave_type_label ??
    leave.leave_type_name ??
    leave.leave_type ??
    leave.category ??
    leave.leave_category ??
    "Leave";
  return String(value).trim()
    ? `${String(value).trim().charAt(0).toUpperCase()}${String(value).trim().slice(1)}`
    : "Leave";
};

const leaveDates = (leave) => ({
  from: dateOnly(leave.from_date ?? leave.fromDate ?? leave.start_date ?? leave.date),
  to: dateOnly(leave.to_date ?? leave.toDate ?? leave.end_date ?? leave.date),
});

const dayCount = (record) => {
  const value = valueFrom([record], [
    "days", "leave_days", "number_of_days", "total_days", "duration", "accrued_days",
  ]);
  const number = Number(value);
  if (Number.isFinite(number)) return number;
  const { from, to } = leaveDates(record);
  if (!from || !to) return 1;
  return Math.max(
    1,
    Math.round((new Date(`${to}T00:00:00`) - new Date(`${from}T00:00:00`)) / 86400000) + 1,
  );
};

const formatDays = (value) =>
  value === undefined || value === null || !Number.isFinite(Number(value))
    ? "—"
    : Number(value).toFixed(2);

const formatDate = (value) => {
  const date = dateOnly(value);
  if (!date) return "—";
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-GB");
};

const statusClass = (status) => {
  if (status.includes("approv")) return "bg-success-soft text-success-dark";
  if (status.includes("reject") || status.includes("cancel")) {
    return "bg-danger-soft text-danger";
  }
  return "bg-warning-soft text-warning-dark";
};

function BalanceCard({ label, value, detail, icon: Icon, tone }) {
  return (
    <article className="rounded-2xl border border-border-light bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-neutral-500">{label}</p>
          <p className="mt-1 text-xl font-semibold text-brand-navy">{value}</p>
          <p className="mt-1 text-xs text-neutral-500">{detail}</p>
        </div>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tone}`}>
          <Icon size={20} />
        </span>
      </div>
    </article>
  );
}

function getCategoryBalance(balances, name) {
  const balance = balances.find((item) =>
    String(item.name ?? item.category ?? item.leave_category ?? item.leave_type ?? "")
      .toLowerCase()
      .includes(name.toLowerCase()),
  );
  if (!balance) return { value: "—", taken: undefined };
  const entitled = valueFrom([balance], ["entitlement", "entitled_days", "total_days", "allocated_days"]);
  const taken = valueFrom([balance], ["taken", "used_days", "days_taken"]);
  return {
    value: entitled === undefined
      ? formatDays(taken)
      : `${formatDays(taken ?? 0)}/${formatDays(entitled)}`,
    taken: taken === undefined ? undefined : Number(taken),
  };
}

export default function MyLeaves() {
  const user = useSelector((state) => state.auth.user);
  const isAdmin = isAdminUser(user);
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [viewMonth, setViewMonth] = useState(
    () => new Date(currentYear, new Date().getMonth(), 1),
  );
  const [selectedDate, setSelectedDate] = useState(null);
  const [leaveRecords, setLeaveRecords] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (isAdmin) return;
    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setErrors([]);
      const leaveRequest = axiosInstance.get("/my-leaves", {
        params: {
          from: `${year}-01-01`,
          to: `${year}-12-31`,
          per_page: 100,
        },
        signal: controller.signal,
      });
      const balanceRequest = axiosInstance.get("/my-leaves/balance", {
        signal: controller.signal,
      });

      const [leaveResult, balanceResult] = await Promise.allSettled([
        leaveRequest,
        balanceRequest,
      ]);
      if (controller.signal.aborted) return;

      const nextErrors = [];
      if (leaveResult.status === "fulfilled") {
        try {
          const payload = leaveResult.value.data;
          const rows = unwrapResponse(
            payload,
            ["leaves", "applications", "records"],
            "The my-leaves API returned an invalid response.",
          );
          setLeaveRecords(rows);
        } catch (error) {
          setLeaveRecords([]);
          nextErrors.push(error.message);
        }
      } else {
        setLeaveRecords([]);
        nextErrors.push(
          leaveResult.reason?.response?.data?.message ||
            leaveResult.reason?.message ||
            "Unable to load your leave requests.",
        );
      }

      if (balanceResult.status === "fulfilled") {
        const payload = balanceResult.value.data;
        if (payload?.success === false) {
          setSummary({});
          nextErrors.push(payload.message || "Unable to load your leave balance.");
        } else if (payload?.data && typeof payload.data === "object") {
          setSummary(
            payload.data.balance ??
              payload.data.summary ??
              payload.data,
          );
        } else {
          setSummary({});
          nextErrors.push("The my-leaves balance API returned an invalid response.");
        }
      } else {
        setSummary({});
        nextErrors.push(
          balanceResult.reason?.response?.data?.message ||
            balanceResult.reason?.message ||
            "Unable to load your leave balance.",
        );
      }

      setErrors(nextErrors);
      setLoading(false);
    };

    load();
    return () => controller.abort();
  }, [isAdmin, refreshKey, year]);

  const yearRecords = useMemo(
    () =>
      leaveRecords.filter((record) => {
        const { from } = leaveDates(record);
        return !from || Number(from.slice(0, 4)) === year;
      }),
    [leaveRecords, year],
  );
  const approvedRecords = yearRecords.filter((record) =>
    leaveStatus(record).includes("approv"),
  );
  const totalTaken = approvedRecords.reduce(
    (total, record) => total + (dayCount(record) ?? 0),
    0,
  );
  const rawBalances = summary.leave_balances ??
    summary.balances ??
    summary.categories ??
    [];
  const balances = Array.isArray(rawBalances)
    ? rawBalances
    : rawBalances && typeof rawBalances === "object"
      ? Object.entries(rawBalances).map(([name, balance]) => ({
          name,
          ...(balance && typeof balance === "object"
            ? balance
            : { entitlement: balance }),
        }))
      : [];
  const summaryObjects = [summary, user];
  const entitlementValue = valueFrom(summaryObjects, [
    "annual_entitlement", "total_entitlement", "entitled_days", "total_leaves",
    "annual_leave_entitlement", "entitlement",
  ]);
  const remainingValue = valueFrom(summaryObjects, [
    "remaining_balance", "remaining_days", "leave_balance", "current_balance",
    "balance", "available",
  ]);
  const remaining =
    remainingValue !== undefined
      ? Number(remainingValue)
      : entitlementValue !== undefined
        ? Number(entitlementValue) - totalTaken
        : undefined;
  const compOffValue = valueFrom(summaryObjects, [
    "comp_off_balance", "comp_off_days", "comp_off",
  ]);
  const birthday = getCategoryBalance(balances, "birthday");
  const wedding = getCategoryBalance(balances, "wedding");
  const monthEntries =
    summary.monthly_breakdown ?? summary.monthlyBreakdown ?? summary.monthly ?? [];
  const monthEntryList = Array.isArray(monthEntries)
    ? monthEntries
    : monthEntries && typeof monthEntries === "object"
      ? Object.entries(monthEntries).map(([month, value]) => ({ month, value }))
      : [];
  const monthlyBreakdown = monthNames.map((name, index) => {
      const entry = monthEntryList.find((item) => {
        const label = String(item.month_name ?? item.month ?? item.name ?? "").toLowerCase();
        return label === name.toLowerCase() ||
          label === new Date(year, index, 1)
            .toLocaleString("en-US", { month: "long" })
            .toLowerCase() ||
          Number(item.month_number ?? item.month_index) === index + 1;
      });
      const value = entry
        ? typeof entry === "number"
          ? entry
          : valueFrom([entry], [
              "value", "accrued", "accrued_days", "balance", "days", "total",
            ])
        : undefined;
      return { name, value: formatDays(value) };
    });

  const changeCalendarMonth = (offset) => {
    setViewMonth((current) => {
      const next = new Date(current.getFullYear(), current.getMonth() + offset, 1);
      setYear(next.getFullYear());
      setSelectedDate(null);
      return next;
    });
  };

  if (isAdmin) return <Navigate to="/leaves" replace />;

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-border-default pb-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
            Leave Management
          </p>
          <h1 className="mt-1 text-xl font-bold tracking-wide text-info">
            MY LEAVES - {year}
          </h1>
        </div>
        <label className="flex items-center gap-2 text-sm text-text-secondary">
          Year
          <select
            value={year}
            onChange={(event) => {
              const nextYear = Number(event.target.value);
              setYear(nextYear);
              setViewMonth((current) =>
                new Date(nextYear, current.getMonth(), 1),
              );
              setSelectedDate(null);
            }}
            className="h-10 rounded-lg border border-border-default bg-white px-3 text-sm text-brand-navy"
          >
            {Array.from({ length: 7 }, (_, index) => currentYear - 3 + index).map(
              (option) => (
                <option key={option} value={option}>{option}</option>
              ),
            )}
          </select>
        </label>
      </header>

      {errors.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
          <span>{errors.join(" ")}</span>
          <button
            type="button"
            onClick={() => setRefreshKey((key) => key + 1)}
            className="rounded-lg border border-danger/30 px-3 py-1.5 font-medium"
          >
            Retry
          </button>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <BalanceCard
          label="Total Leaves"
          value={loading ? "…" : formatDays(entitlementValue)}
          detail={`Annual entitlement · ${formatDays(totalTaken)} days taken`}
          icon={CalendarDays}
          tone="bg-info-soft text-info"
        />
        <BalanceCard
          label="Birthday Leave"
          value={loading ? "…" : birthday.value}
          detail={birthday.taken === undefined ? "Annual entitlement" : `${formatDays(birthday.taken)} days taken`}
          icon={Cake}
          tone="bg-warning-soft text-warning-dark"
        />
        <BalanceCard
          label="Wedding Leave"
          value={loading ? "…" : wedding.value}
          detail={wedding.taken === undefined ? "One-time entitlement" : `${formatDays(wedding.taken)} days taken`}
          icon={CalendarDays}
          tone="bg-danger-soft text-danger"
        />
        <BalanceCard
          label="Comp Off Balance"
          value={loading ? "…" : formatDays(compOffValue)}
          detail="Available days"
          icon={Clock3}
          tone="bg-surface-muted text-brand-navy"
        />
      </section>

      <section className="mt-6 grid gap-5 xl:grid-cols-2">
        <article className="rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5">
          <div className="my-leaves-calendar__toolbar">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => changeCalendarMonth(-1)}
                className="my-leaves-calendar__nav-button"
                aria-label="Previous month"
              >
                <ArrowLeft size={17} />
              </button>
              <h2 className="min-w-36 text-base font-semibold text-brand-navy">
                {viewMonth.toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })}
              </h2>
              <button
                type="button"
                onClick={() => changeCalendarMonth(1)}
                className="my-leaves-calendar__nav-button"
                aria-label="Next month"
              >
                <ArrowRight size={17} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => navigate("/leaves/add")}
              className="rounded-lg bg-info px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Apply
            </button>
          </div>
          <div className="my-leaves-calendar">
            <Calendar
              value={selectedDate}
              onChange={setSelectedDate}
              activeStartDate={viewMonth}
              onActiveStartDateChange={({ activeStartDate }) => {
                if (activeStartDate) {
                  setViewMonth(activeStartDate);
                  setYear(activeStartDate.getFullYear());
                }
              }}
              calendarType="gregory"
              minDetail="month"
              maxDetail="month"
              showFixedNumberOfWeeks
              showNeighboringMonth
              prevLabel={null}
              nextLabel={null}
              prev2Label={null}
              next2Label={null}
              navigationLabel={() => ""}
              formatShortWeekday={(locale, date) =>
                date.toLocaleDateString(locale, { weekday: "short" })
              }
              tileContent={({ date, view }) => {
                if (view !== "month") return null;
                const iso = [
                  date.getFullYear(),
                  String(date.getMonth() + 1).padStart(2, "0"),
                  String(date.getDate()).padStart(2, "0"),
                ].join("-");
                const records = yearRecords
                  .filter((record) => {
                    const { from, to } = leaveDates(record);
                    return from && to && iso >= from && iso <= to;
                  });
                if (records.length === 0) return null;
                return (
                  <div className="my-leaves-calendar__leaves">
                    {records.slice(0, 3).map((record, index) => {
                      const status = leaveStatus(record);
                      const statusType =
                        status.includes("approv")
                          ? "is-approved"
                          : status.includes("reject") || status.includes("cancel")
                            ? "is-rejected"
                            : "is-pending";
                      return (
                        <span
                          key={record.id ?? `${leaveTypeLabel(record)}-${index}`}
                          className={`my-leaves-calendar__leave ${statusType}`}
                          title={`${leaveTypeLabel(record)} - ${status}`}
                        >
                          {leaveTypeLabel(record)}
                        </span>
                      );
                    })}
                  </div>
                );
              }}
            />
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-border-light pt-4 text-xs text-text-secondary">
            {[
              ["bg-success", "Approved"],
              ["bg-warning", "Pending"],
              ["bg-danger", "Rejected"],
            ].map(([color, label]) => (
              <span key={label} className="inline-flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
                {label}
              </span>
            ))}
          </div>
        </article>

        <article className="rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-medium text-text-secondary">Current Leave Balance</h2>
              <p className="mt-1 text-2xl font-semibold text-brand-navy">
                {loading ? "…" : formatDays(remaining)}
              </p>
              <p className="text-xs text-neutral-500">Accrued till {year}</p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-violet-soft text-violet">
              <ChartNoAxesColumnIncreasing size={21} />
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border-light bg-surface-subtle p-3 text-center">
              <p className="font-semibold text-brand-navy">{formatDays(totalTaken)}</p>
              <p className="mt-1 text-xs text-neutral-500">Total Taken</p>
            </div>
            <div className="rounded-lg border border-border-light bg-surface-subtle p-3 text-center">
              <p className="font-semibold text-brand-navy">{formatDays(remaining)}</p>
              <p className="mt-1 text-xs text-neutral-500">Remaining This Year</p>
            </div>
          </div>
          <div className="mt-3 rounded-lg border border-border-light bg-surface-subtle p-3">
            <h3 className="mb-3 text-center text-sm font-medium text-brand-navy">
              Monthly Breakdown (Jan-Dec)
            </h3>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {monthlyBreakdown.map(({ name, value }) => (
                <div key={name} className="rounded-lg border border-border-default bg-white px-2 py-2 text-center">
                  <p className="text-xs text-text-secondary">{name}</p>
                  <p className="mt-1 text-xs font-medium text-brand-navy">{value}</p>
                </div>
              ))}
            </div>
            {monthEntryList.length === 0 && !loading && (
              <p className="mt-2 text-center text-xs text-neutral-400">
                No monthly breakdown is available.
              </p>
            )}
          </div>
        </article>
      </section>

      <section className="mt-6 overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-light px-5 py-4">
          <div className="flex items-center gap-2">
            <Wallet size={19} className="text-info" />
            <h2 className="font-semibold text-brand-navy">Leave Summary</h2>
          </div>
          <span className="text-sm text-neutral-500">{year}</span>
        </div>
        {loading ? (
          <p className="px-5 py-12 text-center text-sm text-neutral-500">Loading your leave summary…</p>
        ) : yearRecords.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-neutral-500">
              <Wallet size={22} />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-text-secondary">No Records Found!</h3>
            <p className="mt-1 text-sm text-neutral-500">You haven’t applied for any leaves yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-surface-subtle text-xs uppercase text-text-secondary">
                <tr>
                  {["Category", "From", "To", "Days", "Status"].map((heading) => (
                    <th key={heading} className="px-5 py-3 font-medium">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {yearRecords.map((record, index) => {
                  const { from, to } = leaveDates(record);
                  const status = leaveStatus(record);
                  return (
                    <tr key={record.id ?? `${from}-${index}`} className="border-t border-border-light">
                      <td className="px-5 py-3 text-brand-navy">
                        {record.leave_category ?? record.category ?? record.leave_type ?? "Leave"}
                      </td>
                      <td className="px-5 py-3 text-text-secondary">{formatDate(from)}</td>
                      <td className="px-5 py-3 text-text-secondary">{formatDate(to)}</td>
                      <td className="px-5 py-3 text-text-secondary">{formatDays(dayCount(record))}</td>
                      <td className="px-5 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusClass(status)}`}>
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
