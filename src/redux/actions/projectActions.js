
import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

export const fetchProjectOptions = createAsyncThunk(
  "projects/fetchOptions",
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get("/lookups/projects", { params });
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(
          payload.message || "Failed to fetch project options."
        );
      }

      const projects = [
        payload?.data?.data,
        payload?.data?.projects,
        payload?.data,
        payload?.projects,
      ].find(Array.isArray);

      if (!projects) {
        return rejectWithValue(
          "The projects API returned an invalid response."
        );
      }

      return projects;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to fetch project options."
      );
    }
  }
);

export const fetchProjectById = createAsyncThunk(
  "projects/fetchById",
  async (projectId, { rejectWithValue, signal }) => {
    try {
      const response = await axiosInstance.get(
        `/projects/${encodeURIComponent(projectId)}`,
        { signal },
      );
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(
          payload.message || "Failed to fetch project details.",
        );
      }

      const project = [
        payload?.data?.project,
        payload?.project,
        payload?.data?.data,
        payload?.data,
      ].find(
        (candidate) =>
          candidate &&
          typeof candidate === "object" &&
          !Array.isArray(candidate),
      );

      if (!project) {
        return rejectWithValue(
          "The project API returned an invalid response.",
        );
      }

      return project;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          (error.response?.status === 404
            ? "Project not found."
            : error.message) ||
          "Failed to fetch project details.",
      );
    }
  },
);

export const createProject = createAsyncThunk(
  "projects/create",
  async (payload, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post(
        "/projects",
        payload
      );

      if (response.data?.success === false) {
        return rejectWithValue(
          response.data.message || "Failed to create project."
        );
      }

      return response.data;
    } catch (error) {
      const responseData = error.response?.data;

      const validationMessage = responseData?.errors
        ? Object.values(responseData.errors).flat().join(" ")
        : "";

      return rejectWithValue(
        responseData?.message ||
          validationMessage ||
          error.message ||
          "Failed to create project."
      );
    }
  }
);
