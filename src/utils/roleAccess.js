import { matchPath } from "react-router-dom";

const accessRules = [
  {
    paths: [
      "/projects",
      "/projects/listing",
      "/projects/add",
      "/projects/edit/:projectId",
    ],
    roles: [0, 3],
  },
  {
    paths: ["/settings", "/settings/*"],
    roles: [0, 1, 3],
  },
  {
    paths: [
      "/hr/add-to-blacklist",
      "/hr/add-to-blacklist/:id",
      "/hr/blacklist-listing",
      "/recruitment/*",
      "/settings/announcements",
      "/settings/celebrations",
      "/settings/job-openings",
      "/settings/upcoming-events",
    ],
    permission: "isHrOrAdminOrManager",
    roles: [0, 1, 3],
  },
  {
    paths: ["/it/*"],
    permission: "subRoleItAdmin",
    roles: [0],
  },
  {
    paths: [
      "/administration/*",
      "/financial/payslips-settings",
    ],
    permission: "isAdmin",
    roles: [0],
  },
  {
    paths: [
      "/financial/add-loan",
      "/financial/loan-listings",
    ],
    permission: "isHrOrAdmin",
    roles: [0, 1],
  },
  {
    paths: ["/financial/pay-slips"],
    roles: [0, 1, 3],
  },
  {
    paths: ["/leaves/pay-slips"],
    roles: [2],
  },
  {
    paths: ["/trainee/*"],
    permission: "isHrOrAdminOrManager",
    roles: [0, 1, 3],
    allowTrainers: true,
  },
  {
    paths: [
      "/hr/*",
      "/leaves/listing",
      "/leaves/add-comp-off",
      "/leaves/comp-off-records",
      "/leaves/accrued-log",
      "/attendance/add",
      "/attendance/upload",
    ],
    permission: "isHrOrAdmin",
    roles: [0, 1],
  },
  {
    paths: [
      "/projects/*",
      "/tasks",
      "/tasks/listing",
      "/tasks/reports",
      "/feedback/*",
      "/settings/eom",
      "/settings/iow",
    ],
    permission: "isHrOrAdminOrManager",
    roles: [0, 1, 3],
  },
  {
    paths: ["/tasks/add", "/tasks/my", "/tasks/request"],
    roles: [0, 1, 2, 3],
  },
];

const roleIds = {
  admin: 0,
  administrator: 0,
  "super admin": 0,
  hr: 1,
  employee: 2,
  manager: 3,
};

const getRoleId = (user) => {
  const role = user?.role ?? user?.role_label;
  const numericRole = Number(role);
  if (role !== null && role !== undefined && role !== "" && Number.isInteger(numericRole)) {
    return numericRole;
  }
  return roleIds[String(role || "").trim().toLowerCase()];
};

export const isAdminUser = (user) =>
  user?.permissions?.isAdmin === true || getRoleId(user) === 0;

export const isHrUser = (user) => getRoleId(user) === 1;

export const isEmployeeUser = (user) => getRoleId(user) === 2;

export const isTrainerUser = (user) => {
  const value = user?.is_trainer ?? user?.isTrainer;
  return value === true || value === 1 || ["1", "true"].includes(String(value).toLowerCase());
};

export const isHrOrAdminUser = (user) =>
  user?.permissions?.isHrOrAdmin === true ||
  isAdminUser(user) ||
  getRoleId(user) === 1;

const isAllowedByRule = (user, rule) => {
  if (isAdminUser(user)) {
    return true;
  }

  if (rule.allowTrainers && isTrainerUser(user)) {
    return true;
  }

  const permission = user?.permissions?.[rule.permission];
  if (permission !== undefined && permission !== null) {
    return permission === true || permission === 1 || permission === "1";
  }

  return rule.roles.includes(getRoleId(user));
};

export const canAccessPath = (user, pathname) => {
  const rule = accessRules.find(({ paths }) =>
    paths.some((path) => matchPath({ path, end: true }, pathname))
  );
  return !rule || isAllowedByRule(user, rule);
};

export const getVisibleNavigations = (navigations, user) =>
  navigations
    .map((item) => {
      if (!item.children) {
        return canAccessPath(user, item.path) ? item : null;
      }

      const children = item.children.filter((child) =>
        canAccessPath(user, child.path)
      );
      return children.length ? { ...item, children } : null;
    })
    .filter(Boolean);
