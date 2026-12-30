import { createSlice } from "@reduxjs/toolkit";
import {
  fetchCities,
  fetchAttendanceStatuses,
  fetchCurrencies,
  fetchDepartments,
  fetchDesignations,
  fetchEmployeeOptions,
  fetchLeaveCategories,
  fetchLeaveManagers,
  fetchLeaveTypes,
  fetchPaymentReceivers,
  fetchProjectTags,
  fetchStates,
} from "../actions/lookupActions";

const initialLookup = {
  records: [],
  loading: false,
  requestId: null,
  error: null,
};

const lookupSlice = createSlice({
  name: "lookups",
  initialState: {
    states: { ...initialLookup },
    departments: { ...initialLookup },
    designations: { ...initialLookup },
    employeeOptions: { ...initialLookup },
    cities: { ...initialLookup },
    currencies: { ...initialLookup },
    projectTags: { ...initialLookup },
    leaveManagers: { ...initialLookup },
    leaveCategories: { ...initialLookup },
    leaveTypes: { ...initialLookup },
    attendanceStatuses: { ...initialLookup },
    paymentReceivers: { ...initialLookup },
  },
  reducers: {
    clearDesignations: (state) => {
      state.designations.records = [];
      state.designations.error = null;
    },
    clearCities: (state) => {
      state.cities.records = [];
      state.cities.error = null;
    },
  },
  extraReducers: (builder) => {
    const addLookupCases = (thunk, key) => {
      builder
        .addCase(thunk.pending, (state, action) => {
          state[key].loading = true;
          state[key].error = null;
          state[key].requestId = action.meta.requestId;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          if (state[key].requestId !== action.meta.requestId) return;

          state[key].records = action.payload;
          state[key].loading = false;
          state[key].requestId = null;
        })
        .addCase(thunk.rejected, (state, action) => {
          if (state[key].requestId !== action.meta.requestId) return;

          state[key].loading = false;
          state[key].error = action.payload || "Failed to fetch lookup data.";
          state[key].requestId = null;
        });
    };

    addLookupCases(fetchStates, "states");
    addLookupCases(fetchDepartments, "departments");
    addLookupCases(fetchDesignations, "designations");
    addLookupCases(fetchEmployeeOptions, "employeeOptions");
    addLookupCases(fetchCities, "cities");
    addLookupCases(fetchCurrencies, "currencies");
    addLookupCases(fetchProjectTags, "projectTags");
    addLookupCases(fetchLeaveManagers, "leaveManagers");
    addLookupCases(fetchLeaveCategories, "leaveCategories");
    addLookupCases(fetchLeaveTypes, "leaveTypes");
    addLookupCases(fetchAttendanceStatuses, "attendanceStatuses");
    addLookupCases(fetchPaymentReceivers, "paymentReceivers");
  },
});

export const { clearCities, clearDesignations } = lookupSlice.actions;

export default lookupSlice.reducer;
