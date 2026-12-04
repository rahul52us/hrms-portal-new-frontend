import { extendTheme, StyleFunctionProps } from "@chakra-ui/react";
import { Lato } from "next/font/google";

export const DEFAULT_LEARNER_PRIMARY_COLOR = "#2563EB";
export const DASHBOARD_DEFAULT_PRIMARY_COLOR = DEFAULT_LEARNER_PRIMARY_COLOR;

const lato = Lato({
  variable: "--font-lato",
  weight: ["400", "700"],
  subsets: ["latin"],
});

const breakpoints = {
  sm: "30em",
  md: "48em",
  lg: "62em",
  xl: "80em",
};

const components = {
  Button: {
    baseStyle: {
      fontWeight: "semibold",
      lineHeight: "1.2",
      borderRadius: "xl",
      _disabled: {
        opacity: 0.72,
        cursor: "not-allowed",
        boxShadow: "none",
      },
    },
    sizes: {
      xl: {
        h: "56px",
        fontSize: "lg",
        px: "32px",
      },
    },
    variants: {
      solid: (props: StyleFunctionProps) => {
        const colorScheme = props.colorScheme || "brand";
        const isDark = props.colorMode === "dark";

        return {
          bg: `${colorScheme}.500`,
          color: "white",
          _hover: {
            bg: `${colorScheme}.600`,
            _disabled: {
              bg: isDark ? "whiteAlpha.200" : "gray.200",
              color: isDark ? "whiteAlpha.700" : "gray.600",
            },
          },
          _active: {
            bg: `${colorScheme}.700`,
          },
          _disabled: {
            opacity: 1,
            bg: isDark ? "whiteAlpha.200" : "gray.200",
            color: isDark ? "whiteAlpha.700" : "gray.600",
            cursor: "not-allowed",
            boxShadow: "none",
          },
        };
      },
    },
  },
  Select: {
    parts: ["field", "icon"],
    baseStyle: {
      field: {
        appearance: "none",
        WebkitAppearance: "none",
        MozAppearance: "none",
        paddingInlineEnd: "2.25rem",
        lineHeight: "1.4",
      },
      icon: {
        insetEnd: "0.75rem",
        width: "1.25rem",
        height: "100%",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
      },
    },
  },
  Text: {
    baseStyle: {
      fontWeight: "300",
    },
  },
};

const styles = {
  global: (props: StyleFunctionProps) => ({
    body: {
      bg: props.colorMode === "dark" ? "gray.900" : "#FFFFFA",
      fontFamily: "var(--font-lato), sans-serif",
      color: props.colorMode === "dark" ? "white" : "brand.900",
    },
    "select, select.chakra-select, .chakra-select__wrapper select": {
      appearance: "none !important",
      WebkitAppearance: "none !important",
      MozAppearance: "none !important",
      backgroundImage: "none !important",
    },
  }),
};

const baseColors = {
  brand: {
    50: "#f5f7ff",
    100: "#045B64",
    200: "#c5c9ff",
    300: "#a4a9ff",
    400: "#8389ff",
    500: "#6269ff",
    600: "#4a51cc",
    700: "#333999",
    800: "#1b2166",
    900: "#040933",
    1000: "#475467",
    1100: "#434343",
  },
  darkBrand: {
    50: "#1b1f2d",
    100: "#2f3342",
    200: "#4a5066",
    300: "#5e6882",
    400: "#78829c",
    500: "#92a1b3",
    600: "#b1b8ca",
    700: "#c4ccd9",
    800: "#d7e1e8",
    900: "#eaf3f9",
  },
  light: {
    primary: {
      50: "#FFEBEE",
      100: "#FFCDD2",
      200: "#EF9A9A",
      300: "#E57373",
      400: "#EF5350",
      500: "#F44336",
      600: "#E53935",
      700: "#D32F2F",
      800: "#C62828",
      900: "#B71C1C",
    },
    secondary: "#ffffff",
  },
  dark: {
    primary: {
      50: "#FFEBEE",
      100: "#FFCDD2",
      200: "#EF9A9A",
      300: "#E57373",
      400: "#EF5350",
      500: "#F44336",
      600: "#E53935",
      700: "#D32F2F",
      800: "#C62828",
      900: "#B71C1C",
    },
    secondary: "#000000",
  },
  custom: {
    light: {
      primary: "#1E90FF",
      secondary: "#ffffff",
    },
    dark: {
      primary: "#1A202C",
      secondary: "#000000",
    },
  },
};

const config = {
  initialColorMode: "light",
  useSystemColorMode: false,
};

const fonts = {
  heading: "Montserrat, sans-serif",
  body: "var(--font-lato), sans-serif",
};

type BrandScale = {
  50: string;
  100: string;
  200: string;
  300: string;
  400: string;
  500: string;
  600: string;
  700: string;
  800: string;
  900: string;
};

const BRAND_SHADE_KEYS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const;
type BrandShadeKey = (typeof BRAND_SHADE_KEYS)[number];

type ThemeBuildOptions = {
  enableLearnerBranding?: boolean;
  enableDashboardBranding?: boolean;
  enableModuleBranding?: boolean;
  learnerPrimaryColor?: string;
  dashboardPrimaryColor?: string;
  modulePrimaryColor?: string;
  themeConfig?: Record<string, any>;
};

const SHADE_MIX_MAP: Record<BrandShadeKey, { mode: "light" | "dark"; amount: number }> = {
  50: { mode: "light", amount: 0.94 },
  100: { mode: "light", amount: 0.86 },
  200: { mode: "light", amount: 0.72 },
  300: { mode: "light", amount: 0.54 },
  400: { mode: "light", amount: 0.24 },
  500: { mode: "light", amount: 0 },
  600: { mode: "dark", amount: 0.12 },
  700: { mode: "dark", amount: 0.24 },
  800: { mode: "dark", amount: 0.38 },
  900: { mode: "dark", amount: 0.52 },
};

function normalizeHexColor(value?: string, fallback = DEFAULT_LEARNER_PRIMARY_COLOR) {
  const trimmedValue = String(value || "").trim();
  return /^#(?:[0-9A-Fa-f]{3}){1,2}$/.test(trimmedValue)
    ? expandHexColor(trimmedValue).toUpperCase()
    : fallback;
}

function expandHexColor(hex: string) {
  const value = hex.replace("#", "");
  if (value.length === 3) {
    return `#${value
      .split("")
      .map((char) => `${char}${char}`)
      .join("")}`;
  }

  return `#${value}`;
}

function hexToRgb(hex: string) {
  const value = expandHexColor(hex).replace("#", "");
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number) {
  return `#${[r, g, b]
    .map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, "0"))
    .join("")}`.toUpperCase();
}

function mixHexColors(baseHex: string, targetHex: string, amount: number) {
  const base = hexToRgb(baseHex);
  const target = hexToRgb(targetHex);

  return rgbToHex(
    base.r + (target.r - base.r) * amount,
    base.g + (target.g - base.g) * amount,
    base.b + (target.b - base.b) * amount
  );
}

export function createLearnerBrandScale(primaryColor?: string): BrandScale {
  const baseColor = normalizeHexColor(primaryColor);

  return BRAND_SHADE_KEYS.reduce((acc, key) => {
    const shade = SHADE_MIX_MAP[key];
    if (shade.amount === 0) {
      acc[key] = baseColor;
      return acc;
    }

    const targetColor = shade.mode === "light" ? "#FFFFFF" : "#0F172A";
    acc[key] = mixHexColors(baseColor, targetColor, shade.amount);
    return acc;
  }, {} as BrandScale);
}

export function hexToRgba(hex: string, alpha: number) {
  const { r, g, b } = hexToRgb(normalizeHexColor(hex));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getReadableSidebarAccent(hex: string) {
  const normalized = normalizeHexColor(hex);
  const { r, g, b } = hexToRgb(normalized);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.34 ? mixHexColors(normalized, "#FFFFFF", 0.38) : normalized;
}

export function createTintedDarkGradient(hex: string, isDark = false) {
  const normalized = normalizeHexColor(hex);
  const top = mixHexColors(normalized, "#0B1120", isDark ? 0.8 : 0.72);
  const mid = mixHexColors(normalized, "#0F172A", isDark ? 0.64 : 0.54);
  const bottom = mixHexColors(normalized, "#111827", isDark ? 0.48 : 0.36);
  return `linear-gradient(180deg, ${top} 0%, ${mid} 48%, ${bottom} 100%)`;
}

export function normalizeDashboardPathForModule(pathname?: string | null, isSuperadmin = false) {
  if (!pathname) return "";
  if (isSuperadmin && (pathname === "/dashboard/admins" || pathname === "/dashboard/users")) {
    return "/dashboard/companies";
  }
  if (isSuperadmin && pathname === "/dashboard/user-profile") {
    return "/dashboard/profile";
  }
  return pathname;
}

const SUPERADMIN_ROUTE_MODULE_MAP: Array<{ prefix: string; name: string }> = [
  { prefix: "/dashboard/companies", name: "Companies" },
  { prefix: "/dashboard/admins", name: "Companies" },
  { prefix: "/dashboard/users", name: "Companies" },
  { prefix: "/dashboard/permissions", name: "Permissions" },
  { prefix: "/dashboard/notifications", name: "Notifications" },
  { prefix: "/dashboard/profile", name: "Settings" },
  { prefix: "/dashboard/user-profile", name: "Settings" },
  { prefix: "/dashboard", name: "Dashboard" },
];

const DASHBOARD_ROUTE_MODULE_MAP: Array<{ prefix: string; names: string[] }> = [
  { prefix: "/dashboard/timesheets", names: ["Timesheets"] },
  { prefix: "/dashboard/hr", names: ["HR Dashboard"] },
  { prefix: "/dashboard/user-profile", names: ["Me"] },
  { prefix: "/dashboard/users", names: ["Employees"] },
  { prefix: "/dashboard/organization", names: ["Organization"] },
  { prefix: "/dashboard/onboarding", names: ["Onboarding"] },
  { prefix: "/dashboard/assets", names: ["Assets"] },
  { prefix: "/dashboard/departments", names: ["Departments"] },
  { prefix: "/dashboard/locations", names: ["Locations"] },
  { prefix: "/dashboard/shifts", names: ["Shifts"] },
  { prefix: "/dashboard/workforce-policies", names: ["Workforce Policies"] },
  { prefix: "/dashboard/requests", names: ["Requests"] },
  { prefix: "/dashboard/request", names: ["Requests"] },
  { prefix: "/dashboard/remote-work", names: ["Requests"] },
  { prefix: "/dashboard/my-attendance", names: ["My Attendance"] },
  { prefix: "/dashboard/my-payslips", names: ["My Payslips"] },
  { prefix: "/dashboard/my-leave", names: ["Leave Management"] },
  { prefix: "/dashboard/attendance", names: ["Attendance"] },
  { prefix: "/dashboard/leave-management", names: ["Leave Management"] },
  { prefix: "/dashboard/payroll", names: ["Payroll"] },
  { prefix: "/dashboard/calendar", names: ["Planner"] },
  { prefix: "/dashboard/projects", names: ["Projects"] },
  { prefix: "/dashboard/master-settings", names: ["Master Settings"] },
  { prefix: "/dashboard/permissions", names: ["Permissions"] },
  { prefix: "/dashboard/company-settings", names: ["Company Settings", "Corp. Info."] },
  { prefix: "/dashboard/profile/company", names: ["Company", "My Profile", "Settings"] },
  { prefix: "/dashboard/profile/family", names: ["Family", "My Profile", "Settings"] },
  { prefix: "/dashboard/profile/work-experience", names: ["Work Experience", "My Profile", "Settings"] },
  { prefix: "/dashboard/profile/skills", names: ["Skill & Additional Info.", "My Profile", "Settings"] },
  { prefix: "/dashboard/profile/qualification", names: ["Qualification", "My Profile", "Settings"] },
  { prefix: "/dashboard/profile/photo", names: ["Photo", "My Profile", "Settings"] },
  { prefix: "/dashboard/profile/documents", names: ["Documents", "My Profile", "Settings"] },
  { prefix: "/dashboard/profile/bank-account", names: ["Bank Account Details", "My Profile", "Settings"] },
  { prefix: "/dashboard/profile", names: ["Settings", "Personal", "My Profile"] },
  { prefix: "/employee/todo", names: ["My To Do", "My Links", "Dashboard"] },
  { prefix: "/employee/activity-update", names: ["My Activity Update", "My Links", "Dashboard"] },
  { prefix: "/employee/process-activities", names: ["View My Process Activities", "My Links", "Dashboard"] },
  { prefix: "/employee/remarks", names: ["Remarks", "My Links", "Dashboard"] },
  { prefix: "/employee/appreciation", names: ["My Appreciation", "My Links", "Dashboard"] },
  { prefix: "/employee/claims", names: ["My Claims", "Dashboard"] },
  { prefix: "/employee/value-add", names: ["Value Add", "Dashboard"] },
  { prefix: "/employee/benefits", names: ["Employee Benefit", "Dashboard"] },
  { prefix: "/employee", names: ["Dashboard", "My HRMS"] },
  { prefix: "/dashboard", names: ["HR Dashboard", "Dashboard"] },
];

export function resolveSuperAdminModuleName(pathname?: string | null): string | null {
  if (!pathname) return null;
  if (pathname === "/dashboard") return "Dashboard";
  const matched = SUPERADMIN_ROUTE_MODULE_MAP.find(
    (entry) => entry.prefix !== "/dashboard" && (pathname === entry.prefix || pathname.startsWith(`${entry.prefix}/`))
  );
  if (matched) return matched.name;
  return pathname === "/dashboard" || pathname.startsWith("/dashboard/") ? "Dashboard" : null;
}

export function resolveModuleColorEntry(
  pathname?: string | null,
  sidebarColors?: Record<string, { light: string; dark: string }> | null,
  isSuperadmin = false
): { name: string; color: { light: string; dark: string } } | null {
  if (!pathname || !sidebarColors) return null;
  if (isSuperadmin) {
    const moduleName = resolveSuperAdminModuleName(pathname);
    if (!moduleName) return null;
    const entry = sidebarColors[moduleName];
    if (!entry?.light && !entry?.dark) return null;
    return { name: moduleName, color: entry };
  }

  const normalized = pathname === "/" ? pathname : pathname.replace(/\/+$/, "");
  const matched = DASHBOARD_ROUTE_MODULE_MAP.find(
    (entry) => normalized === entry.prefix || normalized.startsWith(`${entry.prefix}/`)
  );
  if (!matched) return null;

  for (const name of matched.names) {
    const entry = sidebarColors[name];
    if (entry?.light || entry?.dark) {
      return { name, color: entry };
    }
  }
  return null;
}

export function shouldUseCompanyDashboardBranding(user?: Record<string, any> | null) {
  const role = String(user?.role || "").trim().toLowerCase();
  return ["admin", "departmenthead", "department head", "department_head", "hradmin", "hr"].includes(role);
}

function createAccentBrandScale(primaryColor?: string, targetHex = "#312E81", amount = 0.18) {
  const baseColor = normalizeHexColor(primaryColor);
  return createLearnerBrandScale(mixHexColors(baseColor, targetHex, amount));
}

export function buildAppTheme(options: ThemeBuildOptions = {}) {
  const {
    enableLearnerBranding = false,
    enableDashboardBranding = false,
    enableModuleBranding = false,
    learnerPrimaryColor,
    dashboardPrimaryColor,
    modulePrimaryColor,
    themeConfig = {},
  } = options;
  const resolvedPrimaryColor =
    enableModuleBranding && modulePrimaryColor
      ? modulePrimaryColor
      : enableDashboardBranding
        ? dashboardPrimaryColor
        : learnerPrimaryColor;
  const learnerBrandScale = createLearnerBrandScale(resolvedPrimaryColor);
  const accentBrandScale = createAccentBrandScale(resolvedPrimaryColor);
  const { colors: themeConfigColors, ...restThemeConfig } = themeConfig;
  const shouldApplyBranding =
    enableLearnerBranding || enableDashboardBranding || (enableModuleBranding && Boolean(modulePrimaryColor));

  const safeThemeColors = themeConfigColors ? { ...themeConfigColors } : {};
  if (safeThemeColors.brand?.[500] === "#718096") {
    delete safeThemeColors.brand;
  }

  const mergedColors = {
    ...baseColors,
    ...safeThemeColors,
    ...(shouldApplyBranding
      ? {
          blue: learnerBrandScale,
          brand: learnerBrandScale,
          purple: accentBrandScale,
          indigo: accentBrandScale,
          pink: accentBrandScale,
          custom: {
            light: {
              primary: learnerBrandScale[500],
              secondary: "#ffffff",
            },
            dark: {
              primary: learnerBrandScale[400],
              secondary: "#000000",
            },
          },
        }
      : {}),
  };

  return extendTheme({
    config,
    colors: mergedColors,
    fonts,
    breakpoints,
    components,
    styles,
    ...restThemeConfig,
  });
}

const theme = buildAppTheme();

export { theme, lato, normalizeHexColor, mixHexColors };
export default theme;
