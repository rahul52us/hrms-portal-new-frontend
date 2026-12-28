"use client";

import React, { useMemo } from "react";
import { Box, Flex, Icon, Text, useColorModeValue, useTheme } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { usePathname, useRouter } from "next/navigation";
import {
  FiBriefcase,
  FiCalendar,
  FiCheckSquare,
  FiGrid,
  FiHome,
  FiMenu,
  FiUsers,
} from "react-icons/fi";
import stores from "@/app/store/stores";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import { getDefaultAuthenticatedRoute } from "@/app/config/utils/roleAccess";

interface NavTab {
  key: string;
  label: string;
  icon: React.ElementType;
  href?: string;
  action?: () => void;
  match?: (pathname: string) => boolean;
}

const MobileBottomNav = observer(() => {
  const rawPathname = usePathname() || "";
  const pathname = rawPathname.replace(/\/+$/, "") || "/";
  const router = useRouter();
  const theme = useTheme();
  const {
    auth: { user },
    layout: { setOpenMobileSideDrawer },
  } = stores;

  const role = String(user?.role || "").trim().toLowerCase();
  const isSuperadmin = role === "superadmin";
  const brandScale = (theme.colors?.brand || {}) as Record<number, string>;
  const accentHex = brandScale[500] || "#2563EB";

  const barBg = useColorModeValue("rgba(255, 255, 255, 0.94)", "rgba(10, 15, 28, 0.94)");
  const borderColor = useColorModeValue("rgba(226, 232, 240, 0.9)", "rgba(255, 255, 255, 0.10)");
  const inactiveColor = useColorModeValue("#64748B", "#94A3B8");
  const activeBg = useColorModeValue(`${accentHex}14`, `${accentHex}28`);

  const tabs = useMemo<NavTab[]>(() => {
    const homeHref = getDefaultAuthenticatedRoute(user) || "/dashboard";
    if (isSuperadmin) {
      return [
        { key: "home", label: "Home", icon: FiHome, href: "/dashboard", match: (p) => p === "/dashboard" },
        { key: "companies", label: "Companies", icon: FiBriefcase, href: "/dashboard/companies", match: (p) => p.startsWith("/dashboard/companies") },
        { key: "permissions", label: "Access", icon: FiGrid, href: "/dashboard/permissions", match: (p) => p.startsWith("/dashboard/permissions") },
        { key: "menu", label: "Menu", icon: FiMenu, action: () => setOpenMobileSideDrawer(true) },
      ];
    }

    const canViewAttendance = hasPermission(user, PERMISSION_KEYS.VIEW_ATTENDANCE);
    const canViewLeave =
      hasPermission(user, PERMISSION_KEYS.VIEW_LEAVE_REQUESTS) ||
      hasPermission(user, PERMISSION_KEYS.VIEW_WORKFORCE_POLICIES);
    const isAdminOrHr = ["admin", "hradmin", "hr", "departmenthead"].includes(role);

    return [
      {
        key: "home",
        label: "Home",
        icon: FiHome,
        href: homeHref,
        match: (p) => p === homeHref || p === "/employee" || p === "/dashboard/hr" || p === "/dashboard",
      },
      {
        key: "attendance",
        label: "Attendance",
        icon: FiCheckSquare,
        href: canViewAttendance ? "/dashboard/attendance" : "/dashboard/my-attendance",
        match: (p) => p.startsWith("/dashboard/attendance") || p.startsWith("/dashboard/my-attendance"),
      },
      {
        key: "leave",
        label: canViewLeave ? "Leave" : "Requests",
        icon: FiCalendar,
        href: canViewLeave ? "/dashboard/leave-management" : "/dashboard/requests",
        match: (p) => p.startsWith("/dashboard/leave-management") || p.startsWith("/dashboard/requests"),
      },
      {
        key: "people",
        label: isAdminOrHr ? "Employees" : "Planner",
        icon: isAdminOrHr ? FiUsers : FiGrid,
        href: isAdminOrHr ? "/dashboard/users" : "/dashboard/calendar",
        match: (p) =>
          isAdminOrHr ? p.startsWith("/dashboard/users") : p.startsWith("/dashboard/calendar"),
      },
      {
        key: "menu",
        label: "More",
        icon: FiMenu,
        action: () => setOpenMobileSideDrawer(true),
      },
    ];
  }, [isSuperadmin, role, setOpenMobileSideDrawer, user]);

  return (
    <Box
      as="nav"
      aria-label="Mobile navigation"
      display={{ base: "block", xl: "none" }}
      position="fixed"
      bottom={0}
      left={0}
      right={0}
      zIndex={890}
      bg={barBg}
      backdropFilter="blur(18px)"
      borderTopWidth="1px"
      borderTopColor={borderColor}
      boxShadow="0 -8px 28px -12px rgba(15, 23, 42, 0.14)"
      pb="max(env(safe-area-inset-bottom, 0px), 6px)"
      pt="6px"
      px={2}
    >
      <Flex align="center" justify="space-around" gap={1} maxW="540px" mx="auto">
        {tabs.map((tab) => {
          const active = tab.match ? tab.match(pathname) : false;
          return (
            <Flex
              key={tab.key}
              as="button"
              type="button"
              flex="1"
              direction="column"
              align="center"
              justify="center"
              minH="50px"
              py={1}
              px={1}
              borderRadius="14px"
              color={active ? accentHex : inactiveColor}
              transition="all 0.15s ease"
              _active={{ transform: "scale(0.95)" }}
              onClick={() => {
                if (tab.action) tab.action();
                else if (tab.href) router.push(tab.href);
              }}
            >
              <Flex
                align="center"
                justify="center"
                w="44px"
                h="28px"
                borderRadius="full"
                bg={active ? activeBg : "transparent"}
                transition="background 0.18s ease"
              >
                <Icon as={tab.icon} boxSize="19px" strokeWidth={active ? 2.4 : 2} />
              </Flex>
              <Text
                mt="2px"
                fontSize="10px"
                fontWeight={active ? "800" : "600"}
                letterSpacing="0.01em"
                lineHeight="1.1"
                noOfLines={1}
              >
                {tab.label}
              </Text>
            </Flex>
          );
        })}
      </Flex>
    </Box>
  );
});

export default MobileBottomNav;
