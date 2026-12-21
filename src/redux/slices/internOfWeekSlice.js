import { createSlice } from "@reduxjs/toolkit";
import {
  createInternOfWeek,
  deleteInternOfWeek,
  fetchEligibleInterns,
  fetchInternOfWeekById,
  fetchInternOfWeekRecords,
  updateInternOfWeek,
} from "../actions/internOfWeekActions";

const initialState = {
  records: [],
  eligibleInterns: [],
  selectedRecord: null,
  pagination: { page: 1, perPage: 25, total: 0 },
  loading: false,
  eligibleLoading: false,
  detailLoading: false,
  saving: false,
  deleting: false,
  error: null,
};

const internOfWeekSlice = createSlice({
  name: "internOfWeek",
  initialState,
  reducers: {
    clearInternOfWeekError: (state) => {
      state.error = null;
    },
    clearSelectedInternOfWeek: (state) => {
      state.selectedRecord = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInternOfWeekRecords.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInternOfWeekRecords.fulfilled, (state, action) => {
        const result = action.payload;
        state.loading = false;
        state.records = Array.isArray(result?.data?.data)
          ? result.data.data
          : Array.isArray(result?.data)
            ? result.data
            : [];
        const meta = result?.meta || result?.data?.meta || {};
        state.pagination = {
          page: Number(meta.current_page || meta.page || 1),
          perPage: Number(meta.per_page || meta.perPage || 25),
          total: Number(meta.total || 0),
        };
      })
      .addCase(fetchInternOfWeekRecords.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch Intern of the Week records.";
      })
      .addCase(fetchEligibleInterns.pending, (state) => {
        state.eligibleLoading = true;
        state.error = null;
      })
      .addCase(fetchEligibleInterns.fulfilled, (state, action) => {
        state.eligibleLoading = false;
        state.eligibleInterns = Array.isArray(action.payload?.data)
          ? action.payload.data
          : [];
      })
      .addCase(fetchEligibleInterns.rejected, (state, action) => {
        state.eligibleLoading = false;
        state.error = action.payload || "Failed to fetch eligible interns.";
      })
      .addCase(fetchInternOfWeekById.pending, (state) => {
        state.detailLoading = true;
        state.error = null;
      })
      .addCase(fetchInternOfWeekById.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.selectedRecord = action.payload?.data?.record
          || action.payload?.data?.data
          || action.payload?.data
          || action.payload;
      })
      .addCase(fetchInternOfWeekById.rejected, (state, action) => {
        state.detailLoading = false;
        state.error = action.payload || "Failed to fetch the Intern of the Week record.";
      })
      .addCase(createInternOfWeek.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createInternOfWeek.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(createInternOfWeek.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to create the Intern of the Week record.";
      })
      .addCase(updateInternOfWeek.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateInternOfWeek.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(updateInternOfWeek.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update the Intern of the Week record.";
      })
      .addCase(deleteInternOfWeek.pending, (state) => {
        state.deleting = true;
        state.error = null;
      })
      .addCase(deleteInternOfWeek.fulfilled, (state, action) => {
        state.deleting = false;
        state.records = state.records.filter((record) => record.id !== action.payload.id);
      })
      .addCase(deleteInternOfWeek.rejected, (state, action) => {
        state.deleting = false;
        state.error = action.payload || "Failed to delete the Intern of the Week record.";
      });
  },
});

export const {
  clearInternOfWeekError,
  clearSelectedInternOfWeek,
} = internOfWeekSlice.actions;

export default internOfWeekSlice.reducer;
