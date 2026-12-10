import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Banknote } from "lucide-react";
import DataTable from "../components/common/DataTable";
import { useToast } from "../components/ToastProvider";
import { fetchLoans } from "../redux/actions/loanActions";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-GB").replaceAll("/", "-");
};

const formatAmount = (value) => {
  if (value === undefined || value === null || value === "") return "—";
  const amount = Number(value);
  return Number.isNaN(amount)
    ? String(value)
    : amount.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
};

const employeeName = (value) => {
  if (value && typeof value === "object") {
    return (
      value.name ||
      value.full_name ||
      value.employee_name ||
      [value.first_name, value.last_name].filter(Boolean).join(" ") ||
      "—"
    );
  }
  return value || "—";
};

const statusInfo = (value) => {
  const status = String(value ?? "").toLowerCase();
  if (status === "1" || status === "active") {
    return { label: "Active", className: "bg-emerald-100 text-emerald-800" };
  }
  if (status === "0" || status === "inactive") {
    return { label: "Inactive", className: "bg-slate-100 text-slate-700" };
  }
  return {
    label: value ? String(value) : "—",
    className: "bg-slate-100 text-slate-700",
  };
};

export default function LoanListing() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [activeOnly, setActiveOnly] = useState(true);
  const [page, setPage] = useState(1);
  const { records, pagination, loading, listError } = useSelector(
    (state) => state.loans,
  );

  const params = useMemo(
    () => ({
      ...(activeOnly ? { status: "1" } : {}),
      per_page: 23,
      page,
    }),
    [activeOnly, page],
  );

  useEffect(() => {
    dispatch(fetchLoans(params));
  }, [dispatch, params]);

  useEffect(() => {
    if (listError) {
      showToast({
        type: "error",
        title: "Unable to load loans",
        message: listError,
      });
    }
  }, [listError, showToast]);

  const rows = useMemo(
    () =>
      records.map((loan, index) => ({
        id: loan.id ?? loan.loan_id ?? loan.loan_number ?? `${page}-${index}`,
        loanId:
          loan.loan_number ||
          loan.loan_no ||
          loan.loan_code ||
          loan.loan_id ||
          loan.id,
        employee: employeeName(
          loan.employee || loan.employee_name || loan.name,
        ),
        startDate: loan.start_date,
        endDate: loan.end_date,
        loanAmount: loan.loan_amount ?? loan.amount,
        amountPaid: loan.amount_paid ?? loan.paid_amount,
        remarks: loan.remarks,
        status: loan.status,
      })),
    [page, records],
  );

  const columns = useMemo(
    () => [
      {
        field: "serialNumber",
        headerName: "Sr.no",
        render: (_, __, index) => index + 1,
      },
      { field: "loanId", headerName: "Loan ID" },
      { field: "employee", headerName: "Employee" },
      {
        field: "startDate",
        headerName: "Start Date",
        render: formatDate,
      },
      {
        field: "endDate",
        headerName: "End Date",
        render: formatDate,
      },
      {
        field: "loanAmount",
        headerName: "Loan Amount",
        render: formatAmount,
      },
      {
        field: "amountPaid",
        headerName: "Amount Paid",
        render: formatAmount,
      },
      { field: "remarks", headerName: "Remarks" },
      {
        field: "status",
        headerName: "Status",
        render: (value) => {
          const item = statusInfo(value);
          return (
            <span
              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${item.className}`}
            >
              {item.label}
            </span>
          );
        },
      },
      { field: "action", headerName: "Action", render: () => "—" },
    ],
    [],
  );

  const handleActiveOnlyChange = (event) => {
    setActiveOnly(event.target.checked);
    setPage(1);
  };

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
        <span>Trigvent</span>
        <span>/</span>
        <span>Financial</span>
        <span>/</span>
        <span className="text-brand-teal">Loan Listings</span>
      </div>

      <header className="mb-6">
        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <Banknote size={23} />
          </span>
          Loan Listings
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          View employee loans, repayment amounts and current status.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex justify-end">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-text-secondary">
            <input
              type="checkbox"
              checked={activeOnly}
              onChange={handleActiveOnlyChange}
              className="h-4 w-4 rounded border-border-default accent-brand-teal"
            />
            Show Active Only
          </label>
        </div>

        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={loading}
          minWidth={1350}
          pagination={{
            page: pagination.page,
            perPage: pagination.perPage,
            total: pagination.total,
            onPageChange: setPage,
          }}
        />
      </section>
    </main>
  );
}
