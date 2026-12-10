import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ClipboardList } from "lucide-react";
import DataTable from "../components/common/DataTable";
import { useToast } from "../components/ToastProvider";
import { fetchEmployees } from "../redux/actions/employeeActions";
import { fetchProjectOptions } from "../redux/actions/projectActions";
import { fetchTasks } from "../redux/actions/taskActions";

const inputClass =
  "h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10";

const getDateRange = (range, customFrom, customTo) => {
  const dateOnly = (date) =>
    [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");

  if (range === "custom") {
    return {
      ...(customFrom ? { from: customFrom } : {}),
      ...(customTo ? { to: customTo } : {}),
    };
  }

  const today = new Date();
  let start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let end = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  if (range === "yesterday") {
    start.setDate(start.getDate() - 1);
    end = new Date(start);
  } else if (range === "this_week") {
    const day = start.getDay() || 7;
    start.setDate(start.getDate() - day + 1);
    end.setDate(start.getDate() + 6);
  } else if (range === "this_month") {
    start = new Date(today.getFullYear(), today.getMonth(), 1);
    end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  }

  return { from: dateOnly(start), to: dateOnly(end) };
};

const readName = (value) => {
  if (value && typeof value === "object") {
    return (
      value.name ||
      value.project_name ||
      value.employee_name ||
      value.full_name ||
      value.title ||
      "—"
    );
  }
  return value || "—";
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-GB").replaceAll("/", "-");
};

const formatTime = (task) => {
  if (task.time !== undefined && task.time !== null && task.time !== "") {
    if (typeof task.time === "string" && task.time.includes(":")) {
      return task.time;
    }
    const minutes = Number(task.time);
    if (!Number.isNaN(minutes)) {
      return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
    }
    return String(task.time);
  }

  const minutes = Number(task.minutes);
  if (!Number.isNaN(minutes)) {
    return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
  }
  return "—";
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

export default function TaskList({ scope = "all" }) {
  const isMyTasks = scope === "my";
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [range, setRange] = useState("today");
  const [taskType, setTaskType] = useState("manual");
  const [employeeId, setEmployeeId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [page, setPage] = useState(1);
  const sortBy = "date";
  const [sortOrder, setSortOrder] = useState("desc");

  const {
    records: tasks,
    pagination,
    loading,
    listError,
  } = useSelector((state) => state.tasks);
  const {
    records: employeeRecords = [],
    loading: employeesLoading,
    error: employeesError,
  } = useSelector((state) => state.employees);
  const {
    projectOptions,
    projectOptionsLoading,
    projectOptionsError,
  } = useSelector((state) => state.projects);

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

  const projects = useMemo(
    () =>
      projectOptions
        .map((project) => {
          const id = project.id ?? project.project_id;
          const name =
            project.name || project.project_name || project.title || "Unnamed project";
          return id === undefined || id === null
            ? null
            : { id: String(id), name };
        })
        .filter(Boolean),
    [projectOptions],
  );

  const dateParams = useMemo(
    () => getDateRange(range, customFrom, customTo),
    [customFrom, customTo, range],
  );
  const params = useMemo(
    () => ({
      range,
      ...dateParams,
      ...(!isMyTasks && taskType ? { type: taskType } : {}),
      ...(!isMyTasks && employeeId ? { employee_id: employeeId } : {}),
      ...(!isMyTasks && projectId ? { project_id: projectId } : {}),
      sort_by: sortBy,
      sort_order: sortOrder,
      per_page: 25,
      page,
    }),
    [
      dateParams,
      employeeId,
      isMyTasks,
      page,
      projectId,
      range,
      sortBy,
      sortOrder,
      taskType,
    ],
  );

  useEffect(() => {
    dispatch(fetchTasks({ scope: isMyTasks ? "my" : "all", params }));
  }, [dispatch, isMyTasks, params]);

  useEffect(() => {
    if (isMyTasks) return;
    dispatch(fetchEmployees({ page: 1, per_page: 100 }));
    dispatch(fetchProjectOptions({ page: 1, per_page: 100 }));
  }, [dispatch, isMyTasks]);

  useEffect(() => {
    const failures = [
      !isMyTasks && employeesError && `Employees: ${employeesError}`,
      !isMyTasks && projectOptionsError && `Projects: ${projectOptionsError}`,
      listError,
    ].filter(Boolean);

    if (failures.length) {
      showToast({
        type: "error",
        title: "Unable to load tasks",
        message: failures.join(" "),
      });
    }
  }, [
    employeesError,
    isMyTasks,
    listError,
    projectOptionsError,
    showToast,
  ]);

  const rows = useMemo(
    () =>
      tasks.map((task, index) => ({
        id: task.id ?? task.task_id ?? `${page}-${index}`,
        date: task.date || task.task_date,
        taskType: task.type || task.task_type || "—",
        time: formatTime(task),
        project: readName(task.project || task.project_name),
        employeeName: readName(
          task.employee || task.employee_name || task.user,
        ),
        description: task.description || task.task_description || "—",
      })),
    [page, tasks],
  );

  const handleSort = useCallback(() => {
    setSortOrder((current) => (current === "asc" ? "desc" : "asc"));
    setPage(1);
  }, []);

  const columns = useMemo(() => {
    const result = [
      {
        field: "serialNumber",
        headerName: "Sr.no",
        render: (_, __, index) => index + 1,
      },
      {
        field: "date",
        headerName: "Date",
        sortable: true,
        sortActive: true,
        sortDirection: sortOrder,
        onSort: handleSort,
        render: formatDate,
      },
    ];

    if (isMyTasks) {
      result.push({ field: "taskType", headerName: "Task Type" });
    }

    result.push(
      { field: "time", headerName: "Time" },
      { field: "project", headerName: "Project" },
      { field: "employeeName", headerName: "Employee Name" },
      {
        field: "description",
        headerName: "Description",
        cellSx: { maxWidth: 360 },
        render: (value) => (
          <span className="block max-w-[22rem] truncate" title={value}>
            {value}
          </span>
        ),
      },
      {
        field: "action",
        headerName: "Action",
        render: () => "—",
      },
    );

    return result;
  }, [handleSort, isMyTasks, sortOrder]);

  const updateFilter = (setter) => (value) => {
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
        <span className="text-brand-teal">
          {isMyTasks ? "My Tasks" : "Task Listing"}
        </span>
      </div>

      <header className="mb-6">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
              <ClipboardList size={23} />
            </span>
            {isMyTasks ? "My Tasks" : "All Tasks"}
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            {isMyTasks
              ? "View your submitted task records."
              : "View and filter task records across employees."}
          </p>
        </div>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5">
        {isMyTasks ? (
          <div className="mb-4 flex justify-end">
            <FilterSelect
              value={range}
              onChange={updateFilter(setRange)}
              label="Filter tasks by date range"
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="this_week">This Week</option>
              <option value="this_month">This Month</option>
              <option value="custom">Custom Range</option>
            </FilterSelect>
          </div>
        ) : (
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <FilterSelect
              value={taskType}
              onChange={updateFilter(setTaskType)}
              label="Filter by task type"
            >
              <option value="manual">Manual</option>
              <option value="">All Types</option>
            </FilterSelect>
            <FilterSelect
              value={employeeId}
              onChange={updateFilter(setEmployeeId)}
              label="Filter by employee"
            >
              <option value="">
                {employeesLoading ? "Loading employees..." : "All Employee"}
              </option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name}
                </option>
              ))}
            </FilterSelect>
            <FilterSelect
              value={projectId}
              onChange={updateFilter(setProjectId)}
              label="Filter by project"
            >
              <option value="">
                {projectOptionsLoading ? "Loading projects..." : "All Projects"}
              </option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </FilterSelect>
            <FilterSelect
              value={range}
              onChange={updateFilter(setRange)}
              label="Filter tasks by date range"
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="this_week">This Week</option>
              <option value="this_month">This Month</option>
              <option value="custom">Custom Range</option>
            </FilterSelect>
          </div>
        )}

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
          loading={loading}
          minWidth={isMyTasks ? 1200 : 1100}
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
