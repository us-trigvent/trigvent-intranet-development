import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

export const fetchCompOffCredits = createAsyncThunk(
  "compOff/fetchCredits",
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get("/comp-off", { params });
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(
          payload.message || "Unable to fetch comp off records."
        );
      }

      const records = [
        payload?.data?.data,
        payload?.data?.records,
        payload?.data?.comp_off,
        payload?.data,
        payload?.records,
        payload?.comp_off,
      ].find(Array.isArray);

      if (!records) {
        return rejectWithValue(
          "The comp off API returned an invalid response."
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
            metadata.per_page ?? metadata.perPage ?? params.per_page ?? 14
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
          "Unable to fetch comp off records."
      );
    }
  }
);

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
