"use client";

import React, { useEffect, useMemo } from "react";
import {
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
  FiCalendar,
  FiCheckSquare,
  FiChevronRight,
  FiGrid,
  FiHome,
  FiLogOut,
  FiMenu,
  FiMoon,
  FiSun,
  FiUsers,
  FiX,
} from "react-icons/fi";
import stores from "@/app/store/stores";
import { authentication } from "@/app/config/utils/routes";
import { formatRoleLabel } from "@/app/config/utils/roleAccess";
import { THEME_COLOR_SWATCHES, hexToRgba } from "@/app/theme/theme";
import {
  getSidebarDataByRole,
  getSidebarFooterDataByRole,
} from "@/app/layouts/dashboardLayout/SidebarLayout/utils/SidebarItems";
import HeaderNotification from "@/app/layouts/dashboardLayout/HeaderLayout/component/HeaderNavbar/HeaderNotification/HeaderNotification";
import ThemeChangeContainer from "@/app/component/common/ThemeChangeContainer/ThemeChangeContainer";
import { useMobileAppTokens } from "@/app/component/superadmin/mobile/MobilePrimitives";

const MotionBox = motion.create(Box);

const DOCK_TABS = [
  {
    key: "home",
    label: "Home",
    icon: FiHome,
    href: "/dashboard/hr",
    match: (p: string) => p === "/dashboard/hr" || p === "/dashboard",
  },
  {
    key: "attendance",
    label: "Attend",
    icon: FiCheckSquare,
    href: "/dashboard/attendance",
    match: (p: string) => p.startsWith("/dashboard/attendance") || p.startsWith("/dashboard/my-attendance"),
  },
  {
    key: "leave",
    label: "Leave",
    icon: FiCalendar,
    href: "/dashboard/leave-management",
    match: (p: string) => p.startsWith("/dashboard/leave-management") || p.startsWith("/dashboard/requests"),
  },
  {
    key: "team",
    label: "Team",
    icon: FiUsers,
    href: "/dashboard/users",
    match: (p: string) => p.startsWith("/dashboard/users"),
  },
  {
    key: "more",
    label: "More",
    icon: FiGrid,
  },
];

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
  "/dashboard/user-profile": { title: "My Account", subtitle: "Profile & records" },
};

const SIDEBAR_GROUPS = [
  {
    label: "Overview",
    match: ["/dashboard/hr", "/dashboard/timesheets", "/dashboard/user-profile", "/dashboard/calendar"],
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
    label: "Administration",
    match: ["/dashboard/master-settings", "/dashboard/permissions"],
  },
];

const HrAdminMobileShell: React.FC<{ children: React.ReactNode }> = observer(({ children }) => {
  const rawPathname = usePathname() || "/dashboard/hr";
  const pathname = rawPathname.replace(/\/+$/, "") || "/dashboard/hr";
  const router = useRouter();
  const t = useMobileAppTokens();
  const { colorMode, toggleColorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const sidebarDrawer = useDisclosure();

  const {
    auth: { user, doLogout },
    themeStore: { themeConfig, setThemeConfig },
  } = stores;

  const roles = useMemo(() => {
    const raw = user?.role ? [String(user.role), String(user.role).toLowerCase()] : ["hradmin"];
    return Array.from(new Set(raw));
  }, [user?.role]);

  const sidebarItems = useMemo(() => getSidebarDataByRole(roles, user), [roles, user]);
  const footerItems = useMemo(() => getSidebarFooterDataByRole(roles, user), [roles, user]);

  const isHomeRoute = pathname === "/dashboard/hr" || pathname === "/dashboard";
  const headerMeta = HEADER_META[pathname] || { title: "HR Admin", subtitle: "Workspace" };
  const companyName = user?.companyDetails?.company_name || "Company";
  const firstName = String(user?.name || "HR Admin").split(" ")[0];
  const activeHex = String(themeConfig?.colors?.custom?.light?.primary || t.accent).toUpperCase();

  const isFullBleedRoute = [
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
    router.push(href);
  };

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
      {/* Subtle Ambient Top Tint */}
      <Box
        position="fixed"
        top={0}
        left={0}
        right={0}
        h="180px"
        pointerEvents="none"
        zIndex={0}
        backgroundImage={`radial-gradient(ellipse 90% 80% at 50% -20%, ${hexToRgba(t.accent, isDark ? 0.22 : 0.11)} 0%, transparent 72%)`}
      />

      {/* Native Sticky Top Bar */}
      <Box
        as="header"
        position="sticky"
        top={0}
        zIndex={820}
        pt="var(--safe-area-top, env(safe-area-inset-top, 0px))"
        bg={t.glassHeader}
        backdropFilter="blur(20px)"
        sx={{ WebkitBackdropFilter: "blur(20px)" }}
        borderBottomWidth={isHomeRoute ? "0px" : "1px"}
        borderColor={t.divider}
      >
        <Flex
          align="center"
          justify="space-between"
          gap={2.5}
          h={isHomeRoute ? "62px" : "58px"}
          px={4}
          maxW="640px"
          mx="auto"
        >
          <Flex align="center" gap={2.5} minW={0} flex="1">
            <IconButton
              aria-label="Open menu sidebar"
              icon={<FiMenu size={20} />}
              onClick={sidebarDrawer.onOpen}
              w="40px"
              h="40px"
              minW="40px"
              borderRadius="13px"
              bg={t.cardBg}
              borderWidth="1px"
              borderColor={t.border}
              boxShadow={t.cardShadow}
              color={t.heading}
              flexShrink={0}
              _active={{ transform: "scale(0.93)" }}
              transition="transform 0.14s ease"
            />
            {isHomeRoute ? (
              <Box minW={0} flex="1">
                <Text fontSize="11px" fontWeight="600" color={t.muted} lineHeight="1.15" noOfLines={1}>
                  Welcome back
                </Text>
                <Text
                  fontSize="16px"
                  fontWeight="800"
                  color={t.heading}
                  letterSpacing="-0.025em"
                  lineHeight="1.2"
                  noOfLines={1}
                >
                  {firstName}
                </Text>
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
            {isHomeRoute && (
              <Flex
                align="center"
                gap={1.5}
                h="34px"
                px={2.5}
                borderRadius="full"
                bg={t.cardBg}
                borderWidth="1px"
                borderColor={t.border}
                boxShadow={t.cardShadow}
                maxW="126px"
              >
                <Box w="7px" h="7px" borderRadius="full" bg="green.400" flexShrink={0} />
                <Text fontSize="11px" fontWeight="700" color={t.heading} noOfLines={1}>
                  {companyName}
                </Text>
              </Flex>
            )}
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
        px={isFullBleedRoute ? 0 : 4}
        pt={isFullBleedRoute ? 0 : 3}
        pb={isFullBleedRoute ? 0 : "calc(98px + env(safe-area-inset-bottom, 0px))"}
      >
        {children}
      </Box>

      {/* Floating Glass Bottom Dock */}
      <Box
        as="nav"
        aria-label="HR Admin mobile navigation"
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
          {DOCK_TABS.map((item) => {
            const isActive = item.match ? item.match(pathname) : sidebarDrawer.isOpen;
            return (
              <Flex
                key={item.key}
                as="button"
                type="button"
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
                    layoutId="hr-mobile-dock-pill"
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
                    {formatRoleLabel(user?.role)}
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
                name={user?.name || "HR Admin"}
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
                  {user?.name || "HR Admin"}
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
                const items = sidebarItems.filter((item) => group.match.includes(item.url));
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

              {footerItems.length > 0 && (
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
                    {footerItems.map((item) => {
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
              )}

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
                        h="28px"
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

      <ThemeChangeContainer />
    </Box>
  );
});

export default HrAdminMobileShell;
