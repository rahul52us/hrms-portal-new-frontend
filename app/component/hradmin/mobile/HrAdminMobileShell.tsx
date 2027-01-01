"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerOverlay,
  Flex,
  Icon,
  IconButton,
  SimpleGrid,
  Text,
  useColorMode,
  useDisclosure,
  VStack,
} from "@chakra-ui/react";
import { PrivateAvatar } from "@/app/component/common/PrivateImage";
import { motion } from "framer-motion";
import { observer } from "mobx-react-lite";
import { usePathname, useRouter } from "next/navigation";
import { FaCheck } from "react-icons/fa";
import {
  FiArrowUpRight,
  FiBriefcase,
  FiCalendar,
  FiCheckSquare,
  FiChevronRight,
  FiClock,
  FiCreditCard,
  FiFileText,
  FiGrid,
  FiHome,
  FiLogOut,
  FiMenu,
  FiMoon,
  FiSearch,
  FiSun,
  FiUsers,
  FiX,
} from "react-icons/fi";
import stores from "@/app/store/stores";
import { authentication } from "@/app/config/utils/routes";
import {
  formatRoleLabel,
  getDefaultAuthenticatedRoute,
  isEmployeeDashboardRole,
  normalizeRole,
} from "@/app/config/utils/roleAccess";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import { THEME_COLOR_SWATCHES, hexToRgba } from "@/app/theme/theme";
import {
  getSidebarDataByRole,
  getSidebarFooterDataByRole,
} from "@/app/layouts/dashboardLayout/SidebarLayout/utils/SidebarItems";
import HeaderNotification from "@/app/layouts/dashboardLayout/HeaderLayout/component/HeaderNavbar/HeaderNotification/HeaderNotification";
import ThemeChangeContainer from "@/app/component/common/ThemeChangeContainer/ThemeChangeContainer";
import {
  MobileBottomSheetModal,
  MobileListGroup,
  MobileListRow,
  MobileSearchBar,
  MobileSectionHeader,
  useMobileAppTokens,
} from "@/app/component/superadmin/mobile/MobilePrimitives";

const flattenSidebarItems = (items: any[]): any[] =>
  items.flatMap((item) => [
    item,
    ...(Array.isArray(item.children) ? flattenSidebarItems(item.children) : []),
  ]);

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const MotionBox = motion.create(Box);

const HEADER_META: Record<string, { title: string; subtitle: string }> = {
  "/dashboard/users": { title: "Employees", subtitle: "People directory" },
  "/dashboard/organization": { title: "Organization", subtitle: "Hierarchy & chart" },
  "/dashboard/onboarding": { title: "Onboarding", subtitle: "New hire workflows" },
  "/dashboard/assets": { title: "Assets", subtitle: "Equipment & inventory" },
  "/dashboard/departments": { title: "Departments", subtitle: "Units & leadership" },
  "/dashboard/locations": { title: "Locations", subtitle: "Office sites" },
  "/dashboard/shifts": { title: "Shifts", subtitle: "Rosters & templates" },
  "/dashboard/workforce-policies": { title: "Policies", subtitle: "Workforce rules" },
  "/dashboard/requests": { title: "Requests", subtitle: "Approvals & self-service" },
  "/dashboard/request": { title: "Requests", subtitle: "Approvals & self-service" },
  "/dashboard/request/leave": { title: "Leave Requests", subtitle: "Time off & approvals" },
  "/dashboard/my-leave": { title: "My Leave", subtitle: "Balances & requests" },
  "/dashboard/remote-work": { title: "Remote Work", subtitle: "WFH requests" },
  "/dashboard/my-attendance": { title: "My Attendance", subtitle: "Personal check-ins" },
  "/dashboard/my-payslips": { title: "My Payslips", subtitle: "Salary statements" },
  "/dashboard/attendance": { title: "Attendance", subtitle: "Daily register & reports" },
  "/dashboard/leave-management": { title: "Leave", subtitle: "Policies & requests" },
  "/dashboard/payroll": { title: "Payroll", subtitle: "Runs & compensation" },
  "/dashboard/calendar": { title: "Planner", subtitle: "Events & holidays" },
  "/dashboard/projects": { title: "Projects", subtitle: "Workspace & tasks" },
  "/dashboard/timesheets": { title: "Timesheets", subtitle: "Logged hours" },
  "/dashboard/master-settings": { title: "Master Settings", subtitle: "Catalog configuration" },
  "/dashboard/permissions": { title: "Permissions", subtitle: "Roles & overrides" },
  "/dashboard/company-settings": { title: "Company", subtitle: "Organization settings" },
  "/dashboard/profile": { title: "Theme Studio", subtitle: "Appearance & colors" },
  "/dashboard/profile/documents": { title: "My Documents", subtitle: "Uploaded records" },
  "/dashboard/user-profile": { title: "My Account", subtitle: "Profile & records" },
};

const SIDEBAR_GROUPS = [
  {
    label: "Overview",
    match: [
      "/employee",
      "/dashboard/hr",
      "/dashboard/timesheets",
      "/dashboard/user-profile",
      "/dashboard/calendar",
    ],
  },
  {
    label: "People & Organization",
    match: [
      "/dashboard/users",
      "/dashboard/organization",
      "/dashboard/onboarding",
      "/dashboard/departments",
      "/dashboard/locations",
      "/dashboard/shifts",
      "/dashboard/assets",
      "/dashboard/projects",
    ],
  },
  {
    label: "Time, Leave & Pay",
    match: [
      "/dashboard/workforce-policies",
      "/dashboard/requests",
      "/dashboard/my-attendance",
      "/dashboard/my-payslips",
      "/dashboard/attendance",
      "/dashboard/leave-management",
      "/dashboard/payroll",
    ],
  },
  {
    label: "Company & Info",
    match: [
      "/dashboard/company-settings",
      "/employee/claims",
      "/employee/value-add",
      "/employee/benefits",
    ],
  },
  {
    label: "Administration",
    match: ["/dashboard/master-settings", "/dashboard/permissions"],
  },
];

const HrAdminMobileShell: React.FC<{ children: React.ReactNode }> = observer(({ children }) => {
  const {
    auth: { user, doLogout },
    themeStore: { themeConfig, setThemeConfig },
  } = stores;

  const normalizedRole = normalizeRole(
    user?.effectiveRole || user?.activeMembership?.role || user?.role
  );
  const homeHref = getDefaultAuthenticatedRoute(user) || "/dashboard/hr";
  const isEmployeeOrManager = isEmployeeDashboardRole(normalizedRole);
  const rawPathname = usePathname() || homeHref;
  const pathname = rawPathname.replace(/\/+$/, "") || homeHref;
  const router = useRouter();
  const t = useMobileAppTokens();
  const { colorMode, toggleColorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const sidebarDrawer = useDisclosure();
  const searchSheet = useDisclosure();
  const [globalQuery, setGlobalQuery] = useState("");

  const roles = useMemo(() => {
    const raw = user?.role ? [String(user.role), normalizedRole] : ["user"];
    return Array.from(new Set(raw.filter(Boolean)));
  }, [normalizedRole, user?.role]);

  const sidebarItems = useMemo(() => getSidebarDataByRole(roles, user), [roles, user]);
  const footerItems = useMemo(() => getSidebarFooterDataByRole(roles, user), [roles, user]);

  const dockTabs = useMemo(() => {
    const canViewAttendance = hasPermission(user, PERMISSION_KEYS.VIEW_ATTENDANCE);
    const canViewLeave =
      hasPermission(user, PERMISSION_KEYS.VIEW_LEAVE_REQUESTS) ||
      hasPermission(user, PERMISSION_KEYS.VIEW_WORKFORCE_POLICIES);
    const isAdminOrHr = ["admin", "hradmin", "hr"].includes(normalizedRole);

    if (isAdminOrHr) {
      return [
        {
          key: "home",
          label: "Home",
          icon: FiHome,
          href: homeHref,
          match: (p: string) => p === homeHref || p === "/dashboard/hr" || p === "/dashboard",
        },
        {
          key: "attendance",
          label: "Attend",
          icon: FiCheckSquare,
          href: canViewAttendance ? "/dashboard/attendance" : "/dashboard/my-attendance",
          match: (p: string) =>
            p.startsWith("/dashboard/attendance") || p.startsWith("/dashboard/my-attendance"),
        },
        {
          key: "leave",
          label: canViewLeave ? "Leave" : "Requests",
          icon: FiCalendar,
          href: canViewLeave ? "/dashboard/leave-management" : "/dashboard/requests",
          match: (p: string) =>
            p.startsWith("/dashboard/leave-management") || p.startsWith("/dashboard/requests"),
        },
        {
          key: "team",
          label: "Team",
          icon: FiUsers,
          href: "/dashboard/users",
          match: (p: string) => p.startsWith("/dashboard/users"),
        },
        { key: "more", label: "More", icon: FiGrid },
      ];
    }

    // Employee / Manager / Department Head / Payroll Executive unified 5-tab dock
    return [
      {
        key: "home",
        label: "Home",
        icon: FiHome,
        href: homeHref,
        match: (p: string) => p === homeHref || p === "/employee" || p === "/dashboard",
      },
      {
        key: "attendance",
        label: "Attend",
        icon: canViewAttendance ? FiCheckSquare : FiClock,
        href: canViewAttendance ? "/dashboard/attendance" : "/dashboard/my-attendance",
        match: (p: string) =>
          p.startsWith("/dashboard/my-attendance") || p.startsWith("/dashboard/attendance"),
      },
      {
        key: "requests",
        label: "Requests",
        icon: FiFileText,
        href: "/dashboard/requests",
        match: (p: string) =>
          p.startsWith("/dashboard/requests") ||
          p.startsWith("/dashboard/request") ||
          p.startsWith("/dashboard/my-leave") ||
          p.startsWith("/dashboard/leave-management"),
      },
      {
        key: "fourth",
        label: normalizedRole === "departmenthead" ? "Team" : "Payslips",
        icon: normalizedRole === "departmenthead" ? FiBriefcase : FiCreditCard,
        href:
          normalizedRole === "departmenthead"
            ? "/dashboard/users"
            : "/dashboard/my-payslips",
        match: (p: string) =>
          normalizedRole === "departmenthead"
            ? p.startsWith("/dashboard/users")
            : p.startsWith("/dashboard/my-payslips"),
      },
      { key: "more", label: "More", icon: FiGrid },
    ];
  }, [homeHref, normalizedRole, user]);

  const roleLabel = formatRoleLabel(user?.effectiveRole || user?.role);
  const isHomeRoute =
    pathname === homeHref ||
    pathname === "/dashboard/hr" ||
    pathname === "/employee" ||
    pathname === "/dashboard";
  const headerMeta = HEADER_META[pathname] || { title: roleLabel || "Workspace", subtitle: "Mobile workspace" };
  const companyName = user?.companyDetails?.company_name || "Company";
  const firstName = String(user?.name || roleLabel || "User").split(" ")[0];
  const activeHex = String(themeConfig?.colors?.custom?.light?.primary || t.accent).toUpperCase();

  const isFullBleedRoute = [
    "/employee",
    "/dashboard/hr",
    "/dashboard",
    "/dashboard/users",
    "/dashboard/departments",
    "/dashboard/locations",
    "/dashboard/permissions",
    "/dashboard/profile",
    "/dashboard/user-profile",
  ].includes(pathname);

  const navigate = (href: string) => {
    sidebarDrawer.onClose();
    searchSheet.onClose();
    setGlobalQuery("");
    router.push(href);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onOpenSearch = () => {
      setGlobalQuery("");
      searchSheet.onOpen();
    };
    window.addEventListener("hr-mobile-open-search", onOpenSearch);
    return () => window.removeEventListener("hr-mobile-open-search", onOpenSearch);
  }, [searchSheet]);

  const searchablePages = useMemo(() => {
    const rawItems = [...sidebarItems, ...footerItems];
    const seen = new Set<string>();
    return flattenSidebarItems(rawItems).filter((item: any) => {
      if (!item?.url || seen.has(item.url)) return false;
      if (item.permissionKey && !hasPermission(user, item.permissionKey)) return false;
      seen.add(item.url);
      return true;
    });
  }, [footerItems, sidebarItems, user]);

  const searchResults = useMemo(() => {
    const needle = globalQuery.trim().toLowerCase();
    if (!needle) return searchablePages.slice(0, 8);
    return searchablePages.filter(
      (item: any) =>
        String(item?.name || "").toLowerCase().includes(needle) ||
        String(item?.url || "").toLowerCase().includes(needle)
    );
  }, [globalQuery, searchablePages]);

  const canSearchEmployees = hasPermission(user, PERMISSION_KEYS.VIEW_USERS);

  const headerElevatedBg = isDark
    ? `linear-gradient(180deg, ${hexToRgba(t.accent, 0.12)} 0%, rgba(7, 11, 20, 0.90) 100%)`
    : `linear-gradient(180deg, ${hexToRgba(t.accent, 0.08)} 0%, rgba(255, 255, 255, 0.90) 100%)`;

  useEffect(() => {
    if (!sidebarDrawer.isOpen || typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") sidebarDrawer.onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sidebarDrawer.isOpen, sidebarDrawer.onClose]);

  return (
    <Box bg={t.canvasBg} minH="100dvh" w="full" overflowX="clip" position="relative">
      {/* Subtle Ambient Top Glow */}
      <Box
        position="fixed"
        top={0}
        left={0}
        right={0}
        h="220px"
        pointerEvents="none"
        zIndex={0}
        backgroundImage={`radial-gradient(ellipse 95% 85% at 50% -25%, ${hexToRgba(t.accent, isDark ? 0.28 : 0.14)} 0%, transparent 72%)`}
      />

      {/* Native Sticky Top Bar (Matches Super Admin 1:1) */}
      <Box
        as="header"
        position="sticky"
        top={0}
        zIndex={820}
        pt="var(--safe-area-top, env(safe-area-inset-top, 0px))"
        backgroundImage={isHomeRoute ? headerElevatedBg : undefined}
        bg={isHomeRoute ? undefined : t.glassHeader}
        backdropFilter="blur(24px)"
        sx={{ WebkitBackdropFilter: "blur(24px)" }}
        borderBottomWidth="1px"
        borderColor={isHomeRoute ? hexToRgba(t.accent, isDark ? 0.16 : 0.08) : t.divider}
        boxShadow={
          isHomeRoute
            ? isDark
              ? "0 8px 24px -18px rgba(0, 0, 0, 0.7)"
              : "0 8px 24px -18px rgba(15, 23, 42, 0.14)"
            : "none"
        }
      >
        <Flex
          align="center"
          justify="space-between"
          gap={2}
          h={isHomeRoute ? "68px" : "60px"}
          px={{ base: 3.5, md: 6 }}
          maxW={{ base: "640px", md: "820px", lg: "960px" }}
          mx="auto"
        >
          <Flex align="center" gap={2.5} minW={0} flex="1">
            <IconButton
              aria-label="Open menu sidebar"
              icon={<FiMenu size={20} />}
              onClick={sidebarDrawer.onOpen}
              w="42px"
              h="42px"
              minW="42px"
              borderRadius="14px"
              bg={t.cardBg}
              borderWidth="1px"
              borderColor={t.border}
              boxShadow={t.cardShadow}
              color={t.heading}
              flexShrink={0}
              _active={{ transform: "scale(0.92)" }}
              transition="transform 0.14s ease"
            />
            {isHomeRoute ? (
              <Box minW={0} flex="1">
                <Text
                  fontSize="16.5px"
                  fontWeight="800"
                  color={t.heading}
                  letterSpacing="-0.025em"
                  lineHeight="1.15"
                  noOfLines={1}
                >
                  {getGreeting()}, {firstName}
                </Text>
                <Flex
                  align="center"
                  gap={1.5}
                  mt="3px"
                  px={2}
                  py="2px"
                  ml="-2px"
                  borderRadius="full"
                  bg={hexToRgba(t.accent, isDark ? 0.16 : 0.08)}
                  maxW="fit-content"
                >
                  <Box w="6px" h="6px" borderRadius="full" bg="green.400" flexShrink={0} />
                  <Text
                    fontSize="11px"
                    fontWeight="700"
                    color={t.accentSoftText}
                    noOfLines={1}
                    maxW={{ base: "152px", sm: "240px" }}
                  >
                    {companyName}
                  </Text>
                </Flex>
              </Box>
            ) : (
              <Box minW={0} flex="1">
                <Text
                  fontSize="17px"
                  fontWeight="800"
                  color={t.heading}
                  letterSpacing="-0.025em"
                  lineHeight="1.15"
                  noOfLines={1}
                >
                  {headerMeta.title}
                </Text>
                <Text fontSize="11px" fontWeight="600" color={t.muted} noOfLines={1} mt="1px">
                  {headerMeta.subtitle}
                </Text>
              </Box>
            )}
          </Flex>

          <Flex align="center" gap={2} flexShrink={0}>
            <IconButton
              aria-label="Quick search pages and employees"
              icon={<FiSearch size={18} />}
              onClick={() => {
                setGlobalQuery("");
                searchSheet.onOpen();
              }}
              w="42px"
              h="42px"
              minW="42px"
              borderRadius="14px"
              bg={t.cardBg}
              borderWidth="1px"
              borderColor={t.border}
              boxShadow={t.cardShadow}
              color={t.heading}
              _active={{ transform: "scale(0.92)" }}
              transition="transform 0.14s ease"
            />
            <HeaderNotification />
          </Flex>
        </Flex>
      </Box>

      {/* Page Body */}
      <Box
        data-hr-mobile-app="true"
        position="relative"
        zIndex={1}
        w="full"
        minW={0}
        maxW={isFullBleedRoute ? undefined : { base: "640px", md: "820px", lg: "960px" }}
        mx={isFullBleedRoute ? undefined : "auto"}
        px={isFullBleedRoute ? 0 : { base: 4, md: 6 }}
        pt={isFullBleedRoute ? 0 : 3}
        pb={isFullBleedRoute ? 0 : "calc(98px + env(safe-area-inset-bottom, 0px))"}
      >
        {children}
      </Box>

      {/* Floating Glass Bottom Dock */}
      <Box
        as="nav"
        aria-label="Mobile app navigation"
        position="fixed"
        left={3}
        right={3}
        bottom="max(env(safe-area-inset-bottom, 0px), 10px)"
        zIndex={890}
        maxW="500px"
        mx="auto"
      >
        <Flex
          align="center"
          justify="space-between"
          bg={t.dockBg}
          backdropFilter="blur(24px)"
          sx={{ WebkitBackdropFilter: "blur(24px)" }}
          borderWidth="1px"
          borderColor={t.dockBorder}
          borderRadius="24px"
          boxShadow={t.dockShadow}
          px={2}
          py="7px"
          gap={1}
        >
          {dockTabs.map((item) => {
            const isActive = item.match ? item.match(pathname) : sidebarDrawer.isOpen;
            return (
              <Flex
                key={item.key}
                as="button"
                type="button"
                aria-current={item.href && isActive ? "page" : undefined}
                aria-label={item.label}
                position="relative"
                flex="1"
                direction="column"
                align="center"
                justify="center"
                h="50px"
                borderRadius="18px"
                onClick={() => {
                  if (item.href) router.push(item.href);
                  else sidebarDrawer.onOpen();
                }}
                _active={{ transform: "scale(0.93)" }}
                transition="transform 0.14s ease"
                zIndex={1}
              >
                {isActive && (
                  <MotionBox
                    layoutId={isEmployeeOrManager ? "emp-mobile-dock-pill" : "hr-mobile-dock-pill"}
                    transition={{ type: "spring", stiffness: 520, damping: 36 }}
                    position="absolute"
                    inset={0}
                    borderRadius="18px"
                    bg={t.accentSoftBg}
                    zIndex={-1}
                  />
                )}
                <Icon
                  as={item.icon}
                  boxSize="20px"
                  strokeWidth={isActive ? 2.4 : 2}
                  color={isActive ? t.accentSoftText : t.muted}
                />
                <Text
                  mt="3px"
                  fontSize="10px"
                  fontWeight={isActive ? "800" : "600"}
                  color={isActive ? t.accentSoftText : t.muted}
                  lineHeight="1"
                  noOfLines={1}
                >
                  {item.label}
                </Text>
              </Flex>
            );
          })}
        </Flex>
      </Box>

      {/* Slide-out Native HR Admin Sidebar Drawer */}
      <Drawer
        isOpen={sidebarDrawer.isOpen}
        placement="left"
        onClose={sidebarDrawer.onClose}
        closeOnEsc={true}
        autoFocus={false}
      >
        <DrawerOverlay backdropFilter="blur(6px)" bg="blackAlpha.500" />
        <DrawerContent
          bg={t.cardBg}
          position="fixed"
          top={0}
          left={0}
          bottom={0}
          maxW="312px"
          w="85vw"
          h="100dvh"
          maxH="100dvh"
          m={0}
          borderRightRadius="28px"
          borderRightWidth="1px"
          borderColor={t.border}
          boxShadow="20px 0 48px rgba(0, 0, 0, 0.28)"
          overflow="hidden"
          display="flex"
          flexDirection="column"
        >
          {/* Brand + User Header */}
          <Box
            px={4}
            pt="max(var(--safe-area-top, env(safe-area-inset-top, 0px)), 18px)"
            pb={4}
            backgroundImage={t.heroGradient}
            color="white"
            flexShrink={0}
          >
            <Flex align="center" justify="space-between" gap={2} mb={3.5}>
              <Flex align="center" gap={2.5} minW={0}>
                <Flex
                  w="38px"
                  h="38px"
                  borderRadius="12px"
                  bg="rgba(255,255,255,0.2)"
                  align="center"
                  justify="center"
                  fontSize="14px"
                  fontWeight="800"
                  flexShrink={0}
                >
                  {companyName.slice(0, 2).toUpperCase()}
                </Flex>
                <Box minW={0}>
                  <Text fontSize="15px" fontWeight="800" lineHeight="1.15" noOfLines={1}>
                    {companyName}
                  </Text>
                  <Text fontSize="10px" fontWeight="700" color="whiteAlpha.700" letterSpacing="0.06em" textTransform="uppercase">
                    {roleLabel}
                  </Text>
                </Box>
              </Flex>
              <IconButton
                aria-label="Close sidebar"
                icon={<FiX size={18} />}
                onClick={sidebarDrawer.onClose}
                w="34px"
                h="34px"
                minW="34px"
                borderRadius="full"
                bg="rgba(255,255,255,0.16)"
                color="white"
                _hover={{ bg: "rgba(255,255,255,0.26)" }}
                _active={{ transform: "scale(0.92)" }}
              />
            </Flex>

            <Flex
              as="button"
              type="button"
              w="full"
              textAlign="left"
              align="center"
              gap={3}
              p={2.5}
              borderRadius="16px"
              bg="rgba(255,255,255,0.12)"
              borderWidth="1px"
              borderColor="rgba(255,255,255,0.18)"
              onClick={() => navigate("/dashboard/user-profile")}
              _active={{ transform: "scale(0.98)" }}
            >
              <PrivateAvatar
                src={user?.pic?.url || undefined}
                name={user?.name || roleLabel}
                size="sm"
                w="38px"
                h="38px"
                borderRadius="12px"
                bg="rgba(255,255,255,0.22)"
                color="white"
                fontWeight="800"
                flexShrink={0}
              />
              <Box flex="1" minW={0}>
                <Text fontSize="13.5px" fontWeight="800" noOfLines={1}>
                  {user?.name || roleLabel}
                </Text>
                <Text fontSize="11px" color="whiteAlpha.800" noOfLines={1}>
                  {user?.username || ""}
                </Text>
              </Box>
              <Icon as={FiChevronRight} boxSize="16px" color="whiteAlpha.700" flexShrink={0} />
            </Flex>
          </Box>

          {/* Scrollable Grouped Menu */}
          <DrawerBody
            px={3}
            py={4}
            flex="1 1 auto"
            minH={0}
            overflowY="auto"
            sx={{
              WebkitOverflowScrolling: "touch",
              scrollbarWidth: "none",
              "&::-webkit-scrollbar": { display: "none" },
            }}
          >
            <VStack align="stretch" spacing={4}>
              {SIDEBAR_GROUPS.map((group) => {
                const seenUrls = new Set<string>();
                const items = sidebarItems.filter((item) => {
                  if (!group.match.includes(item.url) || seenUrls.has(item.url)) return false;
                  seenUrls.add(item.url);
                  return true;
                });
                if (!items.length) return null;
                return (
                  <Box key={group.label}>
                    <Text
                      fontSize="10px"
                      fontWeight="800"
                      color={t.muted}
                      textTransform="uppercase"
                      letterSpacing="0.08em"
                      px={2}
                      mb={1.5}
                    >
                      {group.label}
                    </Text>
                    <VStack align="stretch" spacing={0.5}>
                      {items.map((item) => {
                        const active = pathname === item.url || (item.url !== "/dashboard" && pathname.startsWith(`${item.url}/`));
                        return (
                          <Flex
                            key={item.id}
                            as="button"
                            type="button"
                            w="full"
                            textAlign="left"
                            align="center"
                            gap={3}
                            px={3}
                            py={2}
                            minH="44px"
                            borderRadius="13px"
                            bg={active ? t.accentSoftBg : "transparent"}
                            color={active ? t.accentSoftText : t.heading}
                            _active={{ bg: t.pressedBg, transform: "scale(0.985)" }}
                            transition="all 0.12s ease"
                            onClick={() => navigate(item.url)}
                          >
                            <Flex
                              w="32px"
                              h="32px"
                              borderRadius="10px"
                              bg={active ? t.accent : t.subtleBg}
                              color={active ? "white" : t.muted}
                              align="center"
                              justify="center"
                              flexShrink={0}
                            >
                              <Icon as={item.icon.type} boxSize="16px" />
                            </Flex>
                            <Text flex="1" fontSize="13.5px" fontWeight={active ? "800" : "600"} noOfLines={1}>
                              {item.name}
                            </Text>
                            {active && <Box w="6px" h="6px" borderRadius="full" bg={t.accent} flexShrink={0} />}
                          </Flex>
                        );
                      })}
                    </VStack>
                  </Box>
                );
              })}

              {(() => {
                const groupedUrls = new Set(SIDEBAR_GROUPS.flatMap((g) => g.match));
                const dedupedFooterItems = footerItems.filter((item) => !groupedUrls.has(item.url));
                if (!dedupedFooterItems.length) return null;
                return (
                <Box>
                  <Text
                    fontSize="10px"
                    fontWeight="800"
                    color={t.muted}
                    textTransform="uppercase"
                    letterSpacing="0.08em"
                    px={2}
                    mb={1.5}
                  >
                    Preferences
                  </Text>
                  <VStack align="stretch" spacing={0.5}>
                    {dedupedFooterItems.map((item) => {
                      const active = pathname === item.url;
                      return (
                        <Flex
                          key={item.id}
                          as="button"
                          type="button"
                          w="full"
                          textAlign="left"
                          align="center"
                          gap={3}
                          px={3}
                          py={2}
                          minH="44px"
                          borderRadius="13px"
                          bg={active ? t.accentSoftBg : "transparent"}
                          color={active ? t.accentSoftText : t.heading}
                          _active={{ bg: t.pressedBg }}
                          onClick={() => navigate(item.url)}
                        >
                          <Flex
                            w="32px"
                            h="32px"
                            borderRadius="10px"
                            bg={active ? t.accent : t.subtleBg}
                            color={active ? "white" : t.muted}
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Icon as={item.icon.type} boxSize="16px" />
                          </Flex>
                          <Text flex="1" fontSize="13.5px" fontWeight={active ? "800" : "600"} noOfLines={1}>
                            {item.name}
                          </Text>
                        </Flex>
                      );
                    })}
                  </VStack>
                </Box>
                );
              })()}

              {/* Quick Theme Controls */}
              <Box bg={t.subtleBg} borderRadius="18px" p={3} borderWidth="1px" borderColor={t.border}>
                <SimpleGrid columns={2} spacing={1.5} mb={2.5}>
                  <Button
                    h="36px"
                    borderRadius="12px"
                    leftIcon={<FiSun size={14} />}
                    bg={!isDark ? t.cardElevatedBg : "transparent"}
                    color={!isDark ? t.heading : t.muted}
                    boxShadow={!isDark ? "sm" : "none"}
                    fontSize="12px"
                    fontWeight="700"
                    onClick={() => { if (isDark) toggleColorMode(); }}
                  >
                    Light
                  </Button>
                  <Button
                    h="36px"
                    borderRadius="12px"
                    leftIcon={<FiMoon size={14} />}
                    bg={isDark ? t.cardElevatedBg : "transparent"}
                    color={isDark ? t.heading : t.muted}
                    boxShadow={isDark ? "sm" : "none"}
                    fontSize="12px"
                    fontWeight="700"
                    onClick={() => { if (!isDark) toggleColorMode(); }}
                  >
                    Dark
                  </Button>
                </SimpleGrid>
                <SimpleGrid columns={4} spacing={2}>
                  {THEME_COLOR_SWATCHES.map((swatch) => {
                    const selected = activeHex === swatch.code;
                    return (
                      <Box
                        key={swatch.code}
                        as="button"
                        type="button"
                        aria-label={`Set theme color to ${swatch.name}`}
                        aria-pressed={selected}
                        h="34px"
                        borderRadius="10px"
                        bg={swatch.code}
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                        boxShadow={selected ? `0 0 0 2px ${t.cardBg}, 0 0 0 4px ${swatch.code}` : "none"}
                        onClick={() => setThemeConfig("colors.custom.light.primary", swatch.code)}
                      >
                        {selected && <FaCheck color="white" size={11} />}
                      </Box>
                    );
                  })}
                </SimpleGrid>
              </Box>
            </VStack>
          </DrawerBody>

          {/* Footer Sign Out */}
          <Box
            px={3.5}
            pt={3}
            pb="max(env(safe-area-inset-bottom, 0px), 16px)"
            borderTopWidth="1px"
            borderColor={t.divider}
            flexShrink={0}
          >
            <Button
              w="full"
              h="44px"
              borderRadius="14px"
              bg="rgba(239, 68, 68, 0.12)"
              color="red.500"
              leftIcon={<FiLogOut size={16} />}
              fontSize="13.5px"
              fontWeight="800"
              _hover={{ bg: "rgba(239, 68, 68, 0.18)" }}
              _active={{ transform: "scale(0.97)" }}
              onClick={() => {
                sidebarDrawer.onClose();
                doLogout();
                router.push(authentication.login);
              }}
            >
              Sign Out
            </Button>
          </Box>
        </DrawerContent>
      </Drawer>

      {/* Unified Quick Search Bottom Sheet (Pages + Employee Directory Shortcut) */}
      <MobileBottomSheetModal
        isOpen={searchSheet.isOpen}
        onClose={() => {
          setGlobalQuery("");
          searchSheet.onClose();
        }}
        title="Quick Search"
        subtitle="Jump to any page or search employees"
        maxH="88dvh"
      >
        <VStack align="stretch" spacing={4}>
          <MobileSearchBar
            value={globalQuery}
            onChange={setGlobalQuery}
            placeholder="Search pages, modules..."
          />

          {canSearchEmployees && globalQuery.trim() && (
            <MobileListGroup>
              <MobileListRow
                icon={FiUsers}
                title={`Search employees for "${globalQuery.trim()}"`}
                subtitle="Open directory filtered by your query"
                trailing={<Icon as={FiArrowUpRight} boxSize="16px" color={t.muted} />}
                onClick={() =>
                  navigate(`/dashboard/users?search=${encodeURIComponent(globalQuery.trim())}`)
                }
              />
            </MobileListGroup>
          )}

          {searchResults.length > 0 ? (
            <Box>
              <MobileSectionHeader
                title={globalQuery.trim() ? "Matching Pages" : "Quick Jump"}
                count={searchResults.length}
                mb={2}
              />
              <MobileListGroup>
                {searchResults.map((item: any) => (
                  <MobileListRow
                    key={`${item.id}-${item.url}`}
                    leading={
                      <Flex
                        w="38px"
                        h="38px"
                        borderRadius="12px"
                        bg={t.accentSoftBg}
                        color={t.accentSoftText}
                        align="center"
                        justify="center"
                        fontSize="17px"
                      >
                        {item.icon}
                      </Flex>
                    }
                    title={item.name}
                    subtitle={item.url}
                    trailing={
                      pathname === item.url ? (
                        <Badge
                          colorScheme="blue"
                          variant="subtle"
                          borderRadius="full"
                          px={2}
                          py="2px"
                          fontSize="9.5px"
                          fontWeight="800"
                        >
                          Open
                        </Badge>
                      ) : (
                        <Icon as={FiArrowUpRight} boxSize="16px" color={t.muted} />
                      )
                    }
                    onClick={() => navigate(item.url)}
                  />
                ))}
              </MobileListGroup>
            </Box>
          ) : (
            <Box py={10} textAlign="center">
              <Flex
                w="52px"
                h="52px"
                borderRadius="18px"
                bg={t.subtleBg}
                color={t.muted}
                align="center"
                justify="center"
                mx="auto"
                mb={3}
              >
                <Icon as={FiSearch} boxSize="22px" />
              </Flex>
              <Text fontSize="14px" fontWeight="800" color={t.heading}>
                No pages found
              </Text>
              <Text fontSize="12.5px" color={t.muted} mt={1}>
                No workspace matches &ldquo;{globalQuery.trim()}&rdquo;
              </Text>
            </Box>
          )}
        </VStack>
      </MobileBottomSheetModal>

      <ThemeChangeContainer />
    </Box>
  );
});

export default HrAdminMobileShell;
