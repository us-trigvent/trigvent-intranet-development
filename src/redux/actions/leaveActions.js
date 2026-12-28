import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

export const fetchAccruedLeaveLogs = createAsyncThunk(
  "leaves/fetchAccruedLogs",
  async (params, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get("/leaves/accrued-logs", {
        params,
      });
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(
          payload.message || "Unable to fetch accrued leave logs."
        );
      }

      const records = [
        payload?.data?.data,
        payload?.data?.logs,
        payload?.data?.accrued_logs,
        payload?.data?.records,
        payload?.data,
        payload?.logs,
        payload?.accrued_logs,
        payload?.records,
      ].find(Array.isArray);

      if (!records) {
        return rejectWithValue(
          "The accrued leave API returned an invalid response."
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
            metadata.per_page ?? metadata.perPage ?? params.per_page ?? 13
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
          "Unable to fetch accrued leave logs."
      );
    }
  }
);

export const submitLeaveRequest = createAsyncThunk(
  "leaves/submit",
  async (leaveData, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post("/leaves", leaveData);
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(
          payload.message || "Unable to submit the leave request."
        );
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
          "Unable to submit the leave request."
      );
    }
  }
);

export const submitMyLeaveRequest = createAsyncThunk(
  "leaves/submitMyLeaveRequest",
  async (leaveData, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post("/my-leaves", leaveData);
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(
          payload.message || "Unable to submit the leave application."
        );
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
          "Unable to submit the leave application."
      );
    }
  }
);
