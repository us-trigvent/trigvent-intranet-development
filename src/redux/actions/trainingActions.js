import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const requestError = (error, fallback) => {
  const data = error.response?.data;
  const validation = data?.errors
    ? Object.values(data.errors).flat().filter(Boolean).join(" ")
    : "";
  return validation || data?.message || error.message || fallback;
};

const createRequest = (type, operation, fallback) =>
  createAsyncThunk(type, async (args, { rejectWithValue }) => {
    try {
      const response = await operation(args);
      if (response.data?.success === false) {
        return rejectWithValue(response.data.message || fallback);
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(requestError(error, fallback));
    }
  });

export const getTrainingRecords = (payload, params = {}) => {
  const records = [
    payload?.data?.data,
    payload?.data?.records,
    payload?.data?.trainees,
    payload?.data?.payments,
    payload?.records,
    payload?.trainees,
    payload?.payments,
    payload?.data,
  ].find(Array.isArray);
  if (!records) {
    throw new Error("The training API returned an invalid list response.");
  }
  const metadata =
    payload?.meta ||
    payload?.pagination ||
    payload?.data?.meta ||
    payload?.data?.pagination ||
    {};
  return {
    records,
    pagination: {
      page: Number(metadata.current_page ?? metadata.page ?? params.page ?? 1),
      perPage: Number(metadata.per_page ?? metadata.perPage ?? params.per_page ?? 25),
      total: Number(metadata.total ?? metadata.total_count ?? records.length),
      totalAmount: metadata.total_amount,
    },
  };
};

const createLookup = (key, path) =>
  createRequest(`training/${key}`, () => axiosInstance.get(path), `Failed to load ${key}.`);

export const fetchTrainers = createLookup("fetchTrainers", "/lookups/trainers");
export const fetchCourses = createLookup("fetchCourses", "/lookups/courses");
export const fetchBatchTimes = createLookup("fetchBatchTimes", "/lookups/batch-times");

export const fetchTrainees = createRequest(
  "training/fetchTrainees",
  (params = {}) => axiosInstance.get("/trainees", { params }),
  "Failed to fetch trainees.",
);

export const fetchTraineeById = createRequest(
  "training/fetchTrainee",
  (id) => axiosInstance.get(`/trainees/${id}`),
  "Failed to fetch trainee details.",
);

export const createTrainee = createRequest(
  "training/createTrainee",
  (data) => axiosInstance.post("/trainees", data),
  "Failed to create trainee.",
);

export const updateTrainee = createRequest(
  "training/updateTrainee",
  ({ id, data }) => axiosInstance.put(`/trainees/${id}`, data),
  "Failed to update trainee.",
);

export const archiveTrainee = createRequest(
  "training/archiveTrainee",
  (id) => axiosInstance.post(`/trainees/${id}/archive`),
  "Failed to archive trainee.",
);

export const unarchiveTrainee = createRequest(
  "training/unarchiveTrainee",
  (id) => axiosInstance.post(`/trainees/${id}/unarchive`),
  "Failed to unarchive trainee.",
);

export const completeTrainee = createRequest(
  "training/completeTrainee",
  (id) => axiosInstance.post(`/trainees/${id}/complete`),
  "Failed to mark trainee completed.",
);

export const reopenTrainee = createRequest(
  "training/reopenTrainee",
  (id) => axiosInstance.post(`/trainees/${id}/reopen`),
  "Failed to reopen trainee training.",
);

export const fetchTrainingPayments = createRequest(
  "training/fetchPayments",
  (params = {}) => axiosInstance.get("/training-payments", { params }),
  "Failed to fetch training payments.",
);

export const fetchTrainingPaymentById = createRequest(
  "training/fetchPayment",
  (id) => axiosInstance.get(`/training-payments/${id}`),
  "Failed to fetch payment details.",
);

export const createTrainingPayment = createRequest(
  "training/createPayment",
  (data) => axiosInstance.post("/training-payments", data),
  "Failed to record training payment.",
);

export const updateTrainingPayment = createRequest(
  "training/updatePayment",
  ({ id, data }) => axiosInstance.put(`/training-payments/${id}`, data),
  "Failed to update training payment.",
);

export const submitTrainingPayment = createRequest(
  "training/submitPayment",
  (id) => axiosInstance.post(`/training-payments/${id}/submit`),
  "Failed to submit payment to admin.",
);

export const withdrawTrainingPayment = createRequest(
  "training/withdrawPayment",
  (id) => axiosInstance.post(`/training-payments/${id}/withdraw`),
  "Failed to withdraw payment submission.",
);

export const approveTrainingPayment = createRequest(
  "training/approvePayment",
  (id) => axiosInstance.post(`/training-payments/${id}/approve`),
  "Failed to approve training payment.",
);

export const deleteTrainingPayment = createRequest(
  "training/deletePayment",
  ({ id, reason }) =>
    axiosInstance.delete(`/training-payments/${id}`, { data: { reason } }),
  "Failed to delete training payment.",
);
