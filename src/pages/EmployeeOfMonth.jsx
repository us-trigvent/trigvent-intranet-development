import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import {
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import DataTable from "../components/common/DataTable";
import DeleteConfirmationDialog from "../components/common/DeleteConfirmationDialog";
import { useToast } from "../components/ToastProvider";
import {
  createEmployeeOfMonth,
  deleteEmployeeOfMonth,
  fetchEligibleEmployeesOfMonth,
  fetchEmployeeOfMonthById,
  fetchEmployeeOfMonthRecords,
  updateEmployeeOfMonth,
} from "../redux/actions/employeeOfMonthActions";

const emptyForm = {
  employeeId: "",
  month: "",
  image: null,
};
const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const inputClass =
  "w-full rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10";

function getErrorMessage(error) {
  return typeof error === "string" ? error : "Please try again.";
}

function formatMonth(record) {
  if (record.month_name) return record.month_name;
  if (!record.month) return "—";
  const date = new Date(`${record.month}-01T00:00:00`);
  return Number.isNaN(date.getTime())
    ? record.month
    : date.toLocaleDateString(undefined, { year: "numeric", month: "long" });
}

export default function EmployeeOfMonth() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, perPage: 25, total: 0 });
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const response = await dispatch(fetchEmployeeOfMonthRecords({
        page,
        per_page: 25,
        keyword: keyword.trim() || undefined,
        month: monthFilter || undefined,
        sort: "month",
        order: "desc",
      })).unwrap();
      const meta = response?.meta || {};
      setRecords(Array.isArray(response?.data) ? response.data : []);
      setPagination({
        page: Number(meta.current_page || meta.page || page),
        perPage: Number(meta.per_page || 25),
        total: Number(meta.total || 0),
      });
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to load Employee of the Month records",
        message: getErrorMessage(error),
      });
    } finally {
      setLoading(false);
    }
  }, [dispatch, keyword, monthFilter, page, showToast]);

  useEffect(() => {
    // The effect starts the API request; its async completion updates the view state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadRecords();
  }, [loadRecords]);

  const openCreate = async () => {
    setEditingRecord(null);
    setForm(emptyForm);
    setEmployees([]);
    setModalOpen(true);
    setFormLoading(true);
    try {
      const response = await dispatch(fetchEligibleEmployeesOfMonth()).unwrap();
      setEmployees(Array.isArray(response?.data) ? response.data : []);
    } catch (error) {
      setModalOpen(false);
      showToast({
        type: "error",
        title: "Unable to load eligible employees",
        message: getErrorMessage(error),
      });
    } finally {
      setFormLoading(false);
    }
  };

  const openEdit = useCallback(async (id) => {
    setEditingRecord(null);
    setEmployees([]);
    setForm(emptyForm);
    setModalOpen(true);
    setFormLoading(true);
    try {
      const response = await dispatch(fetchEmployeeOfMonthById(id)).unwrap();
      const record = response?.data;
      if (!record) throw new Error("The employee award details were not returned.");
      const eligibleResponse = await dispatch(fetchEligibleEmployeesOfMonth({
        current_employee_id: record.employee_id,
      })).unwrap();
      setEditingRecord(record);
      setEmployees(Array.isArray(eligibleResponse?.data) ? eligibleResponse.data : []);
      setForm({
        employeeId: String(record.employee_id || ""),
        month: record.month || "",
        image: null,
      });
    } catch (error) {
      setModalOpen(false);
      showToast({
        type: "error",
        title: "Unable to load Employee of the Month record",
        message: getErrorMessage(error),
      });
    } finally {
      setFormLoading(false);
    }
  }, [dispatch, showToast]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.employeeId || !form.month) {
      showToast({
        type: "error",
        title: "Missing award details",
        message: "Select an employee and award month.",
      });
      return;
    }
    if (
      form.image &&
      (!imageTypes.includes(form.image.type) || form.image.size > 2 * 1024 * 1024)
    ) {
      showToast({
        type: "error",
        title: "Invalid banner image",
        message: "Choose a JPG, PNG, or WEBP image under 2 MB.",
      });
      return;
    }

    const data = new FormData();
    data.append("employee_id", form.employeeId);
    data.append("month", form.month);
    if (form.image) data.append("creative_image", form.image);

    setSaving(true);
    try {
      const action = editingRecord
        ? updateEmployeeOfMonth({ id: editingRecord.id, data })
        : createEmployeeOfMonth(data);
      const response = await dispatch(action).unwrap();
      setModalOpen(false);
      await loadRecords();
      showToast({
        type: "success",
        title: editingRecord ? "Award updated" : "Award created",
        message: response?.message || "Employee of the Month award saved.",
      });
    } catch (error) {
      showToast({
        type: "error",
        title: editingRecord ? "Unable to update award" : "Unable to create award",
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
      const response = await dispatch(deleteEmployeeOfMonth(deleteTarget.id)).unwrap();
      setDeleteTarget(null);
      await loadRecords();
      showToast({
        type: "success",
        title: "Award deleted",
        message: response?.message || "The award record was deleted.",
      });
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to delete award",
        message: getErrorMessage(error),
      });
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo(() => [
    {
      field: "creative_image_url",
      headerName: "Banner",
      align: "center",
      render: (value) => value
        ? <a href={value} target="_blank" rel="noreferrer" aria-label="View award banner"><img src={value} alt="" className="mx-auto h-12 w-20 rounded-lg object-cover" /></a>
        : <ImagePlus size={18} className="mx-auto text-neutral-300" />,
    },
    {
      field: "employee",
      headerName: "Employee",
      render: (_value, row) => (
        <div>
          <p className="font-semibold text-brand-navy">{row.employee?.name || row.employee_name || "—"}</p>
          {(row.employee?.designation || row.employee?.department) && (
            <p className="mt-1 text-xs text-neutral-500">
              {[row.employee?.designation, row.employee?.department].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
      ),
    },
    {
      field: "month",
      headerName: "Award Month",
      render: (_value, row) => <span className="font-medium text-text-secondary">{formatMonth(row)}</span>,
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
            title="Edit award"
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-danger/30 text-danger hover:bg-danger-soft"
            title="Delete award"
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
        <span>Trigvent</span><span className="text-neutral-300">/</span>
        <span>Company Settings</span><span className="text-neutral-300">/</span>
        <span className="text-brand-teal">Employee of the Month</span>
      </div>
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
              <Trophy size={23} />
            </span>
            Employee of the Month
          </h1>
          <p className="mt-2 text-sm text-neutral-500">Recognize employees and manage monthly awards.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-teal-dark"
        >
          <Plus size={18} /> Add Award
        </button>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-border-default p-4 sm:flex-row sm:items-center sm:p-5">
          <label className="relative flex-1 sm:max-w-md">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value);
                setPage(1);
              }}
              placeholder="Search employees..."
              aria-label="Search awards by employee"
              className={`${inputClass} pl-10`}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-neutral-500">
            <span className="whitespace-nowrap">Month</span>
            <input
              type="month"
              value={monthFilter}
              onChange={(event) => {
                setMonthFilter(event.target.value);
                setPage(1);
              }}
              aria-label="Filter by award month"
              className={inputClass}
            />
          </label>
        </div>
        <div className="p-5 sm:p-6">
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
              onPageChange: (nextPage) => {
                setLoading(true);
                setPage(nextPage);
              },
            }}
          />
        </div>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="eom-form-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setModalOpen(false);
          }}
        >
          <form onSubmit={handleSubmit} className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-brand-navy px-5 py-4 text-white">
              <div>
                <h2 id="eom-form-title" className="text-lg font-semibold">
                  {editingRecord ? "Edit Employee of the Month" : "Add Employee of the Month"}
                </h2>
                <p className="mt-0.5 text-xs text-white/70">Select an eligible employee and award month.</p>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} disabled={saving} aria-label="Close dialog">
                <X size={20} />
              </button>
            </div>
            {formLoading ? (
              <div className="flex min-h-60 items-center justify-center gap-2 text-sm text-neutral-500">
                <Loader2 size={18} className="animate-spin text-brand-teal" /> Loading eligible employees...
              </div>
            ) : (
              <>
                <div className="space-y-4 p-5 sm:p-6">
                  <div>
                    <label htmlFor="eom-employee" className="mb-2 block text-sm font-medium text-text-secondary">Employee</label>
                    <select
                      id="eom-employee"
                      required
                      value={form.employeeId}
                      onChange={(event) => setForm((current) => ({ ...current, employeeId: event.target.value }))}
                      className={inputClass}
                    >
                      <option value="">Select an employee</option>
                      {employees.map((employee) => (
                        <option key={employee.id} value={employee.id}>
                          {employee.name}{employee.department ? ` · ${employee.department}` : ""}
                        </option>
                      ))}
                    </select>
                    {employees.length === 0 && (
                      <p className="mt-2 text-xs text-neutral-500">No eligible employees are available.</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="eom-month" className="mb-2 block text-sm font-medium text-text-secondary">Award month</label>
                    <input
                      id="eom-month"
                      type="month"
                      required
                      value={form.month}
                      onChange={(event) => setForm((current) => ({ ...current, month: event.target.value }))}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="eom-image" className="mb-2 block text-sm font-medium text-text-secondary">Award banner (optional, max 2 MB)</label>
                    <input
                      id="eom-image"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => setForm((current) => ({ ...current, image: event.target.files?.[0] || null }))}
                      className="block w-full text-sm text-neutral-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-teal-soft file:px-3 file:py-2 file:font-medium file:text-brand-teal"
                    />
                    {editingRecord?.creative_image_url && !form.image && (
                      <p className="mt-2 text-xs text-neutral-500">Current banner will be kept unless a replacement is selected.</p>
                    )}
                  </div>
                </div>
                <div className="flex justify-end gap-3 border-t border-border-default px-5 py-4 sm:px-6">
                  <button type="button" onClick={() => setModalOpen(false)} disabled={saving} className="rounded-xl border border-border-default px-4 py-2.5 text-sm font-medium text-text-secondary hover:bg-surface-subtle">
                    Cancel
                  </button>
                  <button type="submit" disabled={saving || employees.length === 0} className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-teal-dark disabled:opacity-60">
                    {saving && <Loader2 size={16} className="animate-spin" />}
                    {editingRecord ? "Save Changes" : "Create Award"}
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
        title="Delete award record?"
        itemName={deleteTarget?.employee?.name || deleteTarget?.employee_name}
        loading={deleting}
      />
    </main>
  );
}
