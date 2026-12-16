import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  BriefcaseBusiness,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Search,
  X,
} from "lucide-react";
import {
  clearInterviewDetails,
  clearInterviewStatus,
} from "../redux/slices/interviewSlice";
import {
  fetchInterviewById,
  fetchInterviewRounds,
  fetchInterviews,
} from "../redux/actions/interviewActions";

const inputClass =
  "rounded-xl border border-border-default bg-white px-3.5 py-2.5 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
};

function InterviewDetails({ interview, rounds, loading, roundsLoading, error, roundsError, onClose }) {
  const roundRecords = rounds?.rounds || [];

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-dark/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="interview-detail-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-border-default bg-white px-5 py-4 sm:px-7">
          <div>
            <p className="text-xs font-medium text-neutral-500">Interview candidate</p>
            <h2 id="interview-detail-title" className="mt-1 text-lg font-semibold text-brand-navy">
              {interview?.candidate_name || "Candidate details"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close interview details"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-surface-subtle hover:text-brand-navy"
          >
            <X size={19} />
          </button>
        </div>

        <div className="p-5 sm:p-7">
          {loading && (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-neutral-500">
              <Loader2 size={18} className="animate-spin" />
              Loading candidate details...
            </div>
          )}
          {error && <p role="alert" className="rounded-xl bg-danger-soft p-4 text-sm text-danger">{error}</p>}

          {interview && !loading && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <DetailItem icon={Phone} label="Phone" value={interview.phone} />
                <DetailItem icon={Mail} label="Email" value={interview.email} />
                <DetailItem icon={MapPin} label="Location / Branch" value={[interview.current_location, interview.branch].filter(Boolean).join(" · ")} />
                <DetailItem icon={BriefcaseBusiness} label="Position" value={interview.position_applied} />
                <DetailItem icon={CalendarDays} label="Experience" value={interview.experience_formatted || (interview.total_experience ? `${interview.total_experience} years` : "—")} />
                <DetailItem icon={BriefcaseBusiness} label="Mode" value={interview.mode} />
                <DetailItem icon={BriefcaseBusiness} label="Tech stack" value={Array.isArray(interview.tech_stack) ? interview.tech_stack.join(", ") : interview.tech_stack} />
                <DetailItem icon={BriefcaseBusiness} label="Reference" value={interview.reference_name || interview.reference} />
              </div>

              <div className="mt-7 border-t border-border-light pt-5">
                <h3 className="text-sm font-semibold text-brand-navy">Interview rounds</h3>
                {roundsLoading && (
                  <p className="mt-3 flex items-center gap-2 text-sm text-neutral-500">
                    <Loader2 size={16} className="animate-spin" />
                    Loading round details...
                  </p>
                )}
                {roundsError && <p role="alert" className="mt-3 text-sm text-danger">{roundsError}</p>}
                {!roundsLoading && !roundsError && roundRecords.length === 0 && (
                  <p className="mt-3 text-sm text-neutral-500">No completed rounds recorded.</p>
                )}
                <div className="mt-3 space-y-3">
                  {roundRecords.map((round) => (
                    <div key={round.round_number} className="rounded-xl border border-border-default bg-surface-subtle/60 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-brand-navy">{round.round_name || `Round ${round.round_number}`}</p>
                        <span className="text-xs text-neutral-500">{formatDate(round.date)}</span>
                      </div>
                      <p className="mt-1 text-xs text-neutral-500">Interviewer: {round.interviewer_name || "—"}</p>
                      <p className="mt-2 text-sm leading-5 text-text-secondary">{round.feedback || "No feedback entered."}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function DetailItem({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-xl border border-border-default p-3.5">
      <Icon size={17} className="mt-0.5 shrink-0 text-brand-teal" />
      <div className="min-w-0">
        <p className="text-xs text-neutral-500">{label}</p>
        <p className="mt-1 break-words text-sm font-medium text-text-secondary">{value || "—"}</p>
      </div>
    </div>
  );
}

export default function InterviewListing() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const {
    records,
    pagination,
    loading,
    error,
    selectedInterview,
    detailLoading,
    detailError,
    rounds,
    roundsLoading,
    roundsError,
  } = useSelector((state) => state.interviews);
  const [search, setSearch] = useState("");
  const [branch, setBranch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    dispatch(clearInterviewStatus());
    dispatch(fetchInterviews({
      page,
      per_page: 25,
      keyword: search.trim() || undefined,
      branch: branch || undefined,
    }));
  }, [dispatch, page, search, branch]);

  useEffect(
    () => () => {
      dispatch(clearInterviewDetails());
    },
    [dispatch]
  );

  const openDetails = (id) => {
    dispatch(fetchInterviewById(id));
    dispatch(fetchInterviewRounds(id));
  };

  const lastPage = pagination?.lastPage || 1;

  return (
    <div className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <header className="mb-6">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <span>Trigvent</span>
          <span className="text-neutral-300">/</span>
          <span>Recruitment</span>
          <span className="text-neutral-300">/</span>
          <span className="text-brand-teal">Interview Listing</span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          Interview Listing
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Search and review candidate interview records.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-border-default p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <label className="relative flex-1 sm:max-w-md">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search candidates..."
              aria-label="Search candidates"
              className={`${inputClass} w-full pl-10`}
            />
          </label>
          <select
            value={branch}
            onChange={(event) => {
              setBranch(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by branch"
            className={inputClass}
          >
            <option value="">All branches</option>
            <option value="Mohali">Mohali</option>
            <option value="Yamunanagar">Yamunanagar</option>
            <option value="Remote">Remote</option>
          </select>
        </div>

        {error && <p role="alert" className="m-5 rounded-xl bg-danger-soft p-4 text-sm text-danger">{error}</p>}
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-neutral-500">
            <Loader2 size={18} className="animate-spin" />
            Loading interviews...
          </div>
        ) : !error && records.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm font-medium text-brand-navy">No interviews found</p>
            <p className="mt-1 text-xs text-neutral-500">Try changing your search or branch filter.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-surface-subtle text-xs uppercase tracking-wide text-neutral-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Candidate</th>
                    <th className="px-5 py-3 font-semibold">Position</th>
                    <th className="px-5 py-3 font-semibold">Branch</th>
                    <th className="px-5 py-3 font-semibold">Experience</th>
                    <th className="px-5 py-3 font-semibold">Rounds</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-light">
                  {records.map((record) => (
                    <tr key={record.id} className="hover:bg-surface-subtle/60">
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-brand-navy">{record.candidate_name || "Unnamed candidate"}</p>
                        <p className="mt-1 text-xs text-neutral-500">{record.email}</p>
                      </td>
                      <td className="px-5 py-4 text-sm text-text-secondary">{record.position_applied || "—"}</td>
                      <td className="px-5 py-4 text-sm text-text-secondary">{record.branch || "—"}</td>
                      <td className="px-5 py-4 text-sm text-text-secondary">
                        {record.experience_formatted || (record.total_experience ? `${record.total_experience} years` : "—")}
                      </td>
                      <td className="px-5 py-4 text-sm text-text-secondary">
                        {[record.round1, record.round2, record.round3].filter(Boolean).length}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openDetails(record.id)}
                            aria-label={`View ${record.candidate_name || "candidate"} details`}
                            className="inline-flex items-center gap-2 rounded-lg border border-border-default px-3 py-2 text-xs font-semibold text-brand-teal-dark hover:bg-brand-teal-soft"
                          >
                            <Eye size={15} />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/recruitment/interview/${record.id}/edit`)}
                            aria-label={`Edit ${record.candidate_name || "candidate"} interview`}
                            className="inline-flex items-center gap-2 rounded-lg border border-border-default px-3 py-2 text-xs font-semibold text-neutral-600 hover:bg-surface-subtle"
                          >
                            <Pencil size={15} />
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-border-default px-4 py-3 sm:px-5">
              <p className="text-xs text-neutral-500">
                {pagination?.total ?? records.length} candidates
                {lastPage > 1 ? ` · Page ${page} of ${lastPage}` : ""}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page <= 1 || loading}
                  aria-label="Previous page"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-border-default text-neutral-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.min(lastPage, current + 1))}
                  disabled={page >= lastPage || loading}
                  aria-label="Next page"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-border-default text-neutral-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {(selectedInterview || detailLoading || detailError) && (
        <InterviewDetails
          interview={selectedInterview}
          rounds={rounds}
          loading={detailLoading}
          roundsLoading={roundsLoading}
          error={detailError}
          roundsError={roundsError}
          onClose={() => dispatch(clearInterviewDetails())}
        />
      )}
    </div>
  );
}
