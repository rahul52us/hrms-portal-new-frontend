"use client";

import React, { useMemo, useState } from "react";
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
  FiAlertCircle,
  FiArrowRight,
  FiBriefcase,
  FiCalendar,
  FiCheckSquare,
  FiChevronRight,
  FiClock,
  FiCreditCard,
  FiLayers,
  FiMapPin,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTrendingUp,
  FiUserCheck,
  FiUsers,
} from "react-icons/fi";
import ManagerApprovalInbox from "@/app/component/approvals/ManagerApprovalInbox";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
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
} from "@/app/component/superadmin/mobile/MobilePrimitives";

ChartJS.register(ArcElement, Tooltip);

const num = (v: any) => Number(v || 0);

const fmtDate = (value: any) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
};

const ActiveRing = ({ percent, color }: { percent: number; color: string }) => {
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
      <Flex position="absolute" inset={0} direction="column" align="center" justify="center">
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
          ACTIVE
        </Text>
      </Flex>
    </Box>
  );
};

const BarBreakdown = ({
  items = [],
  total = 0,
  emptyText,
}: {
  items: any[];
  total: number;
  emptyText: string;
}) => {
  const t = useMobileAppTokens();
  if (!items.length) {
    return (
      <Text py={6} textAlign="center" fontSize="12.5px" color={t.muted} fontWeight="600">
        {emptyText}
      </Text>
    );
  }
  return (
    <VStack align="stretch" spacing={2.5} mt={3.5}>
      {items.slice(0, 6).map((item: any) => {
        const val = num(item.value);
        const pct = total > 0 ? Math.round((val / total) * 100) : 0;
        return (
          <Box key={item.label}>
            <Flex justify="space-between" align="center" gap={2} mb={1}>
              <Text fontSize="12.5px" fontWeight="700" color={t.heading} noOfLines={1}>
                {item.label}
              </Text>
              <Text
                fontSize="12px"
                fontWeight="800"
                color={t.accentSoftText}
                sx={{ fontVariantNumeric: "tabular-nums" }}
                flexShrink={0}
              >
                {val}{" "}
                <Box as="span" color={t.muted} fontWeight="600">
                  ({pct}%)
                </Box>
              </Text>
            </Flex>
            <Box h="7px" w="full" borderRadius="full" bg={t.subtleBg} overflow="hidden">
              <Box
                h="full"
                w={`${pct}%`}
                backgroundImage={t.accentGradient}
                borderRadius="full"
                transition="width 0.35s ease"
              />
            </Box>
          </Box>
        );
      })}
    </VStack>
  );
};

const MobileHrDashboard = observer(() => {
  const router = useRouter();
  const t = useMobileAppTokens();
  const { auth, dashboardStore } = stores;

  const [breakdownTab, setBreakdownTab] = useState<"status" | "depts" | "sites" | "teams">("status");
  const [milestoneTab, setMilestoneTab] = useState<"joiners" | "birthdays" | "anniversaries">("joiners");

  const summary = dashboardStore.hrSummary || {};
  const stats = summary.summary || {};
  const scope = summary.scope || {};
  const hasLoaded = Boolean(dashboardStore.hrSummary && Object.keys(dashboardStore.hrSummary).length > 0);
  const loading = dashboardStore.hrSummaryLoading;
  const error = dashboardStore.hrSummaryError;

  const totalEmployees = num(stats.totalEmployees);
  const activeEmployees = num(stats.activeEmployees);
  const pendingEmployees = num(stats.pendingEmployees);
  const inactiveEmployees = Math.max(0, totalEmployees - activeEmployees - pendingEmployees);
  const activePct = totalEmployees > 0 ? Math.round((activeEmployees / totalEmployees) * 100) : 0;
  const pendingPct = totalEmployees > 0 ? Math.round((pendingEmployees / totalEmployees) * 100) : 0;
  const inactivePct = Math.max(0, 100 - activePct - pendingPct);
  const incompleteProfiles = num(stats.incompleteProfiles);
  const profileReadyPct =
    totalEmployees > 0 ? Math.round(((totalEmployees - incompleteProfiles) / totalEmployees) * 100) : 0;

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  const quickDock = useMemo(() => {
    const items = [
      {
        label: "Add Emp",
        sub: "Onboard",
        icon: FiPlus,
        href: "/dashboard/users?action=add",
        grad: "linear-gradient(135deg, #2563EB 0%, #38BDF8 100%)",
        glow: "rgba(37,99,235,0.35)",
        show: hasPermission(auth.user, PERMISSION_KEYS.CREATE_USERS),
      },
      {
        label: "Attend",
        sub: "Register",
        icon: FiCheckSquare,
        href: "/dashboard/attendance",
        grad: "linear-gradient(135deg, #0D9488 0%, #34D399 100%)",
        glow: "rgba(13,148,136,0.35)",
        show: hasPermission(auth.user, PERMISSION_KEYS.VIEW_ATTENDANCE),
      },
      {
        label: "Leave",
        sub: "Requests",
        icon: FiCalendar,
        href: "/dashboard/leave-management",
        grad: "linear-gradient(135deg, #7C3AED 0%, #C084FC 100%)",
        glow: "rgba(124,58,237,0.35)",
        show:
          hasPermission(auth.user, PERMISSION_KEYS.VIEW_LEAVE_REQUESTS) ||
          hasPermission(auth.user, PERMISSION_KEYS.VIEW_WORKFORCE_POLICIES),
      },
      {
        label: "Payroll",
        sub: "Runs",
        icon: FiCreditCard,
        href: "/dashboard/payroll",
        grad: "linear-gradient(135deg, #EA580C 0%, #FBBF24 100%)",
        glow: "rgba(234,88,12,0.35)",
        show: hasPermission(auth.user, PERMISSION_KEYS.VIEW_PAYROLL),
      },
      {
        label: "Depts",
        sub: "Units",
        icon: FiBriefcase,
        href: "/dashboard/departments",
        grad: "linear-gradient(135deg, #0891B2 0%, #3B82F6 100%)",
        glow: "rgba(8,145,178,0.35)",
        show: hasPermission(auth.user, PERMISSION_KEYS.VIEW_DEPARTMENTS),
      },
      {
        label: "Sites",
        sub: "Offices",
        icon: FiMapPin,
        href: "/dashboard/locations",
        grad: "linear-gradient(135deg, #16A34A 0%, #10B981 100%)",
        glow: "rgba(22,163,74,0.35)",
        show: hasPermission(auth.user, PERMISSION_KEYS.VIEW_LOCATIONS),
      },
    ];
    return items.filter((i) => i.show).slice(0, 4);
  }, [auth.user]);

  const pulseMetrics = useMemo(
    () => [
      {
        label: "Employees",
        value: totalEmployees,
        icon: FiUsers,
        color: "#3B82F6",
        bg: "rgba(59,130,246,0.12)",
        href: "/dashboard/users",
      },
      {
        label: "Managers",
        value: num(stats.managers),
        icon: FiUserCheck,
        color: "#8B5CF6",
        bg: "rgba(139,92,246,0.12)",
        href: "/dashboard/users",
      },
      {
        label: "Dept Heads",
        value: num(stats.departmentHeads),
        icon: FiBriefcase,
        color: "#EC4899",
        bg: "rgba(236,72,153,0.12)",
        href: "/dashboard/departments",
      },
      {
        label: "Depts",
        value: num(stats.departments),
        icon: FiLayers,
        color: "#14B8A6",
        bg: "rgba(20,184,166,0.12)",
        href: "/dashboard/departments",
      },
      {
        label: "Teams",
        value: num(stats.teams),
        icon: FiUsers,
        color: "#06B6D4",
        bg: "rgba(6,182,212,0.13)",
        href: "/dashboard/departments",
      },
      {
        label: "Locations",
        value: num(stats.locations),
        icon: FiMapPin,
        color: "#F59E0B",
        bg: "rgba(245,158,11,0.14)",
        href: "/dashboard/locations",
      },
    ],
    [
      stats.departmentHeads,
      stats.departments,
      stats.locations,
      stats.managers,
      stats.teams,
      totalEmployees,
    ]
  );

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

  const activeMilestones =
    milestoneTab === "joiners"
      ? {
          items: summary.upcoming?.newJoiners || [],
          empty: "No new joiners this month.",
          key: "joiningDate",
        }
      : milestoneTab === "birthdays"
        ? {
            items: summary.upcoming?.birthdays || [],
            empty: "No birthdays this month.",
            key: "dateOfBirth",
          }
        : {
            items: summary.upcoming?.anniversaries || [],
            empty: "No anniversaries this month.",
            key: "joiningDate",
          };

  const openGlobalSearch = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("hr-mobile-open-search"));
    }
  };

  return (
    <MobileScreen pt={3}>
      <VStack align="stretch" spacing={4}>
        {/* Sleek Inline Quick Search Trigger */}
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
              Search pages or employees...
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

        {/* Executive Hero Workforce Card (1:1 Super Admin Parity) */}
        <Box
          position="relative"
          overflow="hidden"
          borderRadius="28px"
          backgroundImage={t.heroGradient}
          p={{ base: 5, md: 6 }}
          color="white"
          boxShadow={`0 22px 44px -18px ${hexToRgba(t.accent, 0.58)}`}
        >
          {/* Ambient Glow Orbs + Dot Grid Texture */}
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
                {scope.mode === "scoped" ? "Scoped HR" : "Workforce Live"} · {todayLabel}
              </Text>
            </Flex>
            <IconButton
              aria-label="Refresh HR dashboard"
              icon={<FiRefreshCw size={15} />}
              isLoading={loading}
              onClick={() => dashboardStore.fetchHrSummary().catch(() => undefined)}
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

          <Flex position="relative" align="center" justify="space-between" gap={4}>
            <Box minW={0} flex="1">
              <Text
                fontSize="11px"
                fontWeight="700"
                color="whiteAlpha.700"
                textTransform="uppercase"
                letterSpacing="0.08em"
              >
                Active Employees
              </Text>
              <Flex align="baseline" gap={2} mt={1}>
                {loading && !hasLoaded ? (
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
                      {activeEmployees.toLocaleString()}
                    </Text>
                    <Text fontSize="15px" fontWeight="600" color="whiteAlpha.700">
                      / {totalEmployees.toLocaleString()}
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
                  <Text>{profileReadyPct}% Ready</Text>
                </Flex>
                <Text fontSize="12px" color="whiteAlpha.800" fontWeight="600">
                  {pendingEmployees} pending setup
                </Text>
              </Flex>
            </Box>
            <ActiveRing percent={activePct} color="#34D399" />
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
              { label: "Depts", val: num(stats.departments) },
              { label: "Teams", val: num(stats.teams) },
              { label: "Sites", val: num(stats.locations) },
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
                  {loading && !hasLoaded ? "—" : item.val.toLocaleString()}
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

        {/* Glossy Quick Actions 4-Col Squircle Dock */}
        {quickDock.length > 0 && (
          <Box>
            <MobileSectionHeader title="Quick Actions" mb={2.5} />
            <SimpleGrid columns={quickDock.length} spacing={{ base: 2.5, md: 3.5 }}>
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
        )}

        {/* Manager Approval Inbox */}
        {auth.sessionReady && auth.user && <ManagerApprovalInbox />}

        {error ? (
          <Alert status="error" borderRadius="18px" fontSize="13px" alignItems="center">
            <AlertIcon />
            <AlertDescription flex="1">{error}</AlertDescription>
            <Button
              size="xs"
              ml={2}
              borderRadius="full"
              colorScheme="red"
              variant="outline"
              onClick={() => dashboardStore.fetchHrSummary().catch(() => undefined)}
            >
              Retry
            </Button>
          </Alert>
        ) : null}

        {/* Interactive Organization Pulse Cards (Swipe on Phone, Grid on Tablet) */}
        <Box>
          <MobileSectionHeader title="Organization Pulse" />
          {loading && !hasLoaded ? (
            <SimpleGrid columns={{ base: 3, md: 3, lg: 6 }} spacing={2.5}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Skeleton
                  key={i}
                  h="104px"
                  borderRadius="20px"
                  display={{ base: i < 3 ? "block" : "none", md: "block" }}
                />
              ))}
            </SimpleGrid>
          ) : (
            <Box
              w="full"
              display={{ base: "flex", md: "grid" }}
              gridTemplateColumns={{ md: "repeat(3, minmax(0, 1fr))", lg: "repeat(6, minmax(0, 1fr))" }}
              gap={{ base: 2.5, md: 3 }}
              overflowX={{ base: "auto", md: "visible" }}
              pb={{ base: 1.5, md: 0 }}
              pr={{ base: 1, md: 0 }}
              sx={{
                scrollSnapType: "x proximity",
                WebkitOverflowScrolling: "touch",
                scrollbarWidth: "none",
                "&::-webkit-scrollbar": { display: "none" },
              }}
            >
              {pulseMetrics.map((m) => (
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
          )}
        </Box>

        {/* Interactive Breakdown Card (Status / Depts / Sites / Teams) */}
        <MobileCard p={4}>
          <MobileSegmentedControl<"status" | "depts" | "sites" | "teams">
            layoutId="hr-breakdown-seg"
            size="sm"
            value={breakdownTab}
            onChange={setBreakdownTab}
            options={[
              { value: "status", label: "Status" },
              { value: "depts", label: "Depts" },
              { value: "sites", label: "Sites" },
              { value: "teams", label: "Teams" },
            ]}
          />

          {loading && !hasLoaded ? (
            <Skeleton h="120px" borderRadius="14px" mt={4} />
          ) : breakdownTab === "status" ? (
            <Box mt={4}>
              <Flex align="center" gap={4}>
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
                    { label: "Active", count: activeEmployees, pct: activePct, color: t.accent },
                    { label: "Pending", count: pendingEmployees, pct: pendingPct, color: "#F59E0B" },
                    { label: "Inactive", count: inactiveEmployees, pct: inactivePct, color: "#94A3B8" },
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
                onClick={() => router.push("/dashboard/users")}
              >
                Manage All Employees
              </Button>
            </Box>
          ) : breakdownTab === "depts" ? (
            <BarBreakdown
              items={summary.breakdowns?.departments || []}
              total={totalEmployees}
              emptyText="No department breakdown yet."
            />
          ) : breakdownTab === "sites" ? (
            <BarBreakdown
              items={summary.breakdowns?.locations || []}
              total={totalEmployees}
              emptyText="No location breakdown yet."
            />
          ) : (
            <BarBreakdown
              items={summary.breakdowns?.teams || []}
              total={totalEmployees}
              emptyText="No team breakdown yet."
            />
          )}
        </MobileCard>

        {/* Pending HR Work Queue */}
        {(summary.pendingWork || []).length > 0 && (
          <Box>
            <MobileSectionHeader
              title="Pending HR Work"
              count={(summary.pendingWork || []).filter((i: any) => num(i.count) > 0).length}
            />
            <MobileListGroup>
              {(summary.pendingWork || []).map((item: any) => {
                const count = num(item.count);
                const active = count > 0;
                return (
                  <MobileListRow
                    key={item.key}
                    icon={FiAlertCircle}
                    iconBg={active ? "rgba(249,115,22,0.14)" : "rgba(16,185,129,0.12)"}
                    iconColor={active ? "orange.500" : "green.500"}
                    title={item.label}
                    subtitle={active ? "Tap to open work queue" : "All clear"}
                    trailing={
                      <Badge
                        colorScheme={active ? "orange" : "green"}
                        variant={active ? "solid" : "subtle"}
                        borderRadius="full"
                        px={2.5}
                        py="2px"
                        fontSize="11px"
                        fontWeight="800"
                      >
                        {count}
                      </Badge>
                    }
                    showChevron={active}
                    onClick={active ? () => router.push(item.href) : undefined}
                  />
                );
              })}
            </MobileListGroup>
          </Box>
        )}

        {/* Upcoming Milestones Card */}
        <MobileCard p={4}>
          <MobileSectionHeader title="Upcoming Milestones" mb={2.5} />
          <MobileSegmentedControl<"joiners" | "birthdays" | "anniversaries">
            layoutId="hr-milestones-seg"
            size="sm"
            value={milestoneTab}
            onChange={setMilestoneTab}
            options={[
              { value: "joiners", label: "Joiners" },
              { value: "birthdays", label: "Birthdays" },
              { value: "anniversaries", label: "Anniv." },
            ]}
          />
          {activeMilestones.items.length ? (
            <VStack align="stretch" spacing={2} mt={3}>
              {activeMilestones.items.slice(0, 5).map((u: any) => (
                <Flex key={u._id} align="center" gap={3} p={2.5} borderRadius="14px" bg={t.subtleBg}>
                  <PrivateAvatar
                    size="sm"
                    name={u.name}
                    src={u?.pic?.url || undefined}
                    borderRadius="12px"
                    bg={t.accentSoftBg}
                    color={t.accentSoftText}
                  />
                  <Box flex="1" minW={0}>
                    <Text fontSize="13.5px" fontWeight="700" color={t.heading} noOfLines={1}>
                      {u.name}
                    </Text>
                    <Text fontSize="11px" color={t.muted} noOfLines={1}>
                      {u.department || u.designation || "Employee"}
                    </Text>
                  </Box>
                  <Badge
                    borderRadius="full"
                    px={2.5}
                    py="2px"
                    fontSize="10.5px"
                    fontWeight="700"
                    bg={t.cardBg}
                    color={t.heading}
                  >
                    {fmtDate(u[activeMilestones.key])}
                  </Badge>
                </Flex>
              ))}
            </VStack>
          ) : (
            <Text py={5} textAlign="center" fontSize="12.5px" color={t.muted} fontWeight="600">
              {activeMilestones.empty}
            </Text>
          )}
        </MobileCard>

        {/* Recent Employees Elevated Accent Cards */}
        <Box>
          <MobileSectionHeader
            title="Recent Employees"
            count={totalEmployees}
            actionLabel="See all"
            onAction={() => router.push("/dashboard/users")}
          />
          {loading && !hasLoaded ? (
            <VStack spacing={2.5} align="stretch">
              <Skeleton h="72px" borderRadius="20px" />
              <Skeleton h="72px" borderRadius="20px" />
            </VStack>
          ) : (summary.recentEmployees || []).length ? (
            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={2.5}>
              {(summary.recentEmployees || []).slice(0, 6).map((emp: any) => {
                const stColor =
                  emp.status === "active" ? "#10B981" : emp.status === "inactive" ? "#EF4444" : "#F59E0B";
                return (
                  <MobileCard
                    key={emp._id || emp.username}
                    p={0}
                    radius="20px"
                    onClick={() => router.push("/dashboard/users")}
                  >
                    <Flex align="stretch">
                      <Box w="5px" bg={stColor} flexShrink={0} />
                      <Flex flex="1" align="center" gap={3} p={3.5} minW={0}>
                        <PrivateAvatar
                          size="sm"
                          w="42px"
                          h="42px"
                          borderRadius="13px"
                          name={emp.name || emp.username}
                          src={emp?.pic?.url || undefined}
                          bgGradient={t.accentGradient}
                          color="white"
                          fontWeight="800"
                          flexShrink={0}
                        />
                        <Box flex="1" minW={0}>
                          <Text fontSize="14px" fontWeight="800" color={t.heading} noOfLines={1}>
                            {emp.name || "Unnamed"}
                          </Text>
                          <Text fontSize="11px" color={t.muted} noOfLines={1} mt={0.5}>
                            {[emp.designation, emp.department].filter(Boolean).join(" · ") ||
                              emp.username ||
                              "Employee"}
                          </Text>
                        </Box>
                        <Flex direction="column" align="flex-end" gap={1.5} flexShrink={0}>
                          <Badge
                            colorScheme={
                              emp.status === "active" ? "green" : emp.status === "inactive" ? "red" : "orange"
                            }
                            variant="subtle"
                            borderRadius="full"
                            px={2.5}
                            py="2px"
                            fontSize="9.5px"
                            fontWeight="800"
                            textTransform="capitalize"
                          >
                            {emp.status || "pending"}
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
                No employees found in this scope.
              </Text>
            </MobileCard>
          )}
        </Box>
      </VStack>
    </MobileScreen>
  );
});

export default MobileHrDashboard;
