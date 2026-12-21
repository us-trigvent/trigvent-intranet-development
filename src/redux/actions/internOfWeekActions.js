import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const getErrorMessage = (responseData, fallback) => {
  const validation = responseData?.errors
    ? Object.values(responseData.errors).flat().filter(Boolean).join(" ")
    : "";
  return validation || responseData?.message || fallback;
};

const createRequest = (type, request, fallback) =>
  createAsyncThunk(type, async (args, { rejectWithValue }) => {
    try {
      const response = await request(args);
      if (response.data?.success === false) {
        return rejectWithValue(getErrorMessage(response.data, fallback));
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error.response?.data, error.message || fallback),
      );
    }
  });

export const fetchInternOfWeekRecords = createRequest(
  "internOfWeek/fetchRecords",
  (params = {}) => axiosInstance.get("/intern-of-week", { params }),
  "Failed to fetch Intern of the Week records.",
);

export const fetchEligibleInterns = createRequest(
  "internOfWeek/fetchEligibleInterns",
  (params = {}) => axiosInstance.get("/intern-of-week/eligible-interns", { params }),
  "Failed to fetch eligible interns.",
);

export const fetchInternOfWeekById = createRequest(
  "internOfWeek/fetchById",
  (id) => axiosInstance.get(`/intern-of-week/${id}`),
  "Failed to fetch the Intern of the Week record.",
);

export const createInternOfWeek = createRequest(
  "internOfWeek/create",
  (data) => axiosInstance.post("/intern-of-week", data),
  "Failed to create the Intern of the Week record.",
);

export const updateInternOfWeek = createRequest(
  "internOfWeek/update",
  ({ id, data }) => axiosInstance.put(`/intern-of-week/${id}`, data),
  "Failed to update the Intern of the Week record.",
);

export const deleteInternOfWeek = createRequest(
  "internOfWeek/delete",
  (id) => axiosInstance.delete(`/intern-of-week/${id}`).then((response) => ({
    id,
    response: response.data,
  })),
  "Failed to delete the Intern of the Week record.",
);
