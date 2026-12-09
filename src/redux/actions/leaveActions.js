import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

export const submitLeaveRequest = createAsyncThunk(
  "leaves/submit",
  async (leaveData, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post("/my-leaves", leaveData);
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
