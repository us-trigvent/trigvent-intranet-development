
import { useEffect, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

import { Eye, EyeOff, ShieldCheck, LoaderCircle } from "lucide-react";

import { useToast } from "../components/ToastProvider";

import {
  fetchEmployeeOptions,
  fetchDepartments,
  fetchDesignations,
} from "../redux/actions/lookupActions";

import {
  createBlacklistEntry,
  fetchBlacklistEntry,
  updateBlacklistEntry,
} from "../redux/actions/blacklistActions";

import { clearDesignations } from "../redux/slices/lookupSlice";

const initialForm = {
  entryMode: "new",
  entryType: "employee",
  employeeId: "",
  name: "",
  email: "",
  department: "",
  designation: "",
  date: new Date().toISOString().slice(0, 10),
  mobileNumber: "",
  referenceId: "",
  aadhar: "",
  pan: "",
  linkedin: "",
  reason: "",
};

const validationSchema = Yup.object({
  entryType: Yup.string().required("Record type is required."),
  entryMode: Yup.string().required("Entry type is required."),
  employeeId: Yup.string().when("entryMode", {
    is: "employee",
    then: (schema) => schema.required("Select an employee."),
    otherwise: (schema) => schema,
  }),
  name: Yup.string().when("entryMode", {
    is: "new",
    then: (schema) => schema.trim().required("Employee name is required."),
    otherwise: (schema) => schema,
  }),
  email: Yup.string()
    .trim()
    .email("Enter a valid email address.")
    .required("Email is required."),
  department: Yup.string().required("Department is required."),
  designation: Yup.string().required("Designation is required."),
  date: Yup.string().required("Date is required."),
  mobileNumber: Yup.string()
    .matches(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number.")
    .required("Mobile number is required."),
  referenceId: Yup.string().trim().required("Reference ID is required."),
  aadhar: Yup.string()
    .matches(/^\d{12}$/, "Enter a valid 12-digit Aadhaar number.")
    .required("Aadhaar number is required."),
  pan: Yup.string()
    .matches(/^[A-Z]{5}\d{4}[A-Z]$/, "Enter a valid PAN number.")
    .required("PAN number is required."),
  reason: Yup.string().trim().required("Reason is required."),
});

const inputClass =
  "w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none transition placeholder:text-neutral-400 focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10 disabled:cursor-not-allowed disabled:bg-surface-muted";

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
  onBlur,
  placeholder,
  options,
  disabled = false,
}) {
  return (
    <select
      value={String(value ?? "")}
      onChange={onChange}
      onBlur={onBlur}
      disabled={disabled}
      className={inputClass}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option
          key={typeof option === "string" ? option : option.id}
          value={typeof option === "string" ? option : String(option.id)}
        >
          {typeof option === "string" ? option : option.name}
        </option>
      ))}
    </select>
  );
}

const readEmployeeValue = (employee, keys) => {
  for (const key of keys) {
    const value = employee?.[key];

    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }

  return "";
};

// Supports arrays returned directly or inside common API response wrappers.
const extractOptions = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.records)) return response.records;
  if (Array.isArray(response?.data?.records)) return response.data.records;

  return [];
};

// Handles both object values and IDs.
const lookupId = (value, options = []) => {
  if (value && typeof value === "object") {
    value =
      value.id ??
      value.department_id ??
      value.designation_id ??
      value.value ??
      value.name;
  }

  if (value === undefined || value === null || value === "") {
    return "";
  }

  const stringValue = String(value);

  if (/^\d+$/.test(stringValue)) {
    return stringValue;
  }

  const matchedOption = options.find(
    (option) =>
      String(option?.name || "").toLowerCase() ===
      stringValue.toLowerCase()
  );

  return matchedOption?.id != null
    ? String(matchedOption.id)
    : "";
};

const isInternEmployee = (employee) =>
  ["1", "true", "intern"].includes(
    String(
      employee?.is_intern ??
        employee?.isIntern ??
        employee?.entry_type ??
        ""
    ).toLowerCase()
  );

export default function AddToBlacklist() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id } = useParams();
  const { showToast } = useToast();

  const isEditMode = Boolean(id);

  const blacklistState = useSelector((state) => state.blacklist);

  const employeeOptions = useSelector(
    (state) => state.lookups.employeeOptions
  );
  const employees = employeeOptions.records;
  const employeesLoading = employeeOptions.loading;
  const employeesError = employeeOptions.error;

  const creating = blacklistState.creating;
  const updating = blacklistState.updating;

  const { departments, designations } = useSelector(
    (state) => state.lookups
  );

  const [showAadhar, setShowAadhar] = useState(false);
  const [loadingRecord, setLoadingRecord] = useState(isEditMode);

  // Keep the record's designation available as an option in edit mode.
  const [selectedDesignation, setSelectedDesignation] = useState(null);

  const [selectedDepartment, setSelectedDepartment] = useState(null);

  const formik = useFormik({
    initialValues: initialForm,
    validationSchema,
    onSubmit: async (values) => {
      const payload = {
        entry_type: values.entryType,

        ...(values.entryMode === "employee" && !isEditMode
          ? {
              employee_id: /^\d+$/.test(values.employeeId)
                ? Number(values.employeeId)
                : values.employeeId,
            }
          : {}),

        name: values.name.trim(),
        email: values.email.trim(),
        department: Number(values.department),
        designation: Number(values.designation),
        date: values.date,
        mobile_no: values.mobileNumber,
        reference_id: values.referenceId.trim(),
        aadhar: values.aadhar,
        pan: values.pan.toUpperCase(),
        linkedin: values.linkedin.trim(),
        reason: values.reason.trim(),
      };

      try {
        let response;

        if (isEditMode) {
          response = await dispatch(
            updateBlacklistEntry({ id, data: payload })
          ).unwrap();
        } else {
          response = await dispatch(createBlacklistEntry(payload)).unwrap();
        }

        showToast({
          type: "success",
          title: isEditMode
            ? "Blacklist entry updated"
            : "Blacklist entry created",
          message:
            response?.message ||
            (isEditMode
              ? "The blacklist entry was updated."
              : "The blacklist entry was created."),
        });

        navigate("/hr/blacklist-listing");
      } catch (error) {
        showToast({
          type: "error",
          title: isEditMode
            ? "Unable to update blacklist entry"
            : "Unable to create blacklist entry",
          message:
            typeof error === "string"
              ? error
              : "Please check the blacklist details and try again.",
        });
      }
    },
  });

  const departmentOptions = extractOptions(departments.records);

  const designationOptions = (() => {
    const options = extractOptions(designations.records);

    if (
      selectedDesignation?.id &&
      !options.some(
        (option) =>
          String(option.id) === String(selectedDesignation.id)
      )
    ) {
      return [...options, selectedDesignation];
    }

    return options;
  })();

  const isSubmitting = creating || updating;

  // Fetch departments and initialize the form.
  useEffect(() => {
    let active = true;

    const initializeForm = async () => {
      try {
        const departmentResponse = await dispatch(
          fetchDepartments()
        ).unwrap();

        if (!id) {
          if (active) {
            setLoadingRecord(false);
          }
          return;
        }

        const response = await dispatch(
          fetchBlacklistEntry(id)
        ).unwrap();

        // Your API returns { data: { ...record } }.
        const record =
          response?.data?.data ??
          response?.data ??
          response;

        if (!record?.id) {
          throw new Error("Blacklist record not found.");
        }

        const availableDepartments = extractOptions(
          departmentResponse
        );

        // Your API returns department as:
        // { id: 2, name: "Web Development" }
        const departmentValue = readEmployeeValue(record, [
          "department_id",
          "department",
        ]);

        const departmentId = lookupId(
          departmentValue,
          availableDepartments
        );

        // Your API returns designation as:
        // { id: 23, name: "Senior Software Engineer" }
        const designationValue = readEmployeeValue(record, [
          "designation_id",
          "designation",
        ]);

        const designationId = lookupId(
          designationValue,
          []
        );

        // Keep the selected department available as a fallback option.
        const departmentObject =
          typeof record.department === "object"
            ? record.department
            : availableDepartments.find(
                (item) => String(item.id) === String(departmentId)
              );

        // Fetch designations for the actual department ID.
        dispatch(clearDesignations());

        if (departmentId) {
          await dispatch(
            fetchDesignations({
              departmentId: Number(departmentId),
            })
          ).unwrap();
        }

        if (!active) return;

        setSelectedDepartment(
          departmentObject?.id
            ? {
                id: String(departmentObject.id),
                name: departmentObject.name || "",
              }
            : null
        );

        setSelectedDesignation(
          designationValue && typeof designationValue === "object"
            ? {
                id: String(designationValue.id),
                name: designationValue.name || "",
              }
            : designationId
              ? {
                  id: designationId,
                  name: "",
                }
              : null
        );

        formik.setValues({
          ...initialForm,

          // Edit as a manually editable entry.
          entryMode: "new",

          // Preserve the actual API entry type.
          entryType: String(record.entry_type || "employee"),

          employeeId: String(record.employee_id || ""),
          name: String(record.name || ""),
          email: String(record.email || ""),

          department: String(departmentId || ""),
          designation: String(designationId || ""),

          date:
            String(record.date || record.date_formatted || "")
              .slice(0, 10) || initialForm.date,

          mobileNumber: String(
            readEmployeeValue(record, [
              "mobile_no",
              "mobile_number",
              "mobile",
              "phone",
            ])
          ),

          referenceId: String(
            readEmployeeValue(record, [
              "reference_id",
              "referenceId",
            ])
          ),

          aadhar: String(
            readEmployeeValue(record, [
              "aadhar",
              "aadhar_number",
              "aadhaar_number",
            ])
          ),

          pan: String(record.pan || "").toUpperCase(),

          linkedin: String(
            readEmployeeValue(record, [
              "linkedin",
              "linkedin_url",
            ])
          ),

          reason: String(record.reason || ""),
        });
      } catch (error) {
        if (!active) return;

        showToast({
          type: "error",
          title: "Unable to load blacklist entry",
          message:
            typeof error === "string"
              ? error
              : error?.message ||
                "The blacklist record could not be loaded.",
        });
      } finally {
        if (active) {
          setLoadingRecord(false);
        }
      }
    };

    initializeForm();

    return () => {
      active = false;
    };
  }, [id, dispatch]);

  // Fetch the employee lookup options when selecting an existing employee.
  useEffect(() => {
    if (formik.values.entryMode !== "employee" || isEditMode) {
      return;
    }

    dispatch(
      fetchEmployeeOptions({
        includeInterns: true,
        includeInactive: true,
      })
    );
  }, [dispatch, formik.values.entryMode, isEditMode]);

  const updateField = (name, value) => {
    formik.setFieldValue(name, value);

    if (name === "department" && value !== formik.values.department) {
      formik.setFieldValue("designation", "");
      setSelectedDesignation(null);

      const department = departmentOptions.find(
        (item) => String(item.id) === String(value)
      );

      setSelectedDepartment(department || null);

      dispatch(clearDesignations());

      if (value) {
        dispatch(
          fetchDesignations({
            departmentId: Number(value),
          })
        );
      }
    }

  };

  const markTouched = (name) => {
    formik.setFieldTouched(name, true);
  };

  const handleEntryModeChange = (entryMode) => {
    formik.setValues((current) => ({
      ...current,
      entryMode,
      entryType: "employee",
      employeeId: "",
      name: "",
      email: "",
      department: "",
      designation: "",
      mobileNumber: "",
      referenceId: "",
      aadhar: "",
      pan: "",
      linkedin: "",
    }));

    setSelectedDesignation(null);
    setSelectedDepartment(null);

    dispatch(clearDesignations());
    formik.setTouched({});
    formik.setErrors({});
  };

  const handleEmployeeChange = (employeeId) => {
    const employee = employees.find(
      (item) => String(item.id) === String(employeeId)
    );

    if (!employee) {
      updateField("employeeId", "");
      return;
    }

    const departmentId = lookupId(
      readEmployeeValue(employee, [
        "department_id",
        "department",
      ]),
      departmentOptions
    );

    const designationValue = readEmployeeValue(employee, [
      "designation_id",
      "designation",
    ]);

    const designationId = lookupId(
      designationValue,
      extractOptions(designations.records)
    );

    const employeeType = isInternEmployee(employee)
      ? "intern"
      : "employee";

    formik.setValues((current) => ({
      ...current,
      employeeId,
      entryType: employeeType,
      name: String(employee.name || ""),
      email: String(
        readEmployeeValue(employee, [
          "email",
          "official_email_address",
        ])
      ),
      department: departmentId,
      designation: designationId,
      mobileNumber: String(
        readEmployeeValue(employee, [
          "mobile_no",
          "mobile_number",
          "mobile",
          "phone",
        ])
      ),
      aadhar: String(
        readEmployeeValue(employee, [
          "aadhar",
          "aadhar_number",
          "aadhaar_number",
        ])
      ),
      pan: String(
        readEmployeeValue(employee, [
          "pan",
          "pan_number",
        ])
      ).toUpperCase(),
      linkedin: String(
        readEmployeeValue(employee, [
          "linkedin",
          "linkedin_url",
        ])
      ),
    }));

    if (departmentId !== formik.values.department) {
      setSelectedDesignation(null);
      dispatch(clearDesignations());

      if (departmentId) {
        dispatch(
          fetchDesignations({
            departmentId: Number(departmentId),
          })
        );
      }
    }

    formik.setTouched({});
    formik.setErrors({});
  };

  const renderField = (field) => {
    const value = formik.values[field.name] ?? "";

    if (field.name === "department") {
      const options = [...departmentOptions];

      if (
        selectedDepartment?.id &&
        !options.some(
          (item) =>
            String(item.id) === String(selectedDepartment.id)
        )
      ) {
        options.push(selectedDepartment);
      }

      return (
        <SelectField
          value={value}
          placeholder={
            departments.loading
              ? "Loading departments..."
              : "Select department"
          }
          options={options}
          disabled={
            departments.loading || Boolean(departments.error)
          }
          onBlur={() => markTouched(field.name)}
          onChange={(event) =>
            updateField(field.name, event.target.value)
          }
        />
      );
    }

    if (field.name === "designation") {
      return (
        <SelectField
          value={value}
          placeholder={
            !formik.values.department
              ? "Select a department first"
              : designations.loading
                ? "Loading designations..."
                : "Select designation"
          }
          options={designationOptions}
          disabled={
            !formik.values.department ||
            designations.loading ||
            Boolean(designations.error)
          }
          onBlur={() => markTouched(field.name)}
          onChange={(event) =>
            updateField(field.name, event.target.value)
          }
        />
      );
    }

    if (field.name === "aadhar") {
      return (
        <div className="relative">
          <input
            type={showAadhar ? "text" : "password"}
            value={value}
            maxLength={12}
            onBlur={() => markTouched(field.name)}
            onChange={(event) =>
              updateField(
                field.name,
                event.target.value.replace(/\D/g, "").slice(0, 12)
              )
            }
            placeholder={field.placeholder}
            className={`${inputClass} pr-11`}
          />

          <button
            type="button"
            onClick={() =>
              setShowAadhar((current) => !current)
            }
            aria-label={
              showAadhar
                ? "Hide Aadhaar number"
                : "Show Aadhaar number"
            }
            className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-brand-navy"
          >
            {showAadhar ? (
              <EyeOff size={18} />
            ) : (
              <Eye size={18} />
            )}
          </button>
        </div>
      );
    }

    return (
      <input
        type={field.type}
        value={value}
        disabled={field.disabled}
        placeholder={field.placeholder || ""}
        maxLength={field.name === "pan" ? 10 : undefined}
        onBlur={() => markTouched(field.name)}
        onChange={(event) => {
          let nextValue = event.target.value;

          if (field.name === "mobileNumber") {
            nextValue = nextValue.replace(/\D/g, "").slice(0, 10);
          }

          if (field.name === "pan") {
            nextValue = nextValue.toUpperCase();
          }

          updateField(field.name, nextValue);
        }}
        className={inputClass}
      />
    );
  };

  const fields = [
    {
      name: "email",
      label: "Email",
      type: "email",
      required: true,
      placeholder: "Enter email address",
    },
    {
      name: "department",
      label: "Department",
      type: "select",
      required: true,
    },
    {
      name: "designation",
      label: "Designation",
      type: "select",
      required: true,
    },
    {
      name: "date",
      label: "Date",
      type: "date",
      required: true,
      disabled: true,
    },
    {
      name: "mobileNumber",
      label: "Mobile Number",
      type: "tel",
      required: true,
      placeholder: "Enter mobile number",
    },
    {
      name: "referenceId",
      label: "Reference ID",
      type: "text",
      required: true,
      placeholder: "Enter reference ID",
    },
    {
      name: "aadhar",
      label: "Aadhaar Number",
      type: "password",
      required: true,
      placeholder: "Enter 12-digit Aadhaar number",
    },
    {
      name: "pan",
      label: "PAN Number",
      type: "text",
      required: true,
      placeholder: "Enter PAN number (e.g., ABCDE1234F)",
    },
    {
      name: "linkedin",
      label: "LinkedIn",
      type: "url",
      placeholder: "Enter LinkedIn profile URL",
    },
  ];

  if (loadingRecord) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <LoaderCircle
            size={30}
            className="animate-spin text-brand-teal"
          />
          <p className="text-sm text-neutral-500">
            Loading blacklist details...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 sm:pt-20 lg:px-8 lg:pt-8">
      <header className="mb-6">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <span>Trigvent</span>
          <span className="text-neutral-300">/</span>
          <span>Human Resources</span>
          <span className="text-neutral-300">/</span>
          <span className="text-brand-teal">
            {isEditMode ? "Edit Blacklist" : "Add to Blacklist"}
          </span>
        </div>

        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <ShieldCheck size={23} />
          </span>
          {isEditMode ? "Edit Blacklist" : "Add to Blacklist"}
        </h1>

        <p className="mt-2 text-sm text-neutral-500">
          Record employee or intern blacklist details for HR review.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        <div className="border-b border-border-default bg-surface-subtle/70 px-5 py-4 sm:px-7">
          <h2 className="text-base font-semibold text-brand-navy">
            Blacklist Information
          </h2>
          <p className="mt-1 text-sm text-neutral-500">
            Enter the relevant identification and reference details.
          </p>
        </div>

        <form onSubmit={formik.handleSubmit} noValidate>
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 p-5 sm:p-6 lg:grid-cols-2 lg:p-7">
            <FormField
              label="Entry Type"
              required
              error={formik.touched.entryMode && formik.errors.entryMode}
            >
              <SelectField
                value={formik.values.entryMode}
                placeholder="Select entry type"
                options={[
                  { id: "new", name: "New Entry" },
                  { id: "employee", name: "Select from Employee" },
                ]}
                onChange={(event) =>
                  handleEntryModeChange(event.target.value)
                }
                disabled={isEditMode}
                onBlur={() => markTouched("entryMode")}
              />
            </FormField>

            {formik.values.entryMode === "new" ? (
              <FormField
                label="Employee Name"
                required
                error={formik.touched.name && formik.errors.name}
              >
                <input
                  type="text"
                  value={formik.values.name}
                  onBlur={() => markTouched("name")}
                  onChange={(event) =>
                    updateField("name", event.target.value)
                  }
                  placeholder="Enter employee name"
                  className={inputClass}
                />
              </FormField>
            ) : (
              <FormField
                label="Employee Name"
                required
                error={
                  (formik.touched.employeeId && formik.errors.employeeId) ||
                  employeesError
                }
              >
                <SelectField
                  value={formik.values.employeeId}
                  placeholder={
                    employeesLoading
                      ? "Loading employees..."
                      : "Select employee"
                  }
                  options={employees.map((employee) => ({
                    id: String(employee.id),
                    name: employee.email
                      ? `${employee.name} — ${employee.email}`
                      : employee.name,
                  }))}
                  disabled={
                    employeesLoading || Boolean(employeesError)
                  }
                  onBlur={() => markTouched("employeeId")}
                  onChange={(event) =>
                    handleEmployeeChange(event.target.value)
                  }
                />
              </FormField>
            )}

            {fields.map((field) => (
              <FormField
                key={field.name}
                label={field.label}
                required={field.required}
                error={
                  (formik.touched[field.name] && formik.errors[field.name]) ||
                  (field.name === "department"
                    ? departments.error
                    : "") ||
                  (field.name === "designation"
                    ? designations.error
                    : "")
                }
              >
                {renderField(field)}
              </FormField>
            ))}

            <div className="lg:col-span-2">
              <FormField
                label="Reason"
                required
                error={formik.touched.reason && formik.errors.reason}
              >
                <textarea
                  value={formik.values.reason}
                  onBlur={() => markTouched("reason")}
                  onChange={(event) =>
                    updateField("reason", event.target.value)
                  }
                  placeholder="Enter the reason for blacklisting..."
                  rows={4}
                  className={`${inputClass} min-h-28 resize-y`}
                />
              </FormField>
            </div>
          </div>

          <div className="flex justify-end border-t border-border-light px-5 py-4 sm:px-7">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-teal-dark focus:outline-none focus:ring-4 focus:ring-brand-teal/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <ShieldCheck size={17} />
              )}

              {isSubmitting
                ? isEditMode
                  ? "Updating..."
                  : "Adding..."
                : isEditMode
                  ? "Update Blacklist"
                  : "Add to Blacklist"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
