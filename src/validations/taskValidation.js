import * as Yup from "yup";

export const taskValidationSchema = Yup.object({
  date: Yup.string().required("Please select a date."),
  hours: Yup.string()
    .oneOf(
      Array.from({ length: 25 }, (_, hour) => String(hour)),
      "Select a valid number of hours.",
    )
    .required("Please select hours."),
  minutes: Yup.string()
    .oneOf(["0", "15", "30", "45"], "Select a valid number of minutes.")
    .required("Please select minutes."),
  project_id: Yup.string().required("Please select a project."),
  description: Yup.string()
    .trim()
    .required("Please enter a task description."),
}).test(
  "valid-duration",
  "Time must be between 1 and 1440 minutes.",
  (values) => {
    const totalMinutes =
      Number(values.hours || 0) * 60 + Number(values.minutes || 0);
    return totalMinutes >= 1 && totalMinutes <= 1440;
  },
);
