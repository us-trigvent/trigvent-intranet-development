import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import announcementReducer from "./slices/announcementSlice"
import deviceReducer from "./slices/deviceSlice";
import employeeReducer from "./slices/employeeSlice";
import activityLogReducer from "./slices/activityLogSlice";
import lookupReducer from "./slices/lookupSlice";
import blacklistReducer from "./slices/blacklistSlice";
import relievementReducer from "./slices/relievementSlice";
import projectReducer from "./slices/projectSlice";
import leaveReducer from "./slices/leaveSlice";
import compOffReducer from "./slices/compOffSlice";
import taskReducer from "./slices/taskSlice";
import loanReducer from "./slices/loanSlice";
import attendanceReducer from "./slices/attendanceSlice";
import interviewReducer from "./slices/interviewSlice";
import upcomingEventReducer from "./slices/upcomingEventSlice";
import internOfWeekReducer from "./slices/internOfWeekSlice";
export const store = configureStore({
    reducer: {
        auth: authReducer,
        announcements: announcementReducer,
        employees: employeeReducer,
        activityLogs: activityLogReducer,
        lookups: lookupReducer,
        blacklist: blacklistReducer,
        relievements: relievementReducer,
        devices: deviceReducer,
        projects: projectReducer,
        leaves: leaveReducer,
        compOff: compOffReducer,
        tasks: taskReducer,
        loans: loanReducer,
        attendance: attendanceReducer,
        interviews: interviewReducer,
        upcomingEvents: upcomingEventReducer,
        internOfWeek: internOfWeekReducer,
    }
})
