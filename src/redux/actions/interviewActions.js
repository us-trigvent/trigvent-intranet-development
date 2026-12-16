import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const validationMessage = (data) =>
  data?.errors
    ? Object.values(data.errors).flat().filter(Boolean).join(" ")
    : "";

const apiError = (error, fallback) => {
  const data = error.response?.data;
  const details = validationMessage(data);
  const message = data?.message;

  if (details) {
    return message && message !== "The given data was invalid."
      ? `${message} ${details}`
      : details;
  }

  return message || error.message || fallback;
};

const readInterviewRecords = (payload) => {
  const records = [
    payload?.data?.data,
    payload?.data?.interviews,
    payload?.data?.records,
    payload?.interviews,
    payload?.records,
    payload?.data,
  ].find(Array.isArray);

  if (!records) {
    throw new Error("The interviews API returned an invalid response.");
  }

  return records;
};

export const fetchInterviews = createAsyncThunk(
  "interviews/fetch",
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get("/interviews", { params });
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(payload.message || "Failed to fetch interviews.");
      }

      const records = readInterviewRecords(payload);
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
          perPage: Number(
            metadata.per_page ?? metadata.perPage ?? params.per_page ?? 25
          ),
          total: Number(metadata.total ?? metadata.total_count ?? records.length),
          lastPage: Number(
            metadata.last_page ??
              Math.max(
                1,
                Math.ceil(
                  Number(metadata.total ?? metadata.total_count ?? records.length) /
                    Number(
                      metadata.per_page ?? metadata.perPage ?? params.per_page ?? 25
                    )
                )
              )
          ),
        },
      };
    } catch (error) {
      return rejectWithValue(apiError(error, "Failed to fetch interviews."));
    }
  }
);

export const fetchInterviewById = createAsyncThunk(
  "interviews/fetchById",
  async (id, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get(`/interviews/${id}`);
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(
          payload.message || "Failed to fetch interview details."
        );
      }

      const interview = payload?.data?.interview || payload?.interview || payload?.data;
      if (!interview || typeof interview !== "object" || Array.isArray(interview)) {
        return rejectWithValue(
          "The interview details API returned an invalid response."
        );
      }

      return interview;
    } catch (error) {
      return rejectWithValue(apiError(error, "Failed to fetch interview details."));
    }
  }
);

export const fetchInterviewRounds = createAsyncThunk(
  "interviews/fetchRounds",
  async (id, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get(`/interviews/${id}/rounds`);
      const payload = response.data;
      if (payload?.success === false) {
        return rejectWithValue(
          payload.message || "Failed to fetch interview rounds."
        );
      }

      const roundData = payload?.data?.rounds
        ? payload.data
        : payload?.rounds
          ? payload
          : null;
      if (!roundData || !Array.isArray(roundData.rounds)) {
        return rejectWithValue(
          "The interview rounds API returned an invalid response."
        );
      }

      return roundData;
    } catch (error) {
      return rejectWithValue(apiError(error, "Failed to fetch interview rounds."));
    }
  }
);

export const createInterview = createAsyncThunk(
  "interviews/create",
  async (interviewData, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post("/interviews", interviewData);
      if (response.data?.success === false) {
        return rejectWithValue(
          response.data.message || "Failed to add interview."
        );
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(apiError(error, "Failed to add interview."));
    }
  }
);

export const updateInterview = createAsyncThunk(
  "interviews/update",
  async ({ id, interviewData }, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.put(
        `/interviews/${id}`,
        interviewData
      );
      if (response.data?.success === false) {
        return rejectWithValue(
          response.data.message || "Failed to update interview."
        );
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(apiError(error, "Failed to update interview."));
    }
  }
);
