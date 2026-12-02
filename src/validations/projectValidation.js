import * as Yup from "yup";

export const projectValidationSchema = Yup.object({
  projectName: Yup.string()
    .trim()
    .required("Project name is required."),

  clientCode: Yup.string()
    .trim()
    .nullable(),

  description: Yup.string()
    .trim()
    .required("Description is required."),

  tags: Yup.array()
    .of(Yup.string().required()),

  po: Yup.string()
    .required("Please select a PO."),

  teamMembers: Yup.array()
    .of(Yup.string().required()),

  salesManagers: Yup.array()
    .of(Yup.string().required())
    .min(1, "Please select at least one sales manager.")
    .required("Please select at least one sales manager."),

  currency: Yup.string()
    .required("Please select a currency."),

  dealAmount: Yup.number()
    .transform((value, originalValue) =>
      originalValue === "" ? undefined : value,
    )
    .typeError("Deal amount must be a number.")
    .min(0, "Deal amount cannot be negative.")
    .required("Deal amount is required."),

  type: Yup.string()
    .oneOf(["1", "2"], "Please select a valid project type.")
    .required("Please select a project type."),
});
