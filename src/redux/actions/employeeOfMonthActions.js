import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const getApiErrorMessage = (responseData, fallback) => {
  const validation = responseData?.errors
    ? Object.values(responseData.errors).flat().filter(Boolean).join(" ")
    : "";
  return validation || responseData?.message || fallback;
};

const request = (name, action, fallback) =>
  createAsyncThunk(name, async (args, { rejectWithValue }) => {
    try {
      const response = await action(args);
      if (response.data?.success === false) {
        return rejectWithValue(getApiErrorMessage(response.data, fallback));
      }
      return response.data;
    } catch (error) {
      const responseData = error.response?.data;
      return rejectWithValue(
        getApiErrorMessage(responseData, error.message || fallback),
      );
    }
  });

export const fetchEmployeeOfMonthRecords = request(
  "employeeOfMonth/fetchRecords",
  (params = {}) => axiosInstance.get("/employee-of-month", { params }),
  "Failed to fetch Employee of the Month records.",
);

export const fetchEligibleEmployeesOfMonth = request(
  "employeeOfMonth/fetchEligibleEmployees",
  (params = {}) => axiosInstance.get("/employee-of-month/eligible-employees", { params }),
  "Failed to fetch eligible employees.",
);

export const fetchEmployeeOfMonthById = request(
  "employeeOfMonth/fetchById",
  (id) => axiosInstance.get(`/employee-of-month/${id}`),
  "Failed to fetch Employee of the Month record.",
);

export const createEmployeeOfMonth = request(
  "employeeOfMonth/create",
  (data) => axiosInstance.post("/employee-of-month", data, {
    headers: { "Content-Type": "multipart/form-data" },
  }),
  "Failed to create Employee of the Month record.",
);

export const updateEmployeeOfMonth = request(
  "employeeOfMonth/update",
  ({ id, data }) =>
    axiosInstance.post(`/employee-of-month/${id}`, data, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  "Failed to update Employee of the Month record.",
);

export const deleteEmployeeOfMonth = request(
  "employeeOfMonth/delete",
  (id) => axiosInstance.delete(`/employee-of-month/${id}`),
  "Failed to delete Employee of the Month record.",
);
