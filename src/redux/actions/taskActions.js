import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

export const fetchTaskRequests = createAsyncThunk(
  "tasks/fetchRequests",
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get("/task-requests/all", { params });
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(
          payload.message || "Failed to fetch task requests."
        );
      }

      const records = [
        payload?.data?.data,
        payload?.data?.requests,
        payload?.data?.task_requests,
        payload?.data?.records,
        payload?.data,
        payload?.requests,
        payload?.task_requests,
        payload?.records,
      ].find(Array.isArray);

      if (!records) {
        return rejectWithValue(
          "The task requests API returned an invalid response."
        );
      }

      const metadata =
        payload?.meta ||
        payload?.pagination ||
        payload?.data?.meta ||
        payload?.data?.pagination ||
        payload?.data ||
        {};

      return {
        records,
        pagination: {
          page: Number(metadata.current_page ?? metadata.page ?? params.page ?? 1),
          perPage: Number(
            metadata.per_page ?? metadata.perPage ?? params.per_page ?? 25
          ),
          total: Number(metadata.total ?? metadata.total_count ?? records.length),
        },
      };
    } catch (error) {
      const responseData = error.response?.data;
      const validationMessage = responseData?.errors
        ? Object.values(responseData.errors).flat().filter(Boolean).join(" ")
        : "";

      return rejectWithValue(
        responseData?.message ||
          validationMessage ||
          error.message ||
          "Failed to fetch task requests."
      );
    }
  }
);

export const fetchTasks = createAsyncThunk(
  "tasks/fetch",
  async ({ scope = "my", params = {} } = {}, { rejectWithValue }) => {
    try {
      const path = scope === "all" ? "/tasks/all" : "/tasks";
      const response = await axiosInstance.get(path, { params });
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(payload.message || "Failed to fetch tasks.");
      }

      const records = [
        payload?.data?.data,
        payload?.data?.tasks,
        payload?.data?.records,
        payload?.data,
        payload?.tasks,
        payload?.records,
      ].find(Array.isArray);

      if (!records) {
        return rejectWithValue("The tasks API returned an invalid response.");
      }

      const metadata =
        payload?.meta ||
        payload?.pagination ||
        payload?.data?.meta ||
        payload?.data?.pagination ||
        payload?.data ||
        {};

      return {
        records,
        pagination: {
          page: Number(metadata.current_page ?? metadata.page ?? params.page ?? 1),
          perPage: Number(
            metadata.per_page ?? metadata.perPage ?? params.per_page ?? 25
          ),
          total: Number(metadata.total ?? metadata.total_count ?? records.length),
        },
      };
    } catch (error) {
      const responseData = error.response?.data;
      const validationMessage = responseData?.errors
        ? Object.values(responseData.errors).flat().filter(Boolean).join(" ")
        : "";

      return rejectWithValue(
        responseData?.message ||
          validationMessage ||
          error.message ||
          "Failed to fetch tasks."
      );
    }
  }
);

export const createTask = createAsyncThunk(
  "tasks/create",
  async (taskData, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post("/tasks", taskData);
      const payload = response.data;
      const validationMessage = payload?.errors
        ? Object.values(payload.errors).flat().filter(Boolean).join(" ")
        : "";

      if (payload?.success === false) {
        return rejectWithValue(
          validationMessage || payload.message || "Failed to add task."
        );
      }

      return payload;
    } catch (error) {
      const responseData = error.response?.data;
      const validationMessage = responseData?.errors
        ? Object.values(responseData.errors).flat().filter(Boolean).join(" ")
        : "";

      return rejectWithValue(
        validationMessage ||
          responseData?.message ||
          error.message ||
          "Failed to add task."
      );
    }
  }
);

export const fetchValidTaskDates = createAsyncThunk(
  "tasks/fetchValidDates",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get("/task-requests/valid-dates");
      const payload = response.data;
      if (payload?.success === false) {
        return rejectWithValue(payload.message || "Failed to load valid task dates.");
      }
      const dates =
        payload?.data?.dates ||
        payload?.data?.valid_dates ||
        payload?.dates ||
        payload?.valid_dates ||
        payload?.data;
      return Array.isArray(dates) ? dates : [];
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to load valid task dates."
      );
    }
  }
);

export const updateTask = createAsyncThunk(
  "tasks/update",
  async ({ id, taskData }, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.put(`/tasks/${id}`, taskData);
      if (response.data?.success === false) {
        return rejectWithValue(response.data.message || "Failed to update task.");
      }
      return response.data;
    } catch (error) {
      const data = error.response?.data;
      const validation = data?.errors
        ? Object.values(data.errors).flat().filter(Boolean).join(" ")
        : "";
      return rejectWithValue(data?.message || validation || error.message);
    }
  }
);

export const deleteTask = createAsyncThunk(
  "tasks/delete",
  async (id, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.delete(`/tasks/${id}`);
      if (response.data?.success === false) {
        return rejectWithValue(response.data.message || "Failed to delete task.");
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const fetchTaskRequestsOwn = createAsyncThunk(
  "tasks/fetchOwnRequests",
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get("/task-requests", { params });
      const payload = response.data;
      const records = [
        payload?.data?.data,
        payload?.data?.requests,
        payload?.data?.task_requests,
        payload?.data?.records,
        payload?.requests,
        payload?.task_requests,
        payload?.records,
        payload?.data,
      ].find(Array.isArray);
      if (!records) return rejectWithValue("The task requests API returned an invalid response.");
      const metadata =
        payload?.meta || payload?.pagination || payload?.data?.meta ||
        payload?.data?.pagination || payload?.data || {};
      return {
        records,
        pagination: {
          page: Number(metadata.current_page ?? metadata.page ?? params.page ?? 1),
          perPage: Number(metadata.per_page ?? metadata.perPage ?? params.per_page ?? 25),
          total: Number(metadata.total ?? metadata.total_count ?? records.length),
        },
      };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const submitTaskRequest = createAsyncThunk(
  "tasks/submitRequest",
  async (requestData, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post("/task-requests", requestData);
      if (response.data?.success === false) {
        return rejectWithValue(response.data.message || "Failed to submit task request.");
      }
      return response.data;
    } catch (error) {
      const data = error.response?.data;
      const validation = data?.errors
        ? Object.values(data.errors).flat().filter(Boolean).join(" ")
        : "";
      return rejectWithValue(data?.message || validation || error.message);
    }
  }
);

export const updateTaskRequest = createAsyncThunk(
  "tasks/updateRequest",
  async ({ id, requestData }, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.put(`/task-requests/${id}`, requestData);
      if (response.data?.success === false) {
        return rejectWithValue(response.data.message || "Failed to update task request.");
      }
      return response.data;
    } catch (error) {
      const data = error.response?.data;
      const validation = data?.errors
        ? Object.values(data.errors).flat().filter(Boolean).join(" ")
        : "";
      return rejectWithValue(data?.message || validation || error.message);
    }
  }
);

export const withdrawTaskRequest = createAsyncThunk(
  "tasks/withdrawRequest",
  async (id, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.delete(`/task-requests/${id}`);
      if (response.data?.success === false) {
        return rejectWithValue(response.data.message || "Failed to withdraw task request.");
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const approveTaskRequest = createAsyncThunk(
  "tasks/approveRequest",
  async (id, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post(`/task-requests/${id}/approve`);
      if (response.data?.success === false) {
        return rejectWithValue(response.data.message || "Failed to approve task request.");
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const rejectTaskRequest = createAsyncThunk(
  "tasks/rejectRequest",
  async ({ id, reason, confirm_overlap = false }, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post(`/task-requests/${id}/reject`, {
        reason,
        confirm_overlap,
      });
      if (response.data?.success === false) {
        return rejectWithValue(response.data.message || "Failed to reject task request.");
      }
      return response.data;
    } catch (error) {
      const data = error.response?.data;
      const validation = data?.errors
        ? Object.values(data.errors).flat().filter(Boolean).join(" ")
        : "";
      return rejectWithValue(data?.message || validation || error.message);
    }
  }
);

export const fetchTaskReports = createAsyncThunk(
  "tasks/fetchReports",
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get("/tasks/reports", { params });
      const payload = response.data;
      const records = [
        payload?.data?.data,
        payload?.data?.reports,
        payload?.data?.records,
        payload?.reports,
        payload?.records,
        payload?.data,
      ].find(Array.isArray);
      if (!records) return rejectWithValue("The task reports API returned an invalid response.");
      const metadata =
        payload?.meta || payload?.pagination || payload?.data?.meta ||
        payload?.data?.pagination || payload?.data || {};
      return {
        records,
        pagination: {
          page: Number(metadata.current_page ?? metadata.page ?? params.page ?? 1),
          perPage: Number(metadata.per_page ?? metadata.perPage ?? params.per_page ?? 25),
          total: Number(metadata.total ?? metadata.total_count ?? records.length),
        },
      };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);
