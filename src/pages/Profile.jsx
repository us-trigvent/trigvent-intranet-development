import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CreditCard,
  Landmark,
  Loader2,
  Link as LinkIcon,
  Mail,
  MapPin,
  Phone,
  Save,
  UserRound,
  X,
} from "lucide-react";
import Button from "../components/common/Button";
import Avatar from "../components/common/Avatar";
import { useToast } from "../components/ToastProvider";
import {
  fetchOwnProfile,
  updateOwnProfile,
} from "../redux/actions/profileActions";

const emptyForm = {
  personalEmailAddress: "",
  alternateNumber: "",
  linkedinProfile: "",
  image: null,
};

const inputClass =
  "w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10 disabled:cursor-not-allowed disabled:bg-surface-muted";

const readValue = (source, keys) =>
  keys
    .map((key) => source?.[key])
    .find((value) => value !== undefined && value !== null && value !== "");

const displayValue = (value) => {
  if (value && typeof value === "object") {
    return value.name || value.label || value.title || value.value || "N/A";
  }
  return value || "N/A";
};

const formatDate = (value) => {
  if (!value) return "N/A";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? displayValue(value)
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
};

const getFormValues = (profile) => ({
  personalEmailAddress:
    readValue(profile, ["personal_email_address", "personal_email"]) || "",
  alternateNumber:
    readValue(profile, ["alternate_no", "alternate_number"]) || "",
  linkedinProfile:
    readValue(profile, ["linkedin_profile", "linkedin"]) || "",
  image: null,
});

function Detail({ label, value, icon: Icon }) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-neutral-500">
        {Icon && <Icon size={14} />}
        {label}
      </div>
      <div className="truncate rounded-xl border border-border-light bg-surface-subtle px-3.5 py-2.5 text-sm font-medium text-brand-navy">
        {displayValue(value)}
      </div>
    </div>
  );
}

export default function Profile() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const authUser = useSelector((state) => state.auth.user);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const request = dispatch(fetchOwnProfile());

    request
      .unwrap()
      .then((result) => {
        if (!active) return;
        const details = {
          ...result?.user,
          ...result?.employee,
          ...result?.profile,
          ...result,
        };
        setProfile(details);
        setForm(getFormValues(details));
        setError("");
      })
      .catch((requestError) => {
        if (active) {
          setError(
            typeof requestError === "string"
              ? requestError
              : "Failed to load your profile."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      request.abort();
    };
  }, [dispatch, reloadKey]);

  const displayed = useMemo(
    () => ({
      ...authUser,
      ...profile?.user,
      ...profile?.employee,
      ...profile?.profile,
      ...profile,
    }),
    [authUser, profile]
  );
  const fullName =
    readValue(displayed, ["name", "full_name"]) ||
    [displayed.first_name, displayed.last_name].filter(Boolean).join(" ") ||
    "N/A";
  const avatarUrl = readValue(displayed, ["avatar_url", "image_url", "image"]);
  const roleValue = String(
    readValue(displayed, ["role_label", "role"]) ?? ""
  ).trim().toLowerCase();
  const isEmployee = roleValue === "employee" || roleValue === "2";

  const handleEdit = () => {
    setForm(getFormValues(displayed));
    setFormError("");
    setEditing(true);
  };

  const handleChange = (event) => {
    const { name, value, files } = event.target;
    setForm((current) => ({
      ...current,
      [name]: files ? files[0] ?? null : value,
    }));
    setFormError("");
  };

  const handleCancel = () => {
    setForm(getFormValues(displayed));
    setFormError("");
    setEditing(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.image && form.image.size > 2 * 1024 * 1024) {
      setFormError("Profile images must be 2 MB or smaller.");
      return;
    }

    setSaving(true);
    setFormError("");
    const submitted = {
      personal_email_address: form.personalEmailAddress.trim(),
      alternate_no: form.alternateNumber.trim(),
      linkedin_profile: form.linkedinProfile.trim(),
      image: form.image,
    };

    try {
      const response = await dispatch(updateOwnProfile(submitted)).unwrap();
      const updated = response?.data || {};
      setProfile((current) => ({
        ...current,
        ...updated,
        personal_email_address:
          updated.personal_email_address ?? submitted.personal_email_address,
        alternate_no: updated.alternate_no ?? submitted.alternate_no,
        linkedin_profile:
          updated.linkedin_profile ?? submitted.linkedin_profile,
      }));
      setForm((current) => ({ ...current, image: null }));
      setEditing(false);
      showToast({
        type: "success",
        title: "Profile updated",
        message: response?.message || "Profile updated successfully.",
      });
    } catch (requestError) {
      setFormError(
        typeof requestError === "string"
          ? requestError
          : "Failed to update your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen space-y-5 bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-brand-navy">Profile</h1>
          <p className="mt-1 text-sm text-neutral-500">
            View and update your employee information.
          </p>
        </div>
        {!editing && !loading && profile && (
          <Button onClick={handleEdit}>Edit Profile</Button>
        )}
      </div>

      {error && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
          role="alert"
        >
          <span>{error}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setLoading(true);
              setReloadKey((current) => current + 1);
            }}
          >
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-neutral-500">
          <Loader2 size={20} className="animate-spin text-brand-teal" />
          Loading profile...
        </div>
      ) : profile ? (
        isEmployee ? (
          <main className="grid gap-4 xl:grid-cols-[minmax(300px,1fr)_minmax(0,2.1fr)]">
            <aside className="space-y-4">
              <section className="overflow-hidden rounded-xl border border-border-default bg-white p-4 text-center shadow-sm">
                <Avatar
                  src={avatarUrl}
                  name={fullName}
                  alt={`${fullName} profile`}
                  className="mx-auto h-16 w-16 rounded-full bg-linear-to-br from-brand-teal to-blue-600 text-xl"
                />
                <h2 className="mt-2 text-base font-semibold text-brand-navy">{fullName}</h2>
                <p className="text-xs text-neutral-500">
                  {displayValue(readValue(displayed, ["designation", "designation_name"]))}
                </p>
                <p className="mt-2 flex items-center justify-center gap-1 text-xs text-neutral-500">
                  <MapPin size={13} /> {displayValue(displayed.address)}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-1.5">
                  <div className="rounded-lg bg-blue-500 px-3 py-2.5 text-white">
                    <div className="text-lg font-semibold">{new Date().toLocaleString(undefined, { month: "short" })}</div>
                    <div className="text-[10px]">Current Month</div>
                  </div>
                  <div className="rounded-lg bg-blue-500 px-3 py-2.5 text-white">
                    <div className="text-lg font-semibold">{new Date().getFullYear()}</div>
                    <div className="text-[10px]">Current Year</div>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-border-default bg-white p-4 shadow-sm">
                <h2 className="mb-2 flex items-center gap-2 border-b border-border-light pb-2 text-sm font-medium text-brand-navy">
                  <CreditCard size={16} className="text-brand-teal" /> Bank Details
                </h2>
                <div className="space-y-1.5">
                  <Detail label="Acc. Name" value={displayed.bank_account_name} />
                  <Detail label="Bank Name" value={displayed.bank_name} icon={Landmark} />
                  <Detail label="Acc. No." value={displayed.bank_account_number} />
                  <Detail label="IFSC Code" value={displayed.bank_ifsc_code} />
                </div>
              </section>

              <section className="rounded-xl border border-border-default bg-white p-4 shadow-sm">
                <h2 className="mb-2 flex items-center gap-2 border-b border-border-light pb-2 text-sm font-medium text-brand-navy">
                  <LinkIcon size={16} className="text-brand-teal" /> Social Links
                </h2>
                <Detail label="LinkedIn" value={displayed.linkedin_profile} icon={LinkIcon} />
              </section>
            </aside>

            <form onSubmit={handleSubmit} className="overflow-hidden rounded-xl border border-border-default bg-white shadow-sm">
              <div className="bg-blue-500 px-4 py-3 text-white">
                <h2 className="text-base font-semibold">Personal Details</h2>
                <p className="text-[11px] text-blue-50">Manage your personal information and preferences</p>
              </div>
              <div className="grid gap-x-5 gap-y-5 p-4 md:grid-cols-2">
                <section>
                  <h3 className="mb-2 border-b border-border-light pb-2 text-sm font-medium text-brand-navy">Basic Information</h3>
                  <div className="space-y-1">
                    <Detail label="Full Name" value={fullName} />
                    <Detail label="Father Name" value={displayed.father_name} />
                    <Detail label="Date of Birth" value={formatDate(readValue(displayed, ["dob", "date_of_birth"]))} />
                    <Detail label="Gender" value={displayed.gender} />
                  </div>
                </section>
                <section>
                  <h3 className="mb-2 border-b border-border-light pb-2 text-sm font-medium text-brand-navy">Contact Information</h3>
                  <div className="space-y-1">
                    <Detail label="Personal Email" value={readValue(displayed, ["personal_email_address", "personal_email"])} />
                    <Detail label="Official Email" value={readValue(displayed, ["official_email_address", "official_email", "email"])} />
                    <Detail label="Mobile Number" value={readValue(displayed, ["mobile_no", "mobile_number", "mobile", "phone"])} />
                    <Detail label="Alternate Number" value={readValue(displayed, ["alternate_no", "alternate_number"])} />
                  </div>
                </section>
                <section className="md:col-span-2">
                  <h3 className="mb-2 border-b border-border-light pb-2 text-sm font-medium text-brand-navy">Address Information</h3>
                  <div className="grid gap-1 sm:grid-cols-2">
                    <Detail label="State" value={displayed.state} />
                    <Detail label="City" value={displayed.city} />
                    <div className="sm:col-span-2"><Detail label="Address" value={displayed.address} /></div>
                  </div>
                </section>
                <section className="md:col-span-2">
                  <h3 className="mb-2 border-b border-border-light pb-2 text-sm font-medium text-brand-navy">Professional Information</h3>
                  <div className="grid gap-1 sm:grid-cols-2 xl:grid-cols-4">
                    <Detail label="Department" value={displayed.department} />
                    <Detail label="Designation" value={displayed.designation} />
                    <Detail label="Joining Date" value={formatDate(readValue(displayed, ["joining_date", "joiningDate"]))} />
                    <Detail label="Employee Code" value={readValue(displayed, ["employee_code", "employeeCode"])} />
                  </div>
                </section>
              </div>
              {editing && (
                <div className="space-y-3 border-t border-border-light p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-medium text-neutral-500">Personal Email<input type="email" name="personalEmailAddress" value={form.personalEmailAddress} onChange={handleChange} className={`${inputClass} mt-1.5`} /></label>
                    <label className="text-xs font-medium text-neutral-500">Alternate Number<input type="tel" name="alternateNumber" value={form.alternateNumber} onChange={handleChange} className={`${inputClass} mt-1.5`} /></label>
                    <label className="text-xs font-medium text-neutral-500">LinkedIn Profile<input type="url" name="linkedinProfile" value={form.linkedinProfile} onChange={handleChange} className={`${inputClass} mt-1.5`} /></label>
                    <label className="text-xs font-medium text-neutral-500">Profile Image<input type="file" name="image" accept="image/jpeg,image/png,image/webp" onChange={handleChange} className={`${inputClass} mt-1.5`} /></label>
                  </div>
                  {form.image && <p className="text-xs text-neutral-500">Selected image: {form.image.name}</p>}
                  {formError && <p className="text-sm text-danger" role="alert">{formError}</p>}
                  <div className="flex justify-end gap-3">
                    <Button type="button" variant="outline" onClick={handleCancel} disabled={saving}><X size={16} />Cancel</Button>
                    <Button type="submit" disabled={saving}>{saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}{saving ? "Saving..." : "Save Changes"}</Button>
                  </div>
                </div>
              )}
            </form>
          </main>
        ) : (
        <main className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="space-y-5">
            <section className="overflow-hidden rounded-2xl border border-border-default bg-white text-center shadow-sm">
              <div className="h-24 bg-linear-to-r from-brand-navy to-brand-teal-dark" />
              <div className="-mt-12 px-5 pb-6">
                <Avatar
                  src={avatarUrl}
                  name={fullName}
                  alt={`${fullName} profile`}
                  className="mx-auto h-24 w-24 rounded-full border-4 border-white object-cover text-3xl"
                />
                <h2 className="mt-3 flex items-center justify-center gap-1 text-xl font-semibold text-brand-navy">
                  {fullName}
                  <BadgeCheck size={18} className="text-brand-teal" />
                </h2>
                <p className="mt-1 text-sm text-brand-teal">
                  {displayValue(
                    readValue(displayed, ["role_label", "role"])
                  )}
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  {displayValue(
                    readValue(displayed, ["department", "department_name"])
                  )}
                </p>
              </div>
            </section>
          </aside>

          <form onSubmit={handleSubmit} className="space-y-5">
            <section className="overflow-hidden rounded-2xl border border-border-default bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-border-light px-5 py-4">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-teal-soft text-brand-teal">
                  <UserRound size={17} />
                </span>
                <h2 className="text-sm font-semibold text-brand-navy">
                  Personal Details
                </h2>
              </div>
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <Detail label="Full Name" value={fullName} icon={UserRound} />
                {editing ? (
                  <>
                    <label className="block text-xs font-medium text-neutral-500">
                      Personal Email
                      <input
                        type="email"
                        name="personalEmailAddress"
                        value={form.personalEmailAddress}
                        onChange={handleChange}
                        className={`${inputClass} mt-1.5`}
                      />
                    </label>
                    <label className="block text-xs font-medium text-neutral-500">
                      Alternate Number
                      <input
                        type="tel"
                        name="alternateNumber"
                        value={form.alternateNumber}
                        onChange={handleChange}
                        className={`${inputClass} mt-1.5`}
                      />
                    </label>
                    <label className="block text-xs font-medium text-neutral-500">
                      LinkedIn Profile
                      <input
                        type="url"
                        name="linkedinProfile"
                        value={form.linkedinProfile}
                        onChange={handleChange}
                        className={`${inputClass} mt-1.5`}
                      />
                    </label>
                    <label className="block text-xs font-medium text-neutral-500">
                      Profile Image
                      <input
                        type="file"
                        name="image"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleChange}
                        className={`${inputClass} mt-1.5`}
                      />
                    </label>
                    {form.image && (
                      <p className="text-xs text-neutral-500">
                        Selected image: {form.image.name}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <Detail
                      label="Personal Email"
                      value={readValue(displayed, [
                        "personal_email_address",
                        "personal_email",
                      ])}
                      icon={Mail}
                    />
                    <Detail
                      label="Mobile Number"
                      value={readValue(displayed, [
                        "mobile_number",
                        "mobile",
                        "phone",
                      ])}
                      icon={Phone}
                    />
                    <Detail label="Gender" value={displayed.gender} />
                    <Detail
                      label="Alternate Number"
                      value={readValue(displayed, [
                        "alternate_no",
                        "alternate_number",
                      ])}
                      icon={Phone}
                    />
                    <Detail
                      label="LinkedIn Profile"
                      value={displayed.linkedin_profile}
                    />
                  </>
                )}
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-border-default bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-border-light px-5 py-4">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-teal-soft text-brand-teal">
                  <Building2 size={17} />
                </span>
                <h2 className="text-sm font-semibold text-brand-navy">
                  Address Information
                </h2>
              </div>
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <Detail label="State" value={displayed.state} icon={MapPin} />
                <Detail label="City" value={displayed.city} icon={MapPin} />
                <Detail label="Address" value={displayed.address} />
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-border-default bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-border-light px-5 py-4">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-teal-soft text-brand-teal">
                  <BriefcaseBusiness size={17} />
                </span>
                <h2 className="text-sm font-semibold text-brand-navy">
                  Professional Information
                </h2>
              </div>
              <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
                <Detail
                  label="Department"
                  value={readValue(displayed, [
                    "department",
                    "department_name",
                  ])}
                />
                <Detail
                  label="Designation"
                  value={readValue(displayed, [
                    "designation",
                    "designation_name",
                  ])}
                />
                <Detail
                  label="Joining Date"
                  value={readValue(displayed, ["joining_date", "joiningDate"])}
                  icon={CalendarDays}
                />
                <Detail
                  label="Employee Code"
                  value={readValue(displayed, [
                    "employee_code",
                    "employeeCode",
                  ])}
                  icon={BadgeCheck}
                />
                <Detail
                  label="Official Email"
                  value={readValue(displayed, [
                    "official_email_address",
                    "official_email",
                    "email",
                  ])}
                  icon={Mail}
                />
                <Detail
                  label="Date of Birth"
                  value={readValue(displayed, ["dob", "date_of_birth"])}
                  icon={CalendarDays}
                />
                <Detail
                  label="Father Name"
                  value={displayed.father_name}
                />
              </div>
            </section>

            {editing && (
              <>
                {formError && (
                  <p className="text-sm text-danger" role="alert">
                    {formError}
                  </p>
                )}
                <div className="flex justify-end gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancel}
                    disabled={saving}
                  >
                    <X size={16} />
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Save size={16} />
                    )}
                    {saving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </>
            )}
          </form>
        </main>
        )
      ) : (
        <div className="rounded-xl border border-border-default bg-white p-5 text-sm text-neutral-500">
          Profile information is unavailable.
        </div>
      )}
    </div>
  );
}
