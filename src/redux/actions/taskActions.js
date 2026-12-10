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

      if (payload?.success === false) {
        return rejectWithValue(payload.message || "Failed to add task.");
      }

      return payload;
    } catch (error) {
      const responseData = error.response?.data;
      const validationMessage = responseData?.errors
        ? Object.values(responseData.errors).flat().filter(Boolean).join(" ")
        : "";

      return rejectWithValue(
        responseData?.message ||
          validationMessage ||
          error.message ||
          "Failed to add task."
      );
    }
  }
);
