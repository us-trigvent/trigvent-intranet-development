import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const lookupRows = (payload, collection) => {
  const singular = {
    states: "state",
    departments: "department",
    designations: "designation",
    employees: "employee",
    cities: "city",
    currencies: "currency",
    project_tags: "project_tag",
    leave_managers: "leave_manager",
    leave_categories: "leave_category",
    leave_types: "leave_type",
    attendance_statuses: "attendance_status",
    payment_receivers: "payment_receiver",
  }[collection];
  const rows = [
    payload?.data?.data,
    payload?.data?.[collection],
    payload?.data?.statuses,
    payload?.data?.attendanceStatuses,
    payload?.data,
    payload?.[collection],
    payload?.statuses,
    payload?.attendanceStatuses,
  ].find(Array.isArray);

  if (!rows) {
    throw new Error("The lookup API returned an invalid response.");
  }

  return rows
    .map((item) => {
      if (typeof item === "string" || typeof item === "number") {
        return { id: String(item), name: String(item) };
      }

      const id =
        item?.id ??
        (collection === "employees"
          ? item?.employee_id ?? item?.user_id
          : undefined) ??
        item?.value ??
        item?.currency_code ??
        item?.project_tag_id ??
        item?.leave_manager_id ??
        item?.leave_category_id ??
        item?.leave_type_id ??
        item?.attendance_status_id ??
        item?.payment_receiver_id ??
        item?.receiver_id ??
        item?.received_by_id ??
        item?.receivedby_id ??
        item?.status_id ??
        item?.[singular] ??
        item?.status_name ??
        item?.status ??
        item?.code;
      const currencyCode =
        collection === "currencies"
          ? item?.currency_code ?? item?.code
          : undefined;
      const attendanceThresholds =
        collection === "attendance_statuses"
          ? {
              ...(item?.min_hours !== undefined ||
              item?.minimum_hours !== undefined ||
              item?.min_working_hours !== undefined ||
              item?.minimum_working_hours !== undefined
                ? {
                    min_hours:
                      item?.min_hours ??
                      item?.minimum_hours ??
                      item?.min_working_hours ??
                      item?.minimum_working_hours,
                  }
                : {}),
              ...(item?.max_hours !== undefined ||
              item?.maximum_hours !== undefined ||
              item?.max_working_hours !== undefined ||
              item?.maximum_working_hours !== undefined
                ? {
                    max_hours:
                      item?.max_hours ??
                      item?.maximum_hours ??
                      item?.max_working_hours ??
                      item?.maximum_working_hours,
                  }
                : {}),
              ...(item?.threshold !== undefined ||
              item?.hours_threshold !== undefined ||
              item?.threshold_hours !== undefined
                ? {
                    threshold:
                      item?.threshold ??
                      item?.hours_threshold ??
                      item?.threshold_hours,
                  }
                : {}),
            }
          : {};

      return {
        id,
        ...(currencyCode ? { code: String(currencyCode) } : {}),
        ...attendanceThresholds,
        ...(collection === "leave_managers"
          ? {
              managerId:
                item?.manager_id ?? item?.employee_id ?? item?.user_id ?? id,
            }
          : {}),
        name:
          item?.name ??
          item?.title ??
          item?.label ??
          item?.[`${singular}_name`] ??
          item?.[singular] ??
          item?.status_name ??
          item?.status ??
          item?.category ??
          item?.type ??
          item?.currency_code ??
          item?.manager_name ??
          item?.employee_name ??
          item?.receiver_name ??
          item?.received_by_name ??
          item?.received_by ??
          item?.receivedby ??
          item?.user_name ??
          item?.code,
      };
    })
    .filter(
      (item) =>
        item.id !== undefined &&
        item.id !== null &&
        item.name !== undefined &&
        item.name !== null &&
        String(item.name).trim()
    )
    .map((item) => ({
      ...item,
      id: String(item.id),
      name: String(item.name),
    }));
};

const fetchLookup = async (path, collection, params, rejectWithValue) => {
  try {
    const response = await axiosInstance.get(path, { params });
    const payload = response.data;

    if (payload?.success === false) {
      return rejectWithValue(payload.message || "Failed to fetch lookup data.");
    }

    return lookupRows(payload, collection);
  } catch (error) {
    return rejectWithValue(
      error.response?.data?.message ||
        error.message ||
        "Failed to fetch lookup data."
    );
  }
};

export const fetchStates = createAsyncThunk(
  "lookups/fetchStates",
  async (_, { rejectWithValue }) =>
    fetchLookup("/lookups/states", "states", undefined, rejectWithValue)
);

export const fetchDepartments = createAsyncThunk(
  "lookups/fetchDepartments",
  async ({ search = "" } = {}, { rejectWithValue }) =>
    fetchLookup(
      "/lookups/departments",
      "departments",
      { search, page: 1, per_page: 100 },
      rejectWithValue
    )
);

export const fetchDesignations = createAsyncThunk(
  "lookups/fetchDesignations",
  async ({ departmentId, search = "" }, { rejectWithValue }) =>
    fetchLookup(
      "/lookups/designations",
      "designations",
      { search, page: 1, per_page: 100, department_id: departmentId },
      rejectWithValue
    )
);

export const fetchEmployeeOptions = createAsyncThunk(
    "lookups/fetchEmployeeOptions",
    async ({
      search = "",
      includeInterns = true,
      includeInactive = true,
      includeTrainers,
      departmentId,
      designationId,
      branch,
    } = {}, { rejectWithValue, signal }) => {
      const records = [];
      const perPage = 100;
      let page = 1;

      try {
        while (true) {
          const response = await axiosInstance.get("/lookups/employees", {
            params: {
              search,
              page,
              per_page: perPage,
              include_interns: includeInterns,
              include_inactive: includeInactive,
              ...(includeTrainers !== undefined && {
                include_trainers: includeTrainers,
              }),
              ...(departmentId && { department_id: departmentId }),
              ...(designationId && { designation_id: designationId }),
              ...(branch && { branch }),
            },
            signal,
          });
          const payload = response.data;

          if (payload?.success === false) {
            return rejectWithValue(
              payload.message || "Failed to fetch employee options."
            );
          }

          const pageRecords = lookupRows(payload, "employees");
          records.push(...pageRecords);

          const metadata =
            payload?.meta ||
            payload?.pagination ||
            payload?.data?.meta ||
            payload?.data?.pagination ||
            {};
          const lastPage = Number(metadata.last_page ?? metadata.lastPage);
          if (Number.isInteger(lastPage) && lastPage > page) {
            page += 1;
            continue;
          }
          if (!Number.isInteger(lastPage) && pageRecords.length === perPage) {
            page += 1;
            continue;
          }
          break;
        }

        return records;
      } catch (error) {
        const responseData = error.response?.data;
        const validationMessage = responseData?.errors
          ? Object.values(responseData.errors).flat().filter(Boolean).join(" ")
          : "";

        return rejectWithValue(
          responseData?.message ||
            validationMessage ||
            error.message ||
            "Failed to fetch employee options."
        );
      }
    }
);

export const fetchCities = createAsyncThunk(
  "lookups/fetchCities",
  async ({ stateId, search = "" }, { rejectWithValue }) =>
    fetchLookup(
      "/lookups/cities",
      "cities",
      { search, page: 1, per_page: 100, state_id: stateId },
      rejectWithValue
    )
);

export const fetchCurrencies = createAsyncThunk(
    "lookups/fetchCurrencies",
    async (_, { rejectWithValue }) =>
      fetchLookup("/lookups/currencies", "currencies", undefined, rejectWithValue)
);

export const fetchProjectTags = createAsyncThunk(
    "lookups/fetchProjectTags",
    async (_, { rejectWithValue }) =>
      fetchLookup(
        "/lookups/project-tags",
        "project_tags",
        undefined,
        rejectWithValue
      )
);

export const fetchLeaveManagers = createAsyncThunk(
  "lookups/fetchLeaveManagers",
  async (_, { rejectWithValue }) =>
    fetchLookup(
      "/lookups/leave-managers",
      "leave_managers",
      undefined,
      rejectWithValue
    )
);

export const fetchLeaveCategories = createAsyncThunk(
  "lookups/fetchLeaveCategories",
  async (_, { rejectWithValue }) =>
    fetchLookup(
      "/lookups/leave-categories",
      "leave_categories",
      undefined,
      rejectWithValue
    )
);

export const fetchLeaveTypes = createAsyncThunk(
  "lookups/fetchLeaveTypes",
  async (_, { rejectWithValue }) =>
    fetchLookup(
      "/lookups/leave-types",
      "leave_types",
      undefined,
      rejectWithValue
    )
);

export const fetchAttendanceStatuses = createAsyncThunk(
  "lookups/fetchAttendanceStatuses",
  async (_, { rejectWithValue }) =>
    fetchLookup(
      "/lookups/attendance-statuses",
      "attendance_statuses",
      undefined,
      rejectWithValue
    )
);

export const fetchPaymentReceivers = createAsyncThunk(
  "lookups/fetchPaymentReceivers",
  async (_, { rejectWithValue }) =>
    fetchLookup(
      "/lookups/payment-receivers",
      "payment_receivers",
      undefined,
      rejectWithValue
    )
);
