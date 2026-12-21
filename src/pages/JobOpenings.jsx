import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import axiosInstance from "../api/axiosInstance";
import DataTable from "../components/common/DataTable";
import DeleteConfirmationDialog from "../components/common/DeleteConfirmationDialog";
import { useToast } from "../components/ToastProvider";

const emptyForm = {
  position: "",
  description: "",
  salary: "",
  location: "",
  jobType: "Full-Time",
  status: "enabled",
};

const locationOptions = [
  "Remote",
  "Hybrid",
  "In Office (Yamunanagar)",
  "In Office (Mohali)",
];

const inputClass =
  "w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10";

function getErrorMessage(error) {
  const response = error?.response?.data;
  const validation = response?.errors
    ? Object.values(response.errors).flat().filter(Boolean).join(" ")
    : "";
  return validation || response?.message || error?.message || "Please try again.";
}

function ensureSuccessfulResponse(response) {
  if (response.data?.success === false) {
    const error = new Error(response.data.message || "The request was not successful.");
    error.response = { data: response.data };
    throw error;
  }
  return response.data;
}

function formatSalary(value) {
  const amount = Number(value);
  return value === null || value === undefined || value === "" || !Number.isFinite(amount)
    ? "—"
    : amount.toLocaleString("en-IN");
}

export default function JobOpenings() {
  const { showToast } = useToast();
  const [openings, setOpenings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, perPage: 25, total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOpening, setEditingOpening] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadOpenings = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = ensureSuccessfulResponse(
        await axiosInstance.get("/current-openings", {
          params: {
            page,
            per_page: 25,
            search: search.trim() || undefined,
            sort: "id",
            order: "desc",
          },
        }),
      );
      const rows = Array.isArray(response.data) ? response.data : [];
      const meta = response.meta || {};
      setOpenings(rows);
      setPagination({
        page: Number(meta.current_page || meta.page || page),
        perPage: Number(meta.per_page || 25),
        total: Number(meta.total || 0),
      });
    } catch (error) {
      const message = getErrorMessage(error);
      setOpenings([]);
      setLoadError(message);
      showToast({
        type: "error",
        title: "Unable to load job openings",
        message,
      });
    } finally {
      setLoading(false);
    }
  }, [page, search, showToast]);

  useEffect(() => {
    // Load the current page and search results after their query state changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadOpenings();
  }, [loadOpenings]);

  const openCreate = () => {
    setEditingOpening(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = useCallback(async (id) => {
    setEditingOpening(null);
    setForm(emptyForm);
    setModalOpen(true);
    setFormLoading(true);
    try {
      const response = ensureSuccessfulResponse(
        await axiosInstance.get(`/current-openings/${id}`),
      );
      const opening = response.data;
      if (!opening) throw new Error("Opening details were not returned.");
      setEditingOpening(opening);
      setForm({
        position: opening.position || "",
        description: opening.description || "",
        salary: opening.salary === null || opening.salary === undefined
          ? ""
          : String(opening.salary),
        location: opening.location || "",
        jobType: opening.job_type || "",
        status: opening.status || "enabled",
      });
    } catch (error) {
      setModalOpen(false);
      showToast({
        type: "error",
        title: "Unable to load job opening",
        message: getErrorMessage(error),
      });
    } finally {
      setFormLoading(false);
    }
  }, [showToast]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const payload = {
      position: form.position.trim(),
      description: form.description.trim(),
      location: form.location.trim(),
      job_type: form.jobType.trim(),
      ...(form.salary !== "" ? { salary: Number(form.salary) } : {}),
      ...(editingOpening ? { status: form.status } : {}),
    };

    setSaving(true);
    try {
      const result = editingOpening
        ? await axiosInstance.put(`/current-openings/${editingOpening.id}`, payload)
        : await axiosInstance.post("/current-openings", payload);
      const response = ensureSuccessfulResponse(result);
      setModalOpen(false);
      await loadOpenings();
      showToast({
        type: "success",
        title: editingOpening ? "Opening updated" : "Opening created",
        message: response.message || (
          editingOpening
            ? "The job opening was updated successfully."
            : "The job opening was created successfully."
        ),
      });
    } catch (error) {
      showToast({
        type: "error",
        title: editingOpening ? "Unable to update opening" : "Unable to create opening",
        message: getErrorMessage(error),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = ensureSuccessfulResponse(
        await axiosInstance.delete(`/current-openings/${deleteTarget.id}`),
      );
      setDeleteTarget(null);
      await loadOpenings();
      showToast({
        type: "success",
        title: "Opening deleted",
        message: response.message || "The job opening was deleted.",
      });
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to delete opening",
        message: getErrorMessage(error),
      });
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo(() => [
    {
      field: "serialNumber",
      headerName: "Sr.No.",
      cellSx: { width: 75, color: "var(--color-neutral-400)" },
      render: (_value, _row, index) => index + 1,
    },
    {
      field: "position",
      headerName: "Position",
      headerSx: { width: 260, minWidth: 260 },
      cellSx: { width: 260, minWidth: 260 },
      render: (value) => <span className="font-semibold text-brand-navy">{value}</span>,
    },
    {
      field: "location",
      headerName: "Location",
      render: (value) => (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <MapPin size={14} className="text-neutral-400" />
          {value || "—"}
        </span>
      ),
    },
    {
      field: "salary",
      headerName: "Salary",
      render: (value) => formatSalary(value),
    },
    {
      field: "description",
      headerName: "Description",
      cellSx: { maxWidth: 340 },
      render: (value) => (
        <span className="block max-w-[340px] truncate" title={value || ""}>
          {value || "—"}
        </span>
      ),
    },
    {
      field: "status",
      headerName: "Status",
      align: "center",
      render: (value) => {
        const enabled = String(value).toLowerCase() === "enabled";
        return (
          <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${enabled
              ? "bg-success-soft text-success-dark"
              : "bg-neutral-100 text-neutral-600"
            }`}>
            {enabled ? "Enabled" : "Disabled"}
          </span>
        );
      },
    },
    {
      field: "actions",
      headerName: "Actions",
      align: "center",
      render: (_value, opening) => (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => openEdit(opening.id)}
            title="Edit opening"
            aria-label={`Edit ${opening.position}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-brand-teal/30 text-brand-teal transition hover:bg-brand-teal-soft"
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(opening)}
            title="Delete opening"
            aria-label={`Delete ${opening.position}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-danger/30 text-danger transition hover:bg-danger-soft"
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ], [openEdit]);

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
        <span>Trigvent</span>
        <span className="text-neutral-300">/</span>
        <span>Company Settings</span>
        <span className="text-neutral-300">/</span>
        <span className="text-brand-teal">Job Openings</span>
      </div>

      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
              <BriefcaseBusiness size={23} />
            </span>
            Current Openings
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            Manage open positions and their application details.
          </p>
        </div>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        <div className="border-b border-border-light p-4 sm:px-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-brand-navy">Opening Listing</h2>
              <p className="mt-1 text-sm text-neutral-500">
                Search, update, and manage current job openings.
              </p>
            </div>
            {pagination.total > 0 && (
              <span className="w-fit rounded-full bg-brand-teal-soft px-3 py-1 text-xs font-semibold text-brand-teal-dark">
                {pagination.total} {pagination.total === 1 ? "opening" : "openings"}
              </span>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {loadError && (
            <p role="alert" className="mb-4 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger-dark">
              {loadError}
            </p>
          )}
          <DataTable
            columns={columns}
            rows={openings}
            rowKey="id"
            loading={loading}
            minWidth={1000}
            search
            searchPlaceholder="Search by position, description or location..."
            onSearch={(value) => {
              setPage(1);
              setSearch(value);
            }}
            pagination={{
              page: pagination.page,
              perPage: pagination.perPage,
              total: pagination.total,
              onPageChange: setPage,
            }}
            actions={
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-teal-dark"
              >
                <Plus size={17} />
                Add Opening
              </button>
            }
          />
        </div>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="opening-form-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setModalOpen(false);
          }}
        >
          <form onSubmit={handleSubmit} className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-brand-navy px-5 py-4 text-white">
              <div>
                <h2 id="opening-form-title" className="text-lg font-semibold">
                  {editingOpening ? "Edit Opening" : "Add Opening"}
                </h2>
                <p className="mt-0.5 text-xs text-white/70">Enter the position and employment details.</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                aria-label="Close dialog"
                className="rounded-lg p-1 text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            {formLoading ? (
              <div className="flex min-h-60 items-center justify-center gap-2 text-sm text-neutral-500">
                <Loader2 size={18} className="animate-spin text-brand-teal" />
                Loading opening...
              </div>
            ) : (
              <>
                <div className="max-h-[70vh] space-y-4 overflow-y-auto p-5 sm:p-6">
                  <div>
                    <label htmlFor="opening-position" className="mb-2 block text-sm font-medium text-text-secondary">
                      Position <span className="text-danger">*</span>
                    </label>
                    <input
                      id="opening-position"
                      required
                      maxLength={255}
                      value={form.position}
                      onChange={(event) => updateField("position", event.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="opening-description" className="mb-2 block text-sm font-medium text-text-secondary">
                      Description <span className="text-danger">*</span>
                    </label>
                    <textarea
                      id="opening-description"
                      required
                      rows={4}
                      value={form.description}
                      onChange={(event) => updateField("description", event.target.value)}
                      className={`${inputClass} resize-y`}
                    />
                  </div>
                  <div>
                    <label htmlFor="opening-salary" className="mb-2 block text-sm font-medium text-text-secondary">
                      Salary <span className="text-xs font-normal text-neutral-400">(optional)</span>
                    </label>
                    <input
                      id="opening-salary"
                      type="number"
                      min="0"
                      max="10000000"
                      step="any"
                      value={form.salary}
                      onChange={(event) => updateField("salary", event.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="opening-location" className="mb-2 block text-sm font-medium text-text-secondary">
                      Location <span className="text-danger">*</span>
                    </label>
                    <select
                      id="opening-location"
                      required
                      value={form.location}
                      onChange={(event) => updateField("location", event.target.value)}
                      className={inputClass}
                    >
                      <option value="" disabled>Select a location</option>
                      {form.location && !locationOptions.includes(form.location) && (
                        <option value={form.location}>{form.location}</option>
                      )}
                      {locationOptions.map((location) => (
                        <option key={location} value={location}>{location}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="opening-job-type" className="mb-2 block text-sm font-medium text-text-secondary">
                      Job Type <span className="text-danger">*</span>
                    </label>
                    <input
                      id="opening-job-type"
                      required
                      maxLength={100}
                      placeholder="Full-Time, Part-Time..."
                      value={form.jobType}
                      onChange={(event) => updateField("jobType", event.target.value)}
                      className={inputClass}
                    />
                  </div>
                  {editingOpening && (
                    <div>
                      <label htmlFor="opening-status" className="mb-2 block text-sm font-medium text-text-secondary">
                        Status <span className="text-danger">*</span>
                      </label>
                      <select
                        id="opening-status"
                        required
                        value={form.status}
                        onChange={(event) => updateField("status", event.target.value)}
                        className={inputClass}
                      >
                        <option value="enabled">Enabled</option>
                        <option value="disabled">Disabled</option>
                      </select>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-3 border-t border-border-default px-5 py-4 sm:px-6">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    disabled={saving}
                    className="rounded-xl border border-border-default px-4 py-2.5 text-sm font-medium text-text-secondary transition hover:bg-surface-subtle"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-teal-dark disabled:opacity-60"
                  >
                    {saving && <Loader2 size={16} className="animate-spin" />}
                    {editingOpening ? "Save Changes" : "Add Opening"}
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}

      <DeleteConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete job opening?"
        itemName={deleteTarget?.position}
        loading={deleting}
      />
    </main>
  );
}
