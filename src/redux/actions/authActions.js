
import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

export const loginUser = createAsyncThunk(
  "auth/login",
  async ({ email, password, remember = true }, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post(
        "/auth/login",
        { email, password }
      );

      const { success, message, data } = response.data;

      if (!success || !data?.token || !data?.user) {
        return rejectWithValue(message || "Invalid login response.");
      }

      const session = {
        token: data.token,
        tokenType: data.token_type || "Bearer",
        user: data.user,
      };
      const storage = remember ? localStorage : sessionStorage;

      localStorage.removeItem("authSession");
      sessionStorage.removeItem("authSession");
      storage.setItem("authSession", JSON.stringify(session));

      return session;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Login failed. Please try again."
      );
    }
  }
);

export const logoutUser = createAsyncThunk(
  "auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      await axiosInstance.post("/auth/logout");
      return true;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Logout failed. Please try again."
      );
    }
  }
);

export const changePassword = createAsyncThunk(
  "auth/changePassword",
  async (
    { oldPassword, password, passwordConfirmation },
    { rejectWithValue }
  ) => {
    try {
      const response = await axiosInstance.post("/auth/change-password", {
        current_password: oldPassword,
        new_password: password,
        new_password_confirmation: passwordConfirmation,
      });

      const responseData = response.data;
      if (responseData?.success === false) {
        const validationMessages = Object.values(responseData.errors || {})
          .flat()
          .filter(Boolean);
        return rejectWithValue(
          validationMessages.join(" ") ||
            responseData.message ||
            "Password change failed. Please try again."
        );
      }

      return responseData?.message || "Password changed successfully.";
    } catch (error) {
      const responseData = error.response?.data;
      const validationMessages = Object.values(responseData?.errors || {})
        .flat()
        .filter(Boolean);
      return rejectWithValue(
        validationMessages.join(" ") ||
        responseData?.message ||
        responseData?.error ||
        error.message ||
        "Password change failed. Please try again."
      );
    }
  }
);
