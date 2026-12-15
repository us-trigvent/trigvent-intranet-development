import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Archive,
  ArchiveRestore,
  Flag,
  Pencil,
  Plus,
} from "lucide-react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import axiosInstance from "../api/axiosInstance";
import Button from "../components/common/Button";
import DataTable from "../components/common/DataTable";
import DeleteConfirmationDialog from "../components/common/DeleteConfirmationDialog";
import { useToast } from "../components/ToastProvider";
import { fetchProjectById } from "../redux/actions/projectActions";

const PER_PAGE = 25;
const selectClass =
  "h-10 min-w-40 rounded-xl border border-border-default bg-white px-3 text-sm text-brand-navy outline-none transition focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10";

const readPositiveInteger = (value, fallback) => {
  const parsedValue = Number.parseInt(value || "", 10);
  return Number.isInteger(parsedValue) && parsedValue > 0
    ? parsedValue
    : fallback;
};

const readFirstValue = (record, keys) => {
  for (const key of keys) {
    const value = record?.[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
};

const getMilestoneRows = (payload) => {
  if (payload?.success === false) {
    throw new Error(payload.message || "Failed to load project milestones.");
  }

  const candidates = [
    payload?.data?.milestones,
    payload?.data?.data?.milestones,
    payload?.milestones,
    payload?.data?.data,
    payload?.data,
  ];
  const rows = candidates.find(Array.isArray);
  if (!rows) {
    throw new Error("The milestones API returned an invalid response.");
  }

  return rows.map((milestone, index) => {
    const paymentReceived = readFirstValue(milestone, [
      "payment_received",
      "paymentReceived",
    ]);
    const invoiceSent = readFirstValue(milestone, ["invoice_sent", "invoiceSent"]);

    return {
      ...milestone,
      apiId: milestone.id ?? milestone.milestone_id,
      id:
        milestone.id ??
        milestone.milestone_id ??
        milestone.milestone_number ??
        index,
      milestoneNumber:
        readFirstValue(milestone, [
          "milestone_number",
          "milestoneNumber",
          "milestone_no",
        ]) ||
        "—",
      description: milestone.description || "—",
      amount:
        milestone.amount ??
        milestone.amount_scr ??
        milestone.milestone_amount ??
        null,
      paymentReceived:
        paymentReceived === true ||
        ["1", "yes", "true"].includes(String(paymentReceived).toLowerCase())
          ? "Yes"
          : paymentReceived === undefined || paymentReceived === null
            ? "—"
            : "No",
      paymentMode:
        readFirstValue(milestone, ["payment_mode", "paymentMode"]) || "—",
      receivingDate:
        readFirstValue(milestone, ["receiving_date", "receivingDate"]) || "—",
      invoiceNumber:
        readFirstValue(milestone, ["invoice_number", "invoiceNumber"]) || "—",
      invoiceSent:
        invoiceSent === true ||
        ["1", "yes", "true"].includes(String(invoiceSent).toLowerCase())
          ? "Yes"
          : invoiceSent === undefined || invoiceSent === null
            ? "—"
            : "No",
    };
  });
};

const formatAmount = (value) => {
  if (value === undefined || value === null || value === "") return "—";
  const amount = Number(value);
  return Number.isFinite(amount) ? amount.toFixed(2) : String(value);
};

const formatCurrencyAmount = (value, currency) => {
  const amount = formatAmount(value);
  return amount === "—" || !currency ? amount : `${amount} ${currency}`;
};

function SummaryCard({ label, value, icon: Icon }) {
  return (
    <div className="flex min-h-24 items-center gap-3 rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
        <Icon size={20} />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-neutral-500">{label}</p>
        <p className="mt-1 truncate text-base font-semibold text-brand-navy">
          {value}
        </p>
      </div>
    </div>
  );
}

export default function ProjectMilestones() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const { projectDetail } = useSelector((state) => state.projects);
  const [milestones, setMilestones] = useState([]);
  const [pendingMilestoneAction, setPendingMilestoneAction] = useState(null);
  const [milestoneActionLoadingId, setMilestoneActionLoadingId] = useState(null);
  const [summary, setSummary] = useState({});
  const [pagination, setPagination] = useState({
    currentPage: 1,
    perPage: PER_PAGE,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const archive = searchParams.get("archive") || "0";
  const isUnarchiving = archive === "1";
  const page = readPositiveInteger(searchParams.get("page"), 1);

  useEffect(() => {
    const request = dispatch(fetchProjectById(projectId));
    return () => request.abort();
  }, [dispatch, projectId]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve()
      .then(() => {
        if (controller.signal.aborted) return null;
        setLoading(true);
        setError("");
        return axiosInstance.get(
          `/projects/${encodeURIComponent(projectId)}/milestones`,
          {
            params: { archive, page, per_page: PER_PAGE },
            signal: controller.signal,
          },
        );
      })
      .then((response) => {
        if (!response || controller.signal.aborted) return;
        const { data } = response;
        const rows = getMilestoneRows(data);
        const summaryRecord =
          data?.meta ||
          data?.data?.meta ||
          data?.data?.summary ||
          data?.data?.data?.summary ||
          data?.summary ||
          data?.data ||
          {};
        const meta = data?.meta || data?.data?.meta || {};
        setMilestones(rows);
        setSummary(summaryRecord);
        setPagination({
          currentPage: Number(meta.current_page) || page,
          perPage: Number(meta.per_page) || PER_PAGE,
          total: Number(meta.total) || 0,
        });
      })
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        setError(
          requestError.response?.data?.message ||
            requestError.message ||
            "Failed to load project milestones.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [archive, page, projectId, reloadKey]);

  const handleArchiveMilestone = async () => {
    const milestone = pendingMilestoneAction;
    if (
      milestone?.apiId === undefined ||
      milestone?.apiId === null ||
      milestoneActionLoadingId !== null
    ) {
      return;
    }

    const action = isUnarchiving ? "unarchive" : "archive";
    setMilestoneActionLoadingId(milestone.apiId);
    try {
      const { data } = await axiosInstance.post(
        `/milestones/${encodeURIComponent(milestone.apiId)}/${action}`,
      );
      if (data?.success === false) {
        throw new Error(data.message || `Failed to ${action} milestone.`);
      }

      showToast({
        type: "success",
        title: `Milestone ${isUnarchiving ? "Unarchived" : "Archived"}`,
        message:
          data?.message ||
          `Milestone ${isUnarchiving ? "unarchived" : "archived"} successfully.`,
      });
      setPendingMilestoneAction(null);
      setReloadKey((current) => current + 1);
    } catch (requestError) {
      showToast({
        type: "error",
        title: `Unable to ${action} milestone`,
        message:
          requestError.response?.data?.message ||
          requestError.message ||
          `Failed to ${action} milestone.`,
      });
    } finally {
      setMilestoneActionLoadingId(null);
    }
  };

  const projectName =
    projectDetail?.name || projectDetail?.project_name || "Project";
  const currency =
    projectDetail?.currency ||
    summary.currency ||
    summary.currency_code ||
    summary.currencyCode ||
    "";
  const dealAmount =
    projectDetail?.deal_amount ??
    readFirstValue(summary, ["deal_amount", "dealAmount", "deal_total"]);
  const inProgressAmount = readFirstValue(summary, [
    "in_progress",
    "in_progress_amount",
    "in_progress_total",
    "inProgress",
    "inProgressAmount",
    "pending_amount",
  ]);
  const releasedAmount = readFirstValue(summary, [
    "released_to_freelancer",
    "released_to_freelancer_amount",
    "released_amount",
    "releasedToFreelancer",
    "releasedToFreelancerAmount",
    "received_amount",
  ]);

  const columns = useMemo(
    () => [
      {
        field: "serialNumber",
        headerName: "Sr.No",
        cellSx: { width: 72, fontWeight: 600, color: "var(--color-brand-navy)" },
        render: (_, __, index) => (page - 1) * PER_PAGE + index + 1,
      },
      {
        field: "milestoneNumber",
        headerName: "Milestone Number",
        cellSx: { minWidth: 150, fontWeight: 600, color: "var(--color-brand-navy)" },
      },
      {
        field: "description",
        headerName: "Description",
        cellSx: { minWidth: 200, maxWidth: 320 },
        render: (value) => (
          <span className="block truncate" title={value || ""}>
            {value || "—"}
          </span>
        ),
      },
      {
        field: "amount",
        headerName: `Amount${currency ? ` (${currency})` : ""}`,
        cellSx: { minWidth: 130 },
        render: (value) => formatAmount(value),
      },
      {
        field: "paymentReceived",
        headerName: "Payment Received",
        cellSx: { minWidth: 150 },
      },
      {
        field: "paymentMode",
        headerName: "Payment Mode",
        cellSx: { minWidth: 130 },
      },
      {
        field: "receivingDate",
        headerName: "Receiving Date",
        cellSx: { minWidth: 140 },
      },
      {
        field: "invoiceNumber",
        headerName: "Invoice Number",
        cellSx: { minWidth: 150 },
      },
      {
        field: "invoiceSent",
        headerName: "Invoice Sent",
        cellSx: { minWidth: 120 },
      },
      {
        field: "actions",
        headerName: "Action",
        align: "center",
        cellSx: { minWidth: 90 },
        render: (_, milestone) => (
          <div className="flex items-center justify-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              title="Edit milestone"
              aria-label={`Edit ${milestone.milestoneNumber}`}
              className="text-success hover:bg-success-soft"
              disabled={milestone.apiId === undefined || milestone.apiId === null}
              onClick={() =>
                navigate(
                  `/projects/${encodeURIComponent(projectId)}/milestones/${encodeURIComponent(milestone.apiId)}/edit`,
                  { state: { projectName } },
                )
              }
            >
              <Pencil size={17} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={
                milestone.apiId === undefined ||
                milestone.apiId === null ||
                milestoneActionLoadingId === milestone.apiId
              }
              title={`${isUnarchiving ? "Unarchive" : "Archive"} milestone`}
              aria-label={`${isUnarchiving ? "Unarchive" : "Archive"} ${milestone.milestoneNumber}`}
              className={
                isUnarchiving
                  ? "text-brand-teal-dark hover:bg-brand-teal-soft"
                  : "text-danger hover:bg-danger-soft"
              }
              onClick={() => setPendingMilestoneAction(milestone)}
            >
              {isUnarchiving ? (
                <ArchiveRestore size={17} />
              ) : (
                <Archive size={17} />
              )}
            </Button>
          </div>
        ),
      },
    ],
    [
      currency,
      isUnarchiving,
      milestoneActionLoadingId,
      navigate,
      page,
      projectId,
      projectName,
    ],
  );

  const updateArchiveFilter = (value) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set("archive", value);
      next.set("page", "1");
      return next;
    });
  };

  const updatePage = (nextPage) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set("page", String(nextPage));
      return next;
    });
  };

  const addMilestone = () =>
    navigate(`/projects/${encodeURIComponent(projectId)}/milestones/add`, {
      state: { projectName },
    });

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <header className="mb-6">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <span>Trigvent</span>
          <span className="text-neutral-300">/</span>
          <span>Projects</span>
          <span className="text-neutral-300">/</span>
          <span className="text-brand-teal">Milestones</span>
        </div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
                <Flag size={23} />
              </span>
              Milestones for {projectName}
            </h1>
            <p className="mt-2 text-sm text-neutral-500">
              View and manage the project&apos;s financial milestones.
            </p>
          </div>
          <Button onClick={addMilestone}>
            <Plus size={17} />
            Add New
          </Button>
        </div>
      </header>

      <section className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Deal"
          value={formatCurrencyAmount(dealAmount, currency)}
          icon={Flag}
        />
        <SummaryCard
          label="In Progress"
          value={formatCurrencyAmount(inProgressAmount, currency)}
          icon={Flag}
        />
        <SummaryCard
          label="Released To Freelancer"
          value={formatCurrencyAmount(releasedAmount, currency)}
          icon={Archive}
        />
        <label className="flex min-h-24 flex-col justify-center gap-2 rounded-2xl border border-border-default/80 bg-white p-4 text-sm font-medium text-neutral-600 shadow-sm">
          Milestone status
          <select
            aria-label="Milestone status"
            className={selectClass}
            value={archive}
            onChange={(event) => updateArchiveFilter(event.target.value)}
          >
            <option value="0">Active</option>
            <option value="1">Archived</option>
          </select>
        </label>
      </section>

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

      <section className="rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5">
        <DataTable
          columns={columns}
          rows={milestones}
          rowKey="id"
          minWidth={1280}
          rowsPerPage={PER_PAGE}
          loading={loading}
          pagination={{
            page: pagination.currentPage,
            perPage: pagination.perPage,
            total: pagination.total,
            onPageChange: updatePage,
          }}
          title="Project Milestones"
          subtitle="Milestone amounts and payment details"
        />
      </section>
      <DeleteConfirmationDialog
        open={Boolean(pendingMilestoneAction)}
        onClose={() => setPendingMilestoneAction(null)}
        onConfirm={handleArchiveMilestone}
        icon={isUnarchiving ? ArchiveRestore : Archive}
        iconClassName={
          isUnarchiving
            ? "bg-brand-teal-soft text-brand-teal-dark"
            : "bg-warning-soft text-warning-dark"
        }
        title={isUnarchiving ? "Unarchive Milestone?" : "Archive Milestone?"}
        itemName={pendingMilestoneAction?.milestoneNumber || ""}
        description={
          isUnarchiving
            ? `Are you sure you want to unarchive milestone "${pendingMilestoneAction?.milestoneNumber || ""}"? It will return to the active milestone list.`
            : `Are you sure you want to archive milestone "${pendingMilestoneAction?.milestoneNumber || ""}"? It will be removed from the active milestone list.`
        }
        confirmLabel={isUnarchiving ? "Unarchive" : "Archive"}
        loadingLabel={isUnarchiving ? "Unarchiving..." : "Archiving..."}
        loading={milestoneActionLoadingId !== null}
      />
    </main>
  );
}
