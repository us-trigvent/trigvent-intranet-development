import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const requestError = (error, fallback) => {
  const data = error.response?.data;
  const validation = data?.errors
    ? Object.values(data.errors).flat().filter(Boolean).join(" ")
    : "";
  return data?.message || validation || error.message || fallback;
};

const request = (name, action) =>
  createAsyncThunk(name, async (args, { rejectWithValue }) => {
    try {
      const response = await action(args);
      if (response.data?.success === false) {
        return rejectWithValue(response.data.message || "Financial request failed.");
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(requestError(error, "Financial request failed."));
    }
  });

const listRecords = (payload, params = {}) => {
  const records = [
    payload?.data?.data,
    payload?.data?.records,
    payload?.data?.loans,
    payload?.data?.pay_slips,
    payload?.data?.payments,
    payload?.data,
    payload?.records,
    payload?.loans,
    payload?.pay_slips,
    payload?.payments,
  ].find(Array.isArray);
  if (!records) throw new Error("The financial API returned an invalid list response.");
  const meta =
    payload?.meta ||
    payload?.pagination ||
    payload?.data?.meta ||
    payload?.data?.pagination ||
    {};
  return {
    records,
    pagination: {
      page: Number(meta.current_page ?? meta.page ?? params.page ?? 1),
      perPage: Number(meta.per_page ?? meta.perPage ?? params.per_page ?? 25),
      total: Number(meta.total ?? meta.total_count ?? records.length),
    },
  };
};

export const fetchMyLoans = request("finance/fetchMyLoans", (params = {}) =>
  axiosInstance.get("/my-loans", { params }),
);

export const fetchLoanById = request("finance/fetchLoan", (id) =>
  axiosInstance.get(`/loans/${id}`),
);

export const updateLoan = request("finance/updateLoan", ({ id, data }) =>
  axiosInstance.put(`/loans/${id}`, data),
);

export const clearLoan = request("finance/clearLoan", ({ id, data }) =>
  axiosInstance.post(`/loans/${id}/clear`, data),
);

export const fetchLoanPayments = request("finance/fetchLoanPayments", (id) =>
  axiosInstance.get(`/loans/${id}/payments`),
);

export const recordLoanPayment = request("finance/recordLoanPayment", ({ id, data }) =>
  axiosInstance.post(`/loans/${id}/payments`, data),
);

export const fetchPaySlips = request("finance/fetchPaySlips", (params = {}) =>
  axiosInstance.get("/pay-slips", { params }),
);

export const fetchMyPaySlips = request("finance/fetchMyPaySlips", (params = {}) =>
  axiosInstance.get("/my-pay-slips", { params }),
);

export const fetchPaySlipById = request("finance/fetchPaySlip", (id) =>
  axiosInstance.get(`/pay-slips/${id}`),
);

export const fetchMyPaySlipById = request("finance/fetchMyPaySlip", (id) =>
  axiosInstance.get(`/my-pay-slips/${id}`),
);

export const downloadMyPaySlip = createAsyncThunk(
  "finance/downloadMyPaySlip",
  async (id, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get(`/my-pay-slips/${id}/download`, {
        responseType: "blob",
      });
      return { blob: response.data, filename: `payslip-${id}.pdf` };
    } catch (error) {
      return rejectWithValue(requestError(error, "Failed to download pay slip."));
    }
  },
);

export const calculateWorkingDays = request("finance/calculateWorkingDays", (params) =>
  axiosInstance.get("/pay-slips/working-days", { params }),
);

export const previewPaySlip = request("finance/previewPaySlip", (data) =>
  axiosInstance.post("/pay-slips/preview", data),
);

export const createPaySlip = request("finance/createPaySlip", (data) =>
  axiosInstance.post("/pay-slips", data),
);

export const updatePaySlip = request("finance/updatePaySlip", ({ id, data }) =>
  axiosInstance.put(`/pay-slips/${id}`, data),
);

export const fetchSalarySettings = request("finance/fetchSalarySettings", () =>
  axiosInstance.get("/salary-settings"),
);

export const updateSalarySettings = request("finance/updateSalarySettings", (data) =>
  axiosInstance.put("/salary-settings", data),
);

export { listRecords };
