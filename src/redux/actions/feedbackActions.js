import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

export const createFeedback = createAsyncThunk(
  "feedback/create",
  async (feedbackData, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post("/feedback", feedbackData);
      if (response.data?.success === false) {
        return rejectWithValue(
          response.data.message || "Failed to add feedback."
        );
      }
      return response.data;
    } catch (error) {
      const responseData = error.response?.data;
      const validationMessage = responseData?.errors
        ? Object.values(responseData.errors).flat().filter(Boolean).join(" ")
        : "";

      return rejectWithValue(
        responseData?.message ||
          validationMessage ||
          error.message ||
          "Failed to add feedback."
      );
    }
  }
);

export const fetchFeedbacks = createAsyncThunk(
  "feedback/fetchAll",
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get("/feedback", { params });
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(payload.message || "Failed to fetch feedback.");
      }

      const records = [
        payload?.data?.data,
        payload?.data?.feedback,
        payload?.data?.feedbacks,
        payload?.data?.records,
        payload?.data,
        payload?.feedback,
        payload?.feedbacks,
        payload?.records,
      ].find(Array.isArray);

      if (!records) {
        return rejectWithValue(
          "The feedback API returned an invalid response."
        );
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
          page: Number(
            metadata.current_page ?? metadata.page ?? params.page ?? 1
          ),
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
          "Failed to fetch feedback."
      );
    }
  }
);
