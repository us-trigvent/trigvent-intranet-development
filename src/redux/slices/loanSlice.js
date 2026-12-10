import { createSlice } from "@reduxjs/toolkit";
import { addLoan, fetchLoans } from "../actions/loanActions";

const loanSlice = createSlice({
  name: "loans",
  initialState: {
    submitting: false,
    error: null,
    success: null,
    records: [],
    pagination: { page: 1, perPage: 23, total: 0 },
    loading: false,
    listError: null,
    currentListRequestId: null,
  },
  reducers: {
    clearLoanStatus: (state) => {
      state.error = null;
      state.success = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLoans.pending, (state, action) => {
        state.loading = true;
        state.listError = null;
        state.currentListRequestId = action.meta.requestId;
      })
      .addCase(fetchLoans.fulfilled, (state, action) => {
        if (state.currentListRequestId !== action.meta.requestId) return;

        state.loading = false;
        state.records = action.payload.records;
        state.pagination = action.payload.pagination;
        state.currentListRequestId = null;
      })
      .addCase(fetchLoans.rejected, (state, action) => {
        if (state.currentListRequestId !== action.meta.requestId) return;

        state.loading = false;
        state.listError = action.payload || "Failed to fetch loans.";
        state.currentListRequestId = null;
      })
      .addCase(addLoan.pending, (state) => {
        state.submitting = true;
        state.error = null;
        state.success = null;
      })
      .addCase(addLoan.fulfilled, (state, action) => {
        state.submitting = false;
        state.success = action.payload?.message || "Loan added successfully.";
      })
      .addCase(addLoan.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload || "Failed to add loan.";
      });
  },
});

export const { clearLoanStatus } = loanSlice.actions;

export default loanSlice.reducer;
