import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarDays,
  Code2,
  FileText,
  SlidersHorizontal,
  Trophy,
} from "lucide-react";

const settingsSections = [
  {
    title: "Employee of the Month",
    description: "Manage monthly employee recognition awards.",
    path: "/settings/eom",
    icon: Trophy,
  },
  {
    title: "Holidays",
    description: "Manage company holiday dates, images, and visibility.",
    path: "/settings/holidays",
    icon: CalendarDays,
  },
  {
    title: "Policy Documents",
    description: "Upload the company induction manual and holiday policy PDFs.",
    path: "/settings/policy-documents",
    icon: FileText,
  },
  {
    title: "Coding Standards",
    description: "Maintain the shared company coding guidelines.",
    path: "/settings/coding-standards",
    icon: Code2,
  },
  {
    title: "Salary Settings",
    description: "Configure company details and pay slip calculation values.",
    path: "/financial/payslips-settings",
    icon: SlidersHorizontal,
  },
];

export default function Settings() {
  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
        <span>Trigvent</span><span className="text-neutral-300">/</span>
        <span className="text-brand-teal">Company Settings</span>
      </div>
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          Company Settings
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Configure company-wide information and documents.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {settingsSections.map(({ title, description, path, icon: Icon }) => (
          <Link
            key={path}
            to={path}
            className="group rounded-2xl border border-border-default/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-teal/40 hover:shadow-md"
          >
            <div className="flex items-start justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
                <Icon size={22} />
              </span>
              <ArrowUpRight size={18} className="text-neutral-300 transition group-hover:text-brand-teal" />
            </div>
            <h2 className="mt-5 font-semibold text-brand-navy">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-neutral-500">{description}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
