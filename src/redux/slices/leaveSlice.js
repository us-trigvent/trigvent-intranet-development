import { createSlice } from "@reduxjs/toolkit";
import {
  fetchAccruedLeaveLogs,
  submitMyLeaveRequest,
  submitLeaveRequest,
} from "../actions/leaveActions";

const leaveSlice = createSlice({
  name: "leaves",
  initialState: {
    submitting: false,
    submitError: null,
    submitSuccess: null,
    accruedLogs: [],
    accruedLogsPagination: { page: 1, perPage: 13, total: 0 },
    accruedLogsLoading: false,
    accruedLogsError: null,
    currentAccruedLogsRequestId: null,
  },
  reducers: {
    clearLeaveStatus: (state) => {
      state.submitError = null;
      state.submitSuccess = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAccruedLeaveLogs.pending, (state, action) => {
        state.accruedLogsLoading = true;
        state.accruedLogsError = null;
        state.currentAccruedLogsRequestId = action.meta.requestId;
      })
      .addCase(fetchAccruedLeaveLogs.fulfilled, (state, action) => {
        if (state.currentAccruedLogsRequestId !== action.meta.requestId) return;

        state.accruedLogsLoading = false;
        state.accruedLogs = action.payload.records;
        state.accruedLogsPagination = action.payload.pagination;
        state.currentAccruedLogsRequestId = null;
      })
      .addCase(fetchAccruedLeaveLogs.rejected, (state, action) => {
        if (state.currentAccruedLogsRequestId !== action.meta.requestId) return;

        state.accruedLogsLoading = false;
        state.accruedLogsError =
          action.payload || "Unable to fetch accrued leave logs.";
        state.currentAccruedLogsRequestId = null;
      })
      .addCase(submitLeaveRequest.pending, (state) => {
        state.submitting = true;
        state.submitError = null;
        state.submitSuccess = null;
      })
      .addCase(submitLeaveRequest.fulfilled, (state, action) => {
        state.submitting = false;
        state.submitSuccess =
          action.payload?.message || "Leave request submitted successfully.";
      })
      .addCase(submitLeaveRequest.rejected, (state, action) => {
        state.submitting = false;
        state.submitError =
          action.payload || "Unable to submit the leave request.";
      })
      .addCase(submitMyLeaveRequest.pending, (state) => {
        state.submitting = true;
        state.submitError = null;
        state.submitSuccess = null;
      })
      .addCase(submitMyLeaveRequest.fulfilled, (state, action) => {
        state.submitting = false;
        state.submitSuccess =
          action.payload?.message || "Leave application submitted successfully.";
      })
      .addCase(submitMyLeaveRequest.rejected, (state, action) => {
        state.submitting = false;
        state.submitError =
          action.payload || "Unable to submit the leave application.";
      });
  },
});

export const { clearLeaveStatus } = leaveSlice.actions;

export default leaveSlice.reducer;
