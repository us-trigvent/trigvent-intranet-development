import { createSlice } from "@reduxjs/toolkit";
import { addCompOffCredit } from "../actions/compOffActions";

const compOffSlice = createSlice({
  name: "compOff",
  initialState: {
    submitting: false,
    error: null,
    success: null,
  },
  reducers: {
    clearCompOffStatus: (state) => {
      state.error = null;
      state.success = null;
    },
  },
  extraReducers: (builder) => {
    builder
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
