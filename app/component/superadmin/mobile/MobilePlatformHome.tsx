"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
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
  FiBell,
  FiBriefcase,
  FiFolder,
  FiLayers,
  FiMapPin,
  FiRefreshCw,
  FiShield,
  FiSliders,
  FiUsers,
} from "react-icons/fi";
import stores from "@/app/store/stores";
import { hexToRgba } from "@/app/theme/theme";
import {
  MobileCard,
  MobileListGroup,
  MobileListRow,
  MobileScreen,
  MobileSectionHeader,
  MobileSegmentedControl,
  useMobileAppTokens,
} from "./MobilePrimitives";

ChartJS.register(ArcElement, Tooltip);

const HealthRing = ({ percent, color }: { percent: number; color: string }) => {
  const size = 76;
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <Box position="relative" w={`${size}px`} h={`${size}px`} flexShrink={0}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.18)"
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
        <Text fontSize="16px" fontWeight="800" color="white" lineHeight="1" sx={{ fontVariantNumeric: "tabular-nums" }}>
          {clamped}%
        </Text>
        <Text fontSize="8.5px" fontWeight="700" color="whiteAlpha.700" mt="2px" letterSpacing="0.06em">
          ACTIVE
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

  const companyActivePct = totalCompanies ? Math.round((activeCompanies / totalCompanies) * 100) : 0;
  const employeeActivePct = totalEmployees ? Math.round((activeEmployees / totalEmployees) * 100) : 0;
  const employeePendingPct = totalEmployees ? Math.round((pendingEmployees / totalEmployees) * 100) : 0;
  const employeeInactivePct = Math.max(0, 100 - employeeActivePct - employeePendingPct);

  const snapMetrics = useMemo(
    () => [
      { label: "Companies", value: totalCompanies, icon: FiBriefcase, color: "#3B82F6", bg: "rgba(59,130,246,0.12)" },
      { label: "Workforce", value: totalEmployees, icon: FiUsers, color: "#8B5CF6", bg: "rgba(139,92,246,0.12)" },
      { label: "Departments", value: Number(stats?.departments || 0), icon: FiLayers, color: "#14B8A6", bg: "rgba(20,184,166,0.12)" },
      { label: "Locations", value: Number(stats?.locations || 0), icon: FiMapPin, color: "#F59E0B", bg: "rgba(245,158,11,0.14)" },
      { label: "Projects", value: Number(stats?.activeProjects || 0), icon: FiFolder, color: "#06B6D4", bg: "rgba(6,182,212,0.13)" },
    ],
    [stats?.activeProjects, stats?.departments, stats?.locations, totalCompanies, totalEmployees]
  );

  const quickDock = [
    { label: "Companies", icon: FiBriefcase, href: "/dashboard/companies", grad: "linear-gradient(135deg, #2563EB, #38BDF8)" },
    { label: "Access", icon: FiShield, href: "/dashboard/permissions", grad: "linear-gradient(135deg, #0D9488, #34D399)" },
    { label: "Notify", icon: FiBell, href: "/dashboard/notifications", grad: "linear-gradient(135deg, #7C3AED, #C084FC)" },
    { label: "Theme", icon: FiSliders, href: "/dashboard/profile", grad: "linear-gradient(135deg, #EA580C, #FBBF24)" },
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

  return (
    <MobileScreen>
      <VStack align="stretch" spacing={4}>
        {/* Hero Platform Command Card */}
        <Box
          position="relative"
          overflow="hidden"
          borderRadius="26px"
          backgroundImage={t.heroGradient}
          p={5}
          color="white"
          boxShadow={`0 18px 36px -14px ${hexToRgba(t.accent, 0.45)}`}
        >
          {/* Ambient Glow Orbs */}
          <Box
            position="absolute"
            top="-45px"
            right="-35px"
            w="150px"
            h="150px"
            borderRadius="full"
            bg={hexToRgba(t.accentLight, 0.25)}
            filter="blur(24px)"
            pointerEvents="none"
          />
          <Box
            position="absolute"
            bottom="-40px"
            left="-25px"
            w="120px"
            h="120px"
            borderRadius="full"
            bg="rgba(167, 139, 250, 0.2)"
            filter="blur(22px)"
            pointerEvents="none"
          />

          <Flex position="relative" align="center" justify="space-between" gap={3} mb={4}>
            <Flex
              align="center"
              gap={1.5}
              px={2.5}
              py="4px"
              borderRadius="full"
              bg="rgba(255,255,255,0.14)"
              backdropFilter="blur(8px)"
            >
              <Box w="6px" h="6px" borderRadius="full" bg="#34D399" />
              <Text fontSize="10px" fontWeight="800" letterSpacing="0.06em" textTransform="uppercase">
                Platform Live · {todayLabel}
              </Text>
            </Flex>
            <IconButton
              aria-label="Refresh overview"
              icon={<FiRefreshCw size={15} />}
              isLoading={loading}
              onClick={() => fetchScopedSummary().catch(() => undefined)}
              w="34px"
              h="34px"
              minW="34px"
              borderRadius="full"
              bg="rgba(255,255,255,0.14)"
              color="white"
              _hover={{ bg: "rgba(255,255,255,0.24)" }}
              _active={{ transform: "scale(0.92)" }}
              _loading={{ bg: "rgba(255,255,255,0.18)", color: "white", opacity: 0.9 }}
              _disabled={{ bg: "rgba(255,255,255,0.16)", color: "white", opacity: 0.85 }}
            />
          </Flex>

          <Flex position="relative" align="center" justify="space-between" gap={4}>
            <Box minW={0} flex="1">
              <Text fontSize="11px" fontWeight="700" color="whiteAlpha.700" textTransform="uppercase" letterSpacing="0.08em">
                Active Tenants
              </Text>
              <Flex align="baseline" gap={2} mt={1}>
                {loading && !summary ? (
                  <Skeleton h="34px" w="110px" borderRadius="10px" startColor="whiteAlpha.200" endColor="whiteAlpha.400" />
                ) : (
                  <>
                    <Text fontSize="34px" fontWeight="800" lineHeight="1" letterSpacing="-0.03em" sx={{ fontVariantNumeric: "tabular-nums" }}>
                      {activeCompanies.toLocaleString()}
                    </Text>
                    <Text fontSize="14px" fontWeight="600" color="whiteAlpha.700">
                      / {totalCompanies.toLocaleString()}
                    </Text>
                  </>
                )}
              </Flex>
              <Text fontSize="12.5px" color="whiteAlpha.800" mt={2} lineHeight="1.35">
                {loading && !summary
                  ? "Loading live platform metrics..."
                  : `${totalEmployees.toLocaleString()} employee accounts across your platform`}
              </Text>
            </Box>
            <HealthRing percent={companyActivePct} color="#34D399" />
          </Flex>
        </Box>

        {error && (
          <Alert status="error" borderRadius="18px" fontSize="13px">
            <AlertIcon />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Quick Actions 4-Column Squircle Dock */}
        <SimpleGrid columns={4} spacing={2.5}>
          {quickDock.map((item) => (
            <Flex
              key={item.label}
              as="button"
              type="button"
              direction="column"
              align="center"
              gap={2}
              py={3}
              px={1}
              borderRadius="20px"
              bg={t.cardBg}
              borderWidth="1px"
              borderColor={t.border}
              boxShadow={t.cardShadow}
              onClick={() => router.push(item.href)}
              _active={{ transform: "scale(0.94)" }}
              transition="transform 0.14s ease"
            >
              <Flex
                w="42px"
                h="42px"
                borderRadius="14px"
                backgroundImage={item.grad}
                color="white"
                align="center"
                justify="center"
                boxShadow="sm"
              >
                <Icon as={item.icon} boxSize="19px" />
              </Flex>
              <Text fontSize="11px" fontWeight="700" color={t.heading} noOfLines={1}>
                {item.label}
              </Text>
            </Flex>
          ))}
        </SimpleGrid>

        {/* Horizontal Swipeable KPI Snap Carousel */}
        {loading && !summary ? (
          <SimpleGrid columns={2} spacing={3}>
            <Skeleton h="100px" borderRadius="20px" />
            <Skeleton h="100px" borderRadius="20px" />
          </SimpleGrid>
        ) : (
          <Box>
            <MobileSectionHeader title="Platform Pulse" />
            <Flex
              w="full"
              gap={2.5}
              overflowX="auto"
              pb={2}
              pr={1}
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
                  flex="0 0 116px"
                  scrollSnapAlign="start"
                  bg={t.cardBg}
                  borderWidth="1px"
                  borderColor={t.border}
                  borderRadius="20px"
                  p={3.5}
                  boxShadow={t.cardShadow}
                >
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
            </Flex>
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
                <Flex h="10px" borderRadius="full" overflow="hidden" bg={t.subtleBg}>
                  <Box w={`${companyActivePct}%`} backgroundImage={t.accentGradient} transition="width 0.4s ease" />
                </Flex>
                <SimpleGrid columns={2} spacing={3} mt={4}>
                  <Box p={3} borderRadius="16px" bg={t.subtleBg}>
                    <Flex align="center" gap={1.5}>
                      <Box w="7px" h="7px" borderRadius="full" bg="green.400" />
                      <Text fontSize="11px" fontWeight="700" color={t.muted}>Active</Text>
                    </Flex>
                    <Text fontSize="22px" fontWeight="800" color={t.heading} mt={1} sx={{ fontVariantNumeric: "tabular-nums" }}>
                      {activeCompanies}
                    </Text>
                    <Text fontSize="10.5px" fontWeight="600" color="green.500">{companyActivePct}% of total</Text>
                  </Box>
                  <Box p={3} borderRadius="16px" bg={t.subtleBg}>
                    <Flex align="center" gap={1.5}>
                      <Box w="7px" h="7px" borderRadius="full" bg="gray.400" />
                      <Text fontSize="11px" fontWeight="700" color={t.muted}>Inactive</Text>
                    </Flex>
                    <Text fontSize="22px" fontWeight="800" color={t.heading} mt={1} sx={{ fontVariantNumeric: "tabular-nums" }}>
                      {inactiveCompanies}
                    </Text>
                    <Text fontSize="10.5px" fontWeight="600" color={t.muted}>
                      {Math.max(0, 100 - companyActivePct)}% of total
                    </Text>
                  </Box>
                </SimpleGrid>
              </Box>
            ) : (
              <Flex mt={4} align="center" gap={4}>
                <Box w="110px" h="110px" position="relative" flexShrink={0}>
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
                      <Flex position="absolute" inset={0} direction="column" align="center" justify="center" pointerEvents="none">
                        <Text fontSize="18px" fontWeight="800" color={t.heading} lineHeight="1" sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {totalEmployees}
                        </Text>
                        <Text fontSize="8.5px" fontWeight="800" color={t.muted} mt="2px">
                          TOTAL
                        </Text>
                      </Flex>
                    </>
                  ) : (
                    <Flex h="full" align="center" justify="center" borderRadius="full" bg={t.subtleBg}>
                      <Text fontSize="11px" color={t.muted} fontWeight="600">No data</Text>
                    </Flex>
                  )}
                </Box>
                <VStack flex="1" align="stretch" spacing={2} minW={0}>
                  {[
                    { label: "Active", count: activeEmployees, pct: employeeActivePct, color: t.accent },
                    { label: "Setup Pending", count: pendingEmployees, pct: employeePendingPct, color: "#F59E0B" },
                    { label: "Inactive", count: inactiveEmployees, pct: employeeInactivePct, color: "#94A3B8" },
                  ].map((row) => (
                    <Flex key={row.label} align="center" justify="space-between" gap={2} px={3} py={2} borderRadius="12px" bg={t.subtleBg}>
                      <Flex align="center" gap={2} minW={0}>
                        <Box w="8px" h="8px" borderRadius="full" bg={row.color} flexShrink={0} />
                        <Text fontSize="12px" fontWeight="700" color={t.body} noOfLines={1}>
                          {row.label}
                        </Text>
                      </Flex>
                      <Text fontSize="12.5px" fontWeight="800" color={t.heading} sx={{ fontVariantNumeric: "tabular-nums" }} flexShrink={0}>
                        {row.count} <Box as="span" color={t.muted} fontWeight="600" fontSize="10.5px">({row.pct}%)</Box>
                      </Text>
                    </Flex>
                  ))}
                </VStack>
              </Flex>
            )}
          </MobileCard>
        )}

        {/* Recent Companies Grouped Native List */}
        <Box>
          <MobileSectionHeader
            title="Recent Companies"
            count={totalCompanies}
            actionLabel="See all"
            onAction={() => router.push("/dashboard/companies")}
          />
          {loading && !summary ? (
            <VStack spacing={2.5} align="stretch">
              <Skeleton h="64px" borderRadius="18px" />
              <Skeleton h="64px" borderRadius="18px" />
              <Skeleton h="64px" borderRadius="18px" />
            </VStack>
          ) : recentCompanies.length ? (
            <MobileListGroup>
              {recentCompanies.slice(0, 5).map((company: any) => {
                const isActive = company.is_active !== false;
                return (
                  <MobileListRow
                    key={company._id}
                    leading={
                      <PrivateAvatar
                        src={company?.logo?.url || undefined}
                        name={company.company_name}
                        size="sm"
                        w="40px"
                        h="40px"
                        borderRadius="13px"
                        bgGradient={t.accentGradient}
                        color="white"
                        fontWeight="800"
                      />
                    }
                    title={company.company_name}
                    subtitle={`#${company.companyCode || "—"} · ${company.createdAt ? new Date(company.createdAt).toLocaleDateString() : "New"}`}
                    trailing={
                      <Badge
                        colorScheme={isActive ? "green" : "gray"}
                        variant="subtle"
                        borderRadius="full"
                        px={2.5}
                        py="3px"
                        fontSize="10px"
                        fontWeight="800"
                      >
                        {isActive ? "Active" : "Inactive"}
                      </Badge>
                    }
                    showChevron
                    onClick={() => router.push(`/dashboard/companies?company=${company._id}`)}
                  />
                );
              })}
            </MobileListGroup>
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
