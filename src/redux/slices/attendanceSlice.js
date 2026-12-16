import { createSlice } from "@reduxjs/toolkit";
import {
  fetchAttendanceRecords,
  submitAttendance,
} from "../actions/attendanceActions";

const attendanceSlice = createSlice({
  name: "attendance",
  initialState: {
    submitting: false,
    error: null,
    success: null,
    records: [],
    recordsDate: null,
    recordsLoading: false,
    recordsError: null,
    recordsRequestId: null,
  },
  reducers: {
    clearAttendanceStatus: (state) => {
      state.error = null;
      state.success = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAttendanceRecords.pending, (state, action) => {
        state.recordsLoading = true;
        state.recordsError = null;
        state.recordsRequestId = action.meta.requestId;
      })
      .addCase(fetchAttendanceRecords.fulfilled, (state, action) => {
        if (state.recordsRequestId !== action.meta.requestId) return;

        state.records = action.payload.records;
        state.recordsDate = action.payload.date;
        state.recordsLoading = false;
        state.recordsRequestId = null;
      })
      .addCase(fetchAttendanceRecords.rejected, (state, action) => {
        if (state.recordsRequestId !== action.meta.requestId) return;

        state.recordsLoading = false;
        state.recordsError =
          action.payload || "Unable to load attendance records.";
        state.recordsRequestId = null;
      })
      .addCase(submitAttendance.pending, (state) => {
        state.submitting = true;
        state.error = null;
        state.success = null;
      })
      .addCase(submitAttendance.fulfilled, (state, action) => {
        state.submitting = false;
        state.success =
          `Attendance saved for ${action.payload.count} employees.`;
      })
      .addCase(submitAttendance.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload || "Unable to save attendance.";
      });
  },
});

export const { clearAttendanceStatus } = attendanceSlice.actions;

export default attendanceSlice.reducer;
