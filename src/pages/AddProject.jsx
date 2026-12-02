import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useFormik } from "formik";
import { BriefcaseBusiness, FolderPlus, Loader2, Send } from "lucide-react";

import MultiSelectDropdown from "../components/common/MultiSelectDropdown";
import { useToast } from "../components/ToastProvider";
import { fetchEmployees } from "../redux/actions/employeeActions";
import { fetchCurrencies, fetchProjectTags } from "../redux/actions/lookupActions";
import { createProject } from "../redux/actions/projectActions";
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
  const { showToast } = useToast();
  const { creating } = useSelector((state) => state.projects);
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
  }, [dispatch]);

  const formik = useFormik({
    initialValues,
    validationSchema: projectValidationSchema,
    onSubmit: async (values, { resetForm }) => {
      const result = await dispatch(
        createProject({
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
        }),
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
          <span className="text-brand-teal">Add Project</span>
        </div>

        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <BriefcaseBusiness size={23} />
          </span>
          Add Project
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Create a project and assign its commercial and delivery details.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        <div className="border-b border-border-default bg-surface-subtle/70 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
              <FolderPlus size={20} />
            </span>
            <div>
              <h2 className="text-base font-semibold text-brand-navy">Project Information</h2>
              <p className="mt-1 text-sm text-neutral-500">Enter the project and client details.</p>
            </div>
          </div>
        </div>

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

          <div className="flex justify-end border-t border-border-default px-5 py-4 sm:px-7">
            <button
              type="submit"
              disabled={creating || formik.isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-teal-dark focus:outline-none focus:ring-4 focus:ring-brand-teal/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creating ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
              {creating ? "Adding Project..." : "Add Project"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
