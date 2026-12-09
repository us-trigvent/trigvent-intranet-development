import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useFormik } from "formik";
import {
  ArrowLeft,
  BriefcaseBusiness,
  FolderPlus,
  Loader2,
  Send,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import axiosInstance from "../api/axiosInstance";
import Button from "../components/common/Button";
import MultiSelectDropdown from "../components/common/MultiSelectDropdown";
import { useToast } from "../components/ToastProvider";
import { fetchEmployees } from "../redux/actions/employeeActions";
import { fetchCurrencies, fetchProjectTags } from "../redux/actions/lookupActions";
import { createProject, fetchProjectById } from "../redux/actions/projectActions";
import {
  clearProjectStatus,
  clearProjectError,
  clearProjectSuccess,
} from "../redux/slices/projectSlice";
import { projectValidationSchema } from "../validations/projectValidation";

const inputClass =
  "w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none transition placeholder:text-neutral-400 focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10 disabled:cursor-not-allowed disabled:bg-surface-muted";

const initialValues = {
  projectName: "",
  clientCode: "",
  description: "",
  tags: [],
  po: "",
  teamMembers: [],
  salesManagers: [],
  currency: "",
  dealAmount: "",
  type: "",
};

const employeeId = (employee) => employee.id ?? employee.employee_id;

const employeeName = (employee) =>
  employee.employee_name ||
  employee.name ||
  employee.full_name ||
  [employee.first_name, employee.last_name].filter(Boolean).join(" ") ||
  "Unnamed employee";

const readFirstValue = (record, keys) => {
  for (const key of keys) {
    const value = record?.[key];
    if (
      value !== undefined &&
      value !== null &&
      value !== "" &&
      (!Array.isArray(value) || value.length > 0)
    ) {
      return value;
    }
  }
  return undefined;
};

const relationId = (value) => {
  if (value && typeof value === "object") {
    const relatedRecord =
      value.employee ||
      value.user ||
      value.sales_manager ||
      value.sales_assignee ||
      value.owner ||
      value;
    return (
      relatedRecord.id ??
      relatedRecord.employee_id ??
      relatedRecord.pivot?.employee_id ??
      relatedRecord.project_tag_id ??
      relatedRecord.tag_id ??
      relatedRecord.value
    );
  }
  return value;
};

const relationIds = (value) =>
  (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value])
    .map(relationId)
    .filter((id) => id !== undefined && id !== null)
    .map(String);

const employeeOptionId = (value, employees) => {
  const id = relationId(value);
  const matchById = employees.find(
    (employee) =>
      id !== undefined &&
      id !== null &&
      String(employeeId(employee)) === String(id),
  );
  if (matchById) return String(employeeId(matchById));

  const name =
    typeof value === "string" || typeof value === "number"
      ? String(value).trim().toLowerCase()
      : employeeName(
          value?.employee ||
            value?.user ||
            value?.sales_manager ||
            value?.sales_assignee ||
            value?.owner ||
            value ||
            {},
        )
          .replace(/^Unnamed employee$/, "")
          .trim()
          .toLowerCase();
  const matchByName = employees.find(
    (employee) => employeeName(employee).trim().toLowerCase() === name,
  );

  return matchByName
    ? String(employeeId(matchByName))
    : id === undefined || id === null
      ? ""
      : String(id);
};

const employeeOptionIds = (value, employees) =>
  (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value])
    .map((item) => employeeOptionId(item, employees))
    .filter(Boolean);

const getProjectFormValues = (project, employees) => {
  const owner = readFirstValue(project, [
    "po",
    "project_owner_id",
    "owner_id",
    "project_owner",
    "owner",
  ]);
  const currency = project.currency;
  const type = readFirstValue(project, ["type", "type_id"]);

  return {
    projectName: readFirstValue(project, ["name", "project_name"]) || "",
    clientCode: project.client_code || "",
    description: project.description || "",
    tags: relationIds(project.tags),
    po: employeeOptionId(owner, employees),
    teamMembers: employeeOptionIds(
      readFirstValue(project, [
        "assign_to",
        "assign_to_ids",
        "assignTo",
        "teamMembers",
        "team_members",
        "assignees",
      ]),
      employees,
    ),
    salesManagers: employeeOptionIds(
      readFirstValue(project, [
        "sales_assign_to",
        "sales_assign_to_ids",
        "salesAssignTo",
        "sales_assignees",
        "salesManagers",
        "sales_managers",
      ]),
      employees,
    ),
    currency:
      currency && typeof currency === "object"
        ? String(currency.code ?? currency.currency_code ?? currency.id ?? "")
        : String(currency ?? ""),
    dealAmount: project.deal_amount ?? "",
    type:
      type && typeof type === "object"
        ? String(type.id ?? type.value ?? "")
        : String(type ?? ""),
  };
};

const Field = ({ label, name, required, children, error }) => (
  <div>
    <label
      id={`${name}-label`}
      htmlFor={name}
      className="mb-2 block text-sm font-medium text-text-secondary"
    >
      {label}
      {required && <span className="ml-1 text-danger">*</span>}
    </label>
    {children}
    {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
  </div>
);

export default function AddProject() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { projectId } = useParams();
  const isEditing = Boolean(projectId);
  const { showToast } = useToast();
  const {
    creating,
    projectDetail,
    projectDetailLoading,
    projectDetailError,
  } = useSelector((state) => state.projects);
  const {
    records: employees,
    loading: employeesLoading,
    error: employeesError,
  } = useSelector((state) => state.employees);
  const { currencies, projectTags } = useSelector((state) => state.lookups);

  useEffect(() => {
    dispatch(clearProjectStatus());
    dispatch(fetchEmployees({ page: 1, per_page: 100 }));
    dispatch(fetchCurrencies());
    dispatch(fetchProjectTags());
    const projectRequest = projectId
      ? dispatch(fetchProjectById(projectId))
      : null;

    return () => projectRequest?.abort();
  }, [dispatch, projectId]);

  const formInitialValues =
    isEditing && projectDetail
      ? getProjectFormValues(projectDetail, employees)
      : initialValues;

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: formInitialValues,
    validationSchema: projectValidationSchema,
    onSubmit: async (values, { resetForm }) => {
      const payload = {
        name: values.projectName.trim(),
        client_code: values.clientCode.trim(),
        description: values.description.trim(),
        tags: values.tags,
        po: Number(values.po),
        assign_to: values.teamMembers.map(Number),
        sales_assign_to: values.salesManagers.map(Number),
        currency: values.currency,
        deal_amount: Number(values.dealAmount).toFixed(2),
        type: values.type,
      };

      if (isEditing) {
        try {
          const { data } = await axiosInstance.put(
            `/projects/${encodeURIComponent(projectId)}`,
            payload,
          );
          if (data?.success === false) {
            throw new Error(data.message || "Failed to update project.");
          }

          showToast({
            type: "success",
            title: "Project Updated",
            message: data?.message || "Project updated successfully.",
          });
          navigate("/projects/listing");
        } catch (requestError) {
          const responseData = requestError.response?.data;
          const validationMessage = responseData?.errors
            ? Object.values(responseData.errors).flat().filter(Boolean).join(" ")
            : "";

          showToast({
            type: "error",
            title: "Failed to Update Project",
            message:
              responseData?.message ||
              validationMessage ||
              requestError.message ||
              "Something went wrong while updating the project.",
          });
        }
        return;
      }

      const result = await dispatch(
        createProject(payload),
      );

      if (createProject.fulfilled.match(result)) {
        showToast({
          type: "success",
          title: "Project Added",
          message:
            result.payload?.message || "Project created successfully.",
        });
        resetForm();
      } else {
        showToast({
          type: "error",
          title: "Failed to Add Project",
          message:
            typeof result.payload === "string"
              ? result.payload
              : "Something went wrong while adding the project.",
        });
      }
    },
  });

  const handleChange = (event) => {
    dispatch(clearProjectError());
    dispatch(clearProjectSuccess());
    formik.handleChange(event);
  };

  const handleMultipleChange = (field, values) => {
    dispatch(clearProjectError());
    dispatch(clearProjectSuccess());
    formik.setFieldValue(field, values);
  };

  const fieldError = (name) =>
    formik.touched[name] ? formik.errors[name] : undefined;

  return (
    <div className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <header className="mb-6">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <span>Trigvent</span>
          <span className="text-neutral-300">/</span>
          <span>Projects</span>
          <span className="text-neutral-300">/</span>
          <span className="text-brand-teal">
            {isEditing ? "Edit Project" : "Add Project"}
          </span>
        </div>

        {isEditing && (
          <Button
            variant="outline"
            size="sm"
            className="mb-4"
            onClick={() => navigate("/projects/listing")}
          >
            <ArrowLeft size={16} />
            Project listing
          </Button>
        )}

        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <BriefcaseBusiness size={23} />
          </span>
          {isEditing ? "Edit Project" : "Add Project"}
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          {isEditing
            ? "Update the project's commercial and delivery details."
            : "Create a project and assign its commercial and delivery details."}
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        <div className="border-b border-border-default bg-surface-subtle/70 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
              <FolderPlus size={20} />
            </span>
            <div>
              <h2 className="text-base font-semibold text-brand-navy">
                Project Information
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                {isEditing
                  ? "Review and update the project and client details."
                  : "Enter the project and client details."}
              </p>
            </div>
          </div>
        </div>

        {isEditing &&
        (projectDetailLoading ||
          employeesLoading ||
          (!projectDetail && !projectDetailError)) ? (
          <div
            className="flex min-h-56 items-center justify-center gap-3 text-sm text-neutral-500"
            role="status"
          >
            <Loader2 size={20} className="animate-spin text-brand-teal" />
            Loading project...
          </div>
        ) : isEditing && projectDetailError ? (
          <div className="flex flex-wrap items-center justify-between gap-3 p-6">
            <p className="text-sm text-danger" role="alert">
              {projectDetailError}
            </p>
            <Button
              variant="outline"
              onClick={() => dispatch(fetchProjectById(projectId))}
            >
              Retry
            </Button>
          </div>
        ) : (
          <form onSubmit={formik.handleSubmit} noValidate>
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 p-5 sm:p-6 lg:grid-cols-2 lg:p-7">
            <Field label="Project Name" name="projectName" required error={fieldError("projectName")}>
              <input
                {...formik.getFieldProps("projectName")}
                id="projectName"
                onChange={handleChange}
                placeholder="Enter project name"
                className={inputClass}
              />
            </Field>

            <Field label="Client Code" name="clientCode" error={fieldError("clientCode")}>
              <input
                {...formik.getFieldProps("clientCode")}
                id="clientCode"
                onChange={handleChange}
                placeholder="Enter client code"
                className={inputClass}
              />
            </Field>

            <div className="lg:col-span-2">
              <Field label="Description" name="description" required error={fieldError("description")}>
                <textarea
                  {...formik.getFieldProps("description")}
                  id="description"
                  rows={4}
                  onChange={handleChange}
                  placeholder="Describe the project..."
                  className={`${inputClass} resize-y`}
                />
              </Field>
            </div>

            <div className="lg:col-span-2">
              <Field label="Tags" name="tags" error={projectTags.error || fieldError("tags")}>
                <MultiSelectDropdown
                  id="tags"
                  labelId="tags-label"
                  options={projectTags.records}
                  values={formik.values.tags}
                  onChange={(values) => handleMultipleChange("tags", values)}
                  placeholder="Select project tags"
                  loading={projectTags.loading}
                />
              </Field>
            </div>

            <Field label="Project Owner (PO)" name="po" required error={employeesError || fieldError("po")}>
              <select
                {...formik.getFieldProps("po")}
                id="po"
                onChange={handleChange}
                className={inputClass}
                disabled={employeesLoading}
              >
                <option value="">
                  {employeesLoading ? "Loading employees..." : "Select Project Owner"}
                </option>
                {employees.map((employee) => (
                  <option key={employeeId(employee)} value={employeeId(employee)}>
                    {employeeName(employee)}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Select Team Members" name="teamMembers" error={employeesError || fieldError("teamMembers")}>
              <MultiSelectDropdown
                id="teamMembers"
                labelId="teamMembers-label"
                options={employees.map((employee) => ({
                  id: employeeId(employee),
                  name: employeeName(employee),
                }))}
                values={formik.values.teamMembers}
                onChange={(values) => handleMultipleChange("teamMembers", values)}
                placeholder="Select team members"
                loading={employeesLoading}
              />
            </Field>

            <Field label="Select Sales Managers" name="salesManagers" required error={employeesError || fieldError("salesManagers")}>
              <MultiSelectDropdown
                id="salesManagers"
                labelId="salesManagers-label"
                options={employees.map((employee) => ({
                  id: employeeId(employee),
                  name: employeeName(employee),
                }))}
                values={formik.values.salesManagers}
                onChange={(values) => handleMultipleChange("salesManagers", values)}
                placeholder="Select sales managers"
                loading={employeesLoading}
              />
            </Field>

            <Field label="Currency" name="currency" required error={currencies.error || fieldError("currency")}>
              <select
                {...formik.getFieldProps("currency")}
                id="currency"
                onChange={handleChange}
                className={inputClass}
                disabled={currencies.loading}
              >
                <option value="">
                  {currencies.loading ? "Loading currencies..." : "Select Currency"}
                </option>
                {currencies.records.map((currency) => (
                  <option key={currency.id} value={currency.code || currency.id}>{currency.name}</option>
                ))}
              </select>
            </Field>

            <Field label="Deal Amount" name="dealAmount" required error={fieldError("dealAmount")}>
              <input
                {...formik.getFieldProps("dealAmount")}
                id="dealAmount"
                type="number"
                min="0"
                step="any"
                onChange={handleChange}
                placeholder="Enter deal amount"
                className={inputClass}
              />
            </Field>

            <Field label="Type" name="type" required error={fieldError("type")}>
              <select {...formik.getFieldProps("type")} id="type" onChange={handleChange} className={inputClass}>
                <option value="">Select Type</option>
                <option value="1">Fixed</option>
                <option value="2">Hourly</option>
              </select>
            </Field>
          </div>

          <div className="flex justify-end gap-3 border-t border-border-default px-5 py-4 sm:px-7">
            {isEditing && (
              <Button
                variant="outline"
                onClick={() => navigate("/projects/listing")}
              >
                Cancel
              </Button>
            )}
            <button
              type="submit"
              disabled={
                creating || formik.isSubmitting || projectDetailLoading
              }
              className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-teal-dark focus:outline-none focus:ring-4 focus:ring-brand-teal/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creating || formik.isSubmitting ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Send size={17} />
              )}
              {isEditing
                ? formik.isSubmitting
                  ? "Updating Project..."
                  : "Update Project"
                : creating
                  ? "Adding Project..."
                  : "Add Project"}
            </button>
          </div>
          </form>
        )}
      </section>
    </div>
  );
}
