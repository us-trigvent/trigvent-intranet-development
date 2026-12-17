import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { Activity, Filter, RotateCcw } from "lucide-react";

import Button from "../components/common/Button";
import DataTable from "../components/common/DataTable";
import { fetchActivityLogs } from "../redux/actions/activityLogActions";
import { fetchEmployees } from "../redux/actions/employeeActions";
import { formatDateTime } from "../utils/dateUtils";

const activityTypeOptions = [
  { value: "attendance", label: "Attendance" },
  { value: "blacklist", label: "Blacklist" },
  { value: "celebrations", label: "Celebrations" },
  { value: "coding_standards", label: "Coding standard" },
  { value: "devices", label: "Device" },
  { value: "employees", label: "Employee" },
  { value: "leaves", label: "Leave" },
  { value: "login", label: "Login" },
  { value: "logout", label: "Logout" },
  { value: "projects", label: "Project" },
  { value: "tasks", label: "Task" },
];

const readPositiveInteger = (value, fallback) => {
  const parsedValue = Number.parseInt(value || "", 10);
  return Number.isInteger(parsedValue) && parsedValue > 0
    ? parsedValue
    : fallback;
};

const getRelationName = (value) => {
  if (value && typeof value === "object") {
    return (
      value.name ||
      value.full_name ||
      value.employee_name ||
      value.user_name ||
      value.email ||
      value.id ||
      ""
    );
  }
  return value ?? "";
};

const getDescription = (log) => {
  const value =
  log.log_description

  if (value && typeof value === "object") {
    return (
      value.description ||
      value.message ||
      value.name ||
      JSON.stringify(value)
    );
  }
  return String(value);
};

function ActivityLogFilters({
  initialValues,
  employeeOptions,
  employeesLoading,
  employeesError,
  onApply,
  onReset,
}) {
  const [values, setValues] = useState(initialValues);
  const [validationError, setValidationError] = useState("");

  const updateValue = (name, value) => {
    setValues((current) => ({
      ...current,
      [name]: value,
      ...(name === "filter" && value !== "5" ? { from: "", to: "" } : {}),
    }));
    setValidationError("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (values.filter === "5") {
      if (!values.from || !values.to) {
        setValidationError("Select both a start and end date.");
        return;
      }
      if (values.to < values.from) {
        setValidationError("The end date must be on or after the start date.");
        return;
      }

      const rangeDays =
        (Date.parse(`${values.to}T00:00:00Z`) -
          Date.parse(`${values.from}T00:00:00Z`)) /
        86400000;
      if (rangeDays > 90) {
        setValidationError("The date range cannot exceed 90 days.");
        return;
      }
    }

    setValidationError("");
    onApply(values);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-5 rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-brand-navy">
        <Filter size={17} className="text-brand-teal" />
        Filter activity
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-neutral-600">
          Type
          <select
            value={values.type || ""}
            onChange={(event) => updateValue("type", event.target.value)}
            className="min-w-0 rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm font-normal text-text-secondary outline-none transition focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10"
          >
            <option value="">All Type</option>
            {activityTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-neutral-600">
          Employee
          <select
            value={values.employee || ""}
            onChange={(event) => updateValue("employee", event.target.value)}
            disabled={employeesLoading}
            className="min-w-0 rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm font-normal text-text-secondary outline-none transition focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10 disabled:cursor-not-allowed disabled:bg-surface-muted"
          >
            <option value="">
              {employeesLoading ? "Loading employees..." : "All employees"}
            </option>
            {values.employee &&
              !employeeOptions.some(
                (employee) => employee.id === values.employee
              ) && (
                <option value={values.employee}>
                  Employee {values.employee}
                </option>
              )}
            {employeeOptions.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.name}
              </option>
            ))}
          </select>
          {employeesError && (
            <span className="text-xs font-normal text-danger" role="alert">
              {employeesError}
            </span>
          )}
        </label>
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-neutral-600">
          Period
          <select
            value={values.filter || "1"}
            onChange={(event) => updateValue("filter", event.target.value)}
            className="min-w-0 rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm font-normal text-text-secondary outline-none transition focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10"
          >
            <option value="1">Today</option>
            <option value="2">Yesterday</option>
            <option value="3">This Month</option>
            <option value="4">Last Month</option>
            <option value="5">Custom Date</option>
          </select>
        </label>
        {values.filter === "5" && (
          <>
            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-neutral-600">
              From date
              <input
                type="date"
                value={values.from || ""}
                onChange={(event) => updateValue("from", event.target.value)}
                className="min-w-0 rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm font-normal text-text-secondary outline-none transition focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10"
              />
            </label>
            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-neutral-600">
              To date
              <input
                type="date"
                value={values.to || ""}
                onChange={(event) => updateValue("to", event.target.value)}
                className="min-w-0 rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm font-normal text-text-secondary outline-none transition focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10"
              />
            </label>
          </>
        )}
      </div>
      {validationError && (
        <p className="mt-3 text-sm text-danger" role="alert">
          {validationError}
        </p>
      )}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={onReset}>
          <RotateCcw size={15} />
          Reset
        </Button>
        <Button type="submit">
          Apply filters
        </Button>
      </div>
    </form>
  );
}

export default function ActivityLogs() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const { records, pagination, loading, error } = useSelector(
    (state) => state.activityLogs
  );
  const {
    records: employeeRecords,
    loading: employeesLoading,
    error: employeesError,
  } = useSelector((state) => state.employees);

  useEffect(() => {
    dispatch(fetchEmployees({ page: 1, per_page: 100 }));
  }, [dispatch]);

  const employeeOptions = useMemo(
    () =>
      employeeRecords
        .map((employee) => {
          const id = employee.id ?? employee.user_id ?? employee.employee_id;
          const name =
            employee.name ||
            employee.full_name ||
            employee.employee_name ||
            [employee.first_name, employee.last_name].filter(Boolean).join(" ");
          return id == null || !name
            ? null
            : { id: String(id), name: String(name) };
        })
        .filter(Boolean)
        .sort((left, right) => left.name.localeCompare(right.name)),
    [employeeRecords]
  );

  const page = readPositiveInteger(searchParams.get("page"), 1);
  const perPage = readPositiveInteger(searchParams.get("per_page"), 25);
  const sort = searchParams.get("sort") || "created_at";
  const order = searchParams.get("order") === "asc" ? "asc" : "desc";
  const filter = searchParams.get("filter") || "1";
  const appliedFilters = useMemo(
    () => ({
      type: searchParams.get("type") || "",
      employee: searchParams.get("employee") || "",
      filter: searchParams.get("filter") || "1",
      from: searchParams.get("from") || "",
      to: searchParams.get("to") || "",
    }),
    [searchParams]
  );

  const requestParams = useMemo(() => ({
    page,
    per_page: perPage,
    sort,
    order,
    filter,
    ...(appliedFilters.type ? { type: appliedFilters.type } : {}),
    ...(appliedFilters.employee ? { employee: appliedFilters.employee } : {}),
    ...(filter === "5" && appliedFilters.from
      ? { from: appliedFilters.from }
      : {}),
    ...(filter === "5" && appliedFilters.to ? { to: appliedFilters.to } : {}),
  }), [appliedFilters, filter, order, page, perPage, sort]);

  useEffect(() => {
    dispatch(fetchActivityLogs(requestParams));
  }, [dispatch, requestParams]);

  const updateQueryParams = (updates) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === undefined || value === "") {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      });
      return next;
    });
  };

  const handleApplyFilters = (values) => {
    const updates = {
      page: 1,
      type: values.type.trim(),
      employee: values.employee.trim(),
      filter: values.filter || "1",
      from: values.filter === "5" ? values.from : "",
      to: values.filter === "5" ? values.to : "",
    };
    updateQueryParams(updates);
  };

  const handleResetFilters = () => {
    setSearchParams({
      page: "1",
      per_page: String(perPage),
      filter: "1",
      sort: "created_at",
      order: "desc",
    });
  };

  const handleSort = () => {
    updateQueryParams({
      page: 1,
      sort: "created_at",
      order: order === "asc" ? "desc" : "asc",
    });
  };

  const tableColumns = [
    {
      field: "serialNumber",
      headerName: "Sr.no",
      cellSx: { width: 80, color: "var(--color-neutral-400)" },
      render: (_, __, index) => index + 1,
    },
    {
      field: "dateTime",
      headerName: "Date Time",
      sortable: true,
      sortActive: true,
      sortDirection: order,
      onSort: handleSort,
      cellSx: { whiteSpace: "nowrap" },
      render: (value) => formatDateTime(value),
    },
    {
      field: "employeeName",
      headerName: "Employee Name",
      render: (value) => value || "—",
    },
    {
      field: "description",
      headerName: "Description",
      render: (value) => (
        <span className="block min-w-64 whitespace-normal break-words">
          {value || "—"}
        </span>
      ),
    },
  ];

  const tableRows = records.map((log, index) => ({
    ...log,
    id: log.id ?? log.uuid ?? `${log.created_at || log.createdAt || "log"}-${index}`,
    dateTime:
      log.created_at ??
      log.createdAt ??
      log.date_time ??
      log.dateTime ??
      log.timestamp,
    employeeName:
      getRelationName(log.employee) ||
      getRelationName(log.employee_name) ||
      getRelationName(log.user),
    description: getDescription(log),
  }));

  const total = Number(pagination?.total || 0);

  return (
    <div className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-medium text-neutral-500">
            Trigvent / Administration / Activity Logs
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
            Activity Logs
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            Review employee activity across the intranet.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-brand-teal-soft bg-white px-4 py-2.5 text-sm font-medium text-brand-teal-dark shadow-sm">
          <Activity size={17} />
          {total} {total === 1 ? "record" : "records"}
        </div>
      </header>

      <ActivityLogFilters
        key={searchParams.toString()}
        initialValues={appliedFilters}
        employeeOptions={employeeOptions}
        employeesLoading={employeesLoading}
        employeesError={employeesError}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
      />

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-6">
        {error && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger">
            <p role="alert">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => dispatch(fetchActivityLogs(requestParams))}
            >
              Retry
            </Button>
          </div>
        )}

        <DataTable
          columns={tableColumns}
          rows={tableRows}
          rowKey="id"
          minWidth={900}
          loading={loading}
          pagination={{
            page,
            perPage,
            total,
            onPageChange: (nextPage) =>
              updateQueryParams({ page: nextPage }),
          }}
        />
      </section>
    </div>
  );
}
