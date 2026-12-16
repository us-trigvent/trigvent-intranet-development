import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useFormik } from "formik";
import { ListTodo, Loader2, Send } from "lucide-react";
import { useToast } from "../components/ToastProvider";
import { createTask, fetchValidTaskDates } from "../redux/actions/taskActions";
import { fetchProjectOptions } from "../redux/actions/projectActions";
import { clearTaskStatus } from "../redux/slices/taskSlice";
import { taskValidationSchema } from "../validations/taskValidation";

const inputClass =
  "w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none transition placeholder:text-neutral-400 focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10 disabled:cursor-not-allowed disabled:bg-surface-muted";

const getLocalDate = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().split("T")[0];
};

const initialValues = {
  date: getLocalDate(),
  hours: "",
  minutes: "",
  project_id: "",
  description: "",
};

const apiId = (value) =>
  /^\d+$/.test(String(value)) ? Number(value) : String(value);

export default function AddTask() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [validDates, setValidDates] = useState([]);
  const {
    projectOptions,
    projectOptionsLoading,
    projectOptionsError,
  } = useSelector((state) => state.projects);
  const { creating } = useSelector((state) => state.tasks);

  const projects = useMemo(
    () =>
      projectOptions
        .map((project) => {
          const id = project.id ?? project.project_id;
          const name =
            project.name ||
            project.project_name ||
            project.title ||
            "Unnamed project";

          return id === undefined || id === null
            ? null
            : { id: String(id), name };
        })
        .filter(Boolean),
    [projectOptions],
  );

  useEffect(() => {
    dispatch(clearTaskStatus());
    dispatch(fetchProjectOptions({ page: 1, per_page: 100 }));
    dispatch(fetchValidTaskDates())
      .unwrap()
      .then(setValidDates)
      .catch(() => setValidDates([]));
  }, [dispatch]);

  useEffect(() => {
    if (projectOptionsError) {
      showToast({
        type: "error",
        title: "Unable to load projects",
        message: projectOptionsError,
      });
    }
  }, [projectOptionsError, showToast]);

  const formik = useFormik({
    initialValues,
    validationSchema: taskValidationSchema,
    onSubmit: async (values, { resetForm }) => {
      const payload = {
        date: values.date,
        minutes: Number(values.hours) * 60 + Number(values.minutes),
        project_id: apiId(values.project_id),
        description: values.description.trim(),
      };

      if (payload.minutes < 1 || payload.minutes > 1440) {
        showToast({
          type: "error",
          title: "Invalid task duration",
          message: "Enter between 1 and 1440 minutes.",
        });
        return;
      }

      try {
        const response = await dispatch(createTask(payload)).unwrap();

        showToast({
          type: "success",
          title: "Task added",
          message: response?.message || "Task added successfully.",
        });
        resetForm({
          values: { ...initialValues, date: getLocalDate() },
        });
      } catch (error) {
        showToast({
          type: "error",
          title: "Unable to add task",
          message:
            typeof error === "string" ? error : "Failed to add task.",
        });
      }
    },
  });

  const fieldError = (field) =>
    formik.touched[field] && formik.errors[field] ? (
      <p className="mt-1.5 text-xs text-danger">{formik.errors[field]}</p>
    ) : null;

  return (
    <div className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 sm:pt-20 lg:px-8 lg:pt-8">
      <header className="mb-6">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <span>Trigvent</span>
          <span className="text-neutral-300">/</span>
          <span>Tasks</span>
          <span className="text-neutral-300">/</span>
          <span className="text-brand-teal">Add Task</span>
        </div>

        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <ListTodo size={23} />
          </span>
          Add Task
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Record your work activity and assign it to a project.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        <div className="border-b border-border-default bg-surface-subtle/70 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
              <ListTodo size={20} />
            </span>
            <div>
              <h2 className="text-base font-semibold text-brand-navy">
                Task Details
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                Enter the date, time and work description.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={formik.handleSubmit} noValidate>
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 p-5 sm:p-6 lg:p-7">
            <div>
              <label
                htmlFor="taskDate"
                className="mb-2 block text-sm font-medium text-text-secondary"
              >
                Date <span className="ml-1 text-danger">*</span>
              </label>
              <input
                id="taskDate"
                name="date"
                type="date"
                value={formik.values.date}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                max={
                  validDates.length
                    ? [...validDates].sort().at(-1)
                    : getLocalDate()
                }
                min={
                  validDates.length
                    ? [...validDates].sort()[0]
                    : undefined
                }
                className={inputClass}
              />
              {fieldError("date")}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-text-secondary">
                Time <span className="ml-1 text-danger">*</span>
              </label>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <select
                    name="hours"
                    aria-label="Hours"
                    value={formik.values.hours}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    className={inputClass}
                  >
                    <option value="">Select Hours</option>
                    {Array.from({ length: 25 }, (_, hour) => (
                      <option key={hour} value={hour}>
                        {String(hour).padStart(2, "0")}
                      </option>
                    ))}
                  </select>
                  {fieldError("hours")}
                </div>
                <div>
                  <select
                    name="minutes"
                    aria-label="Minutes"
                    value={formik.values.minutes}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    className={inputClass}
                  >
                    <option value="">Select Minutes</option>
                    {[0, 15, 30, 45].map((minute) => (
                      <option key={minute} value={minute}>
                        {String(minute).padStart(2, "0")}
                      </option>
                    ))}
                  </select>
                  {fieldError("minutes")}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="project_id"
                className="mb-2 block text-sm font-medium text-text-secondary"
              >
                Select Project <span className="ml-1 text-danger">*</span>
              </label>
              <select
                id="project_id"
                name="project_id"
                value={formik.values.project_id}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                disabled={projectOptionsLoading || Boolean(projectOptionsError)}
                className={inputClass}
              >
                <option value="">
                  {projectOptionsLoading ? "Loading projects..." : "Select Project"}
                </option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
              {fieldError("project_id")}
            </div>

            <div>
              <label
                htmlFor="description"
                className="mb-2 block text-sm font-medium text-text-secondary"
              >
                Task Description <span className="ml-1 text-danger">*</span>
              </label>
              <textarea
                id="description"
                name="description"
                rows={6}
                value={formik.values.description}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Describe your task here..."
                className={`${inputClass} resize-y`}
              />
              {fieldError("description")}
            </div>
          </div>

          <div className="flex justify-end border-t border-border-default px-5 py-4 sm:px-7">
            <button
              type="submit"
              disabled={creating || projectOptionsLoading}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-teal-dark focus:outline-none focus:ring-4 focus:ring-brand-teal/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creating ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Send size={17} />
              )}
              {creating ? "Adding Task..." : "Add Task"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
