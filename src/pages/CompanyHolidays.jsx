import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import {
  CalendarDays,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import DataTable from "../components/common/DataTable";
import DeleteConfirmationDialog from "../components/common/DeleteConfirmationDialog";
import { useToast } from "../components/ToastProvider";
import {
  createHoliday,
  deleteHoliday,
  fetchHolidayById,
  fetchHolidays,
  toggleHolidayStatus,
  updateHoliday,
} from "../redux/actions/companySettingsActions";

const emptyForm = {
  date: "",
  title: "",
  is_enabled: true,
  image: null,
};

const imageTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function getRows(response) {
  return Array.isArray(response?.data) ? response.data : [];
}

function getErrorMessage(error) {
  return typeof error === "string" ? error : "Please try again.";
}

export default function CompanyHolidays() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [holidays, setHolidays] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, perPage: 25, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [updatingIds, setUpdatingIds] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const loadHolidays = useCallback(async () => {
    try {
      const response = await dispatch(
        fetchHolidays({ page, per_page: 25, sort: "date", order: "asc" }),
      ).unwrap();
      const meta = response?.meta || {};
      setHolidays(getRows(response));
      setPagination({
        page: Number(meta.current_page || meta.page || page),
        perPage: Number(meta.per_page || 25),
        total: Number(meta.total || 0),
      });
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to load holidays",
        message: getErrorMessage(error),
      });
    } finally {
      setLoading(false);
    }
  }, [dispatch, page, showToast]);

  useEffect(() => {
    // The effect starts the API request; its async completion updates the view state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadHolidays();
  }, [loadHolidays]);

  const openCreate = () => {
    setEditingHoliday(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = useCallback(async (id) => {
    setLoadingEdit(true);
    setModalOpen(true);
    try {
      const response = await dispatch(fetchHolidayById(id)).unwrap();
      const holiday = response?.data || {};
      setEditingHoliday(holiday);
      setForm({
        date: holiday.date || "",
        title: holiday.title || "",
        is_enabled: holiday.is_enabled === true || Number(holiday.is_enabled) === 1,
        image: null,
      });
    } catch (error) {
      setModalOpen(false);
      showToast({
        type: "error",
        title: "Unable to load holiday",
        message: getErrorMessage(error),
      });
    } finally {
      setLoadingEdit(false);
    }
  }, [dispatch, showToast]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.date || !form.title.trim()) {
      showToast({
        type: "error",
        title: "Missing holiday details",
        message: "Enter a date and title before saving.",
      });
      return;
    }
    if (form.title.trim().length > 255) {
      showToast({
        type: "error",
        title: "Title is too long",
        message: "Holiday titles must be 255 characters or fewer.",
      });
      return;
    }
    if (form.image && (!imageTypes.includes(form.image.type) || form.image.size > 2 * 1024 * 1024)) {
      showToast({
        type: "error",
        title: "Invalid holiday image",
        message: "Choose a JPEG, PNG, WEBP, or GIF image under 2 MB.",
      });
      return;
    }

    const data = new FormData();
    data.append("date", form.date);
    data.append("title", form.title.trim());
    data.append("is_enabled", String(form.is_enabled));
    if (form.image) data.append("image", form.image);

    setSaving(true);
    try {
      const action = editingHoliday
        ? updateHoliday({ id: editingHoliday.id, data })
        : createHoliday(data);
      const response = await dispatch(action).unwrap();
      setModalOpen(false);
      await loadHolidays();
      showToast({
        type: "success",
        title: editingHoliday ? "Holiday updated" : "Holiday created",
        message: response?.message || "Holiday saved successfully.",
      });
    } catch (error) {
      showToast({
        type: "error",
        title: editingHoliday ? "Unable to update holiday" : "Unable to create holiday",
        message: getErrorMessage(error),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = useCallback(async (holiday) => {
    setUpdatingIds((current) => [...current, holiday.id]);
    try {
      await dispatch(toggleHolidayStatus(holiday.id)).unwrap();
      await loadHolidays();
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to update holiday status",
        message: getErrorMessage(error),
      });
    } finally {
      setUpdatingIds((current) => current.filter((id) => id !== holiday.id));
    }
  }, [dispatch, loadHolidays, showToast]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await dispatch(deleteHoliday(deleteTarget.id)).unwrap();
      setDeleteTarget(null);
      await loadHolidays();
      showToast({
        type: "success",
        title: "Holiday deleted",
        message: response?.message || "The holiday was deleted successfully.",
      });
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to delete holiday",
        message: getErrorMessage(error),
      });
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        field: "image",
        headerName: "Image",
        align: "center",
        render: (_value, row) => row.image_url
          ? <img src={row.image_url} alt="" className="mx-auto h-10 w-14 rounded-lg object-cover" />
          : <ImagePlus size={18} className="mx-auto text-neutral-300" />,
      },
      {
        field: "title",
        headerName: "Holiday",
        render: (value) => <span className="font-semibold text-brand-navy">{value}</span>,
      },
      {
        field: "date",
        headerName: "Date",
        render: (value) => value
          ? new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
          : "-",
      },
      {
        field: "is_enabled",
        headerName: "Status",
        align: "center",
        render: (value, row) => (
          <button
            type="button"
            onClick={() => handleToggle(row)}
            disabled={updatingIds.includes(row.id)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition disabled:opacity-50 ${
              value ? "bg-success-soft text-success-dark" : "bg-neutral-100 text-neutral-600"
            }`}
          >
            {updatingIds.includes(row.id) ? "Updating..." : value ? "Enabled" : "Disabled"}
          </button>
        ),
      },
      {
        field: "actions",
        headerName: "Actions",
        align: "center",
        render: (_value, row) => (
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => openEdit(row.id)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-brand-teal/30 text-brand-teal hover:bg-brand-teal-soft"
              title="Edit holiday"
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(row)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-danger/30 text-danger hover:bg-danger-soft"
              title="Delete holiday"
            >
              <Trash2 size={15} />
            </button>
          </div>
        ),
      },
    ],
    [handleToggle, openEdit, updatingIds],
  );

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
        <span>Trigvent</span><span className="text-neutral-300">/</span>
        <span>Company Settings</span><span className="text-neutral-300">/</span>
        <span className="text-brand-teal">Holidays</span>
      </div>
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
              <CalendarDays size={23} />
            </span>
            Holidays
          </h1>
          <p className="mt-2 text-sm text-neutral-500">Manage company holidays and their visibility.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-teal-dark"
        >
          <Plus size={18} /> Add Holiday
        </button>
      </header>

      <section className="rounded-2xl border border-border-default/80 bg-white p-5 shadow-sm sm:p-6">
        <DataTable
          columns={columns}
          rows={holidays}
          rowKey="id"
          loading={loading}
          minWidth={720}
          pagination={{
            page: pagination.page,
            perPage: pagination.perPage,
            total: pagination.total,
            onPageChange: (nextPage) => {
              setLoading(true);
              setPage(nextPage);
            },
          }}
        />
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="holiday-form-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setModalOpen(false);
          }}
        >
          <form onSubmit={handleSubmit} className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-brand-navy px-5 py-4 text-white">
              <div>
                <h2 id="holiday-form-title" className="text-lg font-semibold">
                  {editingHoliday ? "Edit Holiday" : "Add Holiday"}
                </h2>
                <p className="mt-0.5 text-xs text-white/70">Set the date and holiday details.</p>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} disabled={saving} aria-label="Close dialog">
                <X size={20} />
              </button>
            </div>
            {loadingEdit ? (
              <div className="flex min-h-56 items-center justify-center gap-2 text-sm text-neutral-500">
                <Loader2 size={18} className="animate-spin text-brand-teal" /> Loading holiday...
              </div>
            ) : (
              <>
                <div className="space-y-4 p-5 sm:p-6">
                  <div>
                    <label htmlFor="holiday-title" className="mb-2 block text-sm font-medium text-text-secondary">Title</label>
                    <input
                      id="holiday-title"
                      maxLength={255}
                      required
                      value={form.title}
                      onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                      className="w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10"
                    />
                  </div>
                  <div>
                    <label htmlFor="holiday-date" className="mb-2 block text-sm font-medium text-text-secondary">Date</label>
                    <input
                      id="holiday-date"
                      type="date"
                      required
                      value={form.date}
                      onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
                      className="w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10"
                    />
                  </div>
                  <div>
                    <label htmlFor="holiday-image" className="mb-2 block text-sm font-medium text-text-secondary">Image (optional, max 2 MB)</label>
                    <input
                      id="holiday-image"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={(event) => setForm((current) => ({ ...current, image: event.target.files?.[0] || null }))}
                      className="block w-full text-sm text-neutral-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-teal-soft file:px-3 file:py-2 file:font-medium file:text-brand-teal"
                    />
                    {editingHoliday?.image_url && !form.image && (
                      <p className="mt-2 text-xs text-neutral-500">Current image will be kept unless a replacement is selected.</p>
                    )}
                  </div>
                  <label className="flex items-center gap-2 text-sm text-text-secondary">
                    <input
                      type="checkbox"
                      checked={form.is_enabled}
                      onChange={(event) => setForm((current) => ({ ...current, is_enabled: event.target.checked }))}
                      className="h-4 w-4 rounded border-border-default accent-brand-teal"
                    />
                    Enabled
                  </label>
                </div>
                <div className="flex justify-end gap-3 border-t border-border-default px-5 py-4 sm:px-6">
                  <button type="button" onClick={() => setModalOpen(false)} disabled={saving} className="rounded-xl border border-border-default px-4 py-2.5 text-sm font-medium text-text-secondary hover:bg-surface-subtle">
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-teal-dark disabled:opacity-60">
                    {saving && <Loader2 size={16} className="animate-spin" />}
                    {editingHoliday ? "Save Changes" : "Create Holiday"}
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
        title="Delete holiday?"
        itemName={deleteTarget?.title}
        loading={deleting}
      />
    </main>
  );
}
