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
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  FiArrowUpRight,
  FiBell,
  FiBriefcase,
  FiCheck,
  FiChevronDown,
  FiChevronRight,
  FiGrid,
  FiHome,
  FiLogOut,
  FiMenu,
  FiMoon,
  FiSearch,
  FiShield,
  FiSliders,
  FiSun,
  FiUser,
  FiX,
} from "react-icons/fi";
import { FaCheck } from "react-icons/fa";
import stores from "@/app/store/stores";
import { authentication } from "@/app/config/utils/routes";
import { hasPermission } from "@/app/config/utils/permissions";
import {
  getSidebarDataByRole,
  getSidebarFooterDataByRole,
} from "@/app/layouts/dashboardLayout/SidebarLayout/utils/SidebarItems";
import { THEME_COLOR_SWATCHES, hexToRgba } from "@/app/theme/theme";
import HeaderNotification from "@/app/layouts/dashboardLayout/HeaderLayout/component/HeaderNavbar/HeaderNotification/HeaderNotification";
import ThemeChangeContainer from "@/app/component/common/ThemeChangeContainer/ThemeChangeContainer";
import {
  MobileBottomSheetModal,
  MobileListGroup,
  MobileListRow,
  MobileSearchBar,
  MobileSectionHeader,
  useMobileAppTokens,
} from "./MobilePrimitives";

const MotionBox = motion.create(Box);

const TAB_ITEMS = [
  { key: "home", label: "Home", icon: FiHome, href: "/dashboard", match: (p: string) => p === "/dashboard" },
  { key: "companies", label: "Companies", icon: FiBriefcase, href: "/dashboard/companies", match: (p: string) => p.startsWith("/dashboard/companies") || p.startsWith("/dashboard/admins") },
  { key: "access", label: "Access", icon: FiShield, href: "/dashboard/permissions", match: (p: string) => p.startsWith("/dashboard/permissions") },
  { key: "alerts", label: "Notify", icon: FiBell, href: "/dashboard/notifications", match: (p: string) => p.startsWith("/dashboard/notifications") },
  { key: "more", label: "More", icon: FiGrid },
];

const SIDEBAR_NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", subtitle: "Platform overview", icon: FiHome, href: "/dashboard", match: (p: string) => p === "/dashboard" },
  { key: "companies", label: "Companies", subtitle: "Tenants & admins", icon: FiBriefcase, href: "/dashboard/companies", match: (p: string) => p.startsWith("/dashboard/companies") || p.startsWith("/dashboard/admins") },
  { key: "permissions", label: "Permissions", subtitle: "Roles & overrides", icon: FiShield, href: "/dashboard/permissions", match: (p: string) => p.startsWith("/dashboard/permissions") },
  { key: "notifications", label: "Notifications", subtitle: "Email broadcasts", icon: FiBell, href: "/dashboard/notifications", match: (p: string) => p.startsWith("/dashboard/notifications") },
  { key: "theme", label: "Theme Studio", subtitle: "Colors & dark mode", icon: FiSliders, href: "/dashboard/profile", match: (p: string) => p.startsWith("/dashboard/profile") },
  { key: "account", label: "My Account", subtitle: "Super Admin profile", icon: FiUser, href: "/dashboard/user-profile", match: (p: string) => p.startsWith("/dashboard/user-profile") },
];

const HEADER_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/dashboard/companies": { title: "Companies", subtitle: "Tenant directory" },
  "/dashboard/admins": { title: "Companies", subtitle: "Tenant directory" },
  "/dashboard/permissions": { title: "Access Control", subtitle: "Roles & permissions" },
  "/dashboard/notifications": { title: "Notifications", subtitle: "Company broadcasts" },
  "/dashboard/profile": { title: "Theme Studio", subtitle: "Appearance & branding" },
  "/dashboard/user-profile": { title: "My Account", subtitle: "Super Admin profile" },
};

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

const SuperadminMobileShell: React.FC<{ children: React.ReactNode }> = observer(({ children }) => {
  const rawPathname = usePathname() || "/dashboard";
  const pathname = rawPathname.replace(/\/+$/, "") || "/dashboard";
  const searchParams = useSearchParams();
  const router = useRouter();
  const t = useMobileAppTokens();
  const { colorMode, toggleColorMode } = useColorMode();
  const isDark = colorMode === "dark";

  const {
    auth: { user, doLogout },
    companyStore,
    themeStore: { themeConfig, setThemeConfig },
  } = stores;

  const moreSheet = useDisclosure();
  const companySheet = useDisclosure();
  const searchSheet = useDisclosure();
  const [companyQuery, setCompanyQuery] = useState("");
  const [globalQuery, setGlobalQuery] = useState("");

  const companies = companyStore.companies?.data || [];
  const selectedCompanyId = companyStore.getActiveCompanyId();
  const selectedCompany = useMemo(
    () => companies.find((c: any) => c._id === selectedCompanyId) || null,
    [companies, selectedCompanyId]
  );

  useEffect(() => {
    if (!companies.length) {
      companyStore.getManagedCompanies().catch(() => undefined);
    }
  }, [companies.length, companyStore]);

  // Listen for dashboard inline trigger to open the unified search sheet
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onOpenSearch = () => {
      setGlobalQuery("");
      searchSheet.onOpen();
    };
    window.addEventListener("sa-mobile-open-search", onOpenSearch);
    return () => window.removeEventListener("sa-mobile-open-search", onOpenSearch);
  }, [searchSheet]);

  const filteredCompanies = useMemo(() => {
    const q = companyQuery.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter(
      (c: any) =>
        String(c.company_name || "").toLowerCase().includes(q) ||
        String(c.companyEmail || "").toLowerCase().includes(q) ||
        String(c.companyCode || "").toLowerCase().includes(q)
    );
  }, [companies, companyQuery]);

  // Reuse existing solution SearchBar data source (SidebarItems + permissions)
  const accessiblePages = useMemo(() => {
    const roles = user?.role
      ? Array.from(new Set([user.role, String(user.role).toLowerCase()]))
      : ["superadmin"];
    const rawItems = [
      ...getSidebarDataByRole(roles, user),
      ...getSidebarFooterDataByRole(roles, user),
    ];
    const seen = new Set<string>();
    return flattenSidebarItems(rawItems).filter((item: any) => {
      if (!item?.url || seen.has(item.url)) return false;
      if (item.permissionKey && !hasPermission(user, item.permissionKey)) return false;
      seen.add(item.url);
      return true;
    });
  }, [user]);

  const searchResults = useMemo(() => {
    const needle = globalQuery.trim().toLowerCase();
    if (!needle) {
      return {
        pages: accessiblePages,
        tenants: companies.slice(0, 5),
      };
    }
    return {
      pages: accessiblePages.filter(
        (item: any) =>
          String(item?.name || "").toLowerCase().includes(needle) ||
          String(item?.url || "").toLowerCase().includes(needle)
      ),
      tenants: companies.filter((c: any) =>
        [c.company_name, c.companyCode, c.companyEmail, c.tenantSlug, c.companyType]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(needle))
      ),
    };
  }, [accessiblePages, companies, globalQuery]);

  const isHomeRoute = pathname === "/dashboard";
  const isCompanyDetailRoute =
    (pathname === "/dashboard/companies" || pathname === "/dashboard/admins") &&
    Boolean(searchParams?.get("company"));

  const headerMeta = HEADER_TITLES[pathname] || { title: "Super Admin", subtitle: "Platform console" };
  const activeHex = String(themeConfig?.colors?.custom?.light?.primary || t.accent).toUpperCase();
  const firstName = String(user?.name || "Admin").split(" ")[0];

  const navigate = (href: string) => {
    moreSheet.onClose();
    searchSheet.onClose();
    setGlobalQuery("");
    router.push(href);
  };

  useEffect(() => {
    if (!moreSheet.isOpen || typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") moreSheet.onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreSheet.isOpen, moreSheet.onClose]);

  const headerElevatedBg = isDark
    ? `linear-gradient(180deg, ${hexToRgba(t.accent, 0.12)} 0%, rgba(7, 11, 20, 0.90) 100%)`
    : `linear-gradient(180deg, ${hexToRgba(t.accent, 0.08)} 0%, rgba(255, 255, 255, 0.90) 100%)`;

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

      {/* Native Sticky App Bar (Hidden on Company Detail so workspace renders its own Back + Overflow bar) */}
      {!isCompanyDetailRoute && (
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
            {/* Left: Menu Button + Identity/Scope or Screen Title */}
            <Flex align="center" gap={2.5} minW={0} flex="1">
              <IconButton
                aria-label="Open menu sidebar"
                icon={<FiMenu size={20} />}
                onClick={moreSheet.onOpen}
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
                  <Flex align="center" gap={1.5}>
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
                  </Flex>
                  <Flex
                    as="button"
                    type="button"
                    aria-label="Switch company scope"
                    onClick={companySheet.onOpen}
                    align="center"
                    gap={1.5}
                    mt="3px"
                    px={2}
                    py="2px"
                    ml="-2px"
                    borderRadius="full"
                    bg={hexToRgba(t.accent, isDark ? 0.16 : 0.08)}
                    maxW="fit-content"
                    _active={{ transform: "scale(0.96)" }}
                    transition="transform 0.12s ease"
                  >
                    <Box w="6px" h="6px" borderRadius="full" bg="green.400" flexShrink={0} />
                    <Text
                      fontSize="11px"
                      fontWeight="700"
                      color={t.accentSoftText}
                      noOfLines={1}
                      maxW={{ base: "148px", sm: "220px" }}
                    >
                      {selectedCompany?.company_name || "Select company"}
                    </Text>
                    <Icon as={FiChevronDown} boxSize="12px" color={t.accentSoftText} flexShrink={0} />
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

            {/* Right: Search Trigger + Notification Bell + Avatar */}
            <Flex align="center" gap={2} flexShrink={0}>
              <IconButton
                aria-label="Quick search pages and companies"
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
      )}

      {/* Main Content */}
      <Box position="relative" zIndex={1} w="full" minW={0}>
        {children}
      </Box>

      {/* Floating Native App Bottom Navigation Dock */}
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
          {TAB_ITEMS.map((item) => {
            const isActive = item.match ? item.match(pathname) : moreSheet.isOpen;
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
                  else moreSheet.onOpen();
                }}
                _active={{ transform: "scale(0.93)" }}
                transition="transform 0.14s ease"
                zIndex={1}
              >
                {isActive && (
                  <MotionBox
                    layoutId="sa-mobile-dock-pill"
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
                  letterSpacing="0.01em"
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

      {/* Slide-out Native Mobile Sidebar Drawer */}
      <Drawer
        isOpen={moreSheet.isOpen}
        placement="left"
        onClose={moreSheet.onClose}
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
          maxW="308px"
          w="84vw"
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
          {/* Sidebar Brand Header */}
          <Box
            px={4}
            pt="max(var(--safe-area-top, env(safe-area-inset-top, 0px)), 18px)"
            pb={4}
            backgroundImage={t.heroGradient}
            color="white"
            flexShrink={0}
          >
            <Flex align="center" justify="space-between" gap={2} mb={4}>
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
                  HR
                </Flex>
                <Box minW={0}>
                  <Text fontSize="15px" fontWeight="800" lineHeight="1.15" noOfLines={1}>
                    HRMS Platform
                  </Text>
                  <Text fontSize="10px" fontWeight="700" color="whiteAlpha.700" letterSpacing="0.06em" textTransform="uppercase">
                    Super Admin
                  </Text>
                </Box>
              </Flex>
              <IconButton
                aria-label="Close sidebar"
                icon={<FiX size={18} />}
                onClick={moreSheet.onClose}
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

            {/* User Profile Card */}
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
                name={user?.name || "Super Admin"}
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
                  {user?.name || "Super Admin"}
                </Text>
                <Text fontSize="11px" color="whiteAlpha.800" noOfLines={1}>
                  {user?.username || "superadmin"}
                </Text>
              </Box>
              <Icon as={FiChevronRight} boxSize="16px" color="whiteAlpha.700" flexShrink={0} />
            </Flex>
          </Box>

          {/* Sidebar Scrollable Body */}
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
              {/* Active Company Scope Pill */}
              <Box>
                <Text fontSize="10px" fontWeight="800" color={t.muted} textTransform="uppercase" letterSpacing="0.08em" px={2} mb={2}>
                  Company Scope
                </Text>
                <Flex
                  as="button"
                  type="button"
                  w="full"
                  align="center"
                  justify="space-between"
                  gap={2.5}
                  px={3}
                  py={2.5}
                  borderRadius="16px"
                  bg={t.subtleBg}
                  borderWidth="1px"
                  borderColor={t.border}
                  onClick={() => {
                    moreSheet.onClose();
                    companySheet.onOpen();
                  }}
                  _active={{ bg: t.pressedBg }}
                >
                  <Flex align="center" gap={2.5} minW={0}>
                    <Box w="8px" h="8px" borderRadius="full" bg="green.400" flexShrink={0} />
                    <Box minW={0} textAlign="left">
                      <Text fontSize="13px" fontWeight="700" color={t.heading} noOfLines={1}>
                        {selectedCompany?.company_name || "Select Company"}
                      </Text>
                      <Text fontSize="10.5px" color={t.muted} fontWeight="600" noOfLines={1}>
                        {companies.length} registered {companies.length === 1 ? "tenant" : "tenants"}
                      </Text>
                    </Box>
                  </Flex>
                  <Icon as={FiChevronDown} boxSize="15px" color={t.muted} flexShrink={0} />
                </Flex>
              </Box>

              {/* Main Navigation Links */}
              <Box>
                <Text fontSize="10px" fontWeight="800" color={t.muted} textTransform="uppercase" letterSpacing="0.08em" px={2} mb={2}>
                  Navigation
                </Text>
                <VStack align="stretch" spacing={1}>
                  {SIDEBAR_NAV_ITEMS.map((item) => {
                    const active = item.match(pathname);
                    return (
                      <Flex
                        key={item.key}
                        as="button"
                        type="button"
                        aria-current={active ? "page" : undefined}
                        w="full"
                        textAlign="left"
                        align="center"
                        gap={3}
                        px={3}
                        py={2.5}
                        minH="50px"
                        borderRadius="15px"
                        bg={active ? t.accentSoftBg : "transparent"}
                        color={active ? t.accentSoftText : t.heading}
                        _active={{ bg: t.pressedBg, transform: "scale(0.985)" }}
                        transition="all 0.14s ease"
                        onClick={() => navigate(item.href)}
                      >
                        <Flex
                          w="34px"
                          h="34px"
                          borderRadius="11px"
                          bg={active ? t.accent : t.subtleBg}
                          color={active ? "white" : t.muted}
                          align="center"
                          justify="center"
                          flexShrink={0}
                        >
                          <Icon as={item.icon} boxSize="17px" />
                        </Flex>
                        <Box flex="1" minW={0}>
                          <Text fontSize="14px" fontWeight={active ? "800" : "700"} lineHeight="1.2" noOfLines={1}>
                            {item.label}
                          </Text>
                          <Text fontSize="11px" color={t.muted} noOfLines={1} mt="1px">
                            {item.subtitle}
                          </Text>
                        </Box>
                        {active && <Box w="6px" h="6px" borderRadius="full" bg={t.accent} flexShrink={0} />}
                      </Flex>
                    );
                  })}
                </VStack>
              </Box>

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

          {/* Sidebar Footer: Sign Out */}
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
                moreSheet.onClose();
                doLogout();
                router.push(authentication.login);
              }}
            >
              Sign Out
            </Button>
          </Box>
        </DrawerContent>
      </Drawer>

      {/* Unified Quick Search Bottom Sheet (Pages + Companies) */}
      <MobileBottomSheetModal
        isOpen={searchSheet.isOpen}
        onClose={() => {
          setGlobalQuery("");
          searchSheet.onClose();
        }}
        title="Quick Search"
        subtitle="Jump to any page or tenant workspace"
        maxH="88dvh"
      >
        <VStack align="stretch" spacing={4}>
          <MobileSearchBar
            value={globalQuery}
            onChange={setGlobalQuery}
            placeholder="Search pages, companies, codes..."
          />

          {/* Matching Pages (powered by existing SidebarItems catalog) */}
          {searchResults.pages.length > 0 && (
            <Box>
              <MobileSectionHeader
                title={globalQuery.trim() ? "Matching Pages" : "Quick Jump"}
                count={searchResults.pages.length}
                mb={2}
              />
              <MobileListGroup>
                {searchResults.pages.map((item: any) => (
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
                    trailing={<Icon as={FiArrowUpRight} boxSize="16px" color={t.muted} />}
                    onClick={() => navigate(item.url)}
                  />
                ))}
              </MobileListGroup>
            </Box>
          )}

          {/* Matching Companies */}
          {searchResults.tenants.length > 0 && (
            <Box>
              <MobileSectionHeader
                title={globalQuery.trim() ? "Matching Companies" : "Recent Companies"}
                count={searchResults.tenants.length}
                actionLabel="See all"
                onAction={() => navigate("/dashboard/companies")}
                mb={2}
              />
              <MobileListGroup>
                {searchResults.tenants.map((company: any) => {
                  const isActive = company.is_active !== false;
                  const stripe = company?.primaryThemeColor || t.accent;
                  return (
                    <MobileListRow
                      key={company._id}
                      leading={
                        <PrivateAvatar
                          src={company?.logo?.url || undefined}
                          name={company.company_name}
                          size="sm"
                          w="38px"
                          h="38px"
                          borderRadius="12px"
                          bg={stripe}
                          color="white"
                          fontWeight="800"
                        />
                      }
                      title={company.company_name}
                      subtitle={`#${company.companyCode || "—"} · ${company.companyEmail || "Tenant"}`}
                      trailing={
                        <Badge
                          colorScheme={isActive ? "green" : "gray"}
                          variant="subtle"
                          borderRadius="full"
                          px={2}
                          py="2px"
                          fontSize="9.5px"
                          fontWeight="800"
                        >
                          {isActive ? "Active" : "Inactive"}
                        </Badge>
                      }
                      onClick={() => navigate(`/dashboard/companies?company=${company._id}`)}
                    />
                  );
                })}
              </MobileListGroup>
            </Box>
          )}

          {globalQuery.trim() &&
            searchResults.pages.length === 0 &&
            searchResults.tenants.length === 0 && (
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
                  No matches found
                </Text>
                <Text fontSize="12.5px" color={t.muted} mt={1}>
                  No pages or companies match &ldquo;{globalQuery.trim()}&rdquo;
                </Text>
              </Box>
            )}
        </VStack>
      </MobileBottomSheetModal>

      {/* Company Scope Switcher Bottom Sheet */}
      <MobileBottomSheetModal
        isOpen={companySheet.isOpen}
        onClose={companySheet.onClose}
        title="Switch Company"
        subtitle={`${companies.length} registered tenants`}
      >
        <VStack align="stretch" spacing={3}>
          <MobileSearchBar
            value={companyQuery}
            onChange={setCompanyQuery}
            placeholder="Search companies..."
          />
          {filteredCompanies.length ? (
            <MobileListGroup>
              {filteredCompanies.map((company: any) => {
                const active = company._id === selectedCompanyId;
                return (
                  <MobileListRow
                    key={company._id}
                    leading={
                      <PrivateAvatar
                        src={company?.logo?.url || undefined}
                        name={company.company_name}
                        size="sm"
                        borderRadius="12px"
                        bgGradient={t.accentGradient}
                        color="white"
                        fontWeight="800"
                      />
                    }
                    title={company.company_name}
                    subtitle={company.companyEmail || `#${company.companyCode || "—"}`}
                    trailing={
                      active ? (
                        <Flex
                          w="26px"
                          h="26px"
                          borderRadius="full"
                          bg={t.accent}
                          color="white"
                          align="center"
                          justify="center"
                        >
                          <Icon as={FiCheck} boxSize="14px" />
                        </Flex>
                      ) : null
                    }
                    onClick={() => {
                      companyStore.setSelectedCompanyId(company._id);
                      setCompanyQuery("");
                      companySheet.onClose();
                    }}
                  />
                );
              })}
            </MobileListGroup>
          ) : (
            <Box py={8} textAlign="center">
              <Text fontSize="13px" color={t.muted} fontWeight="600">
                No companies match &ldquo;{companyQuery}&rdquo;
              </Text>
            </Box>
          )}
        </VStack>
      </MobileBottomSheetModal>

      <ThemeChangeContainer />
    </Box>
  );
});

export default SuperadminMobileShell;
