import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import {
  BriefcaseBusiness,
  DollarSign,
  Loader2,
  Mail,
  Save,
  UserRound,
  UsersRound,
} from "lucide-react";
import { useToast } from "../components/ToastProvider";
import { fetchEmployees } from "../redux/actions/employeeActions";
import {
  createInterview,
  fetchInterviewById,
  updateInterview,
} from "../redux/actions/interviewActions";
import {
  clearInterviewDetails,
  clearInterviewStatus,
} from "../redux/slices/interviewSlice";

const inputClass =
  "w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none transition placeholder:text-neutral-400 focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10";

const initialForm = {
  candidateName: "",
  phone: "",
  email: "",
  linkedin: "",
  location: "",
  branch: "",
  experience: "",
  techStack: "",
  position: "",
  currentSalary: "",
  expectedSalary: "",
  reference: "",
  employmentMode: "",
  round1Date: "",
  round1Interviewer: "",
  round1Feedback: "",
  round2Date: "",
  round2GivenBy: "",
  round2Feedback: "",
  round3Date: "",
  round3Interviewer: "",
  round3Feedback: "",
};

const getRoundValue = (interview, round, field, legacyField) =>
  interview?.[round]?.[field] ??
  interview?.[`${round}_${legacyField}`] ??
  "";

const toInterviewForm = (interview) => ({
  candidateName: interview.candidate_name || "",
  phone: interview.phone || "",
  email: interview.email || "",
  linkedin: interview.linkedin || "",
  location: interview.current_location || "",
  branch: interview.branch || "",
  experience:
    interview.total_experience === null ||
    interview.total_experience === undefined
      ? ""
      : String(interview.total_experience),
  techStack: Array.isArray(interview.tech_stack)
    ? interview.tech_stack.join(", ")
    : interview.tech_stack || "",
  position: interview.position_applied || "",
  currentSalary:
    interview.current_salary === null ||
    interview.current_salary === undefined
      ? ""
      : String(interview.current_salary),
  expectedSalary:
    interview.expected_salary === null ||
    interview.expected_salary === undefined
      ? ""
      : String(interview.expected_salary),
  reference: interview.reference
    ? String(interview.reference.id ?? interview.reference)
    : "",
  employmentMode: interview.mode || "",
  round1Date: getRoundValue(interview, "round1", "date", "date").slice(0, 10),
  round1Interviewer: String(
    getRoundValue(interview, "round1", "interviewer", "interviewer") || ""
  ),
  round1Feedback: getRoundValue(interview, "round1", "feedback", "feedback"),
  round2Date: getRoundValue(interview, "round2", "date", "date").slice(0, 10),
  round2GivenBy: String(
    getRoundValue(interview, "round2", "interviewer", "given_by") || ""
  ),
  round2Feedback: getRoundValue(interview, "round2", "feedback", "feedback"),
  round3Date: getRoundValue(interview, "round3", "date", "date").slice(0, 10),
  round3Interviewer: String(
    getRoundValue(interview, "round3", "interviewer", "interviewer") || ""
  ),
  round3Feedback: getRoundValue(interview, "round3", "feedback", "feedback"),
});

function Field({ label, name, required = false, error, children }) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-medium text-text-secondary">
        {label}
        {required && <span className="ml-1 text-danger">*</span>}
      </label>
      {children}
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}

function SectionTitle({ icon: Icon, title }) {
  return (
    <div className="mb-5 flex items-center gap-2 border-b border-border-default pb-3">
      <Icon size={18} className="text-brand-teal" />
      <h2 className="text-base font-semibold text-brand-navy">{title}</h2>
    </div>
  );
}

export default function AddInterview() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { interviewId } = useParams();
  const { showToast } = useToast();
  const {
    records: employeeRecords = [],
    loading: employeesLoading,
    error: employeesError,
  } = useSelector((state) => state.employees);
  const {
    submitting,
    detailLoading,
    detailError,
  } = useSelector((state) => state.interviews);
  const isEdit = Boolean(interviewId);
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    dispatch(clearInterviewStatus());
    dispatch(clearInterviewDetails());
    dispatch(fetchEmployees({ page: 1, per_page: 100 }));
  }, [dispatch]);

  useEffect(() => {
    if (!interviewId) return;

    dispatch(fetchInterviewById(interviewId)).then((result) => {
      if (fetchInterviewById.fulfilled.match(result)) {
        setForm(toInterviewForm(result.payload));
      }
    });
  }, [dispatch, interviewId]);

  useEffect(() => {
    if (detailError) {
      showToast({
        type: "error",
        title: "Unable to load interview",
        message: detailError,
      });
    }
  }, [detailError, showToast]);

  useEffect(
    () => () => {
      dispatch(clearInterviewDetails());
    },
    [dispatch]
  );

  useEffect(() => {
    if (employeesError) {
      showToast({
        type: "error",
        title: "Unable to load employees",
        message: employeesError,
      });
    }
  }, [employeesError, showToast]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const field = (name) => ({
    name,
    value: form[name],
    onChange: updateField,
  });

  const employeeOptions = employeeRecords
    .map((employee) => ({
      id: employee.id ?? employee.employee_id,
      name:
        employee.name ||
        employee.full_name ||
        employee.employee_name ||
        [employee.first_name, employee.last_name].filter(Boolean).join(" "),
    }))
    .filter((employee) => employee.id !== undefined && employee.name);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const techStack = form.techStack
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const required = [
      "candidateName",
      "phone",
      "email",
      "linkedin",
      "branch",
      "position",
      "employmentMode",
    ];
    const nextErrors = {};

    required.forEach((name) => {
      if (!String(form[name]).trim()) nextErrors[name] = "This field is required.";
    });

    if (techStack.length === 0) {
      nextErrors.techStack = "Enter at least one technology.";
    }

    if (form.candidateName && !/^[\p{L}\s]{1,15}$/u.test(form.candidateName)) {
      nextErrors.candidateName =
        "Use letters and spaces only (maximum 15 characters).";
    }

    if (form.phone && !/^\d{10}$/.test(form.phone)) {
      nextErrors.phone = "Enter a 10-digit phone number.";
    }

    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (form.linkedin) {
      try {
        const linkedinUrl = new URL(form.linkedin);
        if (!["http:", "https:"].includes(linkedinUrl.protocol)) {
          nextErrors.linkedin = "Enter a valid LinkedIn URL.";
        }
      } catch {
        nextErrors.linkedin = "Enter a valid LinkedIn URL.";
      }
    }

    const roundFields = [
      { number: 1, person: "round1Interviewer", date: "round1Date", feedback: "round1Feedback" },
      { number: 2, person: "round2GivenBy", date: "round2Date", feedback: "round2Feedback" },
      { number: 3, person: "round3Interviewer", date: "round3Date", feedback: "round3Feedback" },
    ];

    roundFields.forEach((round) => {
      if (form[round.date]) {
        if (!form[round.person]) {
          nextErrors[round.person] = "Select an interviewer.";
        }
        if (!form[round.feedback].trim()) {
          nextErrors[round.feedback] = "Feedback is required for a completed round.";
        }
        if (form[round.feedback].length > 255) {
          nextErrors[round.feedback] = "Feedback must be 255 characters or fewer.";
        }
      }
    });

    if (
      form.round2Date &&
      form.round1Date &&
      form.round2Date < form.round1Date
    ) {
      nextErrors.round2Date = "Round 2 date must be on or after Round 1.";
    }

    if (
      form.round3Date &&
      form.round2Date &&
      form.round3Date < form.round2Date
    ) {
      nextErrors.round3Date = "Round 3 date must be on or after Round 2.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const payload = {
      candidate_name: form.candidateName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      linkedin: form.linkedin.trim(),
      branch: form.branch,
      tech_stack: techStack,
      position_applied: form.position.trim(),
      mode: form.employmentMode,
      current_location: form.location.trim() || undefined,
      total_experience: form.experience
        ? Number(form.experience)
        : undefined,
      current_salary: form.currentSalary
        ? Number(form.currentSalary)
        : undefined,
      expected_salary: form.expectedSalary
        ? Number(form.expectedSalary)
        : undefined,
      reference: form.reference || undefined,
      round1_date: form.round1Date || undefined,
      round1_interviewer: form.round1Interviewer || undefined,
      round1_feedback: form.round1Feedback.trim() || undefined,
      round2_date: form.round2Date || undefined,
      round2_given_by: form.round2GivenBy || undefined,
      round2_feedback: form.round2Feedback.trim() || undefined,
      round3_date: form.round3Date || undefined,
      round3_interviewer: form.round3Interviewer || undefined,
      round3_feedback: form.round3Feedback.trim() || undefined,
    };

    try {
      const response = isEdit
        ? await dispatch(
            updateInterview({ id: interviewId, interviewData: payload })
          ).unwrap()
        : await dispatch(createInterview(payload)).unwrap();
      showToast({
        type: "success",
        title: isEdit ? "Interview updated" : "Interview added",
        message:
          response?.message ||
          `Interview ${isEdit ? "updated" : "added"} successfully.`,
      });
      setForm(initialForm);
      setErrors({});
      navigate("/recruitment/recruitment-listing");
    } catch (error) {
      showToast({
        type: "error",
        title: `Unable to ${isEdit ? "update" : "add"} interview`,
        message:
          typeof error === "string"
            ? error
            : `Failed to ${isEdit ? "update" : "add"} interview.`,
      });
    }
  };

  return (
    <div className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <header className="mb-6">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <span>Trigvent</span>
          <span className="text-neutral-300">/</span>
          <span>Recruitment</span>
          <span className="text-neutral-300">/</span>
          <span className="text-brand-teal">{isEdit ? "Edit Interview" : "Add Interview"}</span>
        </div>

        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <UserRound size={23} />
          </span>
          {isEdit ? "Edit Interview" : "Add Interview"}
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Enter candidate and interview details.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        <form onSubmit={handleSubmit} noValidate>
          <div className="p-5 sm:p-6 lg:p-7">
            {isEdit && detailLoading && (
              <p className="mb-5 flex items-center gap-2 rounded-xl bg-surface-subtle p-4 text-sm text-neutral-500">
                <Loader2 size={17} className="animate-spin" />
                Loading interview details...
              </p>
            )}
            <SectionTitle icon={UserRound} title="Contact Information" />
            <div className="grid grid-cols-1 gap-x-6 gap-y-5 lg:grid-cols-2">
              <Field label="Candidate Name" name="candidateName" required error={errors.candidateName}>
                <input {...field("candidateName")} maxLength={15} placeholder="Enter candidate name" className={inputClass} />
              </Field>
              <Field label="Phone" name="phone" required error={errors.phone}>
                <input {...field("phone")} inputMode="numeric" maxLength={10} placeholder="Enter 10-digit phone" className={inputClass} />
              </Field>
              <Field label="Email" name="email" required error={errors.email}>
                <input {...field("email")} type="email" placeholder="Enter email" className={inputClass} />
              </Field>
              <Field label="LinkedIn" name="linkedin" required error={errors.linkedin}>
                <input {...field("linkedin")} placeholder="https://www.linkedin.com/in/username" className={inputClass} />
              </Field>
              <Field label="Location" name="location">
                <input {...field("location")} placeholder="Enter location" className={inputClass} />
              </Field>
              <Field label="Branch" name="branch" required error={errors.branch}>
                <select {...field("branch")} className={inputClass}>
                  <option value="">Select Branch</option>
                  <option value="Mohali">Mohali</option>
                  <option value="Yamunanagar">Yamunanagar</option>
                  <option value="Remote">Remote</option>
                </select>
              </Field>
            </div>

            <div className="mt-8">
              <SectionTitle icon={BriefcaseBusiness} title="Work Experience" />
              <div className="grid grid-cols-1 gap-x-6 gap-y-5 lg:grid-cols-2">
                <Field label="Years of Experience" name="experience">
                  <input {...field("experience")} inputMode="decimal" placeholder="Enter total experience" className={inputClass} />
                </Field>
                <Field label="Tech Stack" name="techStack" required error={errors.techStack}>
                  <input {...field("techStack")} placeholder="Separate skills with commas (e.g. React, Node.js)" className={inputClass} />
                </Field>
                <div className="lg:col-span-1">
                  <Field label="Position Applied For" name="position" required error={errors.position}>
                    <input {...field("position")} placeholder="Enter position applied for" className={inputClass} />
                  </Field>
                </div>
              </div>
            </div>

            <div className="mt-8">
              <SectionTitle icon={DollarSign} title="Salary" />
              <div className="grid grid-cols-1 gap-x-6 gap-y-5 lg:grid-cols-2">
                <Field label="Current Salary" name="currentSalary">
                  <input {...field("currentSalary")} type="number" min="0" placeholder="Enter current salary" className={inputClass} />
                </Field>
                <Field label="Expected Salary" name="expectedSalary">
                  <input {...field("expectedSalary")} type="number" min="0" placeholder="Enter expected salary" className={inputClass} />
                </Field>
              </div>
            </div>

            <div className="mt-8">
              <SectionTitle icon={Mail} title="Additional" />
              <div className="grid grid-cols-1 gap-x-6 gap-y-5 lg:grid-cols-2">
                <Field label="Reference" name="reference">
                  <select {...field("reference")} className={inputClass} disabled={employeesLoading}>
                    <option value="">Select Reference</option>
                    {employeeOptions.map((employee) => (
                      <option key={employee.id} value={employee.id}>
                        {employee.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Mode of Employment" name="employmentMode" required error={errors.employmentMode}>
                  <select {...field("employmentMode")} className={inputClass}>
                    <option value="">Select Mode</option>
                  <option value="WFH">WFH</option>
                  <option value="Onsite">Onsite</option>
                  <option value="Hybrid">Hybrid</option>
                  </select>
                </Field>
              </div>
            </div>

            <div className="mt-8">
              <SectionTitle icon={UsersRound} title="Interview Rounds" />
              <div className="space-y-5">
                {[
                  { number: 1, title: "Round 1 (Telephonic)", person: "round1Interviewer", date: "round1Date", feedback: "round1Feedback", placeholder: "Select Interviewer" },
                  { number: 2, title: "Round 2 (Assignment Test)", person: "round2GivenBy", date: "round2Date", feedback: "round2Feedback", placeholder: "Given By" },
                  { number: 3, title: "Round 3 (Machine Test)", person: "round3Interviewer", date: "round3Date", feedback: "round3Feedback", placeholder: "Select Interviewer" },
                ].map((round) => (
                  <div key={round.number}>
                    <p className="mb-2 text-sm font-medium text-text-secondary">{round.title}</p>
                    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(150px,0.8fr)_minmax(180px,1fr)_minmax(220px,1fr)]">
                      <div>
                        <input {...field(round.date)} type="date" aria-label={`${round.title} date`} className={inputClass} />
                        {errors[round.date] && <p className="mt-1 text-xs text-danger">{errors[round.date]}</p>}
                      </div>
                      <div>
                        <select {...field(round.person)} aria-label={`${round.title} interviewer`} className={inputClass} disabled={employeesLoading}>
                        <option value="">{round.placeholder}</option>
                          {employeeOptions.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
                        </select>
                        {errors[round.person] && <p className="mt-1 text-xs text-danger">{errors[round.person]}</p>}
                      </div>
                      <div>
                        <textarea {...field(round.feedback)} rows={1} maxLength={255} placeholder="Feedback" className={`${inputClass} resize-y`} />
                        {errors[round.feedback] && <p className="mt-1 text-xs text-danger">{errors[round.feedback]}</p>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-center border-t border-border-default px-5 py-4 sm:px-7">
            <button
              type="submit"
              disabled={submitting || (isEdit && (detailLoading || Boolean(detailError)))}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-teal-dark focus:outline-none focus:ring-4 focus:ring-brand-teal/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting || (isEdit && detailLoading) ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
              {submitting
                ? `${isEdit ? "Updating" : "Adding"} Interview...`
                : `${isEdit ? "Update" : "Add"} Interview`}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
