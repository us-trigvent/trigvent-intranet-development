import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

export const fetchOwnProfile = createAsyncThunk(
  "profile/fetchOwn",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get("/profile");
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(payload.message || "Failed to fetch profile.");
      }

      const profile = [
        payload?.data?.profile,
        payload?.data?.data,
        payload?.profile,
        payload?.data,
      ].find(
        (value) =>
          value && typeof value === "object" && !Array.isArray(value)
      );

      if (!profile) {
        return rejectWithValue("The profile API returned an invalid response.");
      }

      return profile;
    } catch (error) {
      const responseData = error.response?.data;
      const validationMessage = responseData?.errors
        ? Object.values(responseData.errors).flat().filter(Boolean).join(" ")
        : "";

      return rejectWithValue(
        responseData?.message ||
          validationMessage ||
          error.message ||
          "Failed to fetch profile."
      );
    }
  }
);

export const updateOwnProfile = createAsyncThunk(
  "profile/updateOwn",
  async (profileData, { rejectWithValue }) => {
    try {
      const formData = new FormData();
      formData.append(
        "personal_email_address",
        profileData.personal_email_address
      );
      formData.append("alternate_no", profileData.alternate_no);
      formData.append("linkedin_profile", profileData.linkedin_profile);
      if (profileData.image) formData.append("image", profileData.image);

      const response = await axiosInstance.post("/profile", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(payload.message || "Failed to update profile.");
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
          "Failed to update profile."
      );
    }
  }
);
