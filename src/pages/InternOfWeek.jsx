import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  CalendarDays,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Trophy,
  UserRound,
  X,
} from "lucide-react";
import DataTable from "../components/common/DataTable";
import DeleteConfirmationDialog from "../components/common/DeleteConfirmationDialog";
import { useToast } from "../components/ToastProvider";
import {
  clearInternOfWeekError,
  clearSelectedInternOfWeek,
} from "../redux/slices/internOfWeekSlice";
import {
  createInternOfWeek,
  deleteInternOfWeek,
  fetchEligibleInterns,
  fetchInternOfWeekById,
  fetchInternOfWeekRecords,
  updateInternOfWeek,
} from "../redux/actions/internOfWeekActions";

const inputClass =
  "w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10";

const getIsoWeek = (date) => {
  const utcDate = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = utcDate.getUTCDay() || 7;
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((utcDate - yearStart) / 86400000 + 1) / 7);
  return `${utcDate.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
};

const getIsoWeekStart = (week) => {
  const match = /^(\d{4})-W(\d{2})$/i.exec(week);
  if (!match) return null;
  const year = Number(match[1]);
  const weekNumber = Number(match[2]);
  if (weekNumber < 1 || weekNumber > 53) return null;
  const januaryFourth = new Date(Date.UTC(year, 0, 4));
  const day = januaryFourth.getUTCDay() || 7;
  const monday = new Date(januaryFourth);
  monday.setUTCDate(januaryFourth.getUTCDate() - day + 1 + (weekNumber - 1) * 7);
  return getIsoWeek(monday) === `${year}-W${String(weekNumber).padStart(2, "0")}`
    ? monday
    : null;
};

const getLastDateOfCurrentMonth = () => {
  const today = new Date();
  return new Date(Date.UTC(today.getFullYear(), today.getMonth() + 1, 0));
};

const maxSelectableWeek = getIsoWeek(getLastDateOfCurrentMonth());

const validationSchema = Yup.object({
  internId: Yup.string().required("Select an intern."),
  week: Yup.string()
    .required("Select a week.")
    .test("iso-week", "Choose a valid ISO week.", (value) => Boolean(value && getIsoWeekStart(value)))
    .test(
      "current-month",
      "The award week cannot be beyond the current month.",
      (value) => {
        const weekStart = value ? getIsoWeekStart(value) : null;
        return !weekStart || weekStart <= getLastDateOfCurrentMonth();
      },
    ),
});

function getErrorMessage(error) {
  return typeof error === "string" ? error : "Please try again.";
}

function getRecordFromResponse(response) {
  return response?.data?.record || response?.data?.data || response?.data || response;
}

function InternOfWeekDialog({ record, interns, loading, saving, onClose, onSubmit }) {
  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      internId: record?.intern_id ? String(record.intern_id) : "",
      week: record?.week || maxSelectableWeek,
    },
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
      aria-labelledby="intern-week-form-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <form
        onSubmit={formik.handleSubmit}
        noValidate
        className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between bg-brand-navy px-5 py-4 text-white">
          <div>
            <h2 id="intern-week-form-title" className="text-lg font-semibold">
              {record ? "Edit Intern of the Week" : "Add Intern of the Week"}
            </h2>
            <p className="mt-0.5 text-xs text-white/70">Select an eligible intern and ISO week.</p>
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

        {loading ? (
          <div className="flex min-h-52 items-center justify-center gap-2 text-sm text-neutral-500">
            <Loader2 size={18} className="animate-spin text-brand-teal" />
            Loading eligible interns...
          </div>
        ) : (
          <>
            <div className="space-y-5 p-5 sm:p-6">
              <div>
                <label htmlFor="intern-week-intern" className="mb-2 block text-sm font-medium text-text-secondary">
                  Select Intern <span className="text-danger">*</span>
                </label>
                <select
                  id="intern-week-intern"
                  required
                  {...formik.getFieldProps("internId")}
                  className={inputClass}
                >
                  <option value="">Select an intern</option>
                  {interns.map((intern) => (
                    <option key={intern.id} value={intern.id}>
                      {intern.name}
                      {intern.department ? ` · ${intern.department}` : ""}
                    </option>
                  ))}
                </select>
                {fieldError("internId") && (
                  <p role="alert" className="mt-1.5 text-xs text-danger">{fieldError("internId")}</p>
                )}
                {!interns.length && (
                  <p className="mt-1.5 text-xs text-neutral-500">
                    No eligible interns are available.
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="intern-week-week" className="mb-2 block text-sm font-medium text-text-secondary">
                  Week <span className="text-danger">*</span>
                </label>
                <div className="relative">
                  <CalendarDays size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    id="intern-week-week"
                    type="week"
                    max={maxSelectableWeek}
                    {...formik.getFieldProps("week")}
                    className={`${inputClass} pl-9`}
                  />
                </div>
                {fieldError("week") && (
                  <p role="alert" className="mt-1.5 text-xs text-danger">{fieldError("week")}</p>
                )}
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
                disabled={saving || interns.length === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-teal-dark disabled:opacity-60"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                {record ? "Save Changes" : "Save"}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}

export default function InternOfWeek() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const {
    records,
    eligibleInterns,
    selectedRecord,
    pagination,
    loading,
    eligibleLoading,
    detailLoading,
    saving,
    deleting,
    error,
  } = useSelector((state) => state.internOfWeek);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const [weekFilter, setWeekFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadRecords = useCallback(async () => {
    try {
      await dispatch(fetchInternOfWeekRecords({
        page,
        per_page: 25,
        keyword: keyword.trim() || undefined,
        week: weekFilter || undefined,
        sort: "week_start_date",
        order: "desc",
      })).unwrap();
    } catch (requestError) {
      showToast({
        type: "error",
        title: "Unable to load Intern of the Week records",
        message: getErrorMessage(requestError),
      });
    }
  }, [dispatch, keyword, page, showToast, weekFilter]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const closeModal = () => {
    setModalOpen(false);
    setEditing(false);
    dispatch(clearSelectedInternOfWeek());
    dispatch(clearInternOfWeekError());
  };

  const openCreate = async () => {
    setEditing(false);
    dispatch(clearSelectedInternOfWeek());
    dispatch(clearInternOfWeekError());
    setModalOpen(true);
    try {
      await dispatch(fetchEligibleInterns()).unwrap();
    } catch (requestError) {
      setModalOpen(false);
      showToast({
        type: "error",
        title: "Unable to load eligible interns",
        message: getErrorMessage(requestError),
      });
    }
  };

  const openEdit = useCallback(async (id) => {
    setEditing(true);
    dispatch(clearSelectedInternOfWeek());
    dispatch(clearInternOfWeekError());
    setModalOpen(true);
    try {
      const response = await dispatch(fetchInternOfWeekById(id)).unwrap();
      const record = getRecordFromResponse(response);
      if (!record?.id) throw new Error("Intern of the Week details were not returned.");
      await dispatch(fetchEligibleInterns({
        current_intern_id: record.intern_id,
      })).unwrap();
    } catch (requestError) {
      setModalOpen(false);
      showToast({
        type: "error",
        title: "Unable to load Intern of the Week record",
        message: getErrorMessage(requestError),
      });
    }
  }, [dispatch, showToast]);

  const handleSave = async (values) => {
    const data = {
      intern_id: Number(values.internId),
      week: values.week,
    };
    try {
      const response = await dispatch(
        editing && selectedRecord
          ? updateInternOfWeek({ id: selectedRecord.id, data })
          : createInternOfWeek(data),
      ).unwrap();
      closeModal();
      await loadRecords();
      showToast({
        type: "success",
        title: editing ? "Intern of the Week updated" : "Intern of the Week saved",
        message: response?.message || "Intern of the Week was saved successfully.",
      });
    } catch (requestError) {
      showToast({
        type: "error",
        title: editing ? "Unable to update award" : "Unable to create award",
        message: getErrorMessage(requestError),
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const response = await dispatch(deleteInternOfWeek(deleteTarget.id)).unwrap();
      setDeleteTarget(null);
      await loadRecords();
      showToast({
        type: "success",
        title: "Award deleted",
        message: response?.response?.message || "The Intern of the Week record was deleted.",
      });
    } catch (requestError) {
      showToast({
        type: "error",
        title: "Unable to delete award",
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
      field: "intern",
      headerName: "Name",
      render: (_value, record) => (
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-teal-soft text-brand-teal">
            <UserRound size={16} />
          </span>
          <div>
            <p className="font-semibold text-brand-navy">
              {record.intern?.name || record.intern_name || "—"}
            </p>
            {(record.intern?.designation || record.intern?.department) && (
              <p className="mt-1 text-xs text-neutral-500">
                {[record.intern?.designation, record.intern?.department].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      field: "week",
      headerName: "Week",
      render: (value) => <span className="font-medium text-text-secondary">{value || "—"}</span>,
    },
    {
      field: "actions",
      headerName: "Actions",
      align: "center",
      render: (_value, record) => (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => openEdit(record.id)}
            title="Edit Intern of the Week"
            aria-label={`Edit ${record.intern?.name || record.intern_name || "award"}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-brand-teal/30 text-brand-teal transition hover:bg-brand-teal-soft"
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(record)}
            title="Delete Intern of the Week"
            aria-label={`Delete ${record.intern?.name || record.intern_name || "award"}`}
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
        <span className="text-brand-teal">Intern of the Week</span>
      </div>

      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
              <Trophy size={23} />
            </span>
            Intern of the Week
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            Recognize eligible interns with a weekly award.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-teal-dark"
        >
          <Plus size={18} />
          Add Intern of the Week
        </button>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-border-light p-4 sm:flex-row sm:items-center sm:p-5">
          <label className="relative flex-1 sm:max-w-md">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value);
                setPage(1);
              }}
              placeholder="Search interns..."
              aria-label="Search awards by intern name"
              className={`${inputClass} pl-10`}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-neutral-500">
            <span className="whitespace-nowrap">Week</span>
            <input
              type="week"
              value={weekFilter}
              onChange={(event) => {
                setWeekFilter(event.target.value);
                setPage(1);
              }}
              aria-label="Filter by award week"
              className={inputClass}
            />
          </label>
        </div>

        <div className="p-5 sm:p-6">
          {error && (
            <p role="alert" className="mb-4 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger-dark">
              {error}
            </p>
          )}
          <DataTable
            columns={columns}
            rows={records}
            rowKey="id"
            loading={loading}
            minWidth={720}
            pagination={{
              page: pagination.page,
              perPage: pagination.perPage,
              total: pagination.total,
              onPageChange: setPage,
            }}
          />
        </div>
      </section>

      {modalOpen && !detailLoading && (
        <InternOfWeekDialog
          key={editing ? selectedRecord?.id || "edit" : "create"}
          record={editing ? selectedRecord : null}
          interns={eligibleInterns}
          loading={eligibleLoading}
          saving={saving}
          onClose={closeModal}
          onSubmit={handleSave}
        />
      )}
      {modalOpen && detailLoading && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 backdrop-blur-sm">
          <div className="flex items-center gap-2 rounded-2xl bg-white px-6 py-5 text-sm text-neutral-500 shadow-2xl">
            <Loader2 size={18} className="animate-spin text-brand-teal" />
            Loading award...
          </div>
        </div>
      )}

      <DeleteConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Intern of the Week record?"
        itemName={deleteTarget?.intern?.name || deleteTarget?.intern_name}
        loading={deleting}
      />
    </main>
  );
}
