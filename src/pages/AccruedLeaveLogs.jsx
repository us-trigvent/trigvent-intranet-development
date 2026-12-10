import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Clock } from "lucide-react";
import DataTable from "../components/common/DataTable";
import { useToast } from "../components/ToastProvider";
import { fetchEmployees } from "../redux/actions/employeeActions";
import { fetchAccruedLeaveLogs } from "../redux/actions/leaveActions";

const inputClass =
  "h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10";

const flattenRecord = (record, prefix = "", result = {}) => {
  Object.entries(record || {}).forEach(([key, value]) => {
    const field = prefix ? `${prefix}.${key}` : key;

    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      !(value instanceof Date)
    ) {
      flattenRecord(value, field, result);
    } else {
      result[field] = Array.isArray(value)
        ? value.map((item) => String(item)).join(", ")
        : value ?? "—";
    }
  });

  return result;
};

const headerName = (field) =>
  field
    .replaceAll(".", " ")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const displayValue = (field, value) => {
  if (value === undefined || value === null || value === "") return "—";

  if (/(date|_at)$/i.test(field) && typeof value === "string") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleString("en-GB");
    }
  }

  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
};

export default function AccruedLeaveLogs() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const currentYear = new Date().getFullYear();
  const [employeeId, setEmployeeId] = useState("");
  const [year, setYear] = useState(String(currentYear));
  const [page, setPage] = useState(1);

  const {
    records: employeeRecords = [],
    loading: employeesLoading,
    error: employeesError,
  } = useSelector((state) => state.employees);
  const {
    accruedLogs,
    accruedLogsPagination,
    accruedLogsLoading,
    accruedLogsError,
  } = useSelector((state) => state.leaves);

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
          const code = employee.employee_code || employee.code;

          return id === undefined || id === null
            ? null
            : {
                id: String(id),
                name: code ? `${name} — ${code}` : name,
              };
        })
        .filter(Boolean),
    [employeeRecords],
  );

  useEffect(() => {
    dispatch(fetchEmployees({ page: 1, per_page: 100 }));
  }, [dispatch]);

  useEffect(() => {
    if (!employeeId) return;

    dispatch(
      fetchAccruedLeaveLogs({
        employee_id: employeeId,
        year: Number(year),
        page,
        per_page: 13,
      }),
    );
  }, [dispatch, employeeId, page, year]);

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
    if (accruedLogsError) {
      showToast({
        type: "error",
        title: "Unable to load accrued leave logs",
        message: accruedLogsError,
      });
    }
  }, [accruedLogsError, showToast]);

  const rows = useMemo(
    () =>
      accruedLogs.map((record, index) => ({
        __rowKey: record.id ?? `${page}-${index}`,
        ...flattenRecord(record),
      })),
    [accruedLogs, page],
  );

  const fields = useMemo(
    () => [...new Set(rows.flatMap((record) => Object.keys(record)))].filter(
      (field) => field !== "__rowKey",
    ),
    [rows],
  );

  const columns = useMemo(
    () =>
      fields.length
        ? fields.map((field) => ({
            field,
            headerName: headerName(field),
            render: (value) => displayValue(field, value),
          }))
        : [{ field: "empty", headerName: "Accrued Leave Log" }],
    [fields],
  );

  const handleEmployeeChange = (value) => {
    setEmployeeId(value);
    setPage(1);
  };

  const handleYearChange = (value) => {
    setYear(value);
    setPage(1);
  };

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
        <span>Trigvent</span>
        <span>/</span>
        <span>Leave Management</span>
        <span>/</span>
        <span className="text-brand-teal">Accrued Leaves Log</span>
      </div>

      <header className="mb-6">
        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <Clock size={23} />
          </span>
          Accrued Leaves Log
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          View accrued leave records for an employee by year.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-text-secondary">
              Employee
            </span>
            <select
              value={employeeId}
              onChange={(event) => handleEmployeeChange(event.target.value)}
              disabled={employeesLoading || Boolean(employeesError)}
              className={inputClass}
            >
              <option value="">
                {employeesLoading ? "Loading employees..." : "Select Employee"}
              </option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-text-secondary">
              Year
            </span>
            <select
              value={year}
              onChange={(event) => handleYearChange(event.target.value)}
              className={inputClass}
            >
              {Array.from({ length: 10 }, (_, index) => currentYear - index).map(
                (option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ),
              )}
            </select>
          </label>
        </div>

        {!employeeId ? (
          <p className="rounded-xl border border-border-light bg-surface-subtle px-4 py-8 text-center text-sm text-neutral-500">
            Select an employee to view accrued leave logs.
          </p>
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            rowKey="__rowKey"
            loading={accruedLogsLoading}
            minWidth={900}
            pagination={{
              page: accruedLogsPagination.page,
              perPage: accruedLogsPagination.perPage,
              total: accruedLogsPagination.total,
              onPageChange: setPage,
            }}
          />
        )}
      </section>
    </main>
  );
}
