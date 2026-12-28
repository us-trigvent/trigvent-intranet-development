
import {
  createBrowserRouter,
  Navigate,
} from "react-router-dom";

import MainLayout from "../Layout/MainLayout";
import ProtectedRoute from "../components/ProtectedRoute";
import RoleAccessRoute from "../components/RoleAccessRoute";

import Dashboard from "../pages/Dashboard";
import EmployeeDirectory from "../pages/EmployeeDirectory";
import AddEmployee from "../pages/AddEmployee";
import AddIntern from "../pages/AddIntern";
import EmployeeListing from "../pages/EmployeeListing";
import EmployeeDetails from "../pages/EmployeeDetails";
import ActivityLogs from "../pages/ActivityLogs";
import ReleasedEmployees from "../pages/ReleasedEmployees";
import ReleasedEmployeeDetails from "../pages/ReleasedEmployeeDetails";
import AddReleasedEmployee from "../pages/AddReleasedEmployee";
import AddToBlacklist from "../pages/AddToBlacklist";
import BlacklistListing from "../pages/BlacklistListing";
import LeaveManagement from "../pages/LeaveManagement";
import AddLeave from "../pages/AddLeave";
import LeaveListing from "../pages/LeaveListing";
import Attendance from "../pages/Attendance";
import Projects from "../pages/Projects";
import ProjectDetails from "../pages/ProjectDetails";
import ProjectMilestones from "../pages/ProjectMilestones";
import AddProjectMilestone from "../pages/AddProjectMilestone";
import Tasks from "../pages/Tasks";
import TaskList from "../pages/TaskList";
import TaskRequests from "../pages/TaskRequests";
import TaskReports from "../pages/TaskReports";
import AddCompOffCredit from "../pages/AddCompOffCredit";
import CompOffRecords from "../pages/CompOffRecords";
import AccruedLeaveLogs from "../pages/AccruedLeaveLogs";
import Settings from "../pages/Settings";
import AddAttendance from "../pages/AddAttendance";
import UploadAttendance from "../pages/UploadAttendance";
import AddProject from "../pages/AddProject";
import AddTask from "../pages/AddTask";
import AddLoan from "../pages/AddLoan";
import LoanListing from "../pages/LoanListing";
import PaySlipsSetting from "../pages/PaySlipsSetting";
import PaySlips from "../pages/PaySlips";
import AddTrainee from "../pages/AddTrainee";
import AddPayment from "../pages/AddPayment";
import TraineeListing from "../pages/TraineeListing";
import TrainingPaymentLogs from "../pages/TrainingPaymentLogs";
import AddInterview from "../pages/AddInterview";
import InterviewListing from "../pages/InterviewListing";
import AddDevice from "../pages/AddDevice";
import ManageRoles from "../pages/ManageRoles";
import Profile from "../pages/Profile";
import Login from "../pages/Login";
import ForgotPassword from "../pages/ForgotPassword";
import PlaceholderPage from "../pages/PlaceholderPage";
import Announcements from "../pages/Announcements";
import Celebrations from "../pages/Celebrations";
import CompanyHolidays from "../pages/CompanyHolidays";
import PolicyDocuments from "../pages/PolicyDocuments";
import CodingStandards from "../pages/CodingStandards";
import EmployeeOfMonth from "../pages/EmployeeOfMonth";
import DeviceListing from "../pages/DeviceListing";
import DeviceLogsListing from "../pages/DeviceLogsListing";
import FeedbackListing from "../pages/FeedbackListing";
import AttendanceView from "../pages/AttendanceView";
import JobOpenings from "../pages/JobOpenings";
import UpcomingEvents from "../pages/UpcomingEvents";
import InternOfWeek from "../pages/InternOfWeek";
import MyLeaves from "../pages/MyLeaves";

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/forgot-password",
    element: <ForgotPassword />,
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <RoleAccessRoute>
          <MainLayout />
        </RoleAccessRoute>
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/login" replace />,
      },
      {
        path: "dashboard",
        element: <Dashboard />,
      },
      {
        path: "employees",
        element: <EmployeeDirectory />,
      },
      {
        path: "hr/add-employee",
        element: <AddEmployee />,
      },
      {
        path: "hr/add-intern",
        element: <AddIntern />,
      },
      {
        path: "hr/employee-listing",
        element: <EmployeeListing />,
      },
      {
        path: "hr/employee/:employeeId",
        element: <EmployeeDetails />,
      },
      {
        path: "hr/released-employees",
        element: <ReleasedEmployees />,
      },
      {
        path: "hr/released-employees/view/:relievementId",
        element: <ReleasedEmployeeDetails />,
      },
      {
        path: "hr/released-employees/add",
        element: <AddReleasedEmployee />,
      },
      {
        path: "hr/released-employees/edit/:relievementId",
        element: <AddReleasedEmployee />,
      },
      {
        path: "hr/add-to-blacklist",
        element: <AddToBlacklist />,
      },
      {
        path: "/hr/add-to-blacklist/:id",
        element: <AddToBlacklist />
      },
      {
        path: "hr/blacklist-listing",
        element: <BlacklistListing />,
      },
      {
        path: "leaves",
        element: <LeaveManagement />,
      },
      {
        path: "leaves/my-leaves",
        element: <MyLeaves />,
      },
      {
        path: "leaves/add",
        element: <AddLeave />,
      },
      {
        path: "/leaves/add-comp-off",
        element: <AddCompOffCredit />,
      },
      {
        path: "leaves/comp-off-records",
        element: <CompOffRecords />,
      },
      {
        path: "leaves/accrued-log",
        element: <AccruedLeaveLogs />,
      },
      {
        path: "leaves/listing",
        element: <LeaveListing />,
      },
      {
        path: "attendance",
        element: <Attendance />,
      },
      {
        path: "attendance/view",
        element: <AttendanceView />,
      },
      {
        path: "attendance/add",
        element: <AddAttendance />
      },
      {
        path: "attendance/upload",
        element: <UploadAttendance />
      },

      {
        path: "projects",
        element: <Projects />,
      },
      {
        path: "projects/listing",
        element: <Projects />,
      },
      {
        path: "projects/view/:projectId",
        element: <ProjectDetails />,
      },
      {
        path: "projects/:projectId/milestones",
        element: <ProjectMilestones />,
      },
      {
        path: "projects/:projectId/milestones/add",
        element: <AddProjectMilestone />,
      },
      {
        path: "projects/:projectId/milestones/:milestoneId/edit",
        element: <AddProjectMilestone />,
      },
      {
        path: "projects/add",
        element: <AddProject />,
      },
      {
        path: "projects/edit/:projectId",
        element: <AddProject />,
      },
      {
        path: "tasks",
        element: <Tasks />,
      },
      {
        path: "tasks/listing",
        element: <Tasks />,
      },
      {
        path: "tasks/my",
        element: <TaskList scope="my" />,
      },
      {
        path: "tasks/request",
        element: <TaskRequests />,
      },
      {
        path: "tasks/reports",
        element: <TaskReports />,
      },
      {
        path: "tasks/add",
        element: <AddTask />,
      },
      {
        path: "feedback/feedback-listing",
        element: <FeedbackListing />,
      },
      {
        path: "financial/add-loan",
        element: <AddLoan />,
      },
      {
        path: "financial/loan-listings",
        element: <LoanListing />,
      },
      {
        path: "financial/payslips-settings",
        element: <PaySlipsSetting />,
      },
      {
        path: "financial/pay-slips",
        element: <PaySlips />,
      },
      {
        path: "leaves/pay-slips",
        element: <PaySlips />,
      },
      {
        path: "trainee/add-trainee",
        element: <AddTrainee />,
      },
      {
        path: "trainee/edit/:traineeId",
        element: <AddTrainee />,
      },
      {
        path: "trainee/trainee-listing",
        element: <TraineeListing />,
      },
      {
        path: "trainee/add-payment",
        element: <AddPayment />,
      },
      {
        path: "trainee/payment/:paymentId/edit",
        element: <AddPayment />,
      },
      {
        path: "trainee/payment-logs",
        element: <TrainingPaymentLogs />,
      },
      {
        path: "recruitment/add-interview",
        element: <AddInterview />,
      },
      {
        path: "recruitment/interview/:interviewId/edit",
        element: <AddInterview />,
      },
      {
        path: "recruitment/recruitment-listing",
        element: <InterviewListing />,
      },
      {
        path: "it/add-device",
        element: <AddDevice />,
      },
      {
        path: "it/device-listing",
        element: <DeviceListing />,
      },
      {
        path:"/it-management/devices/:deviceId/logs",
        element:< DeviceLogsListing />
      },
      {
        path: "administration/manage-roles",
        element: <ManageRoles />,
      },
      {
        path: "administration/activity-logs",
        element: <ActivityLogs />,
      },
      {
        path: "profile/my-profile",
        element: <Profile />,
      },
      {
        path: "settings",
        element: <Settings />,
      },
      {
        path: "settings/eom",
        element: <EmployeeOfMonth />,
      },
      {
        path: "settings/iow",
        element: <InternOfWeek />,
      },
      {
        path: "settings/job-openings",
        element: <JobOpenings />,
      },
      {
        path: "settings/upcoming-events",
        element: <UpcomingEvents />,
      },
      {
        path: "settings/announcements",
        element: <Announcements />,
      },
      {
        path: "settings/celebrations",
        element: <Celebrations />,
      },
      {
        path: "settings/holidays",
        element: <CompanyHolidays />,
      },
      {
        path: "settings/policy-documents",
        element: <PolicyDocuments />,
      },
      {
        path: "settings/coding-standards",
        element: <CodingStandards />,
      },
      {
        path: "*",
        element: <PlaceholderPage title="Page not found" />,
      },
    ],
  },
]);
