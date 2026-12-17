import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

export const fetchAssignableRoles = createAsyncThunk(
  "roles/fetchAssignable",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get("/roles");
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(payload.message || "Failed to fetch roles.");
      }

      const roleRecords = [
        payload?.data?.roles,
        payload?.data?.data,
        payload?.roles,
        payload?.data,
      ].find(Array.isArray);

      if (!roleRecords) {
        return rejectWithValue("The roles API returned an invalid response.");
      }

      const roles = roleRecords
        .map((role) => {
          const id = Number(
            role?.id ?? role?.role_id ?? role?.value ?? role?.role
          );
          const label =
            role?.label ??
            role?.name ??
            role?.role_label ??
            role?.title ??
            role?.value;

          return Number.isInteger(id) && label
            ? { id, label: String(label) }
            : null;
        })
        .filter(Boolean);

      if (roles.length !== roleRecords.length) {
        return rejectWithValue("The roles API returned invalid role records.");
      }

      return roles;
    } catch (error) {
      const responseData = error.response?.data;
      const validationMessage = responseData?.errors
        ? Object.values(responseData.errors).flat().filter(Boolean).join(" ")
        : "";

      return rejectWithValue(
        responseData?.message ||
          validationMessage ||
          error.message ||
          "Failed to fetch roles."
      );
    }
  }
);

export const updateEmployeeRole = createAsyncThunk(
  "roles/updateEmployee",
  async ({ employeeId, role }, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.patch(
        `/employees/${employeeId}/role`,
        { role: Number(role) }
      );

      if (response.data?.success === false) {
        return rejectWithValue(
          response.data.message || "Failed to update employee role."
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
          "Failed to update employee role."
      );
    }
  }
);
