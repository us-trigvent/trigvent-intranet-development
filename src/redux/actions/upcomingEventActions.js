import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const getErrorMessage = (responseData, fallback) => {
  const validation = responseData?.errors
    ? Object.values(responseData.errors).flat().filter(Boolean).join(" ")
    : "";
  return validation || responseData?.message || fallback;
};

const createRequest = (type, request, fallback) =>
  createAsyncThunk(type, async (args, { rejectWithValue }) => {
    try {
      const response = await request(args);
      if (response.data?.success === false) {
        return rejectWithValue(getErrorMessage(response.data, fallback));
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error.response?.data, error.message || fallback),
      );
    }
  });

export const fetchUpcomingEvents = createRequest(
  "upcomingEvents/fetchAll",
  (params = {}) => axiosInstance.get("/upcoming-events", { params }),
  "Failed to fetch upcoming events.",
);

export const fetchUpcomingEventById = createRequest(
  "upcomingEvents/fetchById",
  (id) => axiosInstance.get(`/upcoming-events/${id}`),
  "Failed to fetch the upcoming event.",
);

export const createUpcomingEvent = createRequest(
  "upcomingEvents/create",
  (data) => axiosInstance.post("/upcoming-events", data),
  "Failed to create the upcoming event.",
);

export const updateUpcomingEvent = createRequest(
  "upcomingEvents/update",
  ({ id, data }) => axiosInstance.put(`/upcoming-events/${id}`, data),
  "Failed to update the upcoming event.",
);

export const deleteUpcomingEvent = createRequest(
  "upcomingEvents/delete",
  (id) => axiosInstance.delete(`/upcoming-events/${id}`).then((response) => ({
    id,
    response: response.data,
  })),
  "Failed to delete the upcoming event.",
);
