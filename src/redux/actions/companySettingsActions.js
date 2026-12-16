import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const getErrorMessage = (error, fallback) => {
  const response = error.response?.data;
  const validation = response?.errors
    ? Object.values(response.errors).flat().filter(Boolean).join(" ")
    : "";
  return response?.message || validation || error.message || fallback;
};

const createRequest = (type, request, fallback) =>
  createAsyncThunk(type, async (args, { rejectWithValue }) => {
    try {
      const response = await request(args);
      if (response.data?.success === false) {
        return rejectWithValue(response.data.message || fallback);
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, fallback));
    }
  });

export const fetchHolidays = createRequest(
  "companySettings/fetchHolidays",
  (params = {}) => axiosInstance.get("/holidays", { params }),
  "Failed to fetch holidays.",
);

export const fetchHolidayById = createRequest(
  "companySettings/fetchHoliday",
  (id) => axiosInstance.get(`/holidays/${id}`),
  "Failed to fetch holiday.",
);

export const createHoliday = createRequest(
  "companySettings/createHoliday",
  (data) => axiosInstance.post("/holidays", data, {
    headers: { "Content-Type": "multipart/form-data" },
  }),
  "Failed to create holiday.",
);

export const updateHoliday = createRequest(
  "companySettings/updateHoliday",
  ({ id, data }) => {
    data.append("_method", "PUT");
    return axiosInstance.post(`/holidays/${id}`, data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  "Failed to update holiday.",
);

export const deleteHoliday = createRequest(
  "companySettings/deleteHoliday",
  (id) => axiosInstance.delete(`/holidays/${id}`),
  "Failed to delete holiday.",
);

export const toggleHolidayStatus = createRequest(
  "companySettings/toggleHolidayStatus",
  (id) => axiosInstance.patch(`/holidays/${id}/toggle-status`),
  "Failed to update holiday status.",
);

export const fetchPolicyDocuments = createRequest(
  "companySettings/fetchPolicyDocuments",
  (params = {}) => axiosInstance.get("/policy-documents", { params }),
  "Failed to fetch policy documents.",
);

export const fetchPolicyDocument = createRequest(
  "companySettings/fetchPolicyDocument",
  (type) => axiosInstance.get(`/policy-documents/${type}`),
  "Failed to fetch policy document.",
);

export const uploadPolicyDocument = createRequest(
  "companySettings/uploadPolicyDocument",
  ({ type, file }) => {
    const data = new FormData();
    data.append("file", file);
    return axiosInstance.post(`/policy-documents/${type}`, data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  "Failed to upload policy document.",
);

export const fetchCodingStandards = createRequest(
  "companySettings/fetchCodingStandards",
  () => axiosInstance.get("/coding-standards"),
  "Failed to fetch coding standards.",
);

export const updateCodingStandards = createRequest(
  "companySettings/updateCodingStandards",
  (standards) => axiosInstance.put("/coding-standards", { standards }),
  "Failed to save coding standards.",
);
