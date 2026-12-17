import { useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { Loader2, MessageSquareText, Plus, Send, X } from "lucide-react";
import Button from "../components/common/Button";
import DataTable from "../components/common/DataTable";
import { useToast } from "../components/ToastProvider";
import {
  createFeedback,
  fetchFeedbacks,
} from "../redux/actions/feedbackActions";

const readAuthor = (feedback) =>
  feedback.employee || feedback.user || feedback.employee_name || {};

const readAuthorName = (author) => {
  if (author && typeof author === "object") {
    return (
      author.name ||
      author.full_name ||
      author.employee_name ||
      author.email ||
      author.id ||
      "—"
    );
  }
  return author || "—";
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-GB").replaceAll("/", "-");
};

export default function FeedbackListing() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    perPage: 25,
    total: 0,
  });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("id");
  const [order, setOrder] = useState("desc");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const request = dispatch(
      fetchFeedbacks({
        page,
        per_page: 25,
        ...(search ? { search } : {}),
        sort,
        order,
      })
    );

    queueMicrotask(() => {
      if (!cancelled) {
        setLoading(true);
        setError("");
      }
    });
    request
      .unwrap()
      .then((result) => {
        if (cancelled) return;
        setRecords(result.records);
        setPagination(result.pagination);
      })
      .catch((requestError) => {
        if (!cancelled) {
          setError(
            typeof requestError === "string"
              ? requestError
              : "Failed to load feedback."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      request.abort();
    };
  }, [dispatch, order, page, refreshKey, search, sort]);

  const handleCreateFeedback = async (event) => {
    event.preventDefault();
    const feedback = feedbackText.trim();
    if (!feedback) {
      setSubmitError("Feedback is required.");
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      const response = await dispatch(createFeedback({ feedback })).unwrap();
      showToast({
        type: "success",
        title: "Feedback added",
        message: response?.message || "Feedback added successfully.",
      });
      setAddDialogOpen(false);
      setFeedbackText("");
      setPage(1);
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      setSubmitError(
        typeof requestError === "string"
          ? requestError
          : "Failed to add feedback."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const rows = useMemo(
    () =>
      records.map((feedback, index) => {
        const author = readAuthor(feedback);
        return {
          id: feedback.id ?? `${page}-${index}`,
          feedback: feedback.feedback || "—",
          employee: readAuthorName(author),
          email: author && typeof author === "object" ? author.email || "—" : "—",
          createdAt:
            feedback.formatted_date ||
            formatDate(feedback.created_at || feedback.updated_at),
        };
      }),
    [page, records]
  );

  const handleSort = (field) => {
    if (sort === field) {
      setOrder((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setSort(field);
      setOrder("asc");
    }
    setPage(1);
  };

  const columns = [
    {
      field: "serialNumber",
      headerName: "Sr.no",
      render: (_, __, index) => index + 1,
    },
    {
      field: "feedback",
      headerName: "Feedback",
      sortable: true,
      sortActive: sort === "feedback",
      sortDirection: order,
      onSort: () => handleSort("feedback"),
      cellSx: { minWidth: 320, maxWidth: 560, whiteSpace: "normal" },
      render: (value) => (
        <span className="block whitespace-normal break-words">{value}</span>
      ),
    },
    {
      field: "employee",
      headerName: "Employee",
      sortable: true,
      sortActive: sort === "user_id",
      sortDirection: order,
      onSort: () => handleSort("user_id"),
    },
    { field: "email", headerName: "Email" },
    {
      field: "createdAt",
      headerName: "Submitted",
      sortable: true,
      sortActive: sort === "created_at",
      sortDirection: order,
      onSort: () => handleSort("created_at"),
    },
  ];

  return (
    <div className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-medium text-neutral-500">
            Trigvent / Feedback / Feedback Listing
          </p>
          <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
              <MessageSquareText size={23} />
            </span>
            Feedback Listing
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            Review feedback submitted by employees.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-brand-teal-soft bg-white px-4 py-2.5 text-sm font-medium text-brand-teal-dark shadow-sm">
            {pagination.total} {pagination.total === 1 ? "entry" : "entries"}
          </div>
          <Button
            onClick={() => {
              setFeedbackText("");
              setSubmitError("");
              setAddDialogOpen(true);
            }}
          >
            <Plus size={17} />
            Add Feedback
          </Button>
        </div>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5">
        {error && (
          <div
            className="mb-4 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
            role="alert"
          >
            {error}
          </div>
        )}

        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          search
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          onSearch={(value) => {
            setSearch(value.trim());
            setPage(1);
          }}
          searchPlaceholder="Search feedback or employee..."
          minWidth={1000}
          loading={loading}
          pagination={{
            page: pagination.page,
            perPage: pagination.perPage,
            total: pagination.total,
            onPageChange: setPage,
          }}
        />
      </section>

      {addDialogOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-dark/50 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-feedback-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !submitting) {
              setAddDialogOpen(false);
            }
          }}
        >
          <form
            onSubmit={handleCreateFeedback}
            className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between bg-brand-navy px-5 py-4 text-white">
              <div>
                <h2 id="add-feedback-title" className="text-lg font-semibold">
                  Add Feedback
                </h2>
                <p className="mt-0.5 text-xs text-white/70">
                  Submit feedback as the currently signed-in user.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddDialogOpen(false)}
                disabled={submitting}
                aria-label="Close dialog"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div>
                <label
                  htmlFor="feedback-content"
                  className="mb-2 block text-sm font-medium text-text-secondary"
                >
                  Feedback <span className="text-danger">*</span>
                </label>
                <textarea
                  id="feedback-content"
                  value={feedbackText}
                  onChange={(event) => {
                    setFeedbackText(event.target.value);
                    setSubmitError("");
                  }}
                  rows={5}
                  required
                  disabled={submitting}
                  aria-describedby={submitError ? "feedback-error" : undefined}
                  placeholder="Enter your feedback"
                  className="w-full resize-y rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none transition placeholder:text-neutral-400 focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10 disabled:cursor-not-allowed disabled:bg-surface-muted"
                />
                {submitError && (
                  <p id="feedback-error" role="alert" className="mt-1.5 text-xs text-danger">
                    {submitError}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddDialogOpen(false)}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}
                  {submitting ? "Submitting..." : "Submit"}
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
