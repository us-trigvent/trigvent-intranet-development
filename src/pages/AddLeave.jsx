import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  CalendarPlus,
  UserRound,
  Users,
  CalendarDays,
  FileText,
  Send,
  Info,
} from "lucide-react";
import MultiSelectDropdown from "../components/common/MultiSelectDropdown";
import { useToast } from "../components/ToastProvider";
import { fetchEmployees } from "../redux/actions/employeeActions";
import {
  fetchLeaveCategories,
  fetchLeaveManagers,
  fetchLeaveTypes,
} from "../redux/actions/lookupActions";
import {
  submitLeaveRequest,
  submitMyLeaveRequest,
} from "../redux/actions/leaveActions";
import { clearLeaveStatus } from "../redux/slices/leaveSlice";
import { isHrOrAdminUser } from "../utils/roleAccess";

const today = () => {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

const tomorrow = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

const initialForm = {
  employee: "",
  managers: [],
  leaveCategory: "",
  leaveType: "",
  fromDate: today(),
  toDate: today(),
  reason: "",
  internalComments: "",
};

const inputClass =
  "w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none transition placeholder:text-neutral-400 focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10 disabled:cursor-not-allowed disabled:bg-surface-muted";

const apiId = (value) =>
  /^\d+$/.test(String(value)) ? Number(value) : String(value);

function FormField({ label, required, error, children }) {
  return (
    <div className="min-w-0">
      <label className="mb-2 block text-sm font-medium text-text-secondary">
        {label}
        {required && <span className="ml-1 text-danger">*</span>}
      </label>

      {children}

      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}

function SelectField({
  value,
  onChange,
  options,
  placeholder,
  loading,
  disabled,
}) {
  return (
    <select
      value={value}
      onChange={onChange}
      disabled={loading || disabled}
      className={inputClass}
    >
      <option value="">{loading ? "Loading..." : placeholder}</option>
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.name}
        </option>
      ))}
    </select>
  );
}

function MyLeaveApplicationForm() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [form, setForm] = useState({
    managers: [],
    leaveCategory: "",
    leaveType: "",
    fromDate: tomorrow(),
    toDate: tomorrow(),
    reason: "",
  });
  const [errors, setErrors] = useState({});
  const { leaveManagers, leaveCategories, leaveTypes } = useSelector(
    (state) => state.lookups,
  );
  const { submitting } = useSelector((state) => state.leaves);

  useEffect(() => {
    dispatch(clearLeaveStatus());
    dispatch(fetchLeaveManagers());
    dispatch(fetchLeaveCategories());
    dispatch(fetchLeaveTypes());
  }, [dispatch]);

  useEffect(() => {
    const failures = [
      leaveManagers.error && `Managers: ${leaveManagers.error}`,
      leaveCategories.error && `Leave categories: ${leaveCategories.error}`,
      leaveTypes.error && `Leave types: ${leaveTypes.error}`,
    ].filter(Boolean);

    if (failures.length > 0) {
      showToast({
        type: "error",
        title: "Unable to load leave form data",
        message: failures.join(" "),
      });
    }
  }, [
    leaveCategories.error,
    leaveManagers.error,
    leaveTypes.error,
    showToast,
  ]);

  const managers = leaveManagers.records;
  const categories = leaveCategories.records;
  const types = leaveTypes.records;
  const loading = {
    managers: leaveManagers.loading,
    categories: leaveCategories.loading,
    types: leaveTypes.loading,
  };
  const loadErrors = {
    managers: leaveManagers.error,
    categories: leaveCategories.error,
    types: leaveTypes.error,
  };

  const updateField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const validateForm = () => {
    const nextErrors = {};
    if (form.managers.length === 0) {
      nextErrors.managers = "Please select at least one manager.";
    }
    if (!form.leaveCategory) {
      nextErrors.leaveCategory = "Please select a leave category.";
    }
    if (!form.leaveType) {
      nextErrors.leaveType = "Please select a leave type.";
    }
    if (!form.fromDate) nextErrors.fromDate = "Please select a start date.";
    if (!form.toDate) nextErrors.toDate = "Please select an end date.";
    if (form.fromDate && form.fromDate <= today()) {
      nextErrors.fromDate =
        "Employees can apply for leave only for future dates.";
    }
    if (form.toDate && form.toDate <= today()) {
      nextErrors.toDate =
        "Employees can apply for leave only for future dates.";
    }
    if (form.fromDate && form.toDate && form.toDate < form.fromDate) {
      nextErrors.toDate = "End date cannot be earlier than the start date.";
    }
    if (!form.reason.trim()) {
      nextErrors.reason = "Please provide a reason for leave.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validateForm()) return;

    const selectedManagers = managers.filter((manager) =>
      form.managers.includes(String(manager.id)),
    );
    const selectedLeaveType = types.find(
      (type) => String(type.id) === form.leaveType,
    );
    const payload = {
      leave_type: selectedLeaveType?.name.toLowerCase() || form.leaveType,
      ...(form.fromDate === form.toDate ? { singledate: form.fromDate } : {}),
      from_date: form.fromDate,
      to_date: form.toDate,
      reason: form.reason.trim(),
      leave_category:
        categories.find(
          (category) => String(category.id) === form.leaveCategory,
        )?.name || form.leaveCategory,
      managers: selectedManagers.map((manager) => apiId(manager.id)),
      manager_ids: selectedManagers.map((manager) =>
        apiId(manager.managerId),
      ),
    };

    dispatch(clearLeaveStatus());
    try {
      const response = await dispatch(submitMyLeaveRequest(payload)).unwrap();
      showToast({
        type: "success",
        title: "Leave application submitted",
        message:
          response?.message || "Leave application submitted successfully.",
      });
      setForm({
        managers: [],
        leaveCategory: "",
        leaveType: "",
        fromDate: tomorrow(),
        toDate: tomorrow(),
        reason: "",
      });
      setErrors({});
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to submit leave application",
        message:
          typeof error === "string"
            ? error
            : "Unable to submit the leave application.",
      });
    }
  };

  return (
    <div className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <header className="mb-6">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <span>Trigvent</span>
          <span className="text-neutral-300">/</span>
          <span>Leave Management</span>
          <span className="text-neutral-300">/</span>
          <span className="text-brand-teal">Apply Leave</span>
        </div>
        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <CalendarPlus size={23} />
          </span>
          Apply Leave
        </h1>
      </header>

      <section className="rounded-2xl border border-border-default/80 bg-white p-5 shadow-sm sm:p-7">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-6">
            <div className="lg:col-span-2">
              <FormField label="Managers" required error={errors.managers}>
                <MultiSelectDropdown
                  id="self-leave-managers"
                  labelId="self-leave-managers-label"
                  options={managers}
                  values={form.managers}
                  onChange={(value) => updateField("managers", value)}
                  placeholder={
                    loading.managers ? "Loading managers..." : "Select Managers"
                  }
                  loading={loading.managers}
                  disabled={Boolean(loadErrors.managers)}
                />
                <span id="self-leave-managers-label" className="sr-only">
                  Select managers
                </span>
              </FormField>
            </div>
            <div className="lg:col-span-2">
              <FormField
                label="Leave Category"
                required
                error={errors.leaveCategory}
              >
                <SelectField
                  value={form.leaveCategory}
                  onChange={(event) =>
                    updateField("leaveCategory", event.target.value)
                  }
                  options={categories}
                  placeholder="Select leave category"
                  loading={loading.categories}
                  disabled={Boolean(loadErrors.categories)}
                />
              </FormField>
            </div>
            <div className="lg:col-span-2">
              <FormField label="Leave Type" required error={errors.leaveType}>
                <SelectField
                  value={form.leaveType}
                  onChange={(event) =>
                    updateField("leaveType", event.target.value)
                  }
                  options={types}
                  placeholder="Select leave type"
                  loading={loading.types}
                  disabled={Boolean(loadErrors.types)}
                />
              </FormField>
            </div>
            <div className="lg:col-span-3">
              <FormField label="From" required error={errors.fromDate}>
                <input
                  type="date"
                  value={form.fromDate}
                  onChange={(event) =>
                    updateField("fromDate", event.target.value)
                  }
                  min={tomorrow()}
                  max={form.toDate || undefined}
                  className={inputClass}
                />
              </FormField>
            </div>
            <div className="lg:col-span-3">
              <FormField label="To" required error={errors.toDate}>
                <input
                  type="date"
                  value={form.toDate}
                  onChange={(event) =>
                    updateField("toDate", event.target.value)
                  }
                  min={form.fromDate > tomorrow() ? form.fromDate : tomorrow()}
                  className={inputClass}
                />
              </FormField>
            </div>
            <div className="lg:col-span-6">
              <FormField label="Reason" required error={errors.reason}>
                <textarea
                  rows={5}
                  maxLength={255}
                  value={form.reason}
                  onChange={(event) =>
                    updateField("reason", event.target.value)
                  }
                  placeholder="Reason for leave..."
                  className={`${inputClass} resize-y`}
                />
              </FormField>
            </div>
          </div>
          <div className="mt-6 flex justify-center">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-w-48 items-center justify-center gap-2 rounded-lg bg-sky-500 px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={17} />
              {submitting ? "Applying..." : "Apply Leave"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function ManagementLeaveForm() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const {
    records: employeeRecords = [],
    loading: employeesLoading,
    error: employeesError,
  } = useSelector((state) => state.employees);
  const {
    leaveManagers,
    leaveCategories,
    leaveTypes,
  } = useSelector((state) => state.lookups);
  const { submitting } = useSelector((state) => state.leaves);

  useEffect(() => {
    dispatch(clearLeaveStatus());
    dispatch(fetchEmployees({ page: 1, per_page: 100 }));
    dispatch(fetchLeaveManagers());
    dispatch(fetchLeaveCategories());
    dispatch(fetchLeaveTypes());
  }, [dispatch]);

  useEffect(() => {
    const failures = [
      employeesError && `Employees: ${employeesError}`,
      leaveManagers.error && `Managers: ${leaveManagers.error}`,
      leaveCategories.error && `Leave categories: ${leaveCategories.error}`,
      leaveTypes.error && `Leave types: ${leaveTypes.error}`,
    ].filter(Boolean);

    if (failures.length > 0) {
      showToast({
        type: "error",
        title: "Unable to load leave form data",
        message: failures.join(" "),
      });
    }
  }, [
    employeesError,
    leaveCategories.error,
    leaveManagers.error,
    leaveTypes.error,
    showToast,
  ]);

  const employees = employeeRecords
    .map((employee) => {
      const id = employee.id ?? employee.employee_id;
      const name =
        employee.name ||
        employee.full_name ||
        employee.employee_name ||
        [employee.first_name, employee.last_name].filter(Boolean).join(" ") ||
        "Unnamed employee";
      const code = employee.employee_code || employee.code;

      return id === undefined || id === null
        ? null
        : {
            id: String(id),
            name: code ? `${name} — ${code}` : name,
          };
    })
    .filter(Boolean);

  const managers = leaveManagers.records;
  const categories = leaveCategories.records;
  const types = leaveTypes.records;
  const loading = {
    employees: employeesLoading,
    managers: leaveManagers.loading,
    categories: leaveCategories.loading,
    types: leaveTypes.loading,
  };
  const loadErrors = {
    employees: employeesError,
    managers: leaveManagers.error,
    categories: leaveCategories.error,
    types: leaveTypes.error,
  };

  const updateField = (name, value) => {
    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setErrors((current) => ({
      ...current,
      [name]: "",
      ...(name === "fromDate" || name === "toDate"
        ? { fromDate: "", toDate: "" }
        : {}),
    }));

  };

  const validateForm = () => {
    const nextErrors = {};

    if (!form.employee) nextErrors.employee = "Please select an employee.";
    if (form.managers.length === 0) {
      nextErrors.managers = "Please select at least one manager.";
    }
    if (!form.leaveCategory) {
      nextErrors.leaveCategory = "Please select a leave category.";
    }
    if (!form.leaveType) {
      nextErrors.leaveType = "Please select a leave type.";
    }
    if (!form.fromDate) nextErrors.fromDate = "Please select a start date.";
    if (!form.toDate) nextErrors.toDate = "Please select an end date.";
    if (form.fromDate && form.toDate && form.toDate < form.fromDate) {
      nextErrors.toDate = "End date cannot be earlier than start date.";
    }
    if (!form.reason.trim()) {
      nextErrors.reason = "Please provide a reason for leave.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    const selectedManagers = managers.filter((manager) =>
      form.managers.includes(String(manager.id))
    );
    const selectedLeaveType = types.find(
      (type) => String(type.id) === form.leaveType
    );
    const payload = {
      employee_id: apiId(form.employee),
      employee: 1,
      leave_type: selectedLeaveType?.name.toLowerCase() || form.leaveType,
      singledate: form.fromDate,
      from_date: form.fromDate,
      to_date: form.toDate,
      reason: form.reason.trim(),
      leave_category:
        categories.find(
          (category) => String(category.id) === form.leaveCategory
        )?.name || form.leaveCategory,
      managers: selectedManagers.map((manager) => apiId(manager.id)),
      manager_ids: selectedManagers.map((manager) =>
        apiId(manager.managerId)
      ),
      comments: form.internalComments.trim(),
      status: "approved",
    };

    dispatch(clearLeaveStatus());

    try {
      const response = await dispatch(submitLeaveRequest(payload)).unwrap();

      showToast({
        type: "success",
        title: "Leave request submitted",
        message:
          response?.message || "Leave request submitted successfully.",
      });
      setForm({ ...initialForm, fromDate: today(), toDate: today() });
      setErrors({});
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to submit leave request",
        message:
          typeof error === "string"
            ? error
            : "Unable to submit the leave request.",
      });
    }
  };

  return (
    <div className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 sm:pt-20 lg:px-8 lg:pt-8">
      <header className="mb-6">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <span>Trigvent</span>
          <span className="text-neutral-300">/</span>
          <span>Leave Management</span>
          <span className="text-neutral-300">/</span>
          <span className="text-brand-teal">Add Leave</span>
        </div>

        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <CalendarPlus size={23} />
          </span>
          Add Leave
        </h1>

        <p className="mt-2 text-sm text-neutral-500">
          Apply for a new leave and provide the required details.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        <div className="border-b border-border-default bg-surface-subtle/70 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
              <FileText size={20} />
            </span>

            <div>
              <h2 className="text-base font-semibold text-brand-navy">
                Leave Information
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                Enter the employee, dates and leave details.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 p-5 sm:p-6 lg:grid-cols-2 lg:p-7">
            <FormField
              label="Employee"
              required
              error={errors.employee}
            >
              <div className="relative">
                <UserRound
                  size={17}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                />
                <select
                  value={form.employee}
                  onChange={(event) =>
                    updateField("employee", event.target.value)
                  }
                  disabled={loading.employees || Boolean(loadErrors.employees)}
                  className={`${inputClass} pl-10`}
                >
                  <option value="">
                    {loading.employees ? "Loading employees..." : "Select employee"}
                  </option>
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.name}
                    </option>
                  ))}
                </select>
              </div>
            </FormField>

            <FormField
              label="Managers"
              required
              error={errors.managers}
            >
              <div className="relative">
                <Users
                  size={17}
                  className="pointer-events-none absolute left-3 top-3 z-10 text-neutral-400"
                />
                <div className="pl-8">
                  <MultiSelectDropdown
                    id="leave-managers"
                    labelId="leave-managers-label"
                    options={managers}
                    values={form.managers}
                    onChange={(value) => updateField("managers", value)}
                    placeholder={
                      loading.managers ? "Loading managers..." : "Select managers"
                    }
                    loading={loading.managers}
                    disabled={Boolean(loadErrors.managers)}
                  />
                </div>
                <span id="leave-managers-label" className="sr-only">
                  Select managers
                </span>
              </div>
              <p className="mt-1.5 text-xs text-neutral-400">
                Select one or more managers to review this request.
              </p>
            </FormField>

            <FormField
              label="Leave Category"
              required
              error={errors.leaveCategory}
            >
              <SelectField
                value={form.leaveCategory}
                onChange={(event) =>
                  updateField("leaveCategory", event.target.value)
                }
                options={categories}
                placeholder="Select leave category"
                loading={loading.categories}
                disabled={Boolean(loadErrors.categories)}
              />
            </FormField>

            <FormField
              label="Leave Type"
              required
              error={errors.leaveType}
            >
              <SelectField
                value={form.leaveType}
                onChange={(event) => updateField("leaveType", event.target.value)}
                options={types}
                placeholder="Select leave type"
                loading={loading.types}
                disabled={Boolean(loadErrors.types)}
              />
            </FormField>

            <FormField label="From Date" required error={errors.fromDate}>
              <div className="relative">
                <CalendarDays
                  size={17}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                />
                <input
                  type="date"
                  value={form.fromDate}
                  onChange={(event) =>
                    updateField("fromDate", event.target.value)
                  }
                  max={form.toDate || undefined}
                  className={`${inputClass} pl-10`}
                />
              </div>
            </FormField>

            <FormField label="To Date" required error={errors.toDate}>
              <div className="relative">
                <CalendarDays
                  size={17}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                />
                <input
                  type="date"
                  value={form.toDate}
                  min={form.fromDate || undefined}
                  onChange={(event) => updateField("toDate", event.target.value)}
                  className={`${inputClass} pl-10`}
                />
              </div>
            </FormField>

            <div className="lg:col-span-2">
              <FormField label="Reason" required error={errors.reason}>
                <textarea
                  rows={4}
                  value={form.reason}
                  onChange={(event) => updateField("reason", event.target.value)}
                  placeholder="Explain why you are applying for leave..."
                  className={`${inputClass} resize-y`}
                />
              </FormField>
            </div>

            <div className="lg:col-span-2">
              <FormField label="Internal Comments (HR/Admin only)">
                <textarea
                  rows={3}
                  value={form.internalComments}
                  onChange={(event) =>
                    updateField("internalComments", event.target.value)
                  }
                  placeholder="Optional notes for HR/Admin..."
                  className={`${inputClass} resize-y`}
                />
              </FormField>

              <div className="mt-3 flex items-start gap-2 rounded-xl border border-border-light bg-surface-subtle p-3">
                <Info
                  size={17}
                  className="mt-0.5 shrink-0 text-brand-teal"
                />
                <p className="text-xs leading-5 text-neutral-500">
                  Internal comments should be used for administrative notes and
                  must not be exposed to employees.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse justify-between gap-3 border-t border-border-light px-5 py-4 sm:flex-row sm:items-center sm:px-7">
            <p className="text-xs text-neutral-400">
              Fields marked with * are required.
            </p>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-teal-dark focus:outline-none focus:ring-4 focus:ring-brand-teal/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={16} />
              {submitting ? "Submitting..." : "Add Leave"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function AddLeave() {
  const user = useSelector((state) => state.auth.user);
  return isHrOrAdminUser(user) ? <ManagementLeaveForm /> : <MyLeaveApplicationForm />;
}
