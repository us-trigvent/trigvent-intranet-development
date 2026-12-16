
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  CalendarDays,
  Clock3,
  CheckCircle2,
  Users,
  Save,
  Search,
  Plus,
  Minus,
  Check,
  X,
} from "lucide-react";
import { fetchEmployees } from "../redux/actions/employeeActions";
import { fetchAttendanceStatuses } from "../redux/actions/lookupActions";
import {
  fetchAttendanceRecords,
  submitAttendance,
} from "../redux/actions/attendanceActions";
import { normalizeEmployee } from "../utils/employeeListingUtils";
import { useToast } from "../components/ToastProvider";

const attendanceStatusStyles = {
  present: ["bg-success", "ring-success"],
  shortday: ["bg-warning", "ring-warning"],
  halfday: ["bg-info", "ring-info"],
  quarterday: ["bg-neutral-500", "ring-neutral-500"],
  absent: ["bg-danger", "ring-danger"],
};

const getAttendanceOptionStyle = (name) => {
  const key = name.toLowerCase().replace(/[\s_-]+/g, "");
  const [color, ring] = attendanceStatusStyles[key] || [
    "bg-info",
    "ring-info",
  ];

  return { color, active: `ring-2 ${ring} ring-offset-2` };
};

const isAbsentStatus = (status) =>
  String(status).trim().toLowerCase() === "absent";

const getAttendanceRecordEmployeeId = (record) =>
  record.employee_id ??
  record.employeeId ??
  record.employee?.id ??
  record.user_id;

const parseAttendanceHours = (value) => {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return null;

  const duration = value.trim().match(/^(\d+):([0-5]\d)(?::([0-5]\d))?$/);
  if (duration) {
    return (
      Number(duration[1]) +
      Number(duration[2]) / 60 +
      Number(duration[3] || 0) / 3600
    );
  }

  const hours = Number(value);
  return Number.isFinite(hours) ? hours : null;
};

const getStatusFromHours = (record, statuses) => {
  const hours = parseAttendanceHours(
    record.total_hours ?? record.hours_worked ?? record.totalHours
  );
  if (hours === null) return null;

  const thresholds = statuses
    .filter((status) => !isAbsentStatus(status.name))
    .map((status) => {
      const minimum = parseAttendanceHours(
        status.min_hours ??
          status.minimum_hours ??
          status.min_working_hours ??
          status.minimum_working_hours ??
          status.hours_threshold ??
          status.threshold_hours ??
          status.threshold
      );
      const maximum = parseAttendanceHours(
        status.max_hours ??
          status.maximum_hours ??
          status.max_working_hours ??
          status.maximum_working_hours
      );

      return { status, minimum, maximum };
    })
    .filter(({ minimum, maximum }) => minimum !== null || maximum !== null);

  const rangeMatch = thresholds
    .filter(
      ({ minimum, maximum }) =>
        (minimum === null || hours >= minimum) &&
        (maximum === null || hours <= maximum)
    )
    .sort((left, right) => (right.minimum ?? -Infinity) - (left.minimum ?? -Infinity))[0];
  if (rangeMatch) return rangeMatch.status.name;

  return (
    thresholds
      .filter(({ minimum }) => minimum !== null && hours >= minimum)
      .sort((left, right) => right.minimum - left.minimum)[0]?.status.name ||
    null
  );
};

const getAttendanceRecordStatus = (record, statuses) => {
  const rawStatus =
    record.attendance_status ??
    record.attendance_status_name ??
    record.status_name ??
    record.status;
  const statusName =
    typeof rawStatus === "object" && rawStatus !== null
      ? rawStatus.name ?? rawStatus.label ?? rawStatus.status ?? rawStatus.title
      : rawStatus;
  const statusId =
    record.attendance_status_id ??
    record.status_id ??
    (typeof rawStatus === "object" && rawStatus !== null ? rawStatus.id : null) ??
    (typeof statusName === "number" ||
    (typeof statusName === "string" && /^\d+$/.test(statusName))
      ? statusName
      : null);

  const matchedStatus = statuses.find(
    (status) =>
      (statusId !== null && String(status.id) === String(statusId)) ||
      (statusName !== undefined &&
        statusName !== null &&
        status.name.toLowerCase() === String(statusName).toLowerCase())
  );
  if (matchedStatus) return matchedStatus.name;
  if (
    typeof statusName === "string" &&
    statusName.trim() &&
    !/^\d+$/.test(statusName)
  ) {
    return statusName;
  }

  const absentValue = record.is_absent ?? record.mark_absent ?? record.absent;
  const isAbsent =
    absentValue === true ||
    absentValue === 1 ||
    ["1", "true"].includes(String(absentValue).toLowerCase());
  if (isAbsent) {
    return (
      statuses.find((status) => isAbsentStatus(status.name))?.name || "Absent"
    );
  }

  const thresholdStatus = getStatusFromHours(record, statuses);
  if (thresholdStatus) return thresholdStatus;

  return (
    statuses.find((status) => status.name.toLowerCase() === "present")?.name ||
    statuses.find((status) => !isAbsentStatus(status.name))?.name ||
    "Present"
  );
};

const getAttendanceRecordTimeSlots = (record) =>
  (Array.isArray(record.intervals) ? record.intervals : []).map(
    (interval, index) => ({
      id: interval.id ?? index + 1,
      inTime: interval.in ?? interval.in_time ?? "",
      outTime: interval.out ?? interval.out_time ?? "",
      confirmed: true,
    })
  );

const getInitials = (name) =>
  name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const getLocalDate = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .split("T")[0];
};

const getAttendanceFingerprint = (date, employee) =>
  JSON.stringify({
    date,
    employeeId: employee.id,
    status: employee.status,
    markAbsent: isAbsentStatus(employee.status),
    intervals:
      isAbsentStatus(employee.status)
        ? []
        : employee.timeSlots.map(({ inTime, outTime }) => ({
            in: inTime,
            out: outTime,
          })),
  });

export default function AddAttendance() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const {
    records: employeeRecords,
    loading: employeesLoading,
    error: employeesError,
  } = useSelector((state) => state.employees);
  const {
    records: attendanceStatuses,
    loading: attendanceStatusesLoading,
    error: attendanceStatusesError,
  } = useSelector((state) => state.lookups.attendanceStatuses);
  const {
    submitting,
    records: attendanceRecords,
    recordsDate: attendanceRecordsDate,
    recordsLoading: attendanceRecordsLoading,
    recordsError: attendanceRecordsError,
  } = useSelector((state) => state.attendance);
  const [attendanceDate, setAttendanceDate] = useState(getLocalDate());
  const [attendanceByEmployee, setAttendanceByEmployee] = useState({});
  const [savedAttendanceByEmployee, setSavedAttendanceByEmployee] = useState({});
  const [search, setSearch] = useState("");
  const [confirmTime, setConfirmTime] = useState(null);

  useEffect(() => {
    dispatch(fetchEmployees({ page: 1, per_page: 100 }));
    dispatch(fetchAttendanceStatuses());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchAttendanceRecords(attendanceDate));
  }, [attendanceDate, dispatch]);

  const datedAttendanceRecords = useMemo(
    () =>
      attendanceRecordsDate === attendanceDate ? attendanceRecords : [],
    [attendanceDate, attendanceRecords, attendanceRecordsDate]
  );

  const persistedAttendanceFingerprints = useMemo(() => {
    const fingerprints = {};
    datedAttendanceRecords.forEach((record) => {
      const employeeId = getAttendanceRecordEmployeeId(record);
      if (employeeId === undefined || employeeId === null) return;

      const status = getAttendanceRecordStatus(record, attendanceStatuses);
      if (!status) return;

      fingerprints[String(employeeId)] = getAttendanceFingerprint(
        attendanceDate,
        {
          id: employeeId,
          status,
          timeSlots: getAttendanceRecordTimeSlots(record),
        }
      );
    });

    return fingerprints;
  }, [attendanceDate, attendanceStatuses, datedAttendanceRecords]);

  const employees = useMemo(
    () => {
      const attendanceById = new Map(
        datedAttendanceRecords.map((record) => [
          String(getAttendanceRecordEmployeeId(record)),
          record,
        ])
      );

      return employeeRecords.map((record) => {
        const employee = normalizeEmployee(record);
        const key = String(employee.id);
        const savedRecord = attendanceById.get(key);
        const localAttendance = attendanceByEmployee[key];

        return {
          ...employee,
          designation: employee.designation || employee.role || "—",
          department: employee.department || "—",
          status:
            localAttendance?.status ??
            (savedRecord
              ? getAttendanceRecordStatus(savedRecord, attendanceStatuses)
              : ""),
          timeSlots:
            localAttendance?.timeSlots ??
            (savedRecord
              ? getAttendanceRecordTimeSlots(savedRecord)
              : [
                  {
                    id: 1,
                    inTime: "09:00",
                    outTime: "18:00",
                    confirmed: false,
                  },
                ]),
        };
      });
    },
    [
      attendanceByEmployee,
      attendanceStatuses,
      datedAttendanceRecords,
      employeeRecords,
    ]
  );

  const updateEmployeeAttendance = (employeeId, updater) => {
    const employee = employees.find(
      (item) => String(item.id) === String(employeeId)
    );
    if (!employee) return;

    const key = String(employeeId);
    setAttendanceByEmployee((previous) => ({
      ...previous,
      [key]: updater(
        previous[key] || {
          status: employee.status,
          timeSlots: employee.timeSlots,
        }
      ),
    }));
  };

  const handleStatusChange = (employeeId, status) => {
    updateEmployeeAttendance(employeeId, (employee) => ({
      ...employee,
      status,
      timeSlots:
        isAbsentStatus(status)
          ? []
          : employee.timeSlots.length
            ? employee.timeSlots
            : [{ id: Date.now(), inTime: "09:00", outTime: "18:00", confirmed: false }],
    }));
  };

  const updateTimeSlot = (employeeId, slotId, field, value) => {
    updateEmployeeAttendance(employeeId, (employee) => ({
      ...employee,
      timeSlots: employee.timeSlots.map((slot) =>
        slot.id === slotId
          ? { ...slot, [field]: value, confirmed: false }
          : slot
      ),
    }));
  };

  const addTimeSlot = (employeeId) => {
    updateEmployeeAttendance(employeeId, (employee) => ({
      ...employee,
      timeSlots: [
        ...employee.timeSlots,
        { id: Date.now(), inTime: "", outTime: "", confirmed: false },
      ],
    }));
  };

  const removeTimeSlot = (employeeId, slotId) => {
    updateEmployeeAttendance(employeeId, (employee) => ({
      ...employee,
      timeSlots: employee.timeSlots.filter((slot) => slot.id !== slotId),
    }));
  };

  const confirmTimeSlot = async () => {
    if (!confirmTime) return;

    const employee = employees.find(
      (item) => String(item.id) === String(confirmTime.employeeId)
    );
    if (!employee) return;

    try {
      await dispatch(
        submitAttendance({
          date: attendanceDate,
          records: [
            {
              employeeId: employee.id,
              employeeName: employee.name,
              status: employee.status,
              timeSlots: employee.timeSlots,
            },
          ],
        })
      ).unwrap();
      updateEmployeeAttendance(confirmTime.employeeId, (current) => ({
        ...current,
        timeSlots: current.timeSlots.map((slot) =>
          slot.id === confirmTime.slotId ? { ...slot, confirmed: true } : slot
        ),
      }));
      setSavedAttendanceByEmployee((previous) => ({
        ...previous,
        [String(employee.id)]: getAttendanceFingerprint(attendanceDate, employee),
      }));
      setConfirmTime(null);
      showToast({
        type: "success",
        title: "Attendance saved",
        message: `Attendance saved for ${employee.name}.`,
      });
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to save attendance",
        message:
          typeof error === "string"
            ? error
            : error?.message || "Please try again.",
      });
    }
  };

  const filteredEmployees = employees.filter((employee) =>
    `${employee.name} ${employee.designation} ${employee.department}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const markedCount = employees.filter(
    (employee) => employee.status !== ""
  ).length;

  const completedCount = employees.filter(
    (employee) =>
      isAbsentStatus(employee.status) ||
      (employee.status &&
        employee.timeSlots.length &&
        employee.timeSlots.every((slot) => slot.inTime && slot.outTime) &&
        employee.timeSlots[0].confirmed)
  ).length;

  const pendingEmployees = employees.filter(
    (employee) =>
      (savedAttendanceByEmployee[String(employee.id)] ??
        persistedAttendanceFingerprints[String(employee.id)]) !==
      getAttendanceFingerprint(attendanceDate, employee)
  );

  const handleSave = async () => {
    if (employees.length === 0) {
      showToast({
        type: "error",
        title: "No employees available",
        message: "Load employees before submitting attendance.",
      });
      return;
    }

    const unmarked = employees.filter(
      (employee) => !employee.status
    );

    if (unmarked.length > 0) {
      showToast({
        type: "error",
        title: "Attendance incomplete",
        message: `Please mark attendance for all employees. ${unmarked.length} remaining.`,
      });
      return;
    }

    const unconfirmed = employees.find(
      (employee) =>
        !isAbsentStatus(employee.status) &&
        (!employee.timeSlots.length ||
          employee.timeSlots.some(
            (slot) => !slot.inTime || !slot.outTime
          ) ||
          !employee.timeSlots[0].confirmed)
    );

    if (unconfirmed) {
      showToast({
        type: "error",
        title: "Attendance time not confirmed",
        message: `Please complete and confirm time for ${unconfirmed.name}.`,
      });
      return;
    }

    if (pendingEmployees.length === 0) {
      showToast({
        type: "info",
        title: "Attendance is up to date",
        message: "There are no unsaved attendance records.",
      });
      return;
    }

    try {
      await dispatch(
        submitAttendance({
          date: attendanceDate,
          records: pendingEmployees.map(({ id, name, status, timeSlots }) => ({
            employeeId: id,
            employeeName: name,
            status,
            timeSlots: isAbsentStatus(status) ? [] : timeSlots,
          })),
        })
      ).unwrap();
      setSavedAttendanceByEmployee((previous) =>
        pendingEmployees.reduce(
          (saved, employee) => ({
            ...saved,
            [String(employee.id)]: getAttendanceFingerprint(
              attendanceDate,
              employee
            ),
          }),
          previous
        )
      );
      showToast({
        type: "success",
        title: "Attendance saved",
        message: "Attendance was saved for all pending employees.",
      });
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to save attendance",
        message:
          typeof error === "string"
            ? error
            : error?.message || "Please try again.",
      });
    }
  };

  const handleAttendanceDateChange = (date) => {
    setAttendanceByEmployee({});
    setSavedAttendanceByEmployee({});
    setAttendanceDate(date);
  };

  return (
    <div className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">

      {/* Page Header */}
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
            <span>Trigvent</span>
            <span className="text-neutral-300">/</span>
            <span>Attendance</span>
            <span className="text-neutral-300">/</span>
            <span className="text-brand-teal">Add Attendance</span>
          </div>

          <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
              <CalendarDays size={23} />
            </span>
            Add Attendance
          </h1>

          <p className="mt-2 text-sm text-neutral-500">
            Mark daily attendance for employees and interns.
          </p>
        </div>

        <div className="flex w-fit items-center gap-2 rounded-xl border border-border-default bg-white px-4 py-3 shadow-sm">
          <Users size={18} className="text-brand-teal" />
          <span className="text-sm font-medium text-neutral-600">
            {employees.length} Employees
          </span>
        </div>

      </header>

      {/* Main Container */}
      <div className="rounded-2xl border border-border-default/80 bg-white p-4 shadow-sm sm:p-6">

        {/* Toolbar */}
        <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">

          <div>
            <h2 className="text-lg font-semibold text-brand-navy">
              Employee Attendance
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Select an attendance status for each employee.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">

            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
              />
              <input
                type="text"
                placeholder="Search employees..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-border-default bg-white py-2.5 pl-10 pr-4 text-sm text-text-secondary outline-none transition placeholder:text-neutral-400 focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/10 sm:w-60"
              />
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-border-default bg-white px-3">
              <CalendarDays size={17} className="text-brand-teal" />
              <input
                type="date"
                value={attendanceDate}
                onChange={(e) => handleAttendanceDateChange(e.target.value)}
                className="w-full border-0 bg-transparent py-2.5 text-sm text-neutral-600 outline-none"
              />
            </div>

          </div>

          {confirmTime && (() => {
            const employee = employees.find(
              (item) => item.id === confirmTime.employeeId
            );
            const slot = employee?.timeSlots.find(
              (item) => item.id === confirmTime.slotId
            );

            if (!employee || !slot) return null;

            return (
              <div
                className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-dark/50 p-4 backdrop-blur-sm"
                role="dialog"
                aria-modal="true"
                aria-labelledby="confirm-attendance-time-title"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) setConfirmTime(null);
                }}
              >
                <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
                  <div className="flex items-start justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
                      <Clock3 size={23} />
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmTime(null)}
                      aria-label="Close confirmation"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-surface-subtle hover:text-brand-navy"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <h2
                    id="confirm-attendance-time-title"
                    className="mt-4 text-lg font-semibold text-brand-navy"
                  >
                    Confirm attendance time?
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-neutral-500">
                    Confirm the time for{" "}
                    <span className="font-semibold text-text-secondary">
                      {employee.name}
                    </span>
                    : <span className="font-semibold text-text-secondary">{slot.inTime}</span>
                    {" "}to{" "}
                    <span className="font-semibold text-text-secondary">{slot.outTime}</span>.
                  </p>

                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setConfirmTime(null)}
                      className="rounded-xl border border-border-default px-4 py-2.5 text-sm font-semibold text-neutral-600 hover:bg-surface-subtle"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={confirmTimeSlot}
                      disabled={submitting}
                      className="inline-flex min-w-32 items-center justify-center gap-2 rounded-xl bg-brand-teal px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-teal-dark disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Check size={16} />
                      {submitting ? "Saving..." : "Confirm & Save"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Attendance Summary */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">

          <div className="rounded-xl border border-border-default bg-surface-subtle/70 p-4">
            <p className="text-xs text-neutral-500">Total Employees</p>
            <p className="mt-1 text-2xl font-semibold text-brand-navy">
              {employees.length}
            </p>
          </div>

          <div className="rounded-xl border border-brand-teal-light-soft bg-brand-teal-soft/50 p-4">
            <p className="text-xs text-neutral-500">Marked Attendance</p>
            <p className="mt-1 text-2xl font-semibold text-brand-teal-dark">
              {markedCount}
            </p>
          </div>

          <div className="col-span-2 rounded-xl border border-warning-soft bg-warning-soft/50 p-4 sm:col-span-1">
            <p className="text-xs text-neutral-500">Pending</p>
            <p className="mt-1 text-2xl font-semibold text-warning-dark">
              {employees.length - markedCount}
            </p>
          </div>

        </div>

        {attendanceStatusesLoading && (
          <p className="mb-5 text-sm text-neutral-500" role="status">
            Loading attendance statuses...
          </p>
        )}
        {attendanceStatusesError && (
          <div
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
            role="alert"
          >
            <span>Unable to load attendance statuses: {attendanceStatusesError}</span>
            <button
              type="button"
              onClick={() => dispatch(fetchAttendanceStatuses())}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Employee Cards */}
        {attendanceRecordsError ? (
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
            role="alert"
          >
            <span>Unable to load attendance for {attendanceDate}: {attendanceRecordsError}</span>
            <button
              type="button"
              onClick={() => dispatch(fetchAttendanceRecords(attendanceDate))}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        ) : employeesLoading ||
          attendanceRecordsLoading ||
          attendanceRecordsDate !== attendanceDate ? (
          <div className="rounded-xl border border-border-default py-16 text-center text-sm text-neutral-500">
            Loading employees and attendance...
          </div>
        ) : employeesError ? (
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
            role="alert"
          >
            <span>{employeesError}</span>
            <button
              type="button"
              onClick={() => dispatch(fetchEmployees({ page: 1, per_page: 100 }))}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">

              {filteredEmployees.map((employee) => (

            <div
              key={employee.id}
              className="group rounded-2xl border border-border-default bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-brand-teal/40 hover:shadow-lg"
            >

              {/* Card Date */}
              <div className="flex items-center justify-between border-b border-border-light pb-3">
                <div className="flex items-center gap-2 text-xs font-medium text-neutral-500">
                  <CalendarDays size={15} className="text-brand-teal" />
                  {attendanceDate}
                </div>

                {employee.status ? (
                  <CheckCircle2 size={18} className="text-brand-teal" />
                ) : (
                  <Clock3 size={18} className="text-neutral-300" />
                )}
              </div>

              {/* Employee Profile */}
              <div className="flex flex-col items-center py-5">

                <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-brand-teal-soft bg-brand-teal-soft text-2xl font-semibold text-brand-teal-dark">
                  {getInitials(employee.name)}
                </div>

                <h3 className="mt-3 text-sm font-semibold text-brand-navy">
                  {employee.name}
                </h3>

                <p className="mt-1 text-xs text-neutral-500">
                  {employee.designation}
                </p>

                <span className="mt-2 rounded-full bg-surface-muted px-3 py-1 text-[11px] font-medium text-neutral-600">
                  {employee.department}
                </span>

              </div>

              {/* Attendance Buttons */}
              <div className="flex flex-wrap justify-center gap-2 border-t border-border-light pt-4">

                {attendanceStatuses.map((status) => {
                  const optionStyle = getAttendanceOptionStyle(status.name);
                  return (

                  <button
                    key={status.id}
                    type="button"
                    onClick={() =>
                      handleStatusChange(employee.id, status.name)
                    }
                    aria-pressed={employee.status === status.name}
                    className={`rounded-lg px-2.5 py-2 text-[11px] font-semibold text-white transition hover:opacity-90 ${optionStyle.color} ${
                      employee.status === status.name
                        ? optionStyle.active
                        : "opacity-75"
                    }`}
                  >
                    {status.name}
                  </button>
                  );
                })}

              </div>

              {employee.status && !isAbsentStatus(employee.status) && (
                <div className="mt-4 rounded-xl border border-border-default bg-surface-subtle/70 p-3">
                  <div className="mb-3 grid grid-cols-[1fr_1fr_auto] items-center gap-2">
                    <span className="text-xs font-medium text-neutral-500">
                      In Time
                    </span>
                    <span className="text-xs font-medium text-neutral-500">
                      Out Time
                    </span>
                    <span aria-hidden="true" className="w-8" />
                  </div>

                  {employee.timeSlots.map((slot, index) => (
                    <div
                      key={slot.id}
                      className="mb-2 grid grid-cols-[1fr_1fr_auto] items-center gap-2 last:mb-0"
                    >
                      <input
                        type="time"
                        value={slot.inTime}
                        onChange={(event) =>
                          updateTimeSlot(
                            employee.id,
                            slot.id,
                            "inTime",
                            event.target.value
                          )
                        }
                        aria-label={`In time ${index + 1} for ${employee.name}`}
                        className="min-w-0 rounded-lg border border-border-default bg-white px-2 py-2 text-xs text-neutral-600 outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10"
                      />

                      <input
                        type="time"
                        value={slot.outTime}
                        onChange={(event) =>
                          updateTimeSlot(
                            employee.id,
                            slot.id,
                            "outTime",
                            event.target.value
                          )
                        }
                        aria-label={`Out time ${index + 1} for ${employee.name}`}
                        className="min-w-0 rounded-lg border border-border-default bg-white px-2 py-2 text-xs text-neutral-600 outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10"
                      />

                      {index === 0 ? (
                        <button
                          type="button"
                          onClick={() =>
                            slot.confirmed
                              ? setConfirmTime({
                                  employeeId: employee.id,
                                  slotId: slot.id,
                                  alreadyConfirmed: true,
                                })
                              : setConfirmTime({
                                  employeeId: employee.id,
                                  slotId: slot.id,
                                  alreadyConfirmed: false,
                                })
                          }
                          disabled={!slot.inTime || !slot.outTime}
                          aria-label={`Confirm time for ${employee.name}`}
                          className={`flex h-8 w-8 items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-40 ${
                            slot.confirmed
                              ? "bg-brand-teal text-white"
                              : "bg-white text-brand-teal ring-1 ring-border-default hover:bg-brand-teal-soft"
                          }`}
                        >
                          {slot.confirmed ? (
                            <Check size={16} strokeWidth={3} />
                          ) : (
                            <CheckCircle2 size={16} />
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => removeTimeSlot(employee.id, slot.id)}
                          aria-label={`Remove time slot ${index + 1} for ${employee.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-danger text-white transition hover:bg-danger-dark"
                        >
                          <Minus size={16} />
                        </button>
                      )}
                    </div>
                  ))}

                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => addTimeSlot(employee.id)}
                      aria-label={`Add another time slot for ${employee.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-success text-white shadow-sm transition hover:bg-success-dark"
                    >
                      <Plus size={18} strokeWidth={3} />
                    </button>
                  </div>
                </div>
              )}

              {/* Selected Status */}
              <div className="mt-4 text-center">
                {employee.status ? (
                  <span className="text-xs font-medium text-brand-teal-dark">
                    Selected: {employee.status}
                  </span>
                ) : (
                  <span className="text-xs text-neutral-400">
                    Attendance not marked
                  </span>
                )}
              </div>

            </div>

              ))}

            </div>

            {/* Empty State */}
            {filteredEmployees.length === 0 && (
              <div className="rounded-xl border border-dashed border-border-default py-16 text-center">
                <Users size={32} className="mx-auto text-neutral-300" />
                <p className="mt-3 text-sm font-medium text-brand-navy">
                  No employees found
                </p>
                <p className="mt-1 text-xs text-neutral-400">
                  Try searching with another name.
                </p>
              </div>
            )}
          </>
        )}

        {/* Footer */}
        <div className="mt-7 flex flex-col justify-between gap-4 border-t border-border-light pt-5 sm:flex-row sm:items-center">

          <p className="text-xs text-neutral-500">
            {markedCount} of {employees.length} employees marked.
          </p>

          <button
            type="button"
            onClick={handleSave}
            disabled={
              employeesLoading ||
              attendanceRecordsLoading ||
              attendanceRecordsDate !== attendanceDate ||
              attendanceRecordsError ||
              attendanceStatusesLoading ||
              attendanceStatusesError ||
              attendanceStatuses.length === 0 ||
              submitting ||
              employees.length === 0 ||
              pendingEmployees.length === 0 ||
              completedCount !== employees.length
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-teal-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save size={17} />
            {submitting ? "Saving Attendance..." : "Save Attendance"}
          </button>

        </div>

      </div>
    </div>
  );
}
