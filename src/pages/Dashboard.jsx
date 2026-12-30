import { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import axiosInstance from "../api/axiosInstance";
import DashboardCard from "../components/DashboardCard";
import SummaryCard from "../components/SummaryCard";
import Avatar from "../components/common/Avatar";
import { isEmployeeUser, isHrUser } from "../utils/roleAccess";
import {
  BriefcaseBusiness,
  Cake,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock3,
  Gift,
  Loader2,
  Palmtree,
  PartyPopper,
  Sparkles,
  TrendingUp,
  UsersRound,
} from "lucide-react";

const holidayThemes = [
  "from-orange-dark via-orange-dark to-warning",
  "from-cyan-dark via-brand-teal-dark to-warning",
  "from-violet-dark via-violet to-rose",
];

const counterIcons = {
  active_employees: UsersRound,
  active_interns: UsersRound,
  active_trainees: UsersRound,
  assigned_trainees: UsersRound,
  active_projects: BriefcaseBusiness,
  assigned_projects: BriefcaseBusiness,
  active_tasks: CalendarCheck,
  assigned_tasks: CalendarCheck,
};

const counterColors = ["teal", "amber", "violet", "rose"];
const employeeHiddenCounters = new Set([
  "assigned_tasks",
  "active_employees",
  "active_interns",
]);

function getRows(payload) {
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
}

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

function parseDate(value) {
  if (!value) return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00`)
    : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value, options = { day: "numeric", month: "short", year: "numeric" }) {
  const date = parseDate(value);
  return date ? date.toLocaleDateString("en-GB", options) : "Date unavailable";
}

function htmlToPlainText(value) {
  if (typeof value !== "string" || !/<\/?[a-z][\s\S]*?>/i.test(value)) {
    return value || "";
  }

  const parsed = new DOMParser().parseFromString(value, "text/html");
  const blockTags = new Set(["address", "article", "div", "li", "p", "section"]);
  const collectText = (node) => {
    if (node.nodeType === 3) return node.nodeValue || "";
    if (node.nodeType !== 1) return "";

    const tag = node.tagName.toLowerCase();
    if (tag === "br") return "\n";

    const content = Array.from(node.childNodes).map(collectText).join("");
    return blockTags.has(tag) ? `\n${content}\n` : content;
  };

  return collectText(parsed.body)
    .replace(/[ \t]*\n[ \t]*/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex min-h-[112px] flex-col items-center justify-center rounded-xl border border-dashed border-border-default bg-surface-subtle/70 px-4 py-5 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-neutral-400 shadow-sm ring-1 ring-border-light">
        <Icon size={19} strokeWidth={1.7} />
      </div>
      <p className="text-sm font-medium text-text-secondary">{title}</p>
      <p className="mt-1 text-xs leading-5 text-neutral-500">{description}</p>
    </div>
  );
}

function LoadState({ error, title }) {
  if (error) {
    return (
      <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger-dark">
        {error}
      </p>
    );
  }

  return (
    <div className="flex min-h-[112px] items-center justify-center gap-2 text-sm text-neutral-500">
      <Loader2 size={17} className="animate-spin text-brand-teal" />
      {title}
    </div>
  );
}

function LeaveList({ leaves }) {
  if (!leaves.length) {
    return (
      <EmptyState
        icon={CircleCheck}
        title="Everyone is available"
        description="There are no employees on leave today."
      />
    );
  }

  return (
    <div className="divide-y divide-slate-100">
      {leaves.map((leave) => {
        const name = leave.employee?.name || leave.name || "Employee";
        const startDate = leave.from_date || leave.start_date;
        const endDate = leave.to_date || leave.end_date || startDate;
        const days = Number(leave.number_of_days);
        const duration = Number.isFinite(days) && days > 0
          ? `${days} ${days === 1 ? "day" : "days"}`
          : leave.leave_type || "Leave";

        return (
          <div
            key={leave.id ?? `${name}-${startDate}`}
            className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-3">
              <Avatar
                src={leave.employee?.avatar_url}
                name={name}
                alt=""
                className="h-11 w-11 rounded-full object-cover text-sm"
              />
              <div>
                <p className="text-sm font-semibold text-text-strong">{name}</p>
                {leave.department && (
                  <p className="mt-1 text-xs text-neutral-500">{leave.department}</p>
                )}
                <p className="mt-1 text-xs text-neutral-500">
                  {formatDate(startDate)}
                  {endDate && endDate !== startDate ? ` – ${formatDate(endDate)}` : ""}
                </p>
              </div>
            </div>
            <span className="flex w-fit items-center gap-2 rounded-lg bg-warning-soft px-3 py-2 text-xs font-medium text-warning-dark">
              <Clock3 size={14} />
              {duration}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function HolidayCalendar({ holidays, loading, error }) {
  const [holidayIndex, setHolidayIndex] = useState(0);
  const activeIndex = holidays.length ? holidayIndex % holidays.length : 0;
  const holiday = holidays[activeIndex];

  const changeHoliday = (direction) => {
    setHolidayIndex((current) => (
      (current + direction + holidays.length) % holidays.length
    ));
  };

  return (
    <DashboardCard
      title="Holiday Calendar"
      subtitle={`Public holidays · ${new Date().getFullYear()}`}
      icon={Palmtree}
      action={
        <span className="rounded-lg border border-border-default bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-neutral-600">
          {new Date().getFullYear()}
        </span>
      }
    >
      {loading || error ? (
        <LoadState error={error} title="Loading holidays..." />
      ) : !holiday ? (
        <EmptyState
          icon={CalendarDays}
          title="No holidays found"
          description="Enabled company holidays will appear here."
        />
      ) : (
        <>
          <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${holidayThemes[activeIndex % holidayThemes.length]} p-6 text-white sm:p-8`}>
            <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full border border-white/15" />
            <div className="absolute -right-2 -top-8 h-32 w-32 rounded-full border border-white/15" />
            <div className="absolute -bottom-20 -left-8 h-44 w-44 rounded-full border border-white/15" />
            <div className="relative flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em]">
                  <Sparkles size={13} />
                  Company Holiday
                </span>
                <h3 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
                  {holiday.title}
                </h3>
                <p className="mt-2 max-w-xs text-sm leading-6 text-white/80">
                  {holiday.description || "A company holiday."}
                </p>
              </div>
              <div className="flex h-[76px] w-[68px] shrink-0 flex-col items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
                <span className="text-[10px] font-semibold tracking-[0.18em]">
                  {formatDate(holiday.date, { month: "short" }).toUpperCase()}
                </span>
                <span className="text-3xl font-bold">
                  {parseDate(holiday.date)?.getDate() ?? "—"}
                </span>
              </div>
            </div>
            <div className="relative mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/20 pt-4">
              <div className="flex items-center gap-2 text-sm text-white/90">
                <CalendarDays size={16} />
                {holiday.day || formatDate(holiday.date, { weekday: "long" })},{" "}
                {formatDate(holiday.date)}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => changeHoliday(-1)}
                  aria-label="Previous holiday"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/30 bg-white/10 transition hover:bg-white/20"
                >
                  <ChevronLeft size={19} />
                </button>
                <button
                  type="button"
                  onClick={() => changeHoliday(1)}
                  aria-label="Next holiday"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/30 bg-white/10 transition hover:bg-white/20"
                >
                  <ChevronRight size={19} />
                </button>
              </div>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <div className="flex gap-1.5">
              {holidays.map((item, index) => (
                <button
                  key={item.id ?? `${item.title}-${item.date}`}
                  type="button"
                  onClick={() => setHolidayIndex(index)}
                  aria-label={`Show ${item.title}`}
                  className={`h-1.5 rounded-full transition-all ${
                    index === activeIndex
                      ? "w-7 bg-brand-teal"
                      : "w-1.5 bg-neutral-200 hover:bg-neutral-400"
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-neutral-400">
              {activeIndex + 1} of {holidays.length} holidays
            </p>
          </div>
        </>
      )}
    </DashboardCard>
  );
}

function UpcomingEvents({ events, loading, error }) {
  if (loading || error) return <LoadState error={error} title="Loading events..." />;
  if (!events.length) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="No upcoming events"
        description="Company events and activities will appear here."
      />
    );
  }

  return (
    <div className="divide-y divide-slate-100">
      {events.map((event) => (
        <article key={event.id} className="py-4 first:pt-0 last:pb-0">
          <h3 className="text-sm font-semibold text-text-strong">{event.title}</h3>
          {event.description && (
            <p className="mt-1 whitespace-pre-line break-words text-sm leading-5 text-neutral-500">
              {htmlToPlainText(event.description)}
            </p>
          )}
          <p className="mt-2 flex items-center gap-2 text-xs font-medium text-brand-teal-dark">
            <CalendarClock size={14} />
            {formatDate(event.start_datetime, {
              day: "numeric",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
            {event.end_datetime
              ? ` – ${formatDate(event.end_datetime, {
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}`
              : ""}
          </p>
        </article>
      ))}
    </div>
  );
}

function CelebrationList({ celebrations, loading, error, emptyTitle, emptyDescription }) {
  if (loading || error) return <LoadState error={error} title="Loading celebrations..." />;
  if (!celebrations.length) {
    return (
      <EmptyState
        icon={Gift}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <div className="divide-y divide-slate-100">
      {celebrations.map((celebration) => (
        <div
          key={celebration.id ?? `${celebration.name}-${celebration.celebration_date}`}
          className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
        >
          <Avatar
            src={celebration.image_url}
            name={celebration.name}
            alt=""
            className="h-10 w-10 rounded-full object-cover text-sm"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-text-strong">
              {celebration.name || "Employee"}
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              {celebration.display_heading || celebration.heading || "Celebration"}
            </p>
          </div>
          <span className="shrink-0 text-xs font-medium text-neutral-500">
            {formatDate(celebration.celebration_date, { day: "numeric", month: "short" })}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const user = useSelector((state) => state.auth.user);
  const isEmployee = isEmployeeUser(user);
  const isHr = isHrUser(user);
  const [data, setData] = useState({
    summary: undefined,
    events: undefined,
    holidays: undefined,
    celebrations: undefined,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrors({});
    const year = new Date().getFullYear();
    const daysRemainingInMonth =
      new Date(year, new Date().getMonth() + 1, 0).getDate() - new Date().getDate() + 1;
    const request = (path, params) =>
      axiosInstance.get(path, { params }).then((response) => {
        if (response.data?.success === false) {
          throw new Error(response.data.message || "The request was not successful.");
        }
        return response.data;
      });

    const results = await Promise.allSettled([
      request("/dashboard/summary"),
      request("/dashboard/upcoming-events"),
      request("/dashboard/holidays", { year }),
      request("/dashboard/celebrations", { days: daysRemainingInMonth }),
    ]);

    const nextData = {};
    const nextErrors = {};
    const keys = ["summary", "events", "holidays", "celebrations"];
    const fallbacks = {
      summary: "Failed to load dashboard summary.",
      events: "Failed to load upcoming events.",
      holidays: "Failed to load holidays.",
      celebrations: "Failed to load celebrations.",
    };

    results.forEach((result, index) => {
      const key = keys[index];
      if (result.status === "rejected") {
        nextData[key] = null;
        nextErrors[key] = getErrorMessage(result.reason, fallbacks[key]);
      } else {
        const payload = result.value?.data;
        nextData[key] = key === "summary" ? payload || {} : getRows(result.value);
      }
    });

    setData(nextData);
    setErrors(nextErrors);
    setLoading(false);
  }, []);

  useEffect(() => {
    // Load the dashboard after mount; the request updates its own loading state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDashboard();
  }, [loadDashboard]);

  const today = new Date();
  const yearMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const leavesToday = data.summary?.leaves_today || [];
  const upcomingLeaves = data.summary?.upcoming_leaves || [];
  const events = data.events || [];
  const holidays = data.holidays || [];
  const celebrations = useMemo(
    () => (data.celebrations || []).filter(
      (item) => (item.celebration_date || "").startsWith(yearMonth),
    ),
    [data.celebrations, yearMonth],
  );
  const birthdays = celebrations.filter((item) =>
    `${item.heading || ""} ${item.display_heading || ""}`.toLowerCase().includes("birthday"),
  );
  const anniversaries = celebrations.filter((item) =>
    `${item.heading || ""} ${item.display_heading || ""}`.toLowerCase().includes("anniversary"),
  );

  const standardStats = [
    {
      title: "Employees on Leave",
      value: leavesToday.length,
      description: "On leave today",
      icon: UsersRound,
      color: "teal",
      key: "summary",
    },
    {
      title: "Upcoming Leaves",
      value: upcomingLeaves.length,
      description: "Scheduled over the next 7 days",
      icon: CalendarClock,
      color: "amber",
      key: "summary",
    },
    {
      title: "Upcoming Events",
      value: events.length,
      description: "Company activities",
      icon: PartyPopper,
      color: "violet",
      key: "events",
    },
    {
      title: "Birthdays This Month",
      value: birthdays.length,
      description: "Employee celebrations",
      icon: Cake,
      color: "rose",
      key: "celebrations",
    },
  ];

  const counters = Object.entries(data.summary?.counters || {}).filter(
    ([key]) =>
      (!isEmployee || !employeeHiddenCounters.has(key)) &&
      !(isHr && key === "active_projects"),
  );
  const stats = counters.length
    ? counters.map(([key, value], index) => ({
      title: key.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
      value,
      description: data.summary?.role
        ? `${data.summary.role[0].toUpperCase()}${data.summary.role.slice(1)} dashboard`
        : "Dashboard total",
      icon: counterIcons[key] || TrendingUp,
      color: counterColors[index % counterColors.length],
      key: "summary",
    }))
    : standardStats;

  const statValue = (stat) => {
    if (errors[stat.key]) return "—";
    if (loading && data[stat.key] === undefined) return "…";
    return stat.value;
  };

  const failureCount = Object.keys(errors).length;

  return (
    <div className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 sm:pt-20 lg:px-8 lg:pt-8">
      <header className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
            <span>Trigvent</span>
            <span className="text-neutral-300">/</span>
            <span className="text-brand-teal">Dashboard</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-navy-dark sm:text-3xl">
            Good day! <span className="text-brand-teal">Welcome back.</span>
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            Here's your company activity and upcoming celebrations.
          </p>
        </div>
        <div className="flex w-fit items-center gap-3 rounded-xl border border-border-default bg-white px-4 py-3 shadow-sm">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-teal-soft text-brand-teal">
            <CalendarDays size={19} />
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
              Current month
            </p>
            <p className="mt-0.5 text-sm font-semibold text-text-strong">
              {today.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
            </p>
          </div>
        </div>
      </header>

      {failureCount > 0 && (
        <div className="mb-5 flex flex-col justify-between gap-3 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 sm:flex-row sm:items-center">
          <div>
            <p role="alert" className="text-sm font-semibold text-danger-dark">
              Some dashboard information could not be loaded.
            </p>
            <p className="mt-1 text-xs text-danger-dark">
              {Object.values(errors).join(" ")}
            </p>
          </div>
          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="shrink-0 rounded-lg border border-danger/30 bg-white px-3 py-2 text-xs font-semibold text-danger-dark transition hover:bg-danger-soft disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Retry"}
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[55vh] items-center justify-center" role="status" aria-live="polite">
          <LoadState title="Loading dashboard data..." />
        </div>
      ) : (
        <>
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <SummaryCard key={stat.title} {...stat} value={statValue(stat)} />
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1.08fr_0.92fr] xl:gap-6">
        <div className="flex min-w-0 flex-col gap-5">
          <DashboardCard
            title="On Leave Today"
            subtitle="Employee availability for today"
            icon={CalendarCheck}
            action={data.summary && !errors.summary ? (
              <span className="rounded-full bg-brand-teal-soft px-2.5 py-1 text-xs font-semibold text-brand-teal-dark">
                {leavesToday.length} away
              </span>
            ) : null}
          >
            {loading && data.summary === undefined ? (
              <LoadState title="Loading leave information..." />
            ) : errors.summary ? (
              <LoadState error={errors.summary} />
            ) : (
              <LeaveList leaves={leavesToday} />
            )}
          </DashboardCard>

          <DashboardCard
            title="Upcoming Leaves"
            subtitle="Employees scheduled to be away"
            icon={CalendarClock}
            action={data.summary && !errors.summary ? (
              <span className="rounded-full bg-brand-teal-soft px-2.5 py-1 text-xs font-semibold text-brand-teal-dark">
                {upcomingLeaves.length} scheduled
              </span>
            ) : null}
          >
            {loading && data.summary === undefined ? (
              <LoadState title="Loading upcoming leaves..." />
            ) : errors.summary ? (
              <LoadState error={errors.summary} />
            ) : upcomingLeaves.length ? (
              <LeaveList leaves={upcomingLeaves} />
            ) : (
              <EmptyState
                icon={CalendarDays}
                title="No upcoming leaves"
                description="Approved leave records for the next 7 days will appear here."
              />
            )}
          </DashboardCard>

          <HolidayCalendar
            holidays={holidays}
            loading={loading && data.holidays === undefined}
            error={errors.holidays}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <DashboardCard
            title="Upcoming Events"
            subtitle="What's happening at Trigvent"
            icon={PartyPopper}
            action={data.events && !errors.events ? (
              <span className="rounded-full bg-brand-teal-soft px-2.5 py-1 text-xs font-semibold text-brand-teal-dark">
                {events.length} events
              </span>
            ) : null}
          >
            <UpcomingEvents
              events={events}
              loading={loading && data.events === undefined}
              error={errors.events}
            />
          </DashboardCard>

          <DashboardCard
            title="Birthdays This Month"
            subtitle="Celebrate your teammates"
            icon={Cake}
          >
            <CelebrationList
              celebrations={birthdays}
              loading={loading && data.celebrations === undefined}
              error={errors.celebrations}
              emptyTitle="No birthdays this month"
              emptyDescription="Employee birthdays will be displayed here."
            />
          </DashboardCard>

          <DashboardCard
            title="Work Anniversaries"
            subtitle="Recognising employee milestones"
            icon={Sparkles}
          >
            <CelebrationList
              celebrations={anniversaries}
              loading={loading && data.celebrations === undefined}
              error={errors.celebrations}
              emptyTitle="No anniversaries this month"
              emptyDescription="Work anniversaries will appear here."
            />
          </DashboardCard>

          <div className="relative overflow-hidden rounded-2xl bg-brand-navy p-6 text-white">
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/5" />
            <div className="relative flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-brand-teal-light">
                <BriefcaseBusiness size={22} />
              </div>
              <div>
                <h3 className="text-sm font-semibold">Your workplace at a glance</h3>
                <p className="mt-2 text-sm leading-6 text-neutral-300">
                  Keep up with team availability, company holidays, and important employee milestones from one place.
                </p>
                <div className="mt-4 flex items-center gap-2 text-xs font-medium text-brand-teal-light">
                  <TrendingUp size={15} />
                  Trigvent Employee Portal
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <footer className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-border-default pt-5 text-xs text-neutral-400 sm:flex-row">
        <span>© {today.getFullYear()} Trigvent Solutions</span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-teal" />
          Internal Employee Portal
        </span>
      </footer>
        </>
      )}
    </div>
  );
}
