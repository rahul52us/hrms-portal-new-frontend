"use client";

import { Box, Flex, IconButton, Text, useColorModeValue, useTheme } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { usePathname, useSearchParams } from "next/navigation";
import { BiLeftArrowAlt, BiRightArrowAlt } from "react-icons/bi";
import { FiMenu } from "react-icons/fi";
import stores from "../../../../../store/stores";
import SearchBar from "../HeaderNavbar/SearchBar/SearchBar";

const ROUTE_LABELS: Record<string, string> = {
  "/employee": "My Dashboard",
  "/dashboard": "Platform Overview",
  "/dashboard/company-settings": "Company Settings",
  "/dashboard/remote-work": "Remote Work",
  "/dashboard/companies": "Companies Directory",
  "/dashboard/admins": "Companies Directory",
  "/dashboard/permissions": "Permissions Matrix",
  "/dashboard/notifications": "Notifications Studio",
  "/dashboard/profile": "Theme Studio",
  "/dashboard/user-profile": "Account Profile",
  "/dashboard/hr": "HR Dashboard",
  "/dashboard/users": "Employee Directory",
  "/dashboard/timesheets": "Timesheets",
  "/dashboard/organization": "Organization",
  "/dashboard/onboarding": "Onboarding",
  "/dashboard/assets": "Assets",
  "/dashboard/departments": "Departments",
  "/dashboard/locations": "Locations",
  "/dashboard/shifts": "Shifts",
  "/dashboard/workforce-policies": "Workforce Policies",
  "/dashboard/requests": "Requests",
  "/dashboard/my-attendance": "My Attendance",
  "/dashboard/my-leave": "My Leave",
  "/dashboard/my-payslips": "My Payslips",
  "/dashboard/attendance": "Attendance",
  "/dashboard/leave-management": "Leave Management",
  "/dashboard/payroll": "Payroll",
  "/dashboard/calendar": "Planner",
  "/dashboard/projects": "Projects",
  "/dashboard/master-settings": "Master Settings",
};

const formatRouteFallback = (pathname?: string | null) => {
  if (!pathname) return "Workspace";
  const last = pathname.split("/").filter(Boolean).pop();
  if (!last || last === "dashboard") return "Dashboard";
  return last
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
};

const HeaderLogo = observer(() => {
  const rawPathname = usePathname();
  const searchParams = useSearchParams();
  const pathname = rawPathname ? rawPathname.replace(/\/+$/, "") || "/" : null;
  const theme = useTheme();
  const brandScale = (theme.colors?.brand || {}) as Record<number, string>;
  const brandDotColor = brandScale[500] || "#2563EB";
  const toggleBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const toggleColor = useColorModeValue("gray.700", "gray.100");
  const toggleBorder = useColorModeValue("gray.200", "whiteAlpha.200");
  const toggleHoverBg = useColorModeValue("blue.50", "whiteAlpha.200");
  const toggleHoverColor = useColorModeValue("blue.600", "blue.300");
  const contextBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const contextColor = useColorModeValue("gray.700", "gray.200");
  const contextBorder = useColorModeValue("gray.200", "whiteAlpha.150");

  const {
    layout: { fullScreenMode, openDashSidebarFun, isCallapse, setOpenMobileSideDrawer },
    companyStore,
  } = stores;
  const companyParam =
    pathname === "/dashboard/admins" || pathname === "/dashboard/companies"
      ? searchParams?.get("company") || ""
      : "";
  const activeCompanyName = (() => {
    if (!companyParam) return "";
    const companies = companyStore?.companies?.data || [];
    const match = companies.find(
      (c: any) =>
        String(c?._id || "") === companyParam ||
        String(c?.tenantSlug || "") === companyParam
    );
    return match?.company_name || "";
  })();
  const routeLabel =
    activeCompanyName ||
    (pathname && ROUTE_LABELS[pathname]) ||
    formatRouteFallback(pathname);

  return (
    <Flex width="100%" minW={0} alignItems="center" gap={{ base: 2.5, md: 3 }}>
      <IconButton
        display={{ base: "inline-flex", xl: "none" }}
        aria-label="Open navigation"
        icon={<FiMenu size={20} />}
        onClick={() => setOpenMobileSideDrawer(true)}
        isRound
        bg={toggleBg}
        color={toggleColor}
        border="1px solid"
        borderColor={toggleBorder}
        w="40px"
        h="40px"
        minW="40px"
        flexShrink={0}
        _hover={{ bg: toggleHoverBg, color: toggleHoverColor }}
        _active={{ transform: "scale(0.95)" }}
        transition="all 0.18s ease"
      />

      <Flex display={{ base: "none", xl: "flex" }} alignItems="center" flexShrink={0}>
        {/* Sidebar collapse/expand toggle */}
        <IconButton
          aria-label="Toggle sidebar"
          icon={
            isCallapse ? (
              <BiRightArrowAlt fontSize={20} />
            ) : (
              <BiLeftArrowAlt fontSize={20} />
            )
          }
          onClick={() => openDashSidebarFun()}
          isRound
          bg={toggleBg}
          color={toggleColor}
          border="1px solid"
          borderColor={toggleBorder}
          fontSize="lg"
          w={{ xl: "38px", "2xl": "40px" }}
          h={{ xl: "38px", "2xl": "40px" }}
          minW={{ xl: "38px", "2xl": "40px" }}
          _hover={{ bg: toggleHoverBg, color: toggleHoverColor, transform: "scale(1.04)" }}
          _active={{ transform: "scale(0.97)" }}
          transition="all 0.2s ease"
          sx={{ marginRight: "0.75rem" }}
        />

        {/* Fullscreen toggle — kept hidden as per original */}
        <IconButton
          aria-label="open the drawer button"
          icon={
            fullScreenMode ? (
              <BiRightArrowAlt fontSize={20} />
            ) : (
              <BiLeftArrowAlt fontSize={20} />
            )
          }
          onClick={() => openDashSidebarFun()}
          isRound
          bg="gray.700"
          color="white"
          fontSize="xl"
          w="40px"
          h="40px"
          minW="40px"
          _hover={{ bg: "blue.500", transform: "scale(1.05)" }}
          _active={{ bg: "blue.600", transform: "scale(0.97)" }}
          transition="all 0.2s ease"
          sx={{ marginRight: "1rem", marginTop: "2px" }}
          display="none"
        />
      </Flex>

      <Text
        display={{ base: "block", lg: "none" }}
        fontSize={{ base: "15px", sm: "16px" }}
        fontWeight="800"
        letterSpacing="-0.02em"
        color={contextColor}
        noOfLines={1}
        minW={0}
        flex={{ base: "1", md: "0 1 auto" }}
      >
        {routeLabel}
      </Text>

      <Box
        display={{ base: "none", lg: "flex" }}
        alignItems="center"
        gap={2}
        px={3.5}
        py={1.5}
        borderRadius="full"
        bg={contextBg}
        borderWidth="1px"
        borderColor={contextBorder}
        flexShrink={0}
      >
        <Box w="7px" h="7px" borderRadius="full" bg={brandDotColor} />
        <Text fontSize="xs" fontWeight="700" color={contextColor} whiteSpace="nowrap">
          {routeLabel}
        </Text>
      </Box>

      <Box display={{ base: "none", md: "block" }} flex="1" minW={0} maxW="360px">
        <SearchBar />
      </Box>
    </Flex>
  );
});

export default HeaderLogo;
