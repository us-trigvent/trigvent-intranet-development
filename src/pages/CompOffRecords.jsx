import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { CalendarDays, FileClock } from "lucide-react";
import DataTable from "../components/common/DataTable";
import { useToast } from "../components/ToastProvider";
import { fetchEmployees } from "../redux/actions/employeeActions";
import { fetchCompOffCredits } from "../redux/actions/compOffActions";

const inputClass =
  "h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10";

const rangeDates = (range) => {
  if (range === "all") return {};

  const now = new Date();
  let start;
  let end;

  if (range === "this_month") {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
    end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  } else if (range === "last_month") {
    start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    end = new Date(now.getFullYear(), now.getMonth(), 0);
  } else {
    start = new Date(now.getFullYear(), 0, 1);
    end = new Date(now.getFullYear(), 11, 31);
  }

  const format = (date) =>
    [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");

  return { from: format(start), to: format(end) };
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-GB").replaceAll("/", "-");
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : `${date.toLocaleDateString("en-GB").replaceAll("/", "-")} ${date
        .toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
        .slice(0, 5)}`;
};

const readName = (value) => {
  if (value && typeof value === "object") {
    return value.name || value.full_name || value.employee_name || "—";
  }
  return value || "—";
};

const formatWorkType = (value) => {
  if (!value) return "—";
  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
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

export default function CompOffRecords() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [employee, setEmployee] = useState("");
  const [workType, setWorkType] = useState("");
  const [dateRange, setDateRange] = useState("this_month");
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("balance_days");
  const [direction, setDirection] = useState("asc");

  const {
    records = [],
    pagination,
    loading,
    listError,
  } = useSelector((state) => state.compOff);
  const {
    records: employeeRecords = [],
    loading: employeesLoading,
    error: employeesError,
  } = useSelector((state) => state.employees);

  const employees = useMemo(
    () =>
      employeeRecords
        .map((item) => {
          const id = item.employee_id ?? item.id;
          const name =
            item.name ||
            item.full_name ||
            item.employee_name ||
            [item.first_name, item.last_name].filter(Boolean).join(" ") ||
            "Unnamed employee";
          return id === undefined || id === null
            ? null
            : { id: String(id), name };
        })
        .filter(Boolean),
    [employeeRecords],
  );

  const dateParams = useMemo(() => rangeDates(dateRange), [dateRange]);
  const requestParams = useMemo(
    () => ({
      ...(employee ? { employee_id: employee } : {}),
      ...(workType ? { work_type: workType } : {}),
      ...dateParams,
      ...(keyword.trim() ? { keyword: keyword.trim() } : {}),
      sort,
      direction,
      page,
      per_page: 14,
    }),
    [dateParams, direction, employee, keyword, page, sort, workType],
  );

  useEffect(() => {
    dispatch(fetchEmployees({ page: 1, per_page: 100 }));
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchCompOffCredits(requestParams));
  }, [dispatch, requestParams]);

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
    if (listError) {
      showToast({
        type: "error",
        title: "Unable to load comp off records",
        message: listError,
      });
    }
  }, [listError, showToast]);

  const rows = useMemo(
    () =>
      records.map((record) => ({
        ...record,
        employeeName: readName(
          record.employee ||
            record.employee_name ||
            record.employee_full_name ||
            record.name,
        ),
        workDate: record.work_date || record.workDate,
        workType: record.work_type || record.workType,
        creditDays: record.credit_days ?? record.creditDays,
        usedDays: record.used_days ?? record.usedDays,
        balanceDays: record.balance_days ?? record.balanceDays,
        workReason: record.work_reason || record.workReason,
        approvedBy: readName(
          record.approved_by ||
            record.approved_by_name ||
            record.approver,
        ),
        createdAt: record.created_at || record.createdAt,
      })),
    [records],
  );

  const handleSort = useCallback((field) => {
    const nextDirection =
      sort === field && direction === "asc" ? "desc" : "asc";
    setSort(field);
    setDirection(nextDirection);
    setPage(1);
  }, [direction, sort]);

  const columns = useMemo(
    () => [
      {
        field: "serialNumber",
        headerName: "Sr.no",
        render: (_, __, index) => index + 1,
      },
      { field: "employeeName", headerName: "Employee Name" },
      {
        field: "workDate",
        headerName: "Work Date",
        sortable: true,
        sortActive: sort === "work_date",
        sortDirection: direction,
        onSort: () => handleSort("work_date"),
        render: formatDate,
      },
      {
        field: "workType",
        headerName: "Work Type",
        render: formatWorkType,
      },
      {
        field: "creditDays",
        headerName: "Credit Days",
        sortable: true,
        sortActive: sort === "credit_days",
        sortDirection: direction,
        onSort: () => handleSort("credit_days"),
        render: (value) => Number(value ?? 0).toFixed(2),
      },
      {
        field: "usedDays",
        headerName: "Used Days",
        sortable: true,
        sortActive: sort === "used_days",
        sortDirection: direction,
        onSort: () => handleSort("used_days"),
        render: (value) => Number(value ?? 0).toFixed(2),
      },
      {
        field: "balanceDays",
        headerName: "Balance Days",
        sortable: true,
        sortActive: sort === "balance_days",
        sortDirection: direction,
        onSort: () => handleSort("balance_days"),
        render: (value) => (
          <span className="inline-flex min-w-16 justify-center rounded bg-emerald-700 px-3 py-1 font-semibold text-white">
            {Number(value ?? 0).toFixed(2)}
          </span>
        ),
      },
      { field: "workReason", headerName: "Work Reason" },
      { field: "approvedBy", headerName: "Approved By" },
      {
        field: "createdAt",
        headerName: "Created At",
        sortable: true,
        sortActive: sort === "created_at",
        sortDirection: direction,
        onSort: () => handleSort("created_at"),
        render: formatDateTime,
      },
    ],
    [direction, handleSort, sort],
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
        <span>Leave Management</span>
        <span>/</span>
        <span className="text-brand-teal">Comp Off Records</span>
      </div>

      <header className="mb-6">
        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <FileClock size={23} />
          </span>
          Comp Off Records
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          View credited, used, and remaining comp off days.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
          <FilterSelect
            value={workType}
            onChange={changeFilter(setWorkType)}
            label="Filter by work type"
          >
            <option value="">All Work Types</option>
            <option value="full_day">Full day</option>
            <option value="half_day">Half day</option>
          </FilterSelect>

          <FilterSelect
            value={employee}
            onChange={changeFilter(setEmployee)}
            label="Filter by employee"
          >
            <option value="">
              {employeesLoading ? "Loading employees..." : "All Employees"}
            </option>
            {employees.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect
            value={dateRange}
            onChange={changeFilter(setDateRange)}
            label="Filter by date range"
          >
            <option value="this_month">This Month</option>
            <option value="last_month">Last Month</option>
            <option value="this_year">This Year</option>
            <option value="all">All Time</option>
          </FilterSelect>
        </div>

        <div className="mb-4 flex items-center gap-2">
          <CalendarDays size={17} className="text-neutral-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                setKeyword(searchInput);
                setPage(1);
              }
            }}
            onBlur={() => {
              if (keyword !== searchInput) {
                setKeyword(searchInput);
                setPage(1);
              }
            }}
            placeholder="Search work reason or employee..."
            aria-label="Search comp off records"
            className={`${inputClass} max-w-sm`}
          />
        </div>

        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={loading}
          minWidth={1350}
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
