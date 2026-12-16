import { useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  GraduationCap,
  IdCard,
  MoreHorizontal,
  Save,
  UserRoundPlus,
} from "lucide-react";

import FormSection from "../components/employee-form/FormSection";
import { useToast } from "../components/ToastProvider";
import {
  createTrainee,
  fetchBatchTimes,
  fetchCourses,
  fetchTraineeById,
  fetchTrainers,
  updateTrainee,
} from "../redux/actions/trainingActions";

function FormField({ label, required, error, children }) {
  return (
    <div className="min-w-0">
      <label className="mb-2 block text-sm font-medium text-text-secondary">
        {label}
        {required && <span className="ml-1 text-danger">*</span>}
      </label>
      <div className="[&_input:not([type=radio]):not([type=checkbox])]:w-full [&_input:not([type=radio]):not([type=checkbox])]:rounded-xl [&_input:not([type=radio]):not([type=checkbox])]:border [&_input:not([type=radio]):not([type=checkbox])]:border-border-default [&_input:not([type=radio]):not([type=checkbox])]:bg-white [&_input:not([type=radio]):not([type=checkbox])]:px-3.5 [&_input:not([type=radio]):not([type=checkbox])]:py-2.5 [&_input:not([type=radio]):not([type=checkbox])]:text-sm [&_input:not([type=radio]):not([type=checkbox])]:text-text-secondary [&_input:not([type=radio]):not([type=checkbox])]:outline-none [&_select]:w-full [&_select]:rounded-xl [&_select]:border [&_select]:border-border-default [&_select]:bg-white [&_select]:px-3.5 [&_select]:py-2.5 [&_select]:text-sm [&_select]:text-text-secondary [&_select]:outline-none [&_textarea]:w-full [&_textarea]:rounded-xl [&_textarea]:border [&_textarea]:border-border-default [&_textarea]:bg-white [&_textarea]:px-3.5 [&_textarea]:py-2.5 [&_textarea]:text-sm [&_textarea]:text-text-secondary [&_textarea]:outline-none">
        {children}
      </div>
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}

const steps = [
  { label: "Personal Details", icon: IdCard },
  { label: "Course Details", icon: GraduationCap },
  { label: "Enrollment", icon: UserRoundPlus },
  { label: "Miscellaneous", icon: MoreHorizontal },
];

const initialForm = {
  firstName: "",
  lastName: "",
  fatherName: "",
  email: "",
  mobile: "",
  emergencyNumber: "",
  address: "",
  dob: "",
  studies: "",
  gender: "Male",
  duration: "",
  course: "",
  trainingMode: "",
  fee: "",
  joiningDate: "",
  batch: "",
  trainer: "",
  notes: "",
};

const dobMaxDate = () => {
  const date = new Date();
  date.setFullYear(date.getFullYear() - 15);
  return date.toISOString().slice(0, 10);
};

function StepNavigation({ activeStep, onStepClick }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
      {steps.map((step, index) => {
        const Icon = step.icon;
        const active = activeStep === index;
        const completed = activeStep > index;

        return (
          <button
            key={step.label}
            type="button"
            onClick={() => onStepClick(index)}
            className={`flex min-w-0 items-center gap-2.5 rounded-xl border px-3 py-3 text-left transition sm:px-4 ${
              active
                ? "border-brand-teal bg-brand-teal-soft text-brand-teal-dark"
                : completed
                  ? "border-brand-teal-light-soft bg-brand-teal-soft/50 text-brand-teal-dark"
                  : "border-border-default bg-white text-neutral-500 hover:border-border-strong"
            }`}
          >
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
              active
                ? "bg-brand-teal text-white"
                : completed
                  ? "bg-brand-teal-light-soft text-brand-teal-dark"
                  : "bg-surface-muted text-neutral-500"
            }`}>
              {completed ? <Check size={18} /> : <Icon size={18} />}
            </span>
            <span className="min-w-0">
              <span className="block text-[10px] font-medium uppercase tracking-wider opacity-70">
                Step {index + 1}
              </span>
              <span className="mt-0.5 block truncate text-xs font-semibold sm:text-sm">
                {step.label}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function AddTrainee() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { traineeId } = useParams();
  const { showToast } = useToast();
  const [activeStep, setActiveStep] = useState(0);
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState("");
  const [trainers, setTrainers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batchTimes, setBatchTimes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const readLookupRows = (payload, names) => {
    const list = names.map((name) => payload?.data?.[name]).find(Array.isArray);
    if (Array.isArray(payload?.data)) return payload.data;
    if (Array.isArray(payload)) return payload;
    return list || [];
  };

  useEffect(() => {
    const lookups = [
      [fetchTrainers(), setTrainers, ["trainers", "data", "records"]],
      [fetchCourses(), setCourses, ["courses", "data", "records"]],
      [fetchBatchTimes(), setBatchTimes, ["batch_times", "batchTimes", "data", "records"]],
    ];
    lookups.forEach(([action, setter, keys]) => {
      dispatch(action)
        .unwrap()
        .then((response) => setter(readLookupRows(response, keys)))
        .catch((error) => {
          showToast({
            type: "error",
            title: "Unable to load training options",
            message: typeof error === "string" ? error : "Failed to load training options.",
          });
        });
    });

    if (traineeId) {
      queueMicrotask(() => setLoading(true));
      dispatch(fetchTraineeById(traineeId))
        .unwrap()
        .then((response) => {
          const trainee = response?.data?.trainee || response?.data?.data || response?.data || response;
          setForm({
            firstName: trainee.first_name || "",
            lastName: trainee.last_name || "",
            fatherName: trainee.father_name || "",
            email: trainee.email || "",
            mobile: trainee.mobile_number || "",
            emergencyNumber: trainee.emergency_number || "",
            address: trainee.address || "",
            dob: String(trainee.dob || "").slice(0, 10),
            studies: trainee.education || trainee.studies || "",
            gender: trainee.gender || "Male",
            duration: String(trainee.duration || ""),
            course: String(trainee.course_id ?? trainee.course?.id ?? ""),
            trainingMode: trainee.training_mode || "",
            fee: String(trainee.fee ?? ""),
            joiningDate: String(trainee.joining_date || "").slice(0, 10),
            batch: trainee.batch_timing || "",
            trainer: String(trainee.trainer_id ?? trainee.trainer?.id ?? ""),
            notes: trainee.notes || "",
          });
        })
        .catch((error) => {
          showToast({
            type: "error",
            title: "Unable to load trainee",
            message: typeof error === "string" ? error : "Failed to load trainee details.",
          });
        })
        .finally(() => setLoading(false));
    }
  }, [dispatch, showToast, traineeId]);

  const courseOptions = useMemo(
    () => courses.map((course) => ({
      id: String(course.id ?? course.course_id),
      name: course.name || course.course_name || course.title || "Unnamed course",
    })).filter((course) => course.id && course.id !== "undefined"),
    [courses],
  );
  const trainerOptions = useMemo(
    () => trainers.map((trainer) => ({
      id: String(trainer.id ?? trainer.user_id ?? trainer.trainer_id),
      name: trainer.name || trainer.full_name || trainer.employee_name || "Unnamed trainer",
    })).filter((trainer) => trainer.id && trainer.id !== "undefined"),
    [trainers],
  );
  const batchOptions = useMemo(
    () => batchTimes.map((batch) => {
      if (typeof batch === "string") return batch;
      return batch.batch_timing || batch.batch_time || batch.name || batch.time || "";
    }).filter(Boolean),
    [batchTimes],
  );

  const requiredFields = {
    0: [
      ["firstName", "First name"],
      ["fatherName", "Father's name"],
      ["email", "Email address"],
      ["mobile", "Mobile number"],
      ["emergencyNumber", "Emergency number"],
      ["dob", "Date of birth"],
    ],
    1: [["duration", "Duration"], ["course", "Course"], ["trainingMode", "Mode of training"], ["fee", "Fee"]],
    2: [["joiningDate", "Date of joining"], ["batch", "Batch"], ["trainer", "Trainer"]],
  };

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setFeedback("");
  };

  const field = (name) => ({
    name,
    value: form[name],
    onChange: updateField,
    error: errors[name],
  });

  const validateStep = (step) => {
    const nextErrors = {};
    (requiredFields[step] || []).forEach(([name, label]) => {
      if (!String(form[name] ?? "").trim()) nextErrors[name] = `${label} is required.`;
    });
    if (step === 0 && form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (step === 0 && form.dob && form.dob > dobMaxDate()) {
      nextErrors.dob = "Trainees must be at least 15 years old.";
    }
    if (step === 0 && form.mobile && !/^\+?[0-9\s()-]{10,20}$/.test(form.mobile)) {
      nextErrors.mobile = "Enter a valid mobile number.";
    }
    if (step === 0 && form.emergencyNumber && !/^\+?[0-9\s()-]{10,20}$/.test(form.emergencyNumber)) {
      nextErrors.emergencyNumber = "Enter a valid emergency number.";
    }
    if (step === 1 && form.fee && !/^\d{1,8}(?:\.\d{1,2})?$/.test(form.fee)) {
      nextErrors.fee = "Enter a fee with up to 8 digits and 2 decimal places.";
    }
    return nextErrors;
  };

  const goToStep = (nextStep) => {
    if (nextStep < 0 || nextStep >= steps.length) return;
    if (nextStep > activeStep) {
      const nextErrors = validateStep(activeStep);
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length) return;
    }
    setActiveStep(nextStep);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const allErrors = {};
    [0, 1, 2].forEach((step) => {
      Object.assign(allErrors, validateStep(step));
    });
    setErrors(allErrors);
    if (Object.keys(allErrors).length) return;

    const payload = {
      first_name: form.firstName.trim(),
      last_name: form.lastName.trim(),
      father_name: form.fatherName.trim(),
      email: form.email.trim(),
      mobile_number: form.mobile.trim(),
      emergency_number: form.emergencyNumber.trim(),
      dob: form.dob,
      gender: form.gender,
      duration: String(form.duration),
      course_id: Number(form.course),
      trainer_id: Number(form.trainer),
      fee: form.fee,
      joining_date: form.joiningDate,
      batch_timing: form.batch,
      training_mode: form.trainingMode,
      address: form.address.trim(),
      education: form.studies.trim(),
      notes: form.notes.trim(),
    };

    setSaving(true);
    try {
      const action = traineeId
        ? updateTrainee({ id: traineeId, data: payload })
        : createTrainee(payload);
      const response = await dispatch(action).unwrap();
      showToast({
        type: "success",
        title: traineeId ? "Trainee updated" : "Trainee created",
        message: response?.message || "Trainee saved successfully.",
      });
      navigate("/trainee/trainee-listing");
    } catch (error) {
      showToast({
        type: "error",
        title: traineeId ? "Unable to update trainee" : "Unable to create trainee",
        message: typeof error === "string" ? error : "Failed to save trainee details.",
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
          <span>Training</span>
          <span className="text-neutral-300">/</span>
          <span className="text-brand-teal">{traineeId ? "Edit Trainee" : "Add Trainee"}</span>
        </div>
        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <UserRoundPlus size={23} />
          </span>
          {traineeId ? "Edit Trainee" : "Add Trainee"}
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Enter the trainee's personal, course and enrollment details.
        </p>
      </header>

      <StepNavigation activeStep={activeStep} onStepClick={goToStep} />

      <form onSubmit={handleSubmit} className="mt-5 space-y-5" noValidate>
        {activeStep === 0 && (
          <FormSection title="Personal Information" icon={IdCard}>
            <FormField label="First Name" required error={errors.firstName}>
              <input {...field("firstName")} placeholder="Enter first name" />
            </FormField>
            <FormField label="Last Name">
              <input {...field("lastName")} placeholder="Enter last name" />
            </FormField>
            <FormField label="Father's Name" required error={errors.fatherName}>
              <input {...field("fatherName")} placeholder="Enter father's name" />
            </FormField>
            <FormField label="Email Address" required error={errors.email}>
              <input {...field("email")} type="email" placeholder="Enter email address" />
            </FormField>
            <FormField label="Mobile Number" required error={errors.mobile}>
              <input {...field("mobile")} inputMode="tel" placeholder="Enter mobile number" />
            </FormField>
            <FormField label="Emergency Number" required error={errors.emergencyNumber}>
              <input {...field("emergencyNumber")} inputMode="tel" placeholder="Enter emergency number" />
            </FormField>
            <div className="xl:col-span-1">
              <FormField label="Address">
                <input {...field("address")} placeholder="Enter address" />
              </FormField>
            </div>
            <FormField label="D.O.B." required error={errors.dob}>
              <input {...field("dob")} type="date" max={dobMaxDate()} />
            </FormField>
            <FormField label="Add Studies">
              <input {...field("studies")} placeholder="Enter education details" />
            </FormField>
            <div className="xl:col-span-3">
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-text-secondary">Gender <span className="text-danger">*</span></legend>
                <div className="flex gap-6">
                  {["Male", "Female"].map((gender) => (
                    <label key={gender} className="flex items-center gap-2 text-sm text-text-secondary">
                      <input type="radio" name="gender" value={gender} checked={form.gender === gender} onChange={updateField} className="accent-brand-teal" />
                      {gender}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </FormSection>
        )}

        {activeStep === 1 && (
          <FormSection title="Course Details" icon={GraduationCap}>
            <FormField label="Duration" required error={errors.duration}>
              <select {...field("duration")}>
                <option value="">Select Duration</option>
                  {[1, 2, 3, 4, 5].map((months) => (
                    <option key={months} value={String(months)}>
                      {months} {months === 1 ? "Month" : "Months"}
                    </option>
                  ))}
              </select>
            </FormField>
            <FormField label="Course" required error={errors.course}>
              <select {...field("course")}>
                <option value="">Select Course</option>
                {courseOptions.map((course) => (
                  <option key={course.id} value={course.id}>{course.name}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Mode of Training" required error={errors.trainingMode}>
              <select {...field("trainingMode")}>
                <option value="">Select Mode</option>
                <option value="Online">Online</option>
                <option value="Offline">Offline</option>
              </select>
            </FormField>
            <FormField label="Fee" required error={errors.fee}>
              <input {...field("fee")} type="number" min="0" max="99999999.99" step="0.01" placeholder="Enter fee" />
            </FormField>
          </FormSection>
        )}

        {activeStep === 2 && (
          <FormSection title="Enrollment" icon={UserRoundPlus}>
            <FormField label="Date of Joining" required error={errors.joiningDate}>
              <input {...field("joiningDate")} type="date" />
            </FormField>
            <FormField label="Batch Timing" required error={errors.batch}>
              <select {...field("batch")}>
                <option value="">Select Batch</option>
                {batchOptions.map((batch) => (
                  <option key={batch} value={batch}>{batch}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Trainer" required error={errors.trainer}>
              <select {...field("trainer")}>
                <option value="">Select Trainer</option>
                {trainerOptions.map((trainer) => (
                  <option key={trainer.id} value={trainer.id}>{trainer.name}</option>
                ))}
              </select>
            </FormField>
          </FormSection>
        )}

        {activeStep === 3 && (
          <FormSection title="Miscellaneous" icon={MoreHorizontal}>
            <div className="xl:col-span-3">
              <FormField label="Notes">
                <textarea {...field("notes")} rows={7} placeholder="Enter any notes" />
              </FormField>
            </div>
          </FormSection>
        )}

        {feedback && (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-brand-teal-soft bg-brand-teal-soft px-4 py-3 text-sm font-medium text-brand-teal-dark">
            <Check size={17} />
            {feedback}
          </div>
        )}

        <div className="flex justify-between gap-3">
          <button
            type="button"
            onClick={() => goToStep(activeStep - 1)}
            disabled={activeStep === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-border-default bg-white px-5 py-2.5 text-sm font-medium text-neutral-600 transition hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft size={17} />
            Previous
          </button>

          {activeStep < steps.length - 1 ? (
            <button
              type="button"
              onClick={() => goToStep(activeStep + 1)}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-teal-dark"
            >
              Next: {steps[activeStep + 1].label}
              <ArrowRight size={17} />
            </button>
          ) : (
            <button
              type="submit"
              disabled={saving || loading}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-teal-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save size={17} />
              {saving ? "Saving..." : traineeId ? "Update Trainee Details" : "Save Trainee Details"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
