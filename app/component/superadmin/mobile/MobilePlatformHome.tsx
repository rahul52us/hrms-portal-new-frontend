"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Flex,
  Icon,
  IconButton,
  SimpleGrid,
  Skeleton,
  Text,
  VStack,
} from "@chakra-ui/react";
import { PrivateAvatar } from "@/app/component/common/PrivateImage";
import { ArcElement, Chart as ChartJS, Tooltip } from "chart.js";
import { Doughnut } from "react-chartjs-2";
import { observer } from "mobx-react-lite";
import { useRouter } from "next/navigation";
import {
  FiArrowRight,
  FiBell,
  FiBriefcase,
  FiChevronRight,
  FiFolder,
  FiLayers,
  FiMapPin,
  FiRefreshCw,
  FiSearch,
  FiShield,
  FiSliders,
  FiTrendingUp,
  FiUsers,
} from "react-icons/fi";
import stores from "@/app/store/stores";
import { hexToRgba } from "@/app/theme/theme";
import {
  MobileCard,
  MobileScreen,
  MobileSectionHeader,
  MobileSegmentedControl,
  useMobileAppTokens,
} from "./MobilePrimitives";

ChartJS.register(ArcElement, Tooltip);

const HealthRing = ({ percent, color }: { percent: number; color: string }) => {
  const size = 84;
  const stroke = 7.5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <Box position="relative" w={`${size}px`} h={`${size}px`} flexShrink={0}>
      <svg
        width={size}
        height={size}
        style={{
          transform: "rotate(-90deg)",
          filter: `drop-shadow(0 0 10px ${hexToRgba(color, 0.45)})`,
        }}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />
      </svg>
      <Flex
        position="absolute"
        inset={0}
        direction="column"
        align="center"
        justify="center"
      >
        <Text
          fontSize="17px"
          fontWeight="800"
          color="white"
          lineHeight="1"
          sx={{ fontVariantNumeric: "tabular-nums" }}
        >
          {clamped}%
        </Text>
        <Text
          fontSize="8.5px"
          fontWeight="800"
          color="whiteAlpha.700"
          mt="2px"
          letterSpacing="0.08em"
        >
          HEALTH
        </Text>
      </Flex>
    </Box>
  );
};

const MobilePlatformHome = observer(() => {
  const router = useRouter();
  const t = useMobileAppTokens();
  const [breakdownTab, setBreakdownTab] = useState<"companies" | "workforce">("companies");

  const {
    scopedSummary: summary,
    scopedSummaryLoading: loading,
    scopedSummaryError: error,
    fetchScopedSummary,
  } = stores.dashboardStore;

  useEffect(() => {
    fetchScopedSummary().catch(() => undefined);
  }, [fetchScopedSummary]);

  const stats = summary?.stats;
  const recentCompanies = summary?.recentCompanies || [];

  const totalCompanies = Number(stats?.totalCompanies || 0);
  const activeCompanies = Number(stats?.activeCompanies || 0);
  const inactiveCompanies = Number(stats?.inactiveCompanies || 0);
  const totalEmployees = Number(stats?.totalEmployees || 0);
  const activeEmployees = Number(stats?.activeEmployees || 0);
  const pendingEmployees = Number(stats?.pendingEmployees || 0);
  const inactiveEmployees = Math.max(0, totalEmployees - activeEmployees - pendingEmployees);
  const totalDepartments = Number(stats?.departments || 0);
  const totalLocations = Number(stats?.locations || 0);
  const activeProjects = Number(stats?.activeProjects || 0);

  const companyActivePct = totalCompanies ? Math.round((activeCompanies / totalCompanies) * 100) : 0;
  const employeeActivePct = totalEmployees ? Math.round((activeEmployees / totalEmployees) * 100) : 0;
  const employeePendingPct = totalEmployees ? Math.round((pendingEmployees / totalEmployees) * 100) : 0;
  const employeeInactivePct = Math.max(0, 100 - employeeActivePct - employeePendingPct);

  const snapMetrics = useMemo(
    () => [
      {
        label: "Companies",
        value: totalCompanies,
        icon: FiBriefcase,
        color: "#3B82F6",
        bg: "rgba(59,130,246,0.12)",
        href: "/dashboard/companies",
      },
      {
        label: "Workforce",
        value: totalEmployees,
        icon: FiUsers,
        color: "#8B5CF6",
        bg: "rgba(139,92,246,0.12)",
        href: "/dashboard/companies",
      },
      {
        label: "Depts",
        value: totalDepartments,
        icon: FiLayers,
        color: "#14B8A6",
        bg: "rgba(20,184,166,0.12)",
        href: "/dashboard/companies",
      },
      {
        label: "Locations",
        value: totalLocations,
        icon: FiMapPin,
        color: "#F59E0B",
        bg: "rgba(245,158,11,0.14)",
        href: "/dashboard/companies",
      },
      {
        label: "Projects",
        value: activeProjects,
        icon: FiFolder,
        color: "#06B6D4",
        bg: "rgba(6,182,212,0.13)",
        href: "/dashboard/companies",
      },
    ],
    [activeProjects, totalCompanies, totalDepartments, totalEmployees, totalLocations]
  );

  const quickDock = [
    {
      label: "Companies",
      sub: "Tenants",
      icon: FiBriefcase,
      href: "/dashboard/companies",
      grad: "linear-gradient(135deg, #2563EB 0%, #38BDF8 100%)",
      glow: "rgba(37,99,235,0.35)",
    },
    {
      label: "Access",
      sub: "Roles",
      icon: FiShield,
      href: "/dashboard/permissions",
      grad: "linear-gradient(135deg, #0D9488 0%, #34D399 100%)",
      glow: "rgba(13,148,136,0.35)",
    },
    {
      label: "Notify",
      sub: "Alerts",
      icon: FiBell,
      href: "/dashboard/notifications",
      grad: "linear-gradient(135deg, #7C3AED 0%, #C084FC 100%)",
      glow: "rgba(124,58,237,0.35)",
    },
    {
      label: "Theme",
      sub: "Studio",
      icon: FiSliders,
      href: "/dashboard/profile",
      grad: "linear-gradient(135deg, #EA580C 0%, #FBBF24 100%)",
      glow: "rgba(234,88,12,0.35)",
    },
  ];

  const doughnutData = useMemo(
    () => ({
      labels: ["Active", "Pending", "Inactive"],
      datasets: [
        {
          data: [activeEmployees, pendingEmployees, inactiveEmployees],
          backgroundColor: [t.accent, "#F59E0B", "#94A3B8"],
          borderWidth: 0,
        },
      ],
    }),
    [activeEmployees, inactiveEmployees, pendingEmployees, t.accent]
  );

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  const openGlobalSearch = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("sa-mobile-open-search"));
    }
  };

  return (
    <MobileScreen pt={3}>
      <VStack align="stretch" spacing={4}>
        {/* Sleek Inline Quick Search Trigger (Connected to Existing Page & Company Search) */}
        <Flex
          as="button"
          type="button"
          onClick={openGlobalSearch}
          w="full"
          align="center"
          justify="space-between"
          gap={2.5}
          h="48px"
          px={3.5}
          borderRadius="16px"
          bg={t.cardBg}
          borderWidth="1px"
          borderColor={t.border}
          boxShadow={t.cardShadow}
          _active={{ transform: "scale(0.985)", bg: t.pressedBg }}
          transition="all 0.14s ease"
        >
          <Flex align="center" gap={2.5} minW={0}>
            <Flex
              w="28px"
              h="28px"
              borderRadius="10px"
              bg={t.accentSoftBg}
              color={t.accentSoftText}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon as={FiSearch} boxSize="14px" />
            </Flex>
            <Text fontSize="13.5px" fontWeight="500" color={t.muted} noOfLines={1}>
              Search companies or pages...
            </Text>
          </Flex>
          <Badge
            bg={t.subtleBg}
            color={t.muted}
            borderRadius="md"
            px={2}
            py="2px"
            fontSize="9.5px"
            fontWeight="700"
            flexShrink={0}
          >
            Jump
          </Badge>
        </Flex>

        {/* Executive Hero Command Center Card */}
        <Box
          position="relative"
          overflow="hidden"
          borderRadius="28px"
          backgroundImage={t.heroGradient}
          p={{ base: 5, md: 6 }}
          color="white"
          boxShadow={`0 22px 44px -18px ${hexToRgba(t.accent, 0.58)}`}
        >
          {/* Ambient Glow Orbs + Subtle Dot Grid */}
          <Box
            position="absolute"
            top="-55px"
            right="-35px"
            w="180px"
            h="180px"
            borderRadius="full"
            bg={hexToRgba(t.accentLight, 0.34)}
            filter="blur(28px)"
            pointerEvents="none"
          />
          <Box
            position="absolute"
            bottom="-45px"
            left="-25px"
            w="140px"
            h="140px"
            borderRadius="full"
            bg="rgba(167, 139, 250, 0.28)"
            filter="blur(26px)"
            pointerEvents="none"
          />
          <Box
            position="absolute"
            inset={0}
            opacity={0.07}
            backgroundImage="radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)"
            backgroundSize="18px 18px"
            pointerEvents="none"
          />

          {/* Top Badge + Refresh */}
          <Flex position="relative" align="center" justify="space-between" gap={2} mb={4}>
            <Flex
              align="center"
              gap={1.5}
              px={2.5}
              py="5px"
              borderRadius="full"
              bg="rgba(255,255,255,0.14)"
              borderWidth="1px"
              borderColor="rgba(255,255,255,0.18)"
              backdropFilter="blur(8px)"
              minW={0}
            >
              <Box
                w="7px"
                h="7px"
                borderRadius="full"
                bg="#34D399"
                boxShadow="0 0 8px #34D399"
                flexShrink={0}
              />
              <Text
                fontSize="10px"
                fontWeight="800"
                letterSpacing="0.06em"
                textTransform="uppercase"
                noOfLines={1}
              >
                Platform Live · {todayLabel}
              </Text>
            </Flex>
            <IconButton
              aria-label="Refresh overview"
              icon={<FiRefreshCw size={15} />}
              isLoading={loading}
              onClick={() => fetchScopedSummary().catch(() => undefined)}
              w="36px"
              h="36px"
              minW="36px"
              borderRadius="full"
              bg="rgba(255,255,255,0.15)"
              borderWidth="1px"
              borderColor="rgba(255,255,255,0.2)"
              color="white"
              _hover={{ bg: "rgba(255,255,255,0.24)" }}
              _active={{ transform: "scale(0.92)" }}
              _loading={{ bg: "rgba(255,255,255,0.18)", color: "white", opacity: 0.9 }}
              _disabled={{ bg: "rgba(255,255,255,0.16)", color: "white", opacity: 0.85 }}
            />
          </Flex>

          {/* Main Hero Metric + Glowing Ring */}
          <Flex position="relative" align="center" justify="space-between" gap={4}>
            <Box minW={0} flex="1">
              <Text
                fontSize="11px"
                fontWeight="700"
                color="whiteAlpha.700"
                textTransform="uppercase"
                letterSpacing="0.08em"
              >
                Active Tenants
              </Text>
              <Flex align="baseline" gap={2} mt={1}>
                {loading && !summary ? (
                  <Skeleton
                    h="38px"
                    w="120px"
                    borderRadius="12px"
                    startColor="whiteAlpha.200"
                    endColor="whiteAlpha.400"
                  />
                ) : (
                  <>
                    <Text
                      fontSize={{ base: "38px", md: "42px" }}
                      fontWeight="800"
                      lineHeight="1"
                      letterSpacing="-0.035em"
                      sx={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {activeCompanies.toLocaleString()}
                    </Text>
                    <Text fontSize="15px" fontWeight="600" color="whiteAlpha.700">
                      / {totalCompanies.toLocaleString()}
                    </Text>
                  </>
                )}
              </Flex>

              <Flex mt={2.5} align="center" gap={2} flexWrap="wrap">
                <Flex
                  align="center"
                  gap={1}
                  px={2.5}
                  py="3px"
                  borderRadius="full"
                  bg="rgba(52, 211, 153, 0.2)"
                  color="#A7F3D0"
                  fontSize="10.5px"
                  fontWeight="800"
                >
                  <Icon as={FiTrendingUp} boxSize="11px" />
                  <Text>{companyActivePct}% Active</Text>
                </Flex>
                <Text fontSize="12px" color="whiteAlpha.800" fontWeight="600">
                  {totalEmployees.toLocaleString()} total users
                </Text>
              </Flex>
            </Box>
            <HealthRing percent={companyActivePct} color="#34D399" />
          </Flex>

          {/* Frosted Glass Mini-Metrics Footer Strip */}
          <SimpleGrid
            position="relative"
            columns={3}
            spacing={2}
            mt={5}
            pt={3.5}
            borderTopWidth="1px"
            borderColor="rgba(255,255,255,0.14)"
          >
            {[
              { label: "Workforce", val: totalEmployees },
              { label: "Depts", val: totalDepartments },
              { label: "Sites", val: totalLocations },
            ].map((item, idx) => (
              <Box
                key={item.label}
                textAlign="center"
                py={1.5}
                borderRadius="14px"
                bg="rgba(255,255,255,0.09)"
                borderWidth="1px"
                borderColor={idx === 1 ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.1)"}
              >
                <Text
                  fontSize="17px"
                  fontWeight="800"
                  color="white"
                  lineHeight="1.1"
                  sx={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {loading && !summary ? "—" : item.val.toLocaleString()}
                </Text>
                <Text
                  fontSize="9.5px"
                  fontWeight="700"
                  color="whiteAlpha.700"
                  mt="2px"
                  textTransform="uppercase"
                  letterSpacing="0.06em"
                >
                  {item.label}
                </Text>
              </Box>
            ))}
          </SimpleGrid>
        </Box>

        {error && (
          <Alert status="error" borderRadius="18px" fontSize="13px" alignItems="center">
            <AlertIcon />
            <AlertDescription flex="1">{error}</AlertDescription>
            <Button
              size="xs"
              ml={2}
              borderRadius="full"
              colorScheme="red"
              variant="outline"
              onClick={() => fetchScopedSummary().catch(() => undefined)}
            >
              Retry
            </Button>
          </Alert>
        )}

        {/* Quick Actions 4-Column Vibrant Squircle Dock */}
        <Box>
          <MobileSectionHeader title="Quick Actions" mb={2.5} />
          <SimpleGrid columns={4} spacing={{ base: 2.5, md: 3.5 }}>
            {quickDock.map((item) => (
              <Flex
                key={item.label}
                as="button"
                type="button"
                direction="column"
                align="center"
                justify="center"
                minH="92px"
                gap={1.5}
                py={3}
                px={1.5}
                borderRadius="22px"
                bg={t.cardBg}
                borderWidth="1px"
                borderColor={t.border}
                boxShadow={t.cardShadow}
                onClick={() => router.push(item.href)}
                _active={{ transform: "scale(0.93)" }}
                transition="transform 0.14s ease"
              >
                <Flex
                  position="relative"
                  w="44px"
                  h="44px"
                  borderRadius="15px"
                  backgroundImage={item.grad}
                  color="white"
                  align="center"
                  justify="center"
                  boxShadow={`0 8px 18px -6px ${item.glow}`}
                  overflow="hidden"
                >
                  <Box
                    position="absolute"
                    top={0}
                    left={0}
                    right={0}
                    h="50%"
                    bg="linear-gradient(180deg, rgba(255,255,255,0.28) 0%, transparent 100%)"
                    pointerEvents="none"
                  />
                  <Icon as={item.icon} boxSize="19px" position="relative" />
                </Flex>
                <Text fontSize="11px" fontWeight="800" color={t.heading} noOfLines={1} mt={0.5}>
                  {item.label}
                </Text>
                <Text fontSize="9.5px" fontWeight="600" color={t.muted} lineHeight="1" noOfLines={1}>
                  {item.sub}
                </Text>
              </Flex>
            ))}
          </SimpleGrid>
        </Box>

        {/* Horizontal Swipeable KPI Snap Carousel (5-Col Grid on Tablet) */}
        {loading && !summary ? (
          <SimpleGrid columns={{ base: 2, md: 5 }} spacing={3}>
            <Skeleton h="104px" borderRadius="20px" />
            <Skeleton h="104px" borderRadius="20px" />
            <Skeleton h="104px" borderRadius="20px" display={{ base: "none", md: "block" }} />
            <Skeleton h="104px" borderRadius="20px" display={{ base: "none", md: "block" }} />
            <Skeleton h="104px" borderRadius="20px" display={{ base: "none", md: "block" }} />
          </SimpleGrid>
        ) : (
          <Box>
            <MobileSectionHeader title="Platform Pulse" />
            <Box
              w="full"
              display={{ base: "flex", md: "grid" }}
              gridTemplateColumns={{ md: "repeat(5, minmax(0, 1fr))" }}
              gap={{ base: 2.5, md: 3 }}
              overflowX={{ base: "auto", md: "visible" }}
              pb={{ base: 2, md: 0 }}
              pr={{ base: 1, md: 0 }}
              sx={{
                scrollSnapType: "x proximity",
                WebkitOverflowScrolling: "touch",
                scrollbarWidth: "none",
                "&::-webkit-scrollbar": { display: "none" },
              }}
            >
              {snapMetrics.map((m) => (
                <Box
                  key={m.label}
                  as="button"
                  type="button"
                  textAlign="left"
                  flex={{ base: "0 0 118px", md: "initial" }}
                  minW={0}
                  scrollSnapAlign="start"
                  bg={t.cardBg}
                  borderWidth="1px"
                  borderColor={t.border}
                  borderRadius="20px"
                  p={3.5}
                  boxShadow={t.cardShadow}
                  position="relative"
                  overflow="hidden"
                  onClick={() => router.push(m.href)}
                  _active={{ transform: "scale(0.96)" }}
                  transition="transform 0.14s ease"
                >
                  <Box
                    position="absolute"
                    top={0}
                    left={0}
                    right={0}
                    h="3px"
                    bg={m.color}
                    opacity={0.85}
                  />
                  <Flex
                    w="34px"
                    h="34px"
                    borderRadius="11px"
                    bg={m.bg}
                    color={m.color}
                    align="center"
                    justify="center"
                    mb={2.5}
                  >
                    <Icon as={m.icon} boxSize="17px" />
                  </Flex>
                  <Text
                    fontSize="22px"
                    fontWeight="800"
                    color={t.heading}
                    lineHeight="1"
                    letterSpacing="-0.02em"
                    sx={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {m.value.toLocaleString()}
                  </Text>
                  <Text fontSize="11px" fontWeight="600" color={t.muted} mt={1} noOfLines={1}>
                    {m.label}
                  </Text>
                </Box>
              ))}
            </Box>
          </Box>
        )}

        {/* Interactive Breakdown Card (Tenants vs Workforce) */}
        {stats && (
          <MobileCard p={4}>
            <MobileSegmentedControl<"companies" | "workforce">
              layoutId="home-breakdown-seg"
              size="sm"
              value={breakdownTab}
              onChange={setBreakdownTab}
              options={[
                { value: "companies", label: "Tenants", count: totalCompanies },
                { value: "workforce", label: "Workforce", count: totalEmployees },
              ]}
            />

            {breakdownTab === "companies" ? (
              <Box mt={4}>
                <Flex justify="space-between" align="center" mb={2}>
                  <Text fontSize="11.5px" fontWeight="700" color={t.muted}>
                    Active tenant ratio
                  </Text>
                  <Text fontSize="12.5px" fontWeight="800" color={t.accentSoftText}>
                    {companyActivePct}%
                  </Text>
                </Flex>
                <Flex h="10px" borderRadius="full" overflow="hidden" bg={t.subtleBg}>
                  <Box
                    w={`${companyActivePct}%`}
                    backgroundImage={t.accentGradient}
                    borderRadius="full"
                    transition="width 0.4s ease"
                  />
                </Flex>
                <SimpleGrid columns={2} spacing={3} mt={4}>
                  <Box p={3.5} borderRadius="16px" bg={t.subtleBg} borderWidth="1px" borderColor={t.border}>
                    <Flex align="center" gap={1.5}>
                      <Box w="7px" h="7px" borderRadius="full" bg="green.400" />
                      <Text fontSize="11px" fontWeight="700" color={t.muted}>
                        Active
                      </Text>
                    </Flex>
                    <Text
                      fontSize="24px"
                      fontWeight="800"
                      color={t.heading}
                      mt={1}
                      sx={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {activeCompanies}
                    </Text>
                    <Text fontSize="10.5px" fontWeight="700" color="green.500">
                      {companyActivePct}% of total
                    </Text>
                  </Box>
                  <Box p={3.5} borderRadius="16px" bg={t.subtleBg} borderWidth="1px" borderColor={t.border}>
                    <Flex align="center" gap={1.5}>
                      <Box w="7px" h="7px" borderRadius="full" bg="gray.400" />
                      <Text fontSize="11px" fontWeight="700" color={t.muted}>
                        Inactive
                      </Text>
                    </Flex>
                    <Text
                      fontSize="24px"
                      fontWeight="800"
                      color={t.heading}
                      mt={1}
                      sx={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {inactiveCompanies}
                    </Text>
                    <Text fontSize="10.5px" fontWeight="700" color={t.muted}>
                      {Math.max(0, 100 - companyActivePct)}% of total
                    </Text>
                  </Box>
                </SimpleGrid>

                <Button
                  mt={3.5}
                  w="full"
                  h="42px"
                  borderRadius="14px"
                  bg={t.accentSoftBg}
                  color={t.accentSoftText}
                  fontSize="13px"
                  fontWeight="800"
                  rightIcon={<FiArrowRight size={15} />}
                  _active={{ transform: "scale(0.98)" }}
                  onClick={() => router.push("/dashboard/companies")}
                >
                  Manage All Companies
                </Button>
              </Box>
            ) : (
              <Flex mt={4} align="center" gap={4}>
                <Box w="112px" h="112px" position="relative" flexShrink={0}>
                  {totalEmployees > 0 ? (
                    <>
                      <Doughnut
                        data={doughnutData}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          cutout: "74%",
                          plugins: { legend: { display: false } },
                        }}
                      />
                      <Flex
                        position="absolute"
                        inset={0}
                        direction="column"
                        align="center"
                        justify="center"
                        pointerEvents="none"
                      >
                        <Text
                          fontSize="19px"
                          fontWeight="800"
                          color={t.heading}
                          lineHeight="1"
                          sx={{ fontVariantNumeric: "tabular-nums" }}
                        >
                          {totalEmployees}
                        </Text>
                        <Text fontSize="8.5px" fontWeight="800" color={t.muted} mt="2px">
                          TOTAL
                        </Text>
                      </Flex>
                    </>
                  ) : (
                    <Flex h="full" align="center" justify="center" borderRadius="full" bg={t.subtleBg}>
                      <Text fontSize="11px" color={t.muted} fontWeight="600">
                        No data
                      </Text>
                    </Flex>
                  )}
                </Box>
                <VStack flex="1" align="stretch" spacing={2.5} minW={0}>
                  {[
                    { label: "Active", count: activeEmployees, pct: employeeActivePct, color: t.accent },
                    { label: "Setup Pending", count: pendingEmployees, pct: employeePendingPct, color: "#F59E0B" },
                    { label: "Inactive", count: inactiveEmployees, pct: employeeInactivePct, color: "#94A3B8" },
                  ].map((row) => (
                    <Box key={row.label} px={3} py={2} borderRadius="12px" bg={t.subtleBg}>
                      <Flex align="center" justify="space-between" gap={2}>
                        <Flex align="center" gap={2} minW={0}>
                          <Box w="8px" h="8px" borderRadius="full" bg={row.color} flexShrink={0} />
                          <Text fontSize="12px" fontWeight="700" color={t.body} noOfLines={1}>
                            {row.label}
                          </Text>
                        </Flex>
                        <Text
                          fontSize="12.5px"
                          fontWeight="800"
                          color={t.heading}
                          sx={{ fontVariantNumeric: "tabular-nums" }}
                          flexShrink={0}
                        >
                          {row.count}{" "}
                          <Box as="span" color={t.muted} fontWeight="600" fontSize="10.5px">
                            ({row.pct}%)
                          </Box>
                        </Text>
                      </Flex>
                      <Box h="4px" borderRadius="full" bg={t.border} overflow="hidden" mt={1.5}>
                        <Box h="full" w={`${row.pct}%`} bg={row.color} borderRadius="full" />
                      </Box>
                    </Box>
                  ))}
                </VStack>
              </Flex>
            )}
          </MobileCard>
        )}

        {/* Recent Companies Elevated Accent Cards */}
        <Box>
          <MobileSectionHeader
            title="Recent Companies"
            count={totalCompanies}
            actionLabel="See all"
            onAction={() => router.push("/dashboard/companies")}
          />
          {loading && !summary ? (
            <VStack spacing={2.5} align="stretch">
              <Skeleton h="72px" borderRadius="20px" />
              <Skeleton h="72px" borderRadius="20px" />
              <Skeleton h="72px" borderRadius="20px" />
            </VStack>
          ) : recentCompanies.length ? (
            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={2.5}>
              {recentCompanies.slice(0, 6).map((company: any) => {
                const isActive = company.is_active !== false;
                const stripe = company?.primaryThemeColor || t.accent;
                return (
                  <MobileCard
                    key={company._id}
                    p={0}
                    radius="20px"
                    onClick={() => router.push(`/dashboard/companies?company=${company._id}`)}
                  >
                    <Flex align="stretch">
                      <Box w="5px" bg={stripe} flexShrink={0} />
                      <Flex flex="1" align="center" gap={3} p={3.5} minW={0}>
                        <PrivateAvatar
                          src={company?.logo?.url || undefined}
                          name={company.company_name}
                          size="sm"
                          w="42px"
                          h="42px"
                          borderRadius="13px"
                          bg={stripe}
                          color="white"
                          fontWeight="800"
                          flexShrink={0}
                        />
                        <Box flex="1" minW={0}>
                          <Text fontSize="14px" fontWeight="800" color={t.heading} noOfLines={1}>
                            {company.company_name}
                          </Text>
                          <Flex align="center" gap={1.5} mt={0.5} flexWrap="wrap">
                            <Text fontSize="10.5px" fontFamily="mono" fontWeight="700" color={t.muted}>
                              #{company.companyCode || "—"}
                            </Text>
                            <Text fontSize="10.5px" color={t.muted}>·</Text>
                            <Text fontSize="11px" color={t.muted} noOfLines={1}>
                              {company.createdAt
                                ? new Date(company.createdAt).toLocaleDateString()
                                : "New"}
                            </Text>
                          </Flex>
                        </Box>
                        <Flex direction="column" align="flex-end" gap={1.5} flexShrink={0}>
                          <Badge
                            colorScheme={isActive ? "green" : "gray"}
                            variant="subtle"
                            borderRadius="full"
                            px={2.5}
                            py="2px"
                            fontSize="9.5px"
                            fontWeight="800"
                          >
                            {isActive ? "Active" : "Inactive"}
                          </Badge>
                          <Icon as={FiChevronRight} boxSize="15px" color={t.muted} />
                        </Flex>
                      </Flex>
                    </Flex>
                  </MobileCard>
                );
              })}
            </SimpleGrid>
          ) : (
            <MobileCard p={6}>
              <Text textAlign="center" fontSize="13px" color={t.muted} fontWeight="600">
                No companies created yet.
              </Text>
            </MobileCard>
          )}
        </Box>
      </VStack>
    </MobileScreen>
  );
});

export default MobilePlatformHome;
