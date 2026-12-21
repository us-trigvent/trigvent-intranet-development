import { createSlice } from "@reduxjs/toolkit";
import {
  createUpcomingEvent,
  deleteUpcomingEvent,
  fetchUpcomingEventById,
  fetchUpcomingEvents,
  updateUpcomingEvent,
} from "../actions/upcomingEventActions";

const initialState = {
  events: [],
  event: null,
  pagination: { page: 1, perPage: 25, total: 0 },
  loading: false,
  detailLoading: false,
  saving: false,
  deleting: false,
  error: null,
};

const upcomingEventSlice = createSlice({
  name: "upcomingEvents",
  initialState,
  reducers: {
    clearUpcomingEventError: (state) => {
      state.error = null;
    },
    clearSelectedUpcomingEvent: (state) => {
      state.event = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUpcomingEvents.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUpcomingEvents.fulfilled, (state, action) => {
        const result = action.payload;
        state.loading = false;
        state.events = Array.isArray(result?.data?.data)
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
      .addCase(fetchUpcomingEvents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch upcoming events.";
      })
      .addCase(fetchUpcomingEventById.pending, (state) => {
        state.detailLoading = true;
        state.error = null;
      })
      .addCase(fetchUpcomingEventById.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.event = action.payload?.data?.event || action.payload?.data || action.payload;
      })
      .addCase(fetchUpcomingEventById.rejected, (state, action) => {
        state.detailLoading = false;
        state.error = action.payload || "Failed to fetch the upcoming event.";
      })
      .addCase(createUpcomingEvent.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createUpcomingEvent.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(createUpcomingEvent.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to create the upcoming event.";
      })
      .addCase(updateUpcomingEvent.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateUpcomingEvent.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(updateUpcomingEvent.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update the upcoming event.";
      })
      .addCase(deleteUpcomingEvent.pending, (state) => {
        state.deleting = true;
        state.error = null;
      })
      .addCase(deleteUpcomingEvent.fulfilled, (state, action) => {
        state.deleting = false;
        state.events = state.events.filter((event) => event.id !== action.payload.id);
      })
      .addCase(deleteUpcomingEvent.rejected, (state, action) => {
        state.deleting = false;
        state.error = action.payload || "Failed to delete the upcoming event.";
      });
  },
});

export const {
  clearUpcomingEventError,
  clearSelectedUpcomingEvent,
} = upcomingEventSlice.actions;

export default upcomingEventSlice.reducer;
