import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Search } from "lucide-react";
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TextField,
  InputAdornment,
  Pagination,
} from "@mui/material";

export default function DataTable({
  columns = [],
  rows = [],
  rowKey = "id",
  rowsPerPage = 10,
  search = false,
  searchPlaceholder = "Search...",
  initialSearchValue = "",
  searchValue,
  onSearch,
  onSearchChange,
  searchDebounce = 400,
  title = "",
  subtitle = "",
  minWidth = 760,
  actions,
  loading = false,
  totalItems,
  currentPage,
  onPageChange,
  pagination,
}) {
  const [internalSearch, setInternalSearch] = useState(initialSearchValue);
  const [page, setPage] = useState(1);
  const searchText = searchValue ?? internalSearch;
  const isServerSearch = typeof onSearch === "function";
  const onSearchRef = useRef(onSearch);
  const searchTimeoutRef = useRef(null);

  useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

  useEffect(() => {
    return () => window.clearTimeout(searchTimeoutRef.current);
  }, []);

  const filteredRows = useMemo(() => {
    const query = isServerSearch ? "" : searchText.trim().toLowerCase();
    if (!query) return rows;

    return rows.filter((row) =>
      columns.some((column) => {
        const value = row[column.field];
        return String(value ?? "").toLowerCase().includes(query);
      })
    );
  }, [columns, isServerSearch, rows, searchText]);

  const paginationPage = pagination?.page ?? pagination?.currentPage ?? currentPage;
  const paginationPerPage = pagination?.perPage ?? pagination?.per_page ?? rowsPerPage;
  const paginationTotal = pagination?.total ?? pagination?.totalItems ?? totalItems;
  const paginationPageChange = pagination?.onPageChange ?? onPageChange;
  const isServerPagination =
    typeof paginationTotal === "number" &&
    typeof paginationPage === "number" &&
    typeof paginationPageChange === "function";
  const recordCount = isServerPagination ? paginationTotal : filteredRows.length;
  const activeRowsPerPage = isServerPagination ? paginationPerPage : rowsPerPage;
  const pageCount = Math.max(1, Math.ceil(recordCount / activeRowsPerPage));
  const activePage = isServerPagination ? paginationPage : Math.min(page, pageCount);
  const startIndex = (activePage - 1) * activeRowsPerPage;
  const visibleRows = filteredRows.slice(startIndex, startIndex + activeRowsPerPage);
  const displayedRows = isServerPagination ? rows : visibleRows;

  const handleSearchChange = (value) => {
    if (searchValue === undefined) setInternalSearch(value);
    onSearchChange?.(value);
    setPage(1);
    if (isServerSearch) {
      window.clearTimeout(searchTimeoutRef.current);
      searchTimeoutRef.current = window.setTimeout(() => {
        onSearchRef.current?.(value);
      }, searchDebounce);
    }
  };

  const handlePageChange = (nextPage) => {
    if (isServerPagination) {
      paginationPageChange(nextPage);
      return;
    }
    setPage(nextPage);
  };

  return (
    <div className="w-full">
      {search && (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TextField
            value={searchText}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder={searchPlaceholder}
            size="small"
            sx={{
              maxWidth: 420,
              width: "100%",
              "& .MuiOutlinedInput-root": {
                borderRadius: "12px",
                backgroundColor: "var(--palette-white)",
                fontSize: 14,
                "& fieldset": { borderColor: "var(--color-border-default)" },
                "&:hover fieldset": { borderColor: "var(--color-neutral-400)" },
                "&.Mui-focused fieldset": { borderColor: "var(--color-brand-teal)", borderWidth: "1px" },
              },
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search size={17} className="text-neutral-400" />
                  </InputAdornment>
                ),
              },
            }}
          />
          {actions}
        </div>
      )}

      {(title || subtitle) && (
        <div className="mb-4">
          {title && <h2 className="text-base font-semibold text-brand-navy">{title}</h2>}
          {subtitle && <p className="mt-1 text-sm text-neutral-500">{subtitle}</p>}
        </div>
      )}

      <TableContainer
        component={Paper}
        elevation={0}
        sx={{
          border: "1px solid var(--color-border-default)",
          borderRadius: "14px",
          boxShadow: "0 10px 30px color-mix(in srgb, var(--palette-navy) 7%, transparent)",
          overflowX: "auto",
          maxHeight: 720,
          fontFamily: "Inter, sans-serif",
          scrollbarWidth: "thin",
          scrollbarColor: "var(--color-neutral-300) var(--color-surface-muted)",
          "&::-webkit-scrollbar": {
            height: 10,
            width: 10,
          },
          "&::-webkit-scrollbar-track": {
            backgroundColor: "var(--color-surface-muted)",
            borderRadius: "999px",
          },
          "&::-webkit-scrollbar-thumb": {
            backgroundColor: "var(--color-neutral-300)",
            border: "2px solid var(--color-surface-muted)",
            borderRadius: "999px",
          },
          "&::-webkit-scrollbar-thumb:hover": {
            backgroundColor: "var(--color-brand-teal)",
          },
          "&::-webkit-scrollbar-corner": {
            backgroundColor: "var(--color-surface-muted)",
          },
        }}
      >
        <Table stickyHeader sx={{ minWidth, fontFamily: "Inter, sans-serif" }}>
          <TableHead>
            <TableRow
              sx={{
                "& th": {
                  backgroundColor: "var(--color-brand-teal-soft)",
                  borderBottom: "1px solid var(--color-border-default)",
                },
              }}
            >
              {columns.map((column) => (
                <TableCell
                  key={column.field}
                  align={column.align || "left"}
                  sx={{
                    color: "var(--color-brand-navy)",
                    fontSize: "11px",
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    px: 2,
                    py: 2,
                    textTransform: "uppercase",
                    whiteSpace: "nowrap",
                    lineHeight: 1.5,
                    ...column.headerSx,
                  }}
                >
                  {column.sortable ? (
                    <TableSortLabel
                      active={Boolean(column.sortActive)}
                      direction={column.sortDirection || "asc"}
                      onClick={column.onSort}
                      sx={{
                        color: "var(--color-brand-navy) !important",
                        "&:hover": { color: "var(--color-brand-teal) !important" },
                        "&.Mui-active": { color: "var(--color-brand-navy) !important" },
                        "& .MuiTableSortLabel-icon": {
                          color: "var(--color-brand-teal) !important",
                          opacity: 0.9,
                        },
                      }}
                    >
                      {column.headerName}
                    </TableSortLabel>
                  ) : column.headerName}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && (
              <TableRow>
                <TableCell colSpan={columns.length} sx={{ borderBottom: 0, py: 8 }}>
                  <Box className="flex items-center justify-center gap-2 text-sm text-neutral-500">
                    <Loader2 size={20} className="animate-spin text-brand-teal" />
                    Loading records...
                  </Box>
                </TableCell>
              </TableRow>
            )}
            {!loading && displayedRows.map((row, rowIndex) => (
              <TableRow
                key={row[rowKey] ?? rowIndex}
                sx={{
                  backgroundColor: (startIndex + rowIndex) % 2 ? "var(--color-surface-subtle)" : "var(--palette-white)",
                  transition: "background-color 160ms ease",
                  "&:hover": { backgroundColor: "var(--color-brand-teal-soft) !important" },
                  "& td": { borderBottom: "1px solid var(--color-border-light)" },
                  "&:last-child td": { borderBottom: 0 },
                }}
              >
                {columns.map((column) => {
                  const value = row[column.field];
                  return (
                    <TableCell
                      key={column.field}
                      align={column.align || "left"}
                      sx={{
                        color: "var(--color-text-secondary)",
                        fontFamily: "Inter, sans-serif",
                        fontSize: "14px",
                        lineHeight: 1.5,
                        px: 2,
                        py: 2,
                        ...column.cellSx,
                      }}
                    >
                      {column.render ? column.render(value, row, startIndex + rowIndex) : value ?? "—"}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {displayedRows.length === 0 && !loading && (
          <Box sx={{ py: 6, px: 2, textAlign: "center", color: "var(--color-neutral-600)", fontSize: 14 }}>
            No records found.
          </Box>
        )}
      </TableContainer>

      <div className="mt-4 flex flex-col gap-3 text-sm text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
        <span>
          {recordCount === 0
            ? "Showing 0 records"
            : `Showing ${startIndex + 1}-${Math.min(startIndex + activeRowsPerPage, recordCount)} of ${recordCount}`}
        </span>
        <Pagination
          count={pageCount}
          page={activePage}
          onChange={(_, nextPage) => handlePageChange(nextPage)}
          color="primary"
          size="small"
          siblingCount={1}
          boundaryCount={1}
          aria-label="Table pagination"
        />
      </div>
    </div>
  );
}
