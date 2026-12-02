import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CalendarDays,
  CircleDollarSign,
  Loader2,
  Tags,
  UsersRound,
} from "lucide-react";

import Button from "../components/common/Button";
import { fetchProjectById } from "../redux/actions/projectActions";

const readValue = (record, keys) => {
  for (const key of keys) {
    const value = record?.[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
};

const formatValue = (value) => {
  if (value === undefined || value === null || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) {
    return value.map(formatValue).filter(Boolean).join(", ") || "—";
  }
  if (value && typeof value === "object") {
    return formatValue(
      value.name ??
        value.label ??
        value.title ??
        value.full_name ??
        value.value ??
        value.code ??
        value.id ??
        "Details available",
    );
  }
  return String(value);
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const formatType = (project) => {
  const typeLabel = readValue(project, ["type_label", "type_name"]);
  if (typeLabel) return formatValue(typeLabel);
  if (String(project?.type) === "1") return "Fixed";
  if (String(project?.type) === "2") return "Hourly";
  return formatValue(project?.type);
};

const isArchived = (project) =>
  ["1", "true", "yes"].includes(
    String(readValue(project, ["is_archive", "archived"]) ?? "").toLowerCase(),
  );

function DetailSection({ title, icon: Icon, fields }) {
  return (
    <section className="rounded-2xl border border-border-default/80 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-center gap-3 border-b border-border-light pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal-dark">
          <Icon size={20} />
        </div>
        <h2 className="text-base font-semibold text-brand-navy">{title}</h2>
      </div>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
        {fields.map(({ label, value, date, tags }) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs font-medium text-neutral-500">{label}</dt>
            <dd className="mt-1 break-words text-sm font-medium text-text-secondary">
              {date ? (
                formatDateTime(value)
              ) : tags && Array.isArray(value) && value.length ? (
                <span className="flex flex-wrap gap-1.5">
                  {value.map((tag, index) => (
                    <span
                      key={`${formatValue(tag)}-${index}`}
                      className="rounded-full bg-surface-muted px-2.5 py-1 text-xs font-medium text-text-secondary"
                    >
                      {formatValue(tag)}
                    </span>
                  ))}
                </span>
              ) : (
                formatValue(value ?? "—")
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function ProjectDetails() {
  const { projectId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const {
    projectDetail,
    projectDetailLoading,
    projectDetailError,
  } = useSelector((state) => state.projects);

  useEffect(() => {
    const request = dispatch(fetchProjectById(projectId));
    return () => request.abort();
  }, [dispatch, projectId]);

  const loadProject = () => dispatch(fetchProjectById(projectId));
  const projectNameValue = readValue(projectDetail, ["name", "project_name"]);
  const projectName = projectNameValue
    ? formatValue(projectNameValue)
    : "Project details";
  const archived = isArchived(projectDetail);
  const dealAmount = readValue(projectDetail, ["deal_amount"]);
  const currency = readValue(projectDetail, ["currency"]);
  const formattedDealAmount =
    dealAmount === undefined
      ? undefined
      : `${currency ? `${formatValue(currency)} ` : ""}${formatValue(dealAmount)}`;

  const overviewFields = [
    { label: "Description", value: readValue(projectDetail, ["description"]) },
    { label: "Client code", value: readValue(projectDetail, ["client_code"]) },
    { label: "Type", value: formatType(projectDetail) },
    { label: "Tags", value: readValue(projectDetail, ["tags"]), tags: true },
  ];
  const ownershipFields = [
    {
      label: "Project owner",
      value: readValue(projectDetail, ["project_owner", "owner"]),
    },
    { label: "Owner ID", value: readValue(projectDetail, ["po"]) },
    { label: "Deal amount", value: formattedDealAmount },
  ];
  const teamFields = [
    { label: "Assignees", value: readValue(projectDetail, ["assignees"]) },
    {
      label: "Sales assignees",
      value: readValue(projectDetail, ["sales_assignees"]),
    },
  ];
  const recordFields = [
    { label: "Created", value: readValue(projectDetail, ["created_at"]), date: true },
    { label: "Last updated", value: readValue(projectDetail, ["updated_at"]), date: true },
  ];

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mx-auto w-full max-w-7xl">
        <header className="mb-6">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/projects/listing")}
          >
            <ArrowLeft size={16} />
            Project listing
          </Button>
          <p className="mt-5 text-xs font-medium text-neutral-500">
            Trigvent / Projects / Details
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
            Project details
          </h1>
        </header>

        {projectDetailLoading ? (
          <div className="flex min-h-72 items-center justify-center rounded-2xl border border-border-default bg-white">
            <Loader2 className="animate-spin text-brand-teal" size={28} />
            <span className="ml-3 text-sm text-neutral-500">
              Loading project details...
            </span>
          </div>
        ) : projectDetailError ? (
          <section className="rounded-2xl border border-danger/20 bg-white p-8 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-brand-navy">
              Unable to load project details
            </h2>
            <p role="alert" className="mt-2 text-sm text-danger">
              {projectDetailError}
            </p>
            <Button className="mt-5" onClick={loadProject}>
              Try again
            </Button>
          </section>
        ) : projectDetail ? (
          <>
            <section className="mb-6 overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
              <div className="h-1.5 bg-gradient-to-r from-brand-navy via-brand-teal to-brand-teal-light" />
              <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand-teal-soft text-brand-teal-dark">
                  <BriefcaseBusiness size={30} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="break-words text-xl font-semibold tracking-tight text-brand-navy sm:text-2xl">
                      {projectName}
                    </h2>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        archived
                          ? "bg-warning-soft text-warning-dark"
                          : "bg-success-soft text-success-dark"
                      }`}
                    >
                      {archived ? "Archived" : "Active"}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-neutral-500">
                    Client code:{" "}
                    {formatValue(readValue(projectDetail, ["client_code"]) ?? "—")}
                  </p>
                </div>
                {projectDetail.id !== undefined && (
                  <div className="rounded-xl bg-surface-subtle px-4 py-3 text-sm">
                    <p className="text-xs text-neutral-500">Project ID</p>
                    <p className="mt-1 font-semibold text-brand-navy">
                      {formatValue(projectDetail.id)}
                    </p>
                  </div>
                )}
              </div>
            </section>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <DetailSection
                title="Project overview"
                icon={Tags}
                fields={overviewFields}
              />
              <DetailSection
                title="Ownership and commercial details"
                icon={CircleDollarSign}
                fields={ownershipFields}
              />
              <DetailSection
                title="Project team"
                icon={UsersRound}
                fields={teamFields}
              />
              <DetailSection
                title="Record information"
                icon={CalendarDays}
                fields={recordFields}
              />
            </div>
          </>
        ) : (
          <section className="rounded-2xl border border-border-default bg-white p-8 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-brand-navy">
              Project details are unavailable
            </h2>
            <p className="mt-2 text-sm text-neutral-500">
              Return to the project listing and select a project to view.
            </p>
            <Button
              variant="outline"
              className="mt-5"
              onClick={() => navigate("/projects/listing")}
            >
              Project listing
            </Button>
          </section>
        )}
      </div>
    </main>
  );
}
