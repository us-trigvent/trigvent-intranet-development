import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FileBarChart } from "lucide-react";
import DataTable from "../components/common/DataTable";
import { useToast } from "../components/ToastProvider";
import { fetchEmployees } from "../redux/actions/employeeActions";
import { fetchTaskReports } from "../redux/actions/taskActions";

const inputClass =
  "h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10";

const readName = (value) => {
  if (value && typeof value === "object") {
    return value.name || value.full_name || value.employee_name || "—";
  }
  return value || "—";
};

const formatMinutes = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const minutes = Number(value);
  if (!Number.isFinite(minutes)) return "—";
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
};

const formatReportTime = (report, valueField, formattedField) => {
  if (report[formattedField]) return report[formattedField];
  if (report[valueField] === null || report[valueField] === undefined) return "—";
  return formatMinutes(report[valueField]);
};

export default function TaskReports() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [employeeId, setEmployeeId] = useState("");
  const [branch, setBranch] = useState("");
  const [page, setPage] = useState(1);

  const [reports, setReports] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, perPage: 25, total: 0 });
  const [loading, setLoading] = useState(false);

  const { records: employeeRecords = [] } = useSelector((state) => state.employees);

  const employees = useMemo(
    () =>
      employeeRecords
        .map((employee) => {
          const id = employee.employee_id ?? employee.id;
          const name =
            employee.name ||
            employee.full_name ||
            employee.employee_name ||
            [employee.first_name, employee.last_name].filter(Boolean).join(" ") ||
            "Unnamed employee";
          return id == null ? null : { id: String(id), name };
        })
        .filter(Boolean),
    [employeeRecords],
  );

  useEffect(() => {
    dispatch(fetchEmployees({ page: 1, per_page: 100 }));
  }, [dispatch]);

  useEffect(() => {
    queueMicrotask(() => setLoading(true));
    dispatch(fetchTaskReports({
      date,
      ...(employeeId ? { employee_id: employeeId } : {}),
      ...(branch ? { branch } : {}),
      per_page: 25,
      page,
    }))
      .unwrap()
      .then((result) => {
        setReports(result.records);
        setPagination(result.pagination);
      })
      .catch((error) => {
        showToast({
          type: "error",
          title: "Unable to load DSR reports",
          message: typeof error === "string" ? error : "Failed to load DSR reports.",
        });
      })
      .finally(() => setLoading(false));
  }, [branch, date, dispatch, employeeId, page, showToast]);

  const rows = useMemo(
    () =>
      reports.map((report, index) => ({
        id: report.employee_id ?? report.id ?? `${page}-${index}`,
        date: report.date || "—",
        employee: readName(report.employee_name || report.employee || report.name),
        email: report.employee_email || "—",
        taskCount: Number(report.number_of_tasks ?? report.tasks?.length ?? 0),
        tracked: formatReportTime(
          report,
          "time_tracked_minutes",
          "formatted_time_tracked",
        ),
        projects: Array.isArray(report.tasks)
          ? [...new Set(report.tasks.map((task) => task.project_name).filter(Boolean))].join(", ") || "—"
          : "—",
        status: report.exceeds_attendance === true
          ? "Exceeds Attendance"
          : report.exceeds_attendance === false
            ? "Within Attendance"
            : report.status || "—",
      })),
    [page, reports],
  );

  const columns = [
    { field: "serialNumber", headerName: "Sr.no", render: (_, __, index) => index + 1 },
    { field: "employee", headerName: "Employee" },
    { field: "email", headerName: "Email" },
    { field: "date", headerName: "Date" },
    { field: "taskCount", headerName: "Tasks", align: "center" },
    { field: "tracked", headerName: "Time Tracked" },
    { field: "projects", headerName: "Projects", cellSx: { maxWidth: 220 } },
    {
      field: "status",
      headerName: "Status",
      render: (value) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
            value === "Exceeds Attendance"
              ? "bg-amber-100 text-amber-800"
              : value === "Within Attendance"
                ? "bg-emerald-100 text-emerald-800"
                : "bg-slate-100 text-slate-700"
          }`}
        >
          {value}
        </span>
      ),
    },
  ];

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
        <span>Trigvent</span><span>/</span><span>Tasks</span><span>/</span>
        <span className="text-brand-teal">DSR Reports</span>
      </div>
      <header className="mb-6">
        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <FileBarChart size={23} />
          </span>
          DSR Reports
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Compare attendance hours with logged daily task hours.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="text-sm font-medium text-text-secondary">
            Report date
            <input type="date" value={date} onChange={(event) => { setDate(event.target.value); setPage(1); }} className={`${inputClass} mt-2`} />
          </label>
          <label className="text-sm font-medium text-text-secondary">
            Employee
            <select value={employeeId} onChange={(event) => { setEmployeeId(event.target.value); setPage(1); }} className={`${inputClass} mt-2`}>
              <option value="">All Employees</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>{employee.name}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-text-secondary">
            Branch
            <input value={branch} onChange={(event) => { setBranch(event.target.value); setPage(1); }} placeholder="e.g. Mohali" className={`${inputClass} mt-2`} />
          </label>
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={loading}
          minWidth={1250}
          pagination={{
            page: pagination.page,
            perPage: pagination.perPage,
            total: pagination.total,
            onPageChange: setPage,
          }}
        />
      </section>
    </main>
  );
}
