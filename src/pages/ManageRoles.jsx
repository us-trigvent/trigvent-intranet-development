import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Loader2, Save, ShieldCheck } from "lucide-react";
import Button from "../components/common/Button";
import { useToast } from "../components/ToastProvider";
import { fetchEmployees } from "../redux/actions/employeeActions";
import {
  fetchAssignableRoles,
  updateEmployeeRole,
} from "../redux/actions/roleActions";

const isTrue = (value) =>
  value === true || value === 1 || ["1", "true"].includes(String(value).toLowerCase());

const readDisplayValue = (value) => {
  if (value && typeof value === "object") {
    return value.name || value.label || value.title || value.id || "—";
  }
  return value || "—";
};

const formatRoleLabel = (value) => {
  const label = String(readDisplayValue(value));
  if (label.toLowerCase() === "hr") return "HR";
  return `${label.charAt(0).toUpperCase()}${label.slice(1)}`;
};

const readEmployeeName = (employee) =>
  employee.name ||
  [employee.first_name, employee.last_name].filter(Boolean).join(" ") ||
  "Unnamed employee";

export default function ManageRoles() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const { records, loading: employeesLoading, error: employeesError } =
    useSelector((state) => state.employees);
  const currentUser = useSelector((state) => state.auth.user);
  const currentUserId = currentUser?.id;
  const [roles, setRoles] = useState([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [rolesError, setRolesError] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const employeeRequest = dispatch(
      fetchEmployees({ page: 1, per_page: 100 })
    );
    let active = true;
    const rolesRequest = dispatch(fetchAssignableRoles());

    rolesRequest
      .unwrap()
      .then((result) => {
        if (active) setRoles(result);
      })
      .catch((error) => {
        if (active) {
          setRolesError(
            typeof error === "string" ? error : "Failed to load assignable roles."
          );
        }
      })
      .finally(() => {
        if (active) setRolesLoading(false);
      });

    return () => {
      active = false;
      employeeRequest.abort();
      rolesRequest.abort();
    };
  }, [dispatch]);

  const eligibleEmployees = useMemo(
    () =>
      records.filter((employee) => {
        const id = employee.id ?? employee.user_id;
        const isCurrentUser =
          currentUserId != null && String(id) === String(currentUserId);
        const isAdmin = Number(employee.role) === 0;
        const isInactive = employee.status != null && Number(employee.status) === 0;

        return (
          id != null &&
          !isCurrentUser &&
          !isAdmin &&
          !isInactive &&
          !isTrue(employee.is_archive) &&
          !isTrue(employee.is_intern)
        );
      }),
    [currentUserId, records]
  );
  const selectedEmployee =
    eligibleEmployees.find(
      (employee) =>
        String(employee.id ?? employee.user_id) === String(selectedEmployeeId)
    ) || eligibleEmployees[0] || null;
  const effectiveRole = selectedRole || String(selectedEmployee?.role ?? "");
  const currentRoleLabel = formatRoleLabel(
    selectedEmployee
      ? selectedEmployee.role_label ||
        roles.find(
          (role) => String(role.id) === String(selectedEmployee.role)
        )?.label ||
        selectedEmployee.role
      : "—"
  );

  const handleEmployeeChange = (event) => {
    const employee = eligibleEmployees.find(
      (item) =>
        String(item.id ?? item.user_id) === String(event.target.value)
    );
    setSelectedEmployeeId(event.target.value);
    setSelectedRole(String(employee?.role ?? ""));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedEmployee || !effectiveRole) return;

    setSaving(true);
    try {
      const response = await dispatch(
        updateEmployeeRole({
          employeeId: selectedEmployee.id ?? selectedEmployee.user_id,
          role: effectiveRole,
        })
      ).unwrap();

      setSelectedRole(String(response?.data?.role ?? effectiveRole));
      showToast({
        type: "success",
        title: "Role updated",
        message:
          response?.message ||
          `Role updated for ${readEmployeeName(selectedEmployee)}.`,
      });
      dispatch(fetchEmployees({ page: 1, per_page: 100 }));
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to update role",
        message:
          typeof error === "string"
            ? error
            : "Failed to update employee role.",
      });
    } finally {
      setSaving(false);
    }
  };

  const loading = employeesLoading || rolesLoading;
  const loadError = employeesError || rolesError;

  return (
    <div className="min-h-screen space-y-5 bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <header>
        <p className="mb-2 text-xs font-medium text-neutral-500">
          Trigvent / Administration / Manage Roles
        </p>
        <h1 className="flex items-center gap-3 text-2xl font-semibold text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <ShieldCheck size={23} />
          </span>
          Manage Roles
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Assign application roles to eligible employees.
        </p>
      </header>

      {loadError && (
        <div
          className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
          role="alert"
        >
          {loadError}
        </div>
      )}

      <section className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="rounded-2xl border border-border-default bg-white p-5 shadow-sm">
          <label
            htmlFor="employee"
            className="mb-2 block text-sm font-medium text-text-secondary"
          >
            Employee
          </label>
          <select
            id="employee"
            value={selectedEmployee ? String(selectedEmployee.id ?? selectedEmployee.user_id) : ""}
            onChange={handleEmployeeChange}
            disabled={loading || eligibleEmployees.length === 0}
            className="w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10 disabled:cursor-not-allowed disabled:bg-surface-muted"
          >
            {eligibleEmployees.length === 0 && (
              <option value="">
                {loading ? "Loading employees..." : "No eligible employees"}
              </option>
            )}
            {eligibleEmployees.map((employee) => {
              const id = employee.id ?? employee.user_id;
              return (
                <option key={id} value={id}>
                  {readEmployeeName(employee)}
                </option>
              );
            })}
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border-default bg-white shadow-sm">
          <div className="bg-brand-navy px-5 py-3 text-sm font-semibold text-white">
            Employee Details
          </div>
          {loading && !selectedEmployee ? (
            <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-neutral-500">
              <Loader2 size={18} className="animate-spin text-brand-teal" />
              Loading employees and roles...
            </div>
          ) : selectedEmployee ? (
            <>
              <dl className="grid gap-4 p-5 md:grid-cols-2">
                <div>
                  <dt className="text-xs text-neutral-500">Employee ID</dt>
                  <dd className="mt-1 font-medium text-brand-navy">
                    {selectedEmployee.employee_code ||
                      selectedEmployee.id ||
                      selectedEmployee.user_id}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Name</dt>
                  <dd className="mt-1 font-medium text-brand-navy">
                    {readEmployeeName(selectedEmployee)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Email</dt>
                  <dd className="mt-1 font-medium text-text-secondary">
                    {selectedEmployee.email || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Department</dt>
                  <dd className="mt-1 font-medium text-text-secondary">
                    {readDisplayValue(selectedEmployee.department)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Designation</dt>
                  <dd className="mt-1 font-medium text-text-secondary">
                    {readDisplayValue(
                      selectedEmployee.designation ||
                        selectedEmployee.designation_name
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Current Role</dt>
                  <dd className="mt-1 font-medium text-text-secondary">
                    {currentRoleLabel}
                  </dd>
                </div>
              </dl>
              <form onSubmit={handleSubmit} className="border-t border-border-default p-5">
                <label
                  htmlFor="role"
                  className="mb-2 block text-sm font-medium text-text-secondary"
                >
                  Change Role
                </label>
                <select
                  id="role"
                  value={effectiveRole}
                  onChange={(event) => setSelectedRole(event.target.value)}
                  disabled={rolesLoading || roles.length === 0 || saving}
                  className="w-full max-w-md rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10 disabled:cursor-not-allowed disabled:bg-surface-muted"
                >
                  {roles.length === 0 && (
                    <option value="">
                      {rolesLoading ? "Loading roles..." : "No assignable roles"}
                    </option>
                  )}
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.label}
                    </option>
                  ))}
                </select>
                <div>
                  <Button
                    type="submit"
                    disabled={saving || loading || roles.length === 0 || !selectedEmployee}
                    className="mt-5"
                  >
                    {saving ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Save size={17} />
                    )}
                    {saving ? "Updating..." : "Update Role"}
                  </Button>
                </div>
              </form>
            </>
          ) : (
            <div className="p-5 text-sm text-neutral-500">
              Select an eligible employee to manage their role.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
