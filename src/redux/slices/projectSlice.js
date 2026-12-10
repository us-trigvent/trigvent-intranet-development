
import { createSlice } from "@reduxjs/toolkit";
import {
    createProject,
    fetchProjectById,
    fetchProjectOptions,
} from "../actions/projectActions";

const initialState = {
    creating: false,
    project: null,
    error: null,
    success: null,
    projectDetail: null,
    projectDetailLoading: false,
    projectDetailError: null,
    currentProjectDetailRequestId: null,
    projectOptions: [],
    projectOptionsLoading: false,
    projectOptionsError: null,
    currentProjectOptionsRequestId: null,
};

const projectSlice = createSlice({
    name: "projects",
    initialState,

    reducers: {
        clearProjectError: (state) => {
            state.error = null;
        },

        clearProjectSuccess: (state) => {
            state.success = null;
        },

        clearProjectStatus: (state) => {
            state.error = null;
            state.success = null;
            state.project = null;
        },
        clearProjectDetail: (state) => {
            state.projectDetail = null;
            state.projectDetailLoading = false;
            state.projectDetailError = null;
            state.currentProjectDetailRequestId = null;
        },
    },

    extraReducers: (builder) => {
        builder
            .addCase(fetchProjectOptions.pending, (state, action) => {
                state.projectOptionsLoading = true;
                state.projectOptionsError = null;
                state.currentProjectOptionsRequestId = action.meta.requestId;
            })
            .addCase(fetchProjectOptions.fulfilled, (state, action) => {
                if (
                    state.currentProjectOptionsRequestId !== action.meta.requestId
                ) {
                    return;
                }

                state.projectOptions = action.payload;
                state.projectOptionsLoading = false;
                state.currentProjectOptionsRequestId = null;
            })
            .addCase(fetchProjectOptions.rejected, (state, action) => {
                if (
                    state.currentProjectOptionsRequestId !== action.meta.requestId
                ) {
                    return;
                }

                state.projectOptionsLoading = false;
                state.projectOptionsError =
                    action.payload || "Failed to fetch project options.";
                state.currentProjectOptionsRequestId = null;
            })
            .addCase(createProject.pending, (state) => {
                state.creating = true;
                state.error = null;
                state.success = null;
            })

            .addCase(createProject.fulfilled, (state, action) => {
                state.creating = false;
                state.success =
                    action.payload?.message ||
                    "Project created successfully.";

                state.project =
                    action.payload?.data?.project ||
                    action.payload?.data ||
                    action.payload?.project ||
                    action.payload;
            })

            .addCase(createProject.rejected, (state, action) => {
                state.creating = false;
                state.error =
                    action.payload || "Failed to create project.";
            });

        builder
            .addCase(fetchProjectById.pending, (state, action) => {
                state.projectDetail = null;
                state.projectDetailLoading = true;
                state.projectDetailError = null;
                state.currentProjectDetailRequestId = action.meta.requestId;
            })
            .addCase(fetchProjectById.fulfilled, (state, action) => {
                if (
                    state.currentProjectDetailRequestId !== action.meta.requestId
                ) {
                    return;
                }

                state.projectDetail = action.payload;
                state.projectDetailLoading = false;
                state.projectDetailError = null;
                state.currentProjectDetailRequestId = null;
            })
            .addCase(fetchProjectById.rejected, (state, action) => {
                if (
                    state.currentProjectDetailRequestId !== action.meta.requestId
                ) {
                    return;
                }

                state.projectDetailLoading = false;
                state.projectDetailError = action.meta.aborted
                    ? null
                    : action.payload || "Failed to fetch project details.";
                state.currentProjectDetailRequestId = null;
            });
    },
});

export const {
    clearProjectError,
    clearProjectSuccess,
    clearProjectStatus,
    clearProjectDetail,
} = projectSlice.actions;

export default projectSlice.reducer;
