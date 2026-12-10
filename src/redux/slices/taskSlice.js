import { createSlice } from "@reduxjs/toolkit";
import {
  createTask,
  fetchTaskRequests,
  fetchTasks,
} from "../actions/taskActions";

const taskSlice = createSlice({
  name: "tasks",
  initialState: {
    creating: false,
    error: null,
    success: null,
    records: [],
    pagination: { page: 1, perPage: 25, total: 0 },
    loading: false,
    listError: null,
    currentListRequestId: null,
    taskRequests: [],
    taskRequestsPagination: { page: 1, perPage: 25, total: 0 },
    taskRequestsLoading: false,
    taskRequestsError: null,
    currentTaskRequestsRequestId: null,
  },
  reducers: {
    clearTaskStatus: (state) => {
      state.error = null;
      state.success = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTaskRequests.pending, (state, action) => {
        state.taskRequestsLoading = true;
        state.taskRequestsError = null;
        state.currentTaskRequestsRequestId = action.meta.requestId;
      })
      .addCase(fetchTaskRequests.fulfilled, (state, action) => {
        if (
          state.currentTaskRequestsRequestId !== action.meta.requestId
        ) {
          return;
        }

        state.taskRequestsLoading = false;
        state.taskRequests = action.payload.records;
        state.taskRequestsPagination = action.payload.pagination;
        state.currentTaskRequestsRequestId = null;
      })
      .addCase(fetchTaskRequests.rejected, (state, action) => {
        if (
          state.currentTaskRequestsRequestId !== action.meta.requestId
        ) {
          return;
        }

        state.taskRequestsLoading = false;
        state.taskRequestsError =
          action.payload || "Failed to fetch task requests.";
        state.currentTaskRequestsRequestId = null;
      })
      .addCase(fetchTasks.pending, (state, action) => {
        state.loading = true;
        state.listError = null;
        state.currentListRequestId = action.meta.requestId;
      })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        if (state.currentListRequestId !== action.meta.requestId) return;

        state.loading = false;
        state.records = action.payload.records;
        state.pagination = action.payload.pagination;
        state.currentListRequestId = null;
      })
      .addCase(fetchTasks.rejected, (state, action) => {
        if (state.currentListRequestId !== action.meta.requestId) return;

        state.loading = false;
        state.listError = action.payload || "Failed to fetch tasks.";
        state.currentListRequestId = null;
      })
      .addCase(createTask.pending, (state) => {
        state.creating = true;
        state.error = null;
        state.success = null;
      })
      .addCase(createTask.fulfilled, (state, action) => {
        state.creating = false;
        state.success = action.payload?.message || "Task added successfully.";
      })
      .addCase(createTask.rejected, (state, action) => {
        state.creating = false;
        state.error = action.payload || "Failed to add task.";
      });
  },
});

export const { clearTaskStatus } = taskSlice.actions;

export default taskSlice.reducer;
