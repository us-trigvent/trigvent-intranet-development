import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  CalendarClock,
  CalendarDays,
  Clock3,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import DataTable from "../components/common/DataTable";
import DeleteConfirmationDialog from "../components/common/DeleteConfirmationDialog";
import RichTextEditor from "../components/announcement/RichTextEditor";
import { useToast } from "../components/ToastProvider";
import {
  fetchUpcomingEventById,
  fetchUpcomingEvents,
  createUpcomingEvent,
  updateUpcomingEvent,
  deleteUpcomingEvent,
} from "../redux/actions/upcomingEventActions";
import {
  clearSelectedUpcomingEvent,
  clearUpcomingEventError,
} from "../redux/slices/upcomingEventSlice";

const emptyValues = {
  title: "",
  description: "",
  startDate: "",
  startTime: "",
  endDate: "",
  endTime: "",
};

const inputClass =
  "w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10";

const validationSchema = Yup.object({
  title: Yup.string()
    .trim()
    .max(255, "Title must be 255 characters or fewer.")
    .required("Enter an event title."),
  description: Yup.string()
    .required("Enter an event description.")
    .test(
      "description-content",
      "Enter an event description.",
      (value) => Boolean(
        value
          ?.replace(/<[^>]*>/g, "")
          .replace(/&nbsp;|&#160;/gi, " ")
          .trim(),
      ),
    ),
  startDate: Yup.string().required("Choose a start date."),
  startTime: Yup.string().required("Choose a start time."),
  endDate: Yup.string().required("Choose an end date."),
  endTime: Yup.string().required("Choose an end time."),
}).test("valid-event-range", function validateEventRange(values) {
  const { startDate, startTime, endDate, endTime } = values || {};
  if (!startDate || !startTime || !endDate || !endTime) return true;

  const start = new Date(`${startDate}T${startTime}`).getTime();
  const end = new Date(`${endDate}T${endTime}`).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end >= start) {
    return true;
  }
  return this.createError({
    path: "endTime",
    message: "End date and time must be after or equal to the start date and time.",
  });
});

function getErrorMessage(error) {
  return typeof error === "string" ? error : "Please try again.";
}

function getEventFormValues(event) {
  if (!event) return emptyValues;

  const getLocalParts = (value) => {
    if (!value) return { date: "", time: "" };
    const normalized = String(value).includes("T")
      ? String(value)
      : String(value).replace(" ", "T");
    const parsed = new Date(normalized);
    if (Number.isNaN(parsed.getTime())) return { date: "", time: "" };
    const pad = (part) => String(part).padStart(2, "0");
    return {
      date: `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`,
      time: `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`,
    };
  };

  const start = getLocalParts(event.start_datetime);
  const end = getLocalParts(event.end_datetime);
  return {
    title: event.title || "",
    description: event.description || "",
    startDate: start.date,
    startTime: start.time,
    endDate: end.date,
    endTime: end.time,
  };
}

function toIsoDateTime(date, time) {
  return new Date(`${date}T${time}:00`).toISOString();
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(String(value).includes("T") ? value : String(value).replace(" ", "T"));
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-GB", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
}

function getDescriptionText(value) {
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, "\"")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function EventFormDialog({ event, saving, onClose, onSubmit }) {
  const formik = useFormik({
    enableReinitialize: true,
    initialValues: getEventFormValues(event),
    validationSchema,
    onSubmit,
  });

  const fieldError = (name) =>
    formik.touched[name] && formik.errors[name] ? formik.errors[name] : "";

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upcoming-event-form-title"
      onMouseDown={(clickEvent) => {
        if (clickEvent.target === clickEvent.currentTarget && !saving) onClose();
      }}
    >
      <form
        onSubmit={formik.handleSubmit}
        noValidate
        className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between bg-brand-navy px-5 py-4 text-white">
          <div>
            <h2 id="upcoming-event-form-title" className="text-lg font-semibold">
              {event ? "Edit Upcoming Event" : "Add Upcoming Event"}
            </h2>
            <p className="mt-0.5 text-xs text-white/70">
              Add the event title, description, and schedule.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-4 overflow-y-auto p-5 sm:p-6">
          <div>
            <label htmlFor="event-title" className="mb-2 block text-sm font-medium text-text-secondary">
              Title <span className="text-danger">*</span>
            </label>
            <input
              id="event-title"
              maxLength={255}
              {...formik.getFieldProps("title")}
              className={inputClass}
            />
            {fieldError("title") && (
              <p role="alert" className="mt-1.5 text-xs text-danger">{fieldError("title")}</p>
            )}
          </div>

          <div>
            <label htmlFor="event-description" className="mb-2 block text-sm font-medium text-text-secondary">
              Description <span className="text-danger">*</span>
            </label>
            <RichTextEditor
              value={formik.values.description}
              onChange={(value) => formik.setFieldValue("description", value)}
              onBlur={() => formik.setFieldTouched("description", true)}
              error={fieldError("description")}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-start-date" className="mb-2 block text-sm font-medium text-text-secondary">
                Start Date <span className="text-danger">*</span>
              </label>
              <div className="relative">
                <CalendarDays size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  id="event-start-date"
                  type="date"
                  {...formik.getFieldProps("startDate")}
                  className={`${inputClass} pl-9`}
                />
              </div>
              {fieldError("startDate") && (
                <p role="alert" className="mt-1.5 text-xs text-danger">{fieldError("startDate")}</p>
              )}
            </div>
            <div>
              <label htmlFor="event-start-time" className="mb-2 block text-sm font-medium text-text-secondary">
                Start Time <span className="text-danger">*</span>
              </label>
              <div className="relative">
                <Clock3 size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  id="event-start-time"
                  type="time"
                  {...formik.getFieldProps("startTime")}
                  className={`${inputClass} pl-9`}
                />
              </div>
              {fieldError("startTime") && (
                <p role="alert" className="mt-1.5 text-xs text-danger">{fieldError("startTime")}</p>
              )}
            </div>
            <div>
              <label htmlFor="event-end-date" className="mb-2 block text-sm font-medium text-text-secondary">
                End Date <span className="text-danger">*</span>
              </label>
              <div className="relative">
                <CalendarDays size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  id="event-end-date"
                  type="date"
                  {...formik.getFieldProps("endDate")}
                  className={`${inputClass} pl-9`}
                />
              </div>
              {fieldError("endDate") && (
                <p role="alert" className="mt-1.5 text-xs text-danger">{fieldError("endDate")}</p>
              )}
            </div>
            <div>
              <label htmlFor="event-end-time" className="mb-2 block text-sm font-medium text-text-secondary">
                End Time <span className="text-danger">*</span>
              </label>
              <div className="relative">
                <Clock3 size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  id="event-end-time"
                  type="time"
                  {...formik.getFieldProps("endTime")}
                  className={`${inputClass} pl-9`}
                />
              </div>
              {fieldError("endTime") && (
                <p role="alert" className="mt-1.5 text-xs text-danger">{fieldError("endTime")}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-border-default px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-border-default px-4 py-2.5 text-sm font-medium text-text-secondary transition hover:bg-surface-subtle"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || formik.isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-teal-dark disabled:opacity-60"
          >
            {(saving || formik.isSubmitting) && <Loader2 size={16} className="animate-spin" />}
            {event ? "Save Changes" : "Add Event"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function UpcomingEvents() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const {
    events,
    pagination,
    loading,
    detailLoading,
    saving,
    deleting,
    error,
  } = useSelector((state) => state.upcomingEvents);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadEvents = useCallback(async () => {
    try {
      await dispatch(fetchUpcomingEvents({
        page,
        per_page: 25,
        search: search.trim() || undefined,
        sort: "start_datetime",
        order: "desc",
      })).unwrap();
    } catch (requestError) {
      showToast({
        type: "error",
        title: "Unable to load upcoming events",
        message: getErrorMessage(requestError),
      });
    }
  }, [dispatch, page, search, showToast]);

  useEffect(() => {
    // Load the list whenever its page or search query changes.
    loadEvents();
  }, [loadEvents]);

  const closeModal = () => {
    setModalOpen(false);
    setEditingEvent(null);
    dispatch(clearSelectedUpcomingEvent());
    dispatch(clearUpcomingEventError());
  };

  const openCreate = () => {
    setEditingEvent(null);
    dispatch(clearSelectedUpcomingEvent());
    dispatch(clearUpcomingEventError());
    setModalOpen(true);
  };

  const openEdit = useCallback(async (id) => {
    setEditingEvent(null);
    dispatch(clearUpcomingEventError());
    setModalOpen(true);
    try {
      const response = await dispatch(fetchUpcomingEventById(id)).unwrap();
      const event = response?.data?.event || response?.data?.data || response?.data || response;
      if (!event?.id) throw new Error("Upcoming event details were not returned.");
      setEditingEvent(event);
    } catch (requestError) {
      setModalOpen(false);
      showToast({
        type: "error",
        title: "Unable to load upcoming event",
        message: getErrorMessage(requestError),
      });
    }
  }, [dispatch, showToast]);

  const handleSave = async (values) => {
    const data = {
      title: values.title.trim(),
      description: values.description,
      start_datetime: toIsoDateTime(values.startDate, values.startTime),
      end_datetime: toIsoDateTime(values.endDate, values.endTime),
    };
    try {
      const response = await dispatch(
        editingEvent
          ? updateUpcomingEvent({ id: editingEvent.id, data })
          : createUpcomingEvent(data),
      ).unwrap();
      closeModal();
      await loadEvents();
      showToast({
        type: "success",
        title: editingEvent ? "Event updated" : "Event created",
        message: response?.message || (
          editingEvent
            ? "The upcoming event was updated successfully."
            : "The upcoming event was created successfully."
        ),
      });
    } catch (requestError) {
      showToast({
        type: "error",
        title: editingEvent ? "Unable to update event" : "Unable to create event",
        message: getErrorMessage(requestError),
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const response = await dispatch(deleteUpcomingEvent(deleteTarget.id)).unwrap();
      setDeleteTarget(null);
      await loadEvents();
      showToast({
        type: "success",
        title: "Event deleted",
        message: response?.response?.message || "The upcoming event was deleted.",
      });
    } catch (requestError) {
      showToast({
        type: "error",
        title: "Unable to delete event",
        message: getErrorMessage(requestError),
      });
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
      field: "title",
      headerName: "Title",
      headerSx: { minWidth: 200 },
      cellSx: { minWidth: 200 },
      render: (value) => <span className="font-semibold text-brand-navy">{value}</span>,
    },
    {
      field: "description",
      headerName: "Description",
      cellSx: { maxWidth: 420 },
      render: (value) => {
        const description = getDescriptionText(value);
        return (
          <span className="block max-w-[420px] truncate" title={description}>
            {description || "—"}
          </span>
        );
      },
    },
    {
      field: "start_datetime",
      headerName: "Start Time",
      cellSx: { whiteSpace: "nowrap" },
      render: (value) => formatDateTime(value),
    },
    {
      field: "end_datetime",
      headerName: "End Time",
      cellSx: { whiteSpace: "nowrap" },
      render: (value) => formatDateTime(value),
    },
    {
      field: "actions",
      headerName: "Actions",
      align: "center",
      render: (_value, event) => (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => openEdit(event.id)}
            title="Edit event"
            aria-label={`Edit ${event.title}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-brand-teal/30 text-brand-teal transition hover:bg-brand-teal-soft"
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(event)}
            title="Delete event"
            aria-label={`Delete ${event.title}`}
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
        <span className="text-brand-teal">Upcoming Events</span>
      </div>

      <header className="mb-6">
        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <CalendarClock size={23} />
          </span>
          Upcoming Events
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Create and manage company events and their schedules.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        <div className="border-b border-border-light p-4 sm:px-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-brand-navy">Event Listing</h2>
              <p className="mt-1 text-sm text-neutral-500">
                Search and manage upcoming company events.
              </p>
            </div>
            {pagination.total > 0 && (
              <span className="w-fit rounded-full bg-brand-teal-soft px-3 py-1 text-xs font-semibold text-brand-teal-dark">
                {pagination.total} {pagination.total === 1 ? "event" : "events"}
              </span>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {error && (
            <p role="alert" className="mb-4 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger-dark">
              {error}
            </p>
          )}
          <DataTable
            columns={columns}
            rows={events}
            rowKey="id"
            loading={loading}
            minWidth={1050}
            search
            searchPlaceholder="Search by title or description..."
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
                Add Event
              </button>
            }
          />
        </div>
      </section>

      {modalOpen && (detailLoading ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 backdrop-blur-sm">
          <div className="flex items-center gap-2 rounded-2xl bg-white px-6 py-5 text-sm text-neutral-500 shadow-2xl">
            <Loader2 size={18} className="animate-spin text-brand-teal" />
            Loading event...
          </div>
        </div>
      ) : (
        <EventFormDialog
          key={editingEvent?.id || "new-event"}
          event={editingEvent}
          saving={saving}
          onClose={closeModal}
          onSubmit={handleSave}
        />
      ))}

      <DeleteConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete upcoming event?"
        itemName={deleteTarget?.title}
        loading={deleting}
      />
    </main>
  );
}
