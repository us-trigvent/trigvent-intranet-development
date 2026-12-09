import { createSlice } from "@reduxjs/toolkit";
import { submitLeaveRequest } from "../actions/leaveActions";

const leaveSlice = createSlice({
  name: "leaves",
  initialState: {
    submitting: false,
    submitError: null,
    submitSuccess: null,
  },
  reducers: {
    clearLeaveStatus: (state) => {
      state.submitError = null;
      state.submitSuccess = null;
    },
  },
  extraReducers: (builder) => {
    builder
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
      });
  },
});

export const { clearLeaveStatus } = leaveSlice.actions;

export default leaveSlice.reducer;
