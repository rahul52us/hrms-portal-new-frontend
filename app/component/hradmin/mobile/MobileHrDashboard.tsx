"use client";

import React, { useMemo, useState } from "react";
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
  FiAlertCircle,
  FiBriefcase,
  FiCalendar,
  FiCheckSquare,
  FiClock,
  FiCreditCard,
  FiLayers,
  FiMapPin,
  FiPlus,
  FiRefreshCw,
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
  const size = 76;
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <Box position="relative" w={`${size}px`} h={`${size}px`} flexShrink={0}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={stroke} />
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

const BarBreakdown = ({ items = [], total = 0, emptyText }: { items: any[]; total: number; emptyText: string }) => {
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
              <Text fontSize="12px" fontWeight="800" color={t.accentSoftText} sx={{ fontVariantNumeric: "tabular-nums" }} flexShrink={0}>
                {val} <Box as="span" color={t.muted} fontWeight="600">({pct}%)</Box>
              </Text>
            </Flex>
            <Box h="7px" w="full" borderRadius="full" bg={t.subtleBg} overflow="hidden">
              <Box h="full" w={`${pct}%`} backgroundImage={t.accentGradient} borderRadius="full" transition="width 0.35s ease" />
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
  const profileReadyPct = totalEmployees > 0 ? Math.round(((totalEmployees - incompleteProfiles) / totalEmployees) * 100) : 0;

  const quickDock = useMemo(() => {
    const items = [
      {
        label: "Add Emp",
        icon: FiPlus,
        href: "/dashboard/users?action=add",
        grad: "linear-gradient(135deg, #2563EB, #38BDF8)",
        show: hasPermission(auth.user, PERMISSION_KEYS.CREATE_USERS),
      },
      {
        label: "Attend",
        icon: FiCheckSquare,
        href: "/dashboard/attendance",
        grad: "linear-gradient(135deg, #0D9488, #34D399)",
        show: hasPermission(auth.user, PERMISSION_KEYS.VIEW_ATTENDANCE),
      },
      {
        label: "Leave",
        icon: FiCalendar,
        href: "/dashboard/leave-management",
        grad: "linear-gradient(135deg, #7C3AED, #C084FC)",
        show:
          hasPermission(auth.user, PERMISSION_KEYS.VIEW_LEAVE_REQUESTS) ||
          hasPermission(auth.user, PERMISSION_KEYS.VIEW_WORKFORCE_POLICIES),
      },
      {
        label: "Payroll",
        icon: FiCreditCard,
        href: "/dashboard/payroll",
        grad: "linear-gradient(135deg, #EA580C, #FBBF24)",
        show: hasPermission(auth.user, PERMISSION_KEYS.VIEW_PAYROLL),
      },
      {
        label: "Depts",
        icon: FiBriefcase,
        href: "/dashboard/departments",
        grad: "linear-gradient(135deg, #0891B2, #3B82F6)",
        show: hasPermission(auth.user, PERMISSION_KEYS.VIEW_DEPARTMENTS),
      },
      {
        label: "Sites",
        icon: FiMapPin,
        href: "/dashboard/locations",
        grad: "linear-gradient(135deg, #16A34A, #10B981)",
        show: hasPermission(auth.user, PERMISSION_KEYS.VIEW_LOCATIONS),
      },
    ];
    return items.filter((i) => i.show).slice(0, 4);
  }, [auth.user]);

  const pulseMetrics = useMemo(
    () => [
      { label: "Employees", value: totalEmployees, icon: FiUsers, color: "#3B82F6", bg: "rgba(59,130,246,0.12)" },
      { label: "Managers", value: num(stats.managers), icon: FiUserCheck, color: "#8B5CF6", bg: "rgba(139,92,246,0.12)" },
      { label: "Dept Heads", value: num(stats.departmentHeads), icon: FiBriefcase, color: "#EC4899", bg: "rgba(236,72,153,0.12)" },
      { label: "Departments", value: num(stats.departments), icon: FiLayers, color: "#14B8A6", bg: "rgba(20,184,166,0.12)" },
      { label: "Teams", value: num(stats.teams), icon: FiUsers, color: "#06B6D4", bg: "rgba(6,182,212,0.13)" },
      { label: "Locations", value: num(stats.locations), icon: FiMapPin, color: "#F59E0B", bg: "rgba(245,158,11,0.14)" },
    ],
    [stats.departmentHeads, stats.departments, stats.locations, stats.managers, stats.teams, totalEmployees]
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
      ? { items: summary.upcoming?.newJoiners || [], empty: "No new joiners this month.", key: "joiningDate", icon: FiTrendingUp, color: "green.500" }
      : milestoneTab === "birthdays"
        ? { items: summary.upcoming?.birthdays || [], empty: "No birthdays this month.", key: "dateOfBirth", icon: FiCalendar, color: "purple.500" }
        : { items: summary.upcoming?.anniversaries || [], empty: "No anniversaries this month.", key: "joiningDate", icon: FiClock, color: "orange.500" };

  return (
    <MobileScreen>
      <VStack align="stretch" spacing={4}>
        {/* Hero Workforce Card */}
        <Box
          position="relative"
          overflow="hidden"
          borderRadius="26px"
          backgroundImage={t.heroGradient}
          p={5}
          color="white"
          boxShadow={`0 18px 36px -14px ${hexToRgba(t.accent, 0.45)}`}
        >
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

          <Flex position="relative" align="center" justify="space-between" gap={3} mb={4}>
            <Flex align="center" gap={1.5} px={2.5} py="4px" borderRadius="full" bg="rgba(255,255,255,0.14)">
              <Box w="6px" h="6px" borderRadius="full" bg="#34D399" />
              <Text fontSize="10px" fontWeight="800" letterSpacing="0.06em" textTransform="uppercase">
                {scope.mode === "scoped" ? "Scoped HR" : "Company Workforce"}
              </Text>
            </Flex>
            <IconButton
              aria-label="Refresh HR dashboard"
              icon={<FiRefreshCw size={15} />}
              isLoading={loading}
              onClick={() => dashboardStore.fetchHrSummary().catch(() => undefined)}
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
                Active Employees
              </Text>
              <Flex align="baseline" gap={2} mt={1}>
                {loading && !hasLoaded ? (
                  <Skeleton h="34px" w="110px" borderRadius="10px" startColor="whiteAlpha.200" endColor="whiteAlpha.400" />
                ) : (
                  <>
                    <Text fontSize="34px" fontWeight="800" lineHeight="1" letterSpacing="-0.03em" sx={{ fontVariantNumeric: "tabular-nums" }}>
                      {activeEmployees.toLocaleString()}
                    </Text>
                    <Text fontSize="14px" fontWeight="600" color="whiteAlpha.700">
                      / {totalEmployees.toLocaleString()}
                    </Text>
                  </>
                )}
              </Flex>
              <Text fontSize="12.5px" color="whiteAlpha.800" mt={2} lineHeight="1.35">
                {loading && !hasLoaded
                  ? "Loading live workforce data..."
                  : `${profileReadyPct}% profiles complete · ${pendingEmployees} pending setup`}
              </Text>
            </Box>
            <ActiveRing percent={activePct} color="#34D399" />
          </Flex>
        </Box>

        {/* Quick Actions 4-Col Squircle Dock */}
        {quickDock.length > 0 && (
          <SimpleGrid columns={quickDock.length} spacing={2.5}>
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
        )}

        {/* Manager Approval Inbox */}
        {auth.sessionReady && auth.user && <ManagerApprovalInbox />}

        {error ? (
          <Alert status="error" borderRadius="18px" fontSize="13px">
            <AlertIcon />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {/* Swipeable HR Pulse KPIs (Proper Left Gutter Alignment) */}
        <Box>
          <MobileSectionHeader title="Organization Pulse" />
          {loading && !hasLoaded ? (
            <SimpleGrid columns={3} spacing={2.5}>
              <Skeleton h="96px" borderRadius="18px" />
              <Skeleton h="96px" borderRadius="18px" />
              <Skeleton h="96px" borderRadius="18px" />
            </SimpleGrid>
          ) : (
            <Flex
              w="full"
              gap={2.5}
              overflowX="auto"
              pb={1.5}
              pr={1}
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
                  flex="0 0 116px"
                  scrollSnapAlign="start"
                  bg={t.cardBg}
                  borderWidth="1px"
                  borderColor={t.border}
                  borderRadius="20px"
                  p={3.5}
                  boxShadow={t.cardShadow}
                >
                  <Flex w="34px" h="34px" borderRadius="11px" bg={m.bg} color={m.color} align="center" justify="center" mb={2.5}>
                    <Icon as={m.icon} boxSize="17px" />
                  </Flex>
                  <Text fontSize="22px" fontWeight="800" color={t.heading} lineHeight="1" sx={{ fontVariantNumeric: "tabular-nums" }}>
                    {m.value.toLocaleString()}
                  </Text>
                  <Text fontSize="11px" fontWeight="600" color={t.muted} mt={1} noOfLines={1}>
                    {m.label}
                  </Text>
                </Box>
              ))}
            </Flex>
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
            <Flex mt={4} align="center" gap={4}>
              <Box w="108px" h="108px" position="relative" flexShrink={0}>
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
                  { label: "Active", count: activeEmployees, pct: activePct, color: t.accent },
                  { label: "Pending", count: pendingEmployees, pct: pendingPct, color: "#F59E0B" },
                  { label: "Inactive", count: inactiveEmployees, pct: inactivePct, color: "#94A3B8" },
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
          ) : breakdownTab === "depts" ? (
            <BarBreakdown items={summary.breakdowns?.departments || []} total={totalEmployees} emptyText="No department breakdown yet." />
          ) : breakdownTab === "sites" ? (
            <BarBreakdown items={summary.breakdowns?.locations || []} total={totalEmployees} emptyText="No location breakdown yet." />
          ) : (
            <BarBreakdown items={summary.breakdowns?.teams || []} total={totalEmployees} emptyText="No team breakdown yet." />
          )}
        </MobileCard>

        {/* Pending HR Work Queue */}
        {(summary.pendingWork || []).length > 0 && (
          <Box>
            <MobileSectionHeader title="Pending HR Work" count={(summary.pendingWork || []).filter((i: any) => num(i.count) > 0).length} />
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
                  <PrivateAvatar size="sm" name={u.name} src={u?.pic?.url || undefined} borderRadius="12px" bg={t.accentSoftBg} color={t.accentSoftText} />
                  <Box flex="1" minW={0}>
                    <Text fontSize="13.5px" fontWeight="700" color={t.heading} noOfLines={1}>{u.name}</Text>
                    <Text fontSize="11px" color={t.muted} noOfLines={1}>{u.department || u.designation || "Employee"}</Text>
                  </Box>
                  <Badge borderRadius="full" px={2.5} py="2px" fontSize="10.5px" fontWeight="700" bg={t.cardBg} color={t.heading}>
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

        {/* Recent Employees */}
        <Box>
          <MobileSectionHeader
            title="Recent Employees"
            count={totalEmployees}
            actionLabel="See all"
            onAction={() => router.push("/dashboard/users")}
          />
          {loading && !hasLoaded ? (
            <VStack spacing={2.5} align="stretch">
              <Skeleton h="64px" borderRadius="18px" />
              <Skeleton h="64px" borderRadius="18px" />
            </VStack>
          ) : (summary.recentEmployees || []).length ? (
            <MobileListGroup>
              {(summary.recentEmployees || []).slice(0, 6).map((emp: any) => (
                <MobileListRow
                  key={emp._id || emp.username}
                  leading={
                    <PrivateAvatar
                      size="sm"
                      w="40px"
                      h="40px"
                      borderRadius="13px"
                      name={emp.name || emp.username}
                      src={emp?.pic?.url || undefined}
                      bgGradient={t.accentGradient}
                      color="white"
                      fontWeight="800"
                    />
                  }
                  title={emp.name || "Unnamed"}
                  subtitle={[emp.designation, emp.department].filter(Boolean).join(" · ") || emp.username || "Employee"}
                  trailing={
                    <Badge
                      colorScheme={emp.status === "active" ? "green" : emp.status === "inactive" ? "red" : "orange"}
                      variant="subtle"
                      borderRadius="full"
                      px={2}
                      py="2px"
                      fontSize="9.5px"
                      fontWeight="800"
                      textTransform="capitalize"
                    >
                      {emp.status || "pending"}
                    </Badge>
                  }
                  onClick={() => router.push("/dashboard/users")}
                  showChevron
                />
              ))}
            </MobileListGroup>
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
