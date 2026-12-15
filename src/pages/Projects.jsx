import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  BriefcaseBusiness,
  Eye,
  Flag,
  Pencil,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import axiosInstance from "../api/axiosInstance";
import Button from "../components/common/Button";
import DataTable from "../components/common/DataTable";
import DeleteConfirmationDialog from "../components/common/DeleteConfirmationDialog";
import { useToast } from "../components/ToastProvider";

const DEFAULT_PER_PAGE = 25;
const selectClass =
  "h-10 min-w-40 rounded-xl border border-border-default bg-white px-3 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10";

const readPositiveInteger = (value, fallback) => {
  const parsedValue = Number.parseInt(value || "", 10);
  return Number.isInteger(parsedValue) && parsedValue > 0
    ? parsedValue
    : fallback;
};

const getLookupRows = (payload) => {
  if (payload?.success === false) {
    throw new Error(payload.message || "Failed to load client codes.");
  }

  const candidates = [
    payload?.data,
    payload?.data?.data,
    payload?.data?.client_codes,
    payload?.client_codes,
  ];
  const rows = candidates.find(Array.isArray);
  if (!rows) {
    throw new Error("The client-code lookup returned an invalid response.");
  }

  return rows
    .map((item) => {
      if (typeof item === "string" || typeof item === "number") {
        return { value: String(item), label: String(item) };
      }

      const value = item?.client_code ?? item?.code ?? item?.value ?? item?.id;
      const label =
        item?.client_name ??
        item?.name ??
        item?.label ??
        item?.client_code ??
        item?.code;

      return value !== undefined && value !== null && label
        ? { value: String(value), label: String(label) }
        : null;
    })
    .filter(Boolean);
};

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

const formatTags = (tags) => {
  if (Array.isArray(tags)) return tags.filter(Boolean).join(", ");
  return tags || "";
};

export default function Projects() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const [projects, setProjects] = useState([]);
  const [pendingProjectAction, setPendingProjectAction] = useState(null);
  const [projectActionLoadingId, setProjectActionLoadingId] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    perPage: DEFAULT_PER_PAGE,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [clientCodes, setClientCodes] = useState([]);
  const [clientsLoading, setClientsLoading] = useState(true);
  const [clientsError, setClientsError] = useState("");
  const page = readPositiveInteger(searchParams.get("page"), 1);
  const perPage = readPositiveInteger(
    searchParams.get("per_page"),
    DEFAULT_PER_PAGE,
  );
  const archive = searchParams.get("archive") || "0";
  const clientCode = searchParams.get("client_code") || "";
  const keyword = searchParams.get("keyword") || "";
  const sortBy = searchParams.get("sort_by") || "name";
  const sortDir = searchParams.get("sort_dir") === "desc" ? "desc" : "asc";

  const requestParams = useMemo(
    () => ({
      archive,
      ...(clientCode ? { client_code: clientCode } : {}),
      ...(keyword ? { keyword } : {}),
      page,
      per_page: perPage,
      sort_by: sortBy,
      sort_dir: sortDir,
    }),
    [archive, clientCode, keyword, page, perPage, sortBy, sortDir],
  );

  const updateQueryParams = useCallback(
    (updates) => {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        Object.entries(updates).forEach(([key, value]) => {
          if (value === null || value === undefined || value === "") {
            next.delete(key);
          } else {
            next.set(key, String(value));
          }
        });
        return next;
      });
    },
    [setSearchParams],
  );

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve()
      .then(() => {
        if (controller.signal.aborted) return null;
        setLoading(true);
        setError("");
        return axiosInstance.get("/projects", {
          params: requestParams,
          signal: controller.signal,
        });
      })
      .then((response) => {
        if (!response || controller.signal.aborted) return;
        const { data } = response;
        if (data?.success === false) {
          throw new Error(data.message || "Failed to load projects.");
        }
        if (!Array.isArray(data?.data)) {
          throw new Error("The projects API returned an invalid response.");
        }

        const meta = data.meta || {};
        setProjects(data.data);
        setPagination({
          currentPage: Number(meta.current_page) || page,
          perPage: Number(meta.per_page) || perPage,
          total: Number(meta.total) || 0,
        });
      })
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        setError(getErrorMessage(requestError, "Failed to load projects."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [page, perPage, reloadKey, requestParams]);

  const loadClientCodes = useCallback(async (signal) => {
    setClientsLoading(true);
    setClientsError("");
    try {
      const { data } = await axiosInstance.get("/lookups/client-codes", {
        signal,
      });
      setClientCodes(getLookupRows(data));
    } catch (requestError) {
      if (signal.aborted) return;
      setClientsError(
        getErrorMessage(requestError, "Failed to load client codes."),
      );
    } finally {
      if (!signal.aborted) setClientsLoading(false);
    }
  }, []);

  const handleArchiveProject = async () => {
    const { project, action } = pendingProjectAction || {};
    if (
      !project ||
      project.id === undefined ||
      project.id === null ||
      projectActionLoadingId !== null
    ) {
      return;
    }

    const isUnarchiving = action === "unarchive";
    const actionLabel = isUnarchiving ? "unarchive" : "archive";
    setProjectActionLoadingId(project.id);
    try {
      const { data } = await axiosInstance.post(
        `/projects/${encodeURIComponent(project.id)}/${actionLabel}`,
      );
      if (data?.success === false) {
        throw new Error(data.message || `Failed to ${actionLabel} project.`);
      }

      showToast({
        type: "success",
        title: `Project ${isUnarchiving ? "Unarchived" : "Archived"}`,
        message:
          data?.message ||
          `Project ${isUnarchiving ? "unarchived" : "archived"} successfully.`,
      });
      setPendingProjectAction(null);
      setReloadKey((current) => current + 1);
    } catch (requestError) {
      showToast({
        type: "error",
        title: `Unable to ${actionLabel} project`,
        message: getErrorMessage(
          requestError,
          `Failed to ${actionLabel} project.`,
        ),
      });
    } finally {
      setProjectActionLoadingId(null);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) loadClientCodes(controller.signal);
    });
    return () => controller.abort();
  }, [loadClientCodes]);

  const handleSort = () => {
    updateQueryParams({
      page: 1,
      sort_by: "name",
      sort_dir: sortDir === "asc" ? "desc" : "asc",
    });
  };

  const columns = [
    {
      field: "serialNumber",
      headerName: "Sr.No",
      cellSx: { width: 72, fontWeight: 600, color: "var(--color-brand-navy)" },
      render: (_, __, index) => (page - 1) * perPage + index + 1,
    },
    {
      field: "name",
      headerName: "Project",
      sortable: true,
      sortActive: true,
      sortDirection: sortDir,
      onSort: handleSort,
      cellSx: { minWidth: 180, fontWeight: 600, color: "var(--color-brand-navy)" },
      render: (value) => value || "—",
    },
    {
      field: "description",
      headerName: "Description",
      cellSx: { minWidth: 220, maxWidth: 340 },
      render: (value) => (
        <span className="block truncate" title={value || ""}>
          {value || "—"}
        </span>
      ),
    },
    {
      field: "tags",
      headerName: "Tags",
      cellSx: { minWidth: 200, maxWidth: 340 },
      render: (value) => (
        <span className="block truncate" title={formatTags(value)}>
          {formatTags(value) || "—"}
        </span>
      ),
    },
    {
      field: "owner",
      headerName: "Owner",
      cellSx: { minWidth: 140 },
      render: (value) => value || "—",
    },
    {
      field: "client_code",
      headerName: "Client Code",
      cellSx: { minWidth: 150 },
      render: (value) => value || "—",
    },
    {
      field: "type_label",
      headerName: "Type",
      cellSx: { minWidth: 100 },
      render: (value) => value || "—",
    },
    {
      field: "actions",
      headerName: "Action",
      align: "center",
      cellSx: { minWidth: 190 },
      render: (_, project) => {
        const isUnarchiving = archive === "1";
        const ArchiveActionIcon = isUnarchiving ? ArchiveRestore : Archive;

        return (
          <div className="flex items-center justify-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              title="View project"
              aria-label={`View ${project.name || "project"}`}
              onClick={() =>
                navigate(`/projects/view/${encodeURIComponent(project.id)}`)
              }
              disabled={project.id === undefined || project.id === null}
              className="text-blue-600 hover:bg-blue-50 focus-visible:ring-blue-500"
            >
              <Eye size={18} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Edit project"
              aria-label={`Edit ${project.name || "project"}`}
              className="text-green-700 hover:bg-green-50 focus-visible:ring-green-600"
              onClick={() =>
                navigate(`/projects/edit/${encodeURIComponent(project.id)}`)
              }
              disabled={project.id === undefined || project.id === null}
            >
              <Pencil size={18} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title={`${isUnarchiving ? "Unarchive" : "Archive"} project`}
              aria-label={`${isUnarchiving ? "Unarchive" : "Archive"} ${project.name || "project"}`}
              className={
                isUnarchiving
                  ? "text-brand-teal-dark hover:bg-brand-teal-soft focus-visible:ring-brand-teal"
                  : "text-red-600 hover:bg-red-50 focus-visible:ring-red-500"
              }
              onClick={() =>
                setPendingProjectAction({
                  project,
                  action: isUnarchiving ? "unarchive" : "archive",
                })
              }
              disabled={
                project.id === undefined ||
                project.id === null ||
                projectActionLoadingId === project.id
              }
            >
              <ArchiveActionIcon size={18} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Project milestones"
              aria-label={`Milestones for ${project.name || "project"}`}
              onClick={() =>
                navigate(
                  `/projects/${encodeURIComponent(project.id)}/milestones`,
                  { state: { projectName: project.name || "" } },
                )
              }
              disabled={project.id === undefined || project.id === null}
              className="text-cyan-600 hover:bg-cyan-50 focus-visible:ring-cyan-500"
            >
              <Flag size={18} />
            </Button>
          </div>
        );
      },
    },
  ];

  const rows = projects.map((project) => ({
    ...project,
    owner: project.project_owner?.name || project.project_owner || "—",
  }));

  const filters = (
    <div className="flex flex-wrap gap-2">
      <select
        aria-label="Project status"
        className={selectClass}
        value={archive}
        onChange={(event) =>
          updateQueryParams({ archive: event.target.value, page: 1 })
        }
      >
        <option value="0">Active projects</option>
        <option value="1">Archived projects</option>
      </select>
      <select
        aria-label="Client"
        className={selectClass}
        value={clientCode}
        disabled={clientsLoading || Boolean(clientsError)}
        onChange={(event) =>
          updateQueryParams({ client_code: event.target.value, page: 1 })
        }
      >
        <option value="">
          {clientsLoading ? "Loading clients..." : "All clients"}
        </option>
        {clientCodes.map((client) => (
          <option key={client.value} value={client.value}>
            {client.label}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <header className="mb-6">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <span>Trigvent</span>
          <span className="text-neutral-300">/</span>
          <span className="text-brand-teal">Projects</span>
        </div>
        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <BriefcaseBusiness size={23} />
          </span>
          Projects
        </h1>
      </header>

      <section className="rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-brand-navy">
            Project Listing
          </h2>
          {clientsError && (
            <div className="flex items-center gap-2 text-sm text-danger">
              <span role="alert">{clientsError}</span>
              <button
                type="button"
                className="font-semibold underline"
                onClick={() => loadClientCodes(new AbortController().signal)}
              >
                Retry
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger">
            <p role="alert">{error}</p>
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => setReloadKey((current) => current + 1)}
            >
              Retry
            </button>
          </div>
        )}

        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          minWidth={1120}
          loading={loading}
          search
          searchPlaceholder="Search projects..."
          initialSearchValue={keyword}
          key={keyword}
          onSearch={(value) =>
            updateQueryParams({ keyword: value.trim(), page: 1 })
          }
          actions={filters}
          pagination={{
            page: pagination.currentPage,
            perPage: pagination.perPage,
            total: pagination.total,
            onPageChange: (nextPage) =>
              updateQueryParams({ page: nextPage }),
          }}
        />
      </section>
      <DeleteConfirmationDialog
        open={Boolean(pendingProjectAction)}
        onClose={() => setPendingProjectAction(null)}
        onConfirm={handleArchiveProject}
        icon={
          pendingProjectAction?.action === "unarchive"
            ? ArchiveRestore
            : Archive
        }
        iconClassName={
          pendingProjectAction?.action === "unarchive"
            ? "bg-brand-teal-soft text-brand-teal-dark"
            : "bg-warning-soft text-warning-dark"
        }
        title={
          pendingProjectAction?.action === "unarchive"
            ? "Unarchive Project?"
            : "Archive Project?"
        }
        itemName={pendingProjectAction?.project?.name || ""}
        description={
          pendingProjectAction?.action === "unarchive"
            ? `Are you sure you want to unarchive project "${pendingProjectAction.project.name || ""}"? It will return to the active project listing.`
            : `Are you sure you want to archive project "${pendingProjectAction?.project?.name || ""}"? It will be removed from the active project listing.`
        }
        confirmLabel={
          pendingProjectAction?.action === "unarchive" ? "Unarchive" : "Archive"
        }
        loadingLabel={
          pendingProjectAction?.action === "unarchive"
            ? "Unarchiving..."
            : "Archiving..."
        }
        loading={projectActionLoadingId !== null}
      />
    </div>
  );
}
