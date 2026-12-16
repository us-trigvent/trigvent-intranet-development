import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Building2,
  CheckCircle2,
  CircleMinus,
  CirclePlus,
  Save,
  SlidersHorizontal,
  X,
  Loader2,
} from "lucide-react";
import { useToast } from "../components/ToastProvider";
import {
  fetchSalarySettings,
  updateSalarySettings,
} from "../redux/actions/financeActions";

const inputClass =
  "w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none transition placeholder:text-neutral-400 focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10";

const initialSettings = {
  companyName: "",
  companyAddress: "",
  basicSalary: "",
  hra: "",
  specialAllowance: "",
  conveyanceAllowance: "",
  pf: "",
};

function PercentageField({ label, name, value, onChange, required = true, error }) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-medium text-text-secondary">
        {label}
        {required && <span className="ml-1 text-danger">*</span>}
      </label>
      <div className="relative">
        <input
          id={name}
          type="number"
          min="0"
          max="100"
          step="0.01"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${inputClass} pr-12`}
        />
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-neutral-500">
          %
        </span>
      </div>
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}

function SectionTitle({ icon: Icon, title, tone = "teal" }) {
  return (
    <div className="mb-5 flex items-center gap-2 border-b border-border-default pb-3">
      <Icon
        size={18}
        className={tone === "rose" ? "text-danger" : "text-brand-teal"}
      />
      <h3 className={`text-base font-semibold ${tone === "rose" ? "text-danger" : "text-brand-navy"}`}>
        {title}
      </h3>
    </div>
  );
}

export default function PaySlipsSetting() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const user = useSelector((state) => state.auth.user);
  const role = String(user?.role_label || user?.role || "").toLowerCase();
  const canUpdate = role === "admin" || role === "0";
  const [form, setForm] = useState(initialSettings);
  const [savedForm, setSavedForm] = useState(initialSettings);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchSalarySettings())
      .unwrap()
      .then((response) => {
        const settings = response?.data || response;
        const values = {
          companyName: String(settings.company_name ?? ""),
          companyAddress: String(settings.company_address ?? ""),
          basicSalary: String(settings.basic_salary_percentage ?? settings.basic ?? ""),
          hra: String(settings.hra_percentage ?? settings.hra ?? ""),
          specialAllowance: String(settings.da_percentage ?? settings.da ?? ""),
          conveyanceAllowance: String(settings.conveyance_percentage ?? settings.conveyance ?? ""),
          pf: String(settings.pf_percentage ?? settings.pf ?? ""),
        };
        setForm(values);
        setSavedForm(values);
      })
      .catch((error) => {
        showToast({
          type: "error",
          title: "Unable to load salary settings",
          message: typeof error === "string" ? error : "Failed to load salary settings.",
        });
      })
      .finally(() => setLoading(false));
  }, [dispatch, showToast]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setMessage("");
  };

  const handleCancel = () => {
    setForm(savedForm);
    setErrors({});
    setMessage("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const requiredFields = [
      "companyName",
      "companyAddress",
      "basicSalary",
      "hra",
      "specialAllowance",
      "conveyanceAllowance",
      "pf",
    ];

    const nextErrors = {};
    requiredFields.forEach((field) => {
      if (String(form[field]).trim() === "") {
        nextErrors[field] = "This field is required.";
      } else if (field !== "companyName" && field !== "companyAddress" &&
        (Number(form[field]) < 0 || Number(form[field]) > 100)) {
        nextErrors[field] = "Enter a percentage from 0 to 100.";
      }
    });

    setErrors(nextErrors);
    setMessage("");
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      const response = await dispatch(updateSalarySettings({
        basic_salary_percentage: Number(form.basicSalary),
        hra_percentage: Number(form.hra),
        conveyance_percentage: Number(form.conveyanceAllowance),
        da_percentage: Number(form.specialAllowance),
        pf_percentage: Number(form.pf),
        company_name: form.companyName.trim(),
        company_address: form.companyAddress.trim(),
      })).unwrap();
      const settings = response?.data || response;
      const values = {
        companyName: String(settings.company_name ?? form.companyName),
        companyAddress: String(settings.company_address ?? form.companyAddress),
        basicSalary: String(settings.basic_salary_percentage ?? settings.basic ?? form.basicSalary),
        hra: String(settings.hra_percentage ?? settings.hra ?? form.hra),
        specialAllowance: String(settings.da_percentage ?? settings.da ?? form.specialAllowance),
        conveyanceAllowance: String(settings.conveyance_percentage ?? settings.conveyance ?? form.conveyanceAllowance),
        pf: String(settings.pf_percentage ?? settings.pf ?? form.pf),
      };
      setForm(values);
      setSavedForm(values);
      setMessage(response?.message || "Pay slip settings saved successfully.");
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to save salary settings",
        message: typeof error === "string" ? error : "Failed to save salary settings.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <header className="mb-6">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <span>Trigvent</span>
          <span className="text-neutral-300">/</span>
          <span>Financial</span>
          <span className="text-neutral-300">/</span>
          <span className="text-brand-teal">PaySlips Setting</span>
        </div>

        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <SlidersHorizontal size={23} />
          </span>
          PaySlips Setting
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Configure company details and pay slip calculation values.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        <form onSubmit={handleSubmit} noValidate>
          {loading && (
            <div className="flex items-center justify-center gap-2 border-b border-border-default bg-surface-subtle/70 px-5 py-4 text-sm text-neutral-500">
              <Loader2 size={17} className="animate-spin text-brand-teal" />
              Loading salary settings...
            </div>
          )}
          <div className="p-5 sm:p-6 lg:p-7">
            {!canUpdate && (
              <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Salary settings are read-only for your role.
              </p>
            )}
            <SectionTitle icon={Building2} title="Company Details" />
            <div className="grid grid-cols-1 gap-x-6 gap-y-5 lg:grid-cols-2">
              <div>
                <label htmlFor="companyName" className="mb-2 block text-sm font-medium text-text-secondary">
                  Company Name <span className="ml-1 text-danger">*</span>
                </label>
                <input
                  id="companyName"
                  value={form.companyName}
                  onChange={(event) => updateField("companyName", event.target.value)}
                  className={inputClass}
                />
                {errors.companyName && <p className="mt-1.5 text-xs text-danger">{errors.companyName}</p>}
              </div>

              <div>
                <label htmlFor="companyAddress" className="mb-2 block text-sm font-medium text-text-secondary">
                  Company Address <span className="ml-1 text-danger">*</span>
                </label>
                <input
                  id="companyAddress"
                  value={form.companyAddress}
                  onChange={(event) => updateField("companyAddress", event.target.value)}
                  className={inputClass}
                />
                {errors.companyAddress && <p className="mt-1.5 text-xs text-danger">{errors.companyAddress}</p>}
              </div>
            </div>

            <div className="mt-7">
              <SectionTitle icon={CirclePlus} title="Earnings Calculations" />
              <div className="grid grid-cols-1 gap-x-6 gap-y-5 lg:grid-cols-2">
                <PercentageField label="Basic Salary (Basic Salary %)" name="basicSalary" value={form.basicSalary} onChange={(value) => updateField("basicSalary", value)} error={errors.basicSalary} />
                <PercentageField label="House Rent Allowance (HRA %)" name="hra" value={form.hra} onChange={(value) => updateField("hra", value)} error={errors.hra} />
                <PercentageField label="Special Allowance (DA %)" name="specialAllowance" value={form.specialAllowance} onChange={(value) => updateField("specialAllowance", value)} error={errors.specialAllowance} />
                <PercentageField label="Conveyance Allowance (%)" name="conveyanceAllowance" value={form.conveyanceAllowance} onChange={(value) => updateField("conveyanceAllowance", value)} error={errors.conveyanceAllowance} />
              </div>
            </div>

            <div className="mt-7">
              <SectionTitle icon={CircleMinus} title="Deductions Calculations" tone="rose" />
              <div className="grid grid-cols-1 gap-x-6 gap-y-5 lg:grid-cols-2">
                <PercentageField label="Provident Fund (PF %)" name="pf" value={form.pf} onChange={(value) => updateField("pf", value)} error={errors.pf} />
              </div>
            </div>
          </div>

          {message && (
            <p role="status" className="mx-5 mb-5 flex items-center gap-2 rounded-xl border border-brand-teal-soft bg-brand-teal-soft px-4 py-3 text-sm font-medium text-brand-teal-dark sm:mx-7">
              <CheckCircle2 size={17} />
              {message}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-border-default px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
            <button
              type="button"
              onClick={handleCancel}
              disabled={loading || saving || !canUpdate}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border-default px-5 py-2.5 text-sm font-medium text-neutral-600 transition hover:bg-surface-subtle"
            >
              <X size={17} />
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || saving || !canUpdate}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-teal-dark focus:outline-none focus:ring-4 focus:ring-brand-teal/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
              {saving ? "Saving Settings..." : "Save Settings"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
