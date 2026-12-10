import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

export const fetchLoans = createAsyncThunk(
  "loans/fetch",
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get("/loans", { params });
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(payload.message || "Failed to fetch loans.");
      }

      const records = [
        payload?.data?.data,
        payload?.data?.loans,
        payload?.data?.records,
        payload?.data,
        payload?.loans,
        payload?.records,
      ].find(Array.isArray);

      if (!records) {
        return rejectWithValue("The loans API returned an invalid response.");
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
            metadata.per_page ?? metadata.perPage ?? params.per_page ?? 23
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
          "Failed to fetch loans."
      );
    }
  }
);

export const addLoan = createAsyncThunk(
  "loans/add",
  async (loanData, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post("/loans", loanData);
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(payload.message || "Failed to add loan.");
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
          "Failed to add loan."
      );
    }
  }
);
