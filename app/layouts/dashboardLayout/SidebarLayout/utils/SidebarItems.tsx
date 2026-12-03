import { FaCog } from "react-icons/fa";
import { expandRoleAliases } from "@/app/config/utils/roleAccess";
import { PERMISSION_KEYS, hasPermission } from "@/app/config/utils/permissions";
import { LucideBriefcaseBusiness, Network } from "lucide-react";
import { BiCategory } from "react-icons/bi";
import { FiBell, FiCalendar, FiCamera, FiCheckSquare, FiClock, FiCreditCard, FiFileText, FiMapPin, FiSettings, FiShield, FiUser, FiUsers, FiUserCheck, FiPieChart, FiDatabase, FiPackage } from "react-icons/fi";

interface SidebarItem {
  id: number;
  name: string;
  icon: any;
  url: string;
  role?: string[];
  permissionKey?: string;
  children?: SidebarItem[];
}

const sidebarDatas: SidebarItem[] = [
  { id: 1145, name: "Timesheets", icon: <FiClock />, url: "/dashboard/timesheets" },
  {
    id: 1,
    name: "Dashboard",
    icon: <FiPieChart />,
    url: "/dashboard",
    role: ["superadmin"],
    permissionKey: PERMISSION_KEYS.VIEW_DASHBOARD,
  },
  {
    id: 2,
    name: "HR Dashboard",
    icon: <FiPieChart />,
    url: "/dashboard/hr",
    role: ["admin", "hradmin", "hr"],
    permissionKey: PERMISSION_KEYS.VIEW_DASHBOARD,
  },
  {
    id: 200,
    name: "Dashboard",
    icon: <FiPieChart />,
    url: "/employee",
    role: ["user", "departmenthead"],
  },
  {
    id: 3,
    name: "Me",
    icon: <FiUser />,
    url: "/dashboard/user-profile",
    role: ["admin", "departmenthead", "hradmin", "hr", "employee"],
  },
  {
    id: 100,
    name: "Employees",
    icon: <FiUsers />,
    url: "/dashboard/users",
    role: ["admin", "departmenthead", "hradmin", "hr"],
    permissionKey: PERMISSION_KEYS.VIEW_USERS,
  },
  {
    id: 103,
    name: "Organization",
    icon: <Network />,
    url: "/dashboard/organization",
    role: ["admin", "departmenthead", "hradmin", "hr"],
    permissionKey: PERMISSION_KEYS.VIEW_USERS,
  },
  { id: 1146, name: "Onboarding", icon: <FiUserCheck />, url: "/dashboard/onboarding", role: ["admin", "hradmin", "hr", "departmenthead", "user"] },
  { id: 1147, name: "Assets", icon: <FiPackage />, url: "/dashboard/assets", role: ["admin", "hradmin", "hr", "departmenthead", "user", "payrollexecutive"] },
  {
    id: 101,
    name: "Departments",
    icon: <BiCategory />,
    url: "/dashboard/departments",
    role: ["admin", "departmenthead", "hradmin", "hr"],
    permissionKey: PERMISSION_KEYS.VIEW_DEPARTMENTS,
  },
  {
    id: 102,
    name: "Locations",
    icon: <FiMapPin />,
    url: "/dashboard/locations",
    role: ["admin", "departmenthead", "hradmin", "hr"],
    permissionKey: PERMISSION_KEYS.VIEW_LOCATIONS,
  },
  {
    id: 1148,
    name: "Shifts",
    icon: <FiCalendar />,
    url: "/dashboard/shifts",
    role: ["admin", "departmenthead", "hradmin", "hr"],
    permissionKey: PERMISSION_KEYS.VIEW_WORKFORCE_POLICIES,
  },
  {
    id: 104,
    name: "Workforce Policies",
    icon: <FiClock />,
    url: "/dashboard/workforce-policies",
    role: ["admin", "departmenthead", "hradmin", "hr"],
    permissionKey: PERMISSION_KEYS.VIEW_WORKFORCE_POLICIES,
  },
  {
    id: 106,
    name: "Requests",
    icon: <FiFileText />,
    url: "/dashboard/requests",
    role: ["admin", "departmenthead", "hradmin", "hr"],
  },
  {
    id: 107,
    name: "My Attendance",
    icon: <FiClock />,
    url: "/dashboard/my-attendance",
    role: ["admin", "departmenthead", "hradmin", "hr"],
  },
  {
    id: 111,
    name: "My Payslips",
    icon: <FiCreditCard />,
    url: "/dashboard/my-payslips",
    role: ["admin", "departmenthead", "hradmin", "hr"],
  },
  {
    id: 109,
    name: "Attendance",
    icon: <FiCheckSquare />,
    url: "/dashboard/attendance",
    role: ["admin", "departmenthead", "hradmin", "hr"],
    permissionKey: PERMISSION_KEYS.VIEW_ATTENDANCE,
  },
  {
    id: 105,
    name: "Leave Management",
    icon: <FiCalendar />,
    url: "/dashboard/leave-management",
    role: ["admin", "departmenthead", "hradmin", "hr"],
    permissionKey: PERMISSION_KEYS.VIEW_LEAVE_REQUESTS,
  },
  {
    id: 110,
    name: "Payroll",
    icon: <FiCreditCard />,
    url: "/dashboard/payroll",
    role: ["admin", "hradmin", "hr", "departmenthead", "user"],
    permissionKey: PERMISSION_KEYS.VIEW_PAYROLL,
  },
  {
    id: 108,
    name: "Planner",
    icon: <FiCalendar />,
    url: "/dashboard/calendar",
    role: ["admin", "departmenthead", "hradmin", "hr", "user"],
  },
  {
    id: 112,
    name: "Projects",
    icon: <LucideBriefcaseBusiness />,
    url: "/dashboard/projects",
    role: ["admin", "hradmin", "hr", "departmenthead", "user"],
    permissionKey: PERMISSION_KEYS.VIEW_PROJECTS,
  },
  {
    id: 35,
    name: "Master Settings",
    icon: <FiDatabase />,
    url: "/dashboard/master-settings",
    role: ["admin", "hradmin"],
    permissionKey: PERMISSION_KEYS.COMPANY_SETTINGS,
  },
  {
    id: 12,
    name: "Companies",
    icon: <LucideBriefcaseBusiness />,
    url: "/dashboard/companies",
    role: ["superadmin"],
  },
  {
    id: 13,
    name: "Permissions",
    icon: <FaCog />,
    url: "/dashboard/permissions",
    role: ["superadmin", "admin", "hradmin"],
    permissionKey: PERMISSION_KEYS.MANAGE_PERMISSIONS,
  },
  {
    id: 14,
    name: "Notifications",
    icon: <FiBell />,
    url: "/dashboard/notifications",
    role: ["superadmin"],
  },
  {
    id: 201,
    name: "My Links",
    icon: <FiFileText />,
    url: "/employee",
    role: ["user"],
    children: [
      {
        id: 207,
        name: "My To Do",
        icon: <FiFileText />,
        url: "/employee/todo",
        role: ["user"],
      },
      {
        id: 208,
        name: "My Activity Update",
        icon: <FiFileText />,
        url: "/employee/activity-update",
        role: ["user"],
      },
      {
        id: 210,
        name: "View My Process Activities",
        icon: <FiFileText />,
        url: "/employee/process-activities",
        role: ["user"],
      },
      {
        id: 212,
        name: "My Trainings",
        icon: <FiFileText />,
        url: "/course",
        role: ["user"],
      },
      {
        id: 213,
        name: "Remarks",
        icon: <FiFileText />,
        url: "/employee/remarks",
        role: ["user"],
      },
      {
        id: 214,
        name: "My Appreciation",
        icon: <FiFileText />,
        url: "/employee/appreciation",
        role: ["user"],
      },
    ],
  },
  {
    id: 215,
    name: "My Profile",
    icon: <FiUser />,
    url: "/dashboard/profile",
    role: ["user"],
    children: [
      {
        id: 2151,
        name: "Personal",
        icon: <FiUser />,
        url: "/dashboard/profile",
        role: ["user"],
      },
      {
        id: 2152,
        name: "Company",
        icon: <LucideBriefcaseBusiness />,
        url: "/dashboard/profile/company",
        role: ["user"],
      },
      {
        id: 2153,
        name: "Family",
        icon: <FiUsers />,
        url: "/dashboard/profile/family",
        role: ["user"],
      },
      {
        id: 2154,
        name: "Work Experience",
        icon: <FiFileText />,
        url: "/dashboard/profile/work-experience",
        role: ["user"],
      },
      {
        id: 2155,
        name: "Skill & Additional Info.",
        icon: <FiFileText />,
        url: "/dashboard/profile/skills",
        role: ["user"],
      },
      {
        id: 2156,
        name: "Qualification",
        icon: <FiFileText />,
        url: "/dashboard/profile/qualification",
        role: ["user"],
      },
      {
        id: 2157,
        name: "Photo",
        icon: <FiCamera />,
        url: "/dashboard/profile/photo",
        role: ["user"],
      },
      {
        id: 2158,
        name: "Documents",
        icon: <FiFileText />,
        url: "/dashboard/profile/documents",
        role: ["user"],
      },
      {
        id: 2159,
        name: "Bank Account Details",
        icon: <FiCreditCard />,
        url: "/dashboard/profile/bank-account",
        role: ["user"],
      },
    ],
  },
  {
    id: 216,
    name: "My Attendance",
    icon: <FiCalendar />,
    url: "/dashboard/my-attendance",
    role: ["user"],
  },
  {
    id: 218,
    name: "My Payslips",
    icon: <FiCreditCard />,
    url: "/dashboard/my-payslips",
    role: ["user"],
  },
  {
    id: 217,
    name: "Requests",
    icon: <FiFileText />,
    url: "/dashboard/requests",
    role: ["user"],
  },
  {
    id: 224,
    name: "My Claims",
    icon: <FiShield />,
    url: "/employee/claims",
    role: ["user"],
  },
  {
    id: 225,
    name: "Corp. Info.",
    icon: <FiShield />,
    url: "/dashboard/company-settings",
    role: ["user"],
  },
  {
    id: 226,
    name: "Value Add",
    icon: <FiShield />,
    url: "/employee/value-add",
    role: ["user"],
  },
  {
    id: 227,
    name: "Employee Benefit",
    icon: <FiShield />,
    url: "/employee/benefits",
    role: ["user"],
  },
];

export const sidebarFooterData: SidebarItem[] = [
  {
    id: 32,
    name: "My HRMS",
    icon: <FiUser />,
    url: "/employee",
    role: ["user"],
  },
  {
    id: 33,
    name: "Company Settings",
    icon: <FiSettings />,
    url: "/dashboard/company-settings",
    role: ["admin", "hradmin"],
    permissionKey: PERMISSION_KEYS.COMPANY_SETTINGS,
  },
  {
    id: 34,
    name: "Settings",
    icon: <FaCog />,
    url: "/dashboard/profile",
    role: ["admin", "superadmin", "patient", "doctor", "departmenthead", "hradmin", "hr"],
    permissionKey: PERMISSION_KEYS.VIEW_PROFILE,
  },
];

const filterSidebarItemsByRole = (
  items: SidebarItem[],
  role: string[] = ["admin"],
  user?: any
): SidebarItem[] => {
  const effectiveRoles = expandRoleAliases(role);

  const filterByRole = (items: SidebarItem[]): SidebarItem[] => {
    return items
      .filter(
        (item) =>
          (!item.role || item.role.some((r) => effectiveRoles.includes(r))) &&
          (!item.permissionKey || hasPermission(user, item.permissionKey)) &&
          (item.url !== "/dashboard/projects" || user?.projectAccess?.canAccessWorkspace === true) &&
          (item.url !== "/dashboard/timesheets" || user?.timesheetAccess?.canAccessWorkspace === true)
      )
      .map((item) => ({
        ...item,
        children: item.children ? filterByRole(item.children) : undefined,
      }));
  };

  return filterByRole(items);
};

const getSidebarDataByRole = (role: string[] = ["admin"], user?: any): SidebarItem[] =>
  filterSidebarItemsByRole(sidebarDatas, role, user);

const getSidebarFooterDataByRole = (role: string[] = ["admin"], user?: any): SidebarItem[] =>
  filterSidebarItemsByRole(sidebarFooterData, role, user);

export { getSidebarDataByRole, getSidebarFooterDataByRole, sidebarDatas };
