import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

export const addCompOffCredit = createAsyncThunk(
  "compOff/addCredit",
  async (compOffData, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post("/comp-off", compOffData);
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(
          payload.message || "Unable to add comp off credit."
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
          "Unable to add comp off credit."
      );
    }
  }
);
