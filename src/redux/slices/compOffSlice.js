import { createSlice } from "@reduxjs/toolkit";
import {
  addCompOffCredit,
  fetchCompOffCredits,
} from "../actions/compOffActions";

const compOffSlice = createSlice({
  name: "compOff",
  initialState: {
    submitting: false,
    error: null,
    success: null,
    records: [],
    pagination: { page: 1, perPage: 14, total: 0 },
    loading: false,
    listError: null,
    currentListRequestId: null,
  },
  reducers: {
    clearCompOffStatus: (state) => {
      state.error = null;
      state.success = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCompOffCredits.pending, (state, action) => {
        state.loading = true;
        state.listError = null;
        state.currentListRequestId = action.meta.requestId;
      })
      .addCase(fetchCompOffCredits.fulfilled, (state, action) => {
        if (state.currentListRequestId !== action.meta.requestId) return;

        state.loading = false;
        state.records = action.payload.records;
        state.pagination = action.payload.pagination;
        state.currentListRequestId = null;
      })
      .addCase(fetchCompOffCredits.rejected, (state, action) => {
        if (state.currentListRequestId !== action.meta.requestId) return;

        state.loading = false;
        state.listError =
          action.payload || "Unable to fetch comp off records.";
        state.currentListRequestId = null;
      })
      .addCase(addCompOffCredit.pending, (state) => {
        state.submitting = true;
        state.error = null;
        state.success = null;
      })
      .addCase(addCompOffCredit.fulfilled, (state, action) => {
        state.submitting = false;
        state.success =
          action.payload?.message || "Comp off credit added successfully.";
      })
      .addCase(addCompOffCredit.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload || "Unable to add comp off credit.";
      });
  },
});

export const { clearCompOffStatus } = compOffSlice.actions;

export default compOffSlice.reducer;
