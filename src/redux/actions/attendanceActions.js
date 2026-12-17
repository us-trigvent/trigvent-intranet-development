import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const getErrorMessage = (error) => {
  const responseData = error.response?.data;
  const validationMessage = responseData?.errors
    ? Object.values(responseData.errors).flat().filter(Boolean).join(" ")
    : "";

  return (
    responseData?.message ||
    validationMessage ||
    error.message ||
    "Unable to save attendance."
  );
};

export const fetchAttendanceRecords = createAsyncThunk(
  "attendance/fetchRecords",
  async (date, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get("/attendance", {
        params: { date, per_page: 100 },
      });
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(
          payload.message || "Unable to load attendance records."
        );
      }

      const records = [
        payload?.data?.data,
        payload?.data?.attendance,
        payload?.data?.attendances,
        payload?.data?.records,
        payload?.data,
        payload?.attendance,
        payload?.attendances,
        payload?.records,
      ].find(Array.isArray);

      if (!records) {
        return rejectWithValue(
          "The attendance API returned an invalid records response."
        );
      }

      return { date, records };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const fetchAttendanceView = createAsyncThunk(
  "attendance/fetchView",
  async ({ scope = "management", params = {} } = {}, { rejectWithValue }) => {
    try {
      const path = scope === "own" ? "/my-attendance" : "/attendance";
      const response = await axiosInstance.get(path, { params });
      const payload = response.data;

      if (payload?.success === false) {
        return rejectWithValue(
          payload.message || "Unable to load attendance records."
        );
      }

      const records = [
        payload?.data?.data,
        payload?.data?.attendance,
        payload?.data?.attendances,
        payload?.data?.records,
        payload?.data,
        payload?.attendance,
        payload?.attendances,
        payload?.records,
      ].find(Array.isArray);

      if (!records) {
        return rejectWithValue(
          "The attendance API returned an invalid records response."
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
          page: Number(metadata.current_page ?? metadata.page ?? params.page ?? 1),
          perPage: Number(
            metadata.per_page ?? metadata.perPage ?? params.per_page ?? 100
          ),
          total: Number(metadata.total ?? metadata.total_count ?? records.length),
        },
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const submitAttendance = createAsyncThunk(
  "attendance/submit",
  async ({ date, records }, { rejectWithValue }) => {
    if (!date || !Array.isArray(records) || records.length === 0) {
      return rejectWithValue("Select a date and at least one employee.");
    }

    const savedRecords = [];

    for (const record of records) {
      if (record.employeeId === undefined || record.employeeId === null) {
        return rejectWithValue(
          `${record.employeeName || "An employee"} has no valid employee ID.`
        );
      }

      const markAbsent = String(record.status).trim().toLowerCase() === "absent";
      const intervals = markAbsent
        ? []
        : (record.timeSlots || []).map((slot) => ({
            in: slot.inTime,
            out: slot.outTime,
          }));

      if (
        !markAbsent &&
        (!intervals.length ||
          intervals.some((interval) => !interval.in || !interval.out))
      ) {
        return rejectWithValue(
          `Complete the attendance times for ${record.employeeName || "the selected employee"}.`
        );
      }

      const requestData = {
        employee_id: record.employeeId,
        date,
        mark_absent: markAbsent,
        intervals,
      };

      try {
        const response = await axiosInstance.put(
          `/attendance/${encodeURIComponent(record.employeeId)}/${encodeURIComponent(date)}`,
          requestData
        );

        if (response.data?.success === false) {
          throw new Error(
            response.data.message || "The attendance API rejected this record."
          );
        }

        savedRecords.push(response.data);
      } catch (error) {
        const partialSaveMessage = savedRecords.length
          ? ` ${savedRecords.length} of ${records.length} records were saved before this error.`
          : "";

        return rejectWithValue(
          `${record.employeeName || `Employee ${record.employeeId}`}: ${getErrorMessage(error)}${partialSaveMessage}`
        );
      }
    }

    return { savedRecords, count: savedRecords.length };
  }
);
