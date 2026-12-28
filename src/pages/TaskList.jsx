import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ClipboardList, Edit2, Trash2, X, Loader2 } from "lucide-react";
import DataTable from "../components/common/DataTable";
import Button from "../components/common/Button";
import DeleteConfirmationDialog from "../components/common/DeleteConfirmationDialog";
import { useToast } from "../components/ToastProvider";
import { fetchEmployees } from "../redux/actions/employeeActions";
import { fetchProjectOptions } from "../redux/actions/projectActions";
import { deleteTask, fetchTasks, updateTask } from "../redux/actions/taskActions";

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
  const dateValue = String(value).slice(0, 10);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateValue)
    ? new Date(`${dateValue}T00:00:00`)
    : new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-GB").replaceAll("/", "-");
};

const formatTime = (task) => {
  const formatted =
    task.formatted_time ??
    (task.time && typeof task.time === "object" ? task.time.formatted : undefined);
  if (formatted) return String(formatted);

  const rawTime = task.time && typeof task.time === "object"
    ? task.time.minutes
    : task.time;
  if (typeof rawTime === "string" && rawTime.includes(":")) return rawTime;

  const minutes = Number(task.minutes ?? rawTime);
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
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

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
      tasks.map((task, index) => {
        const taskType = String(
          task.type || task.task_type || task.record_type || "—",
        );
        return {
        id: task.id ?? task.task_id ?? `${page}-${index}`,
        date: task.date || task.task_date,
        taskType: taskType === "—"
          ? taskType
          : `${taskType.charAt(0).toUpperCase()}${taskType.slice(1)}`,
        time: formatTime(task),
        timeMinutes:
          task.minutes ??
          (task.time && typeof task.time === "object"
            ? task.time.minutes
            : typeof task.time === "number"
              ? task.time
              : undefined),
        project: readName(task.project || task.project_name),
        projectId:
          task.project_id ??
          (task.project && typeof task.project === "object"
            ? task.project.id ?? task.project.project_id
            : undefined),
        employeeName: readName(
          task.employee || task.employee_name || task.user,
        ),
        description: task.description || task.task_description || "—",
        };
      }),
    [page, tasks],
  );

  const handleSort = useCallback(() => {
    setSortOrder((current) => (current === "asc" ? "desc" : "asc"));
    setPage(1);
  }, []);

  const openEdit = (task) => {
    const minutes = Number(task.timeMinutes ?? task.minutes);
    setEditTarget({
      ...task,
      date: task.date ? String(task.date).slice(0, 10) : "",
      hours: Number.isFinite(minutes) ? String(Math.floor(minutes / 60)) : "",
      minutes: Number.isFinite(minutes) ? String(minutes % 60) : "",
      project_id:
        task.projectId ??
        task.project_id ??
        (task.project && typeof task.project === "object"
          ? task.project.id ?? task.project.project_id
          : "") ??
        "",
      description: task.description === "—" ? "" : task.description,
    });
  };

  const handleUpdateTask = async (event) => {
    event.preventDefault();
    if (!editTarget) return;
    const totalMinutes =
      Number(editTarget.hours || 0) * 60 + Number(editTarget.minutes || 0);
    if (!editTarget.date || totalMinutes < 1 || !editTarget.project_id || !editTarget.description.trim()) {
      showToast({
        type: "error",
        title: "Incomplete task",
        message: "Complete the date, time, project and description.",
      });
      return;
    }
    if (totalMinutes > 1440) {
      showToast({
        type: "error",
        title: "Invalid task duration",
        message: "Task time cannot exceed 24 hours (1440 minutes).",
      });
      return;
    }
    setActionLoading(true);
    try {
      await dispatch(updateTask({
        id: editTarget.id,
        taskData: {
          date: editTarget.date,
          minutes: totalMinutes,
          project_id: /^\d+$/.test(String(editTarget.project_id))
            ? Number(editTarget.project_id)
            : editTarget.project_id,
          description: editTarget.description.trim(),
        },
      })).unwrap();
      showToast({ type: "success", title: "Task updated", message: "The task was updated successfully." });
      setEditTarget(null);
      dispatch(fetchTasks({ scope: isMyTasks ? "my" : "all", params }));
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to update task",
        message: typeof error === "string" ? error : "Failed to update task.",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteTarget) return;
    setActionLoading(true);
    try {
      await dispatch(deleteTask(deleteTarget.id)).unwrap();
      showToast({ type: "success", title: "Task deleted", message: "The task was deleted successfully." });
      setDeleteTarget(null);
      dispatch(fetchTasks({ scope: isMyTasks ? "my" : "all", params }));
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to delete task",
        message: typeof error === "string" ? error : "Failed to delete task.",
      });
    } finally {
      setActionLoading(false);
    }
  };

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
        align: "center",
        render: (_, row) => (
          <div className="flex items-center justify-center gap-1.5">
            <Button
              variant="outline"
              size="icon"
              onClick={() => openEdit(row)}
              aria-label="Edit task"
              title="Edit task"
              className="text-brand-teal"
            >
              <Edit2 size={15} />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setDeleteTarget(row)}
              aria-label="Delete task"
              title="Delete task"
              className="text-danger"
            >
              <Trash2 size={15} />
            </Button>
          </div>
        ),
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

      {editTarget && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !actionLoading) setEditTarget(null);
          }}
        >
          <form
            onSubmit={handleUpdateTask}
            className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between bg-brand-navy px-5 py-4 text-white">
              <div>
                <h2 className="text-lg font-semibold">Edit Task</h2>
                <p className="mt-0.5 text-xs text-white/70">Update task details</p>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                disabled={actionLoading}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>
            <div className="grid gap-4 p-5 sm:p-6">
              <label className="text-sm font-medium text-text-secondary">
                Date
                <input
                  type="date"
                  value={editTarget.date}
                  onChange={(event) => setEditTarget((current) => ({ ...current, date: event.target.value }))}
                  className={`${inputClass} mt-2`}
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm font-medium text-text-secondary">
                  Hours
                  <select
                    value={editTarget.hours}
                    onChange={(event) => setEditTarget((current) => ({ ...current, hours: event.target.value }))}
                    className={`${inputClass} mt-2`}
                  >
                    {Array.from({ length: 25 }, (_, value) => (
                      <option key={value} value={String(value)}>{String(value).padStart(2, "0")}</option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-medium text-text-secondary">
                  Minutes
                  <select
                    value={editTarget.minutes}
                    onChange={(event) => setEditTarget((current) => ({ ...current, minutes: event.target.value }))}
                    className={`${inputClass} mt-2`}
                  >
                    {[0, 15, 30, 45].map((value) => (
                      <option key={value} value={String(value)}>{String(value).padStart(2, "0")}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="text-sm font-medium text-text-secondary">
                Project
                <select
                  value={editTarget.project_id}
                  onChange={(event) => setEditTarget((current) => ({ ...current, project_id: event.target.value }))}
                  className={`${inputClass} mt-2`}
                >
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-text-secondary">
                Description
                <textarea
                  rows={5}
                  value={editTarget.description}
                  onChange={(event) => setEditTarget((current) => ({ ...current, description: event.target.value }))}
                  className={`${inputClass} mt-2 h-auto py-2.5 resize-y`}
                />
              </label>
            </div>
            <div className="flex justify-end gap-3 border-t border-border-default px-5 py-4">
              <Button variant="outline" onClick={() => setEditTarget(null)} disabled={actionLoading}>Cancel</Button>
              <Button type="submit" disabled={actionLoading}>
                {actionLoading && <Loader2 size={16} className="animate-spin" />}
                Save Changes
              </Button>
            </div>
          </form>
        </div>
      )}

      <DeleteConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteTask}
        loading={actionLoading}
        title="Delete task?"
        itemName={deleteTarget?.description || ""}
        description="This task will be permanently deleted."
      />
    </main>
  );
}
