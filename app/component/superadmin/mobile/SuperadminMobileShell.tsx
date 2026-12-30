"use client";

import React, { useEffect, useMemo, useState } from "react";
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
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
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
  FiShield,
  FiSliders,
  FiSun,
  FiUser,
  FiX,
} from "react-icons/fi";
import { FaCheck } from "react-icons/fa";
import stores from "@/app/store/stores";
import { authentication } from "@/app/config/utils/routes";
import { THEME_COLOR_SWATCHES, hexToRgba } from "@/app/theme/theme";
import HeaderNotification from "@/app/layouts/dashboardLayout/HeaderLayout/component/HeaderNavbar/HeaderNotification/HeaderNotification";
import ThemeChangeContainer from "@/app/component/common/ThemeChangeContainer/ThemeChangeContainer";
import {
  MobileBottomSheetModal,
  MobileListGroup,
  MobileListRow,
  MobileSearchBar,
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
  const [companyQuery, setCompanyQuery] = useState("");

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

  const isHomeRoute = pathname === "/dashboard";
  const isCompanyDetailRoute =
    (pathname === "/dashboard/companies" || pathname === "/dashboard/admins") &&
    Boolean(searchParams?.get("company"));

  const headerMeta = HEADER_TITLES[pathname] || { title: "Super Admin", subtitle: "Platform console" };
  const activeHex = String(themeConfig?.colors?.custom?.light?.primary || t.accent).toUpperCase();
  const firstName = String(user?.name || "Admin").split(" ")[0];

  const navigate = (href: string) => {
    moreSheet.onClose();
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

      {/* Native Sticky App Bar (Hidden on Company Detail so workspace renders its own Back + Overflow bar) */}
      {!isCompanyDetailRoute && (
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
            {/* Hamburger Sidebar Trigger + Title/Greeting */}
            <Flex align="center" gap={2.5} minW={0} flex="1">
              <IconButton
                aria-label="Open menu sidebar"
                icon={<FiMenu size={20} />}
                onClick={moreSheet.onOpen}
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
                  as="button"
                  type="button"
                  onClick={companySheet.onOpen}
                  align="center"
                  gap={1.5}
                  h="36px"
                  px={2.5}
                  borderRadius="full"
                  bg={t.cardBg}
                  borderWidth="1px"
                  borderColor={t.border}
                  boxShadow={t.cardShadow}
                  maxW="154px"
                  _active={{ transform: "scale(0.95)" }}
                  transition="transform 0.14s ease"
                >
                  <Box w="7px" h="7px" borderRadius="full" bg="green.400" flexShrink={0} />
                  <Text fontSize="11px" fontWeight="700" color={t.heading} noOfLines={1}>
                    {selectedCompany?.company_name || "Scope"}
                  </Text>
                  <Icon as={FiChevronDown} boxSize="12px" color={t.muted} flexShrink={0} />
                </Flex>
              )}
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
                    <Text fontSize="13px" fontWeight="700" color={t.heading} noOfLines={1}>
                      {selectedCompany?.company_name || "Select Company"}
                    </Text>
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
