import { createSlice } from "@reduxjs/toolkit";
import {
  createInterview,
  fetchInterviewById,
  fetchInterviewRounds,
  fetchInterviews,
  updateInterview,
} from "../actions/interviewActions";

const initialState = {
  records: [],
  pagination: null,
  loading: false,
  submitting: false,
  detailLoading: false,
  roundsLoading: false,
  selectedInterview: null,
  rounds: null,
  currentListRequestId: null,
  currentDetailRequestId: null,
  currentRoundsRequestId: null,
  error: null,
  detailError: null,
  roundsError: null,
  success: null,
};

const interviewSlice = createSlice({
  name: "interviews",
  initialState,
  reducers: {
    clearInterviewStatus: (state) => {
      state.error = null;
      state.success = null;
      state.detailError = null;
      state.roundsError = null;
    },
    clearInterviewDetails: (state) => {
      state.selectedInterview = null;
      state.detailLoading = false;
      state.roundsLoading = false;
      state.rounds = null;
      state.detailError = null;
      state.roundsError = null;
      state.currentDetailRequestId = null;
      state.currentRoundsRequestId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInterviews.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.currentListRequestId = action.meta.requestId;
      })
      .addCase(fetchInterviews.fulfilled, (state, action) => {
        if (state.currentListRequestId !== action.meta.requestId) return;
        state.loading = false;
        state.records = action.payload.records;
        state.pagination = action.payload.pagination;
        state.currentListRequestId = null;
      })
      .addCase(fetchInterviews.rejected, (state, action) => {
        if (state.currentListRequestId !== action.meta.requestId) return;
        state.loading = false;
        state.error = action.payload || "Failed to fetch interviews.";
        state.currentListRequestId = null;
      })
      .addCase(fetchInterviewById.pending, (state, action) => {
        state.detailLoading = true;
        state.detailError = null;
        state.selectedInterview = null;
        state.currentDetailRequestId = action.meta.requestId;
      })
      .addCase(fetchInterviewById.fulfilled, (state, action) => {
        if (state.currentDetailRequestId !== action.meta.requestId) return;
        state.detailLoading = false;
        state.selectedInterview = action.payload;
        state.currentDetailRequestId = null;
      })
      .addCase(fetchInterviewById.rejected, (state, action) => {
        if (state.currentDetailRequestId !== action.meta.requestId) return;
        state.detailLoading = false;
        state.detailError =
          action.payload || "Failed to fetch interview details.";
        state.currentDetailRequestId = null;
      })
      .addCase(fetchInterviewRounds.pending, (state, action) => {
        state.roundsLoading = true;
        state.roundsError = null;
        state.rounds = null;
        state.currentRoundsRequestId = action.meta.requestId;
      })
      .addCase(fetchInterviewRounds.fulfilled, (state, action) => {
        if (state.currentRoundsRequestId !== action.meta.requestId) return;
        state.roundsLoading = false;
        state.rounds = action.payload;
        state.currentRoundsRequestId = null;
      })
      .addCase(fetchInterviewRounds.rejected, (state, action) => {
        if (state.currentRoundsRequestId !== action.meta.requestId) return;
        state.roundsLoading = false;
        state.roundsError =
          action.payload || "Failed to fetch interview rounds.";
        state.currentRoundsRequestId = null;
      })
      .addCase(createInterview.pending, (state) => {
        state.submitting = true;
        state.error = null;
        state.success = null;
      })
      .addCase(createInterview.fulfilled, (state, action) => {
        state.submitting = false;
        state.success =
          action.payload?.message || "Interview added successfully.";
      })
      .addCase(createInterview.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload || "Failed to add interview.";
      })
      .addCase(updateInterview.pending, (state) => {
        state.submitting = true;
        state.error = null;
        state.success = null;
      })
      .addCase(updateInterview.fulfilled, (state, action) => {
        state.submitting = false;
        state.success =
          action.payload?.message || "Interview updated successfully.";
      })
      .addCase(updateInterview.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload || "Failed to update interview.";
      });
  },
});

export const { clearInterviewStatus, clearInterviewDetails } =
  interviewSlice.actions;

export default interviewSlice.reducer;
