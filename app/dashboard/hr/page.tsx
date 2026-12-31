"use client";

import PermissionGate from "@/app/component/common/PermissionGate";
import ManagerApprovalInbox from "@/app/component/approvals/ManagerApprovalInbox";
import {
  V2PageHeader,
  V2SectionCard,
  V2StatCard,
  useWorkspaceV2Tokens,
} from "@/app/component/common/WorkspaceV2Primitives";
import { PERMISSION_KEYS, hasPermission } from "@/app/config/utils/permissions";
import stores from "@/app/store/stores";
import MobileHrDashboard from "@/app/component/hradmin/mobile/MobileHrDashboard";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";
import {
  Badge,
  Box,
  Button,
  Center,
  Flex,
  Grid,
  Heading,
  HStack,
  Icon,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  VStack,
  useColorModeValue,
} from "@chakra-ui/react";
import { ArcElement, Chart as ChartJS, Legend, Tooltip } from "chart.js";
import { Doughnut } from "react-chartjs-2";
import { PrivateAvatar as Avatar } from "@/app/component/common/PrivateImage";
import { observer } from "mobx-react-lite";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import {
  FiActivity,
  FiAlertCircle,
  FiArrowRight,
  FiArrowUpRight,
  FiBriefcase,
  FiCalendar,
  FiClock,
  FiLayers,
  FiMapPin,
  FiPieChart,
  FiPlus,
  FiRefreshCw,
  FiShield,
  FiTrendingUp,
  FiUserCheck,
  FiUsers,
} from "react-icons/fi";

ChartJS.register(ArcElement, Tooltip, Legend);

const numberValue = (value: any) => Number(value || 0);

const formatDate = (value: any) => {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not set";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const BreakdownList = ({
  items = [],
  total = 0,
  emptyText = "No data yet",
  accentColor = "blue",
  icon = FiPieChart,
}: any) => {
  const t = useWorkspaceV2Tokens();
  const barColors: Record<string, string> = {
    blue: `linear(to-r, ${t.accentHex}, #3B82F6)`,
    purple: "linear(to-r, #7C3AED, #A855F7)",
    pink: "linear(to-r, #EC4899, #F43F5E)",
    orange: "linear(to-r, #EA580C, #F59E0B)",
  };
  const gradient = barColors[accentColor] || barColors.blue;

  if (!items.length) {
    return (
      <Center
        py={6}
        px={4}
        bg={t.subtleSurfaceBg}
        borderRadius="14px"
        borderWidth="1px"
        borderColor={t.subtleBorderColor}
      >
        <VStack spacing={2}>
          <Center boxSize={10} bg={t.pillBg} borderRadius="xl" color={t.pillColor}>
            <Icon as={icon} boxSize={4} />
          </Center>
          <Text fontSize="xs" fontWeight="700" color={t.mutedColor}>
            {emptyText}
          </Text>
        </VStack>
      </Center>
    );
  }

  return (
    <Stack spacing={2.5}>
      {items.slice(0, 6).map((item: any) => {
        const value = numberValue(item.value);
        const percent = total ? Math.round((value / total) * 100) : 0;
        return (
          <Box
            key={item.label}
            p={2.5}
            borderRadius="12px"
            bg={t.subtleSurfaceBg}
            borderWidth="1px"
            borderColor={t.subtleBorderColor}
          >
            <Flex justify="space-between" align="center" gap={2} mb={1.5}>
              <Text fontSize="xs" fontWeight="700" color={t.headingColor} noOfLines={1}>
                {item.label}
              </Text>
              <HStack spacing={1.5} flexShrink={0}>
                <Text fontSize="xs" fontWeight="800" color={t.headingColor} sx={{ fontVariantNumeric: "tabular-nums" }}>
                  {value}
                </Text>
                <Badge bg={t.pillBg} color={t.pillColor} borderRadius="full" px={2} fontSize="10px" fontWeight="700">
                  {percent}%
                </Badge>
              </HStack>
            </Flex>
            <Box w="full" h="6px" borderRadius="full" bg={t.borderColor} overflow="hidden">
              <Box
                h="full"
                w={`${Math.max(0, Math.min(100, percent))}%`}
                bgGradient={gradient}
                borderRadius="full"
                transition="width 0.35s ease"
              />
            </Box>
          </Box>
        );
      })}
    </Stack>
  );
};

const PersonList = ({ items = [], emptyText }: any) => {
  const t = useWorkspaceV2Tokens();

  if (!items.length) {
    return (
      <Center
        py={6}
        px={4}
        bg={t.subtleSurfaceBg}
        borderRadius="14px"
        borderWidth="1px"
        borderColor={t.subtleBorderColor}
      >
        <VStack spacing={2}>
          <Center boxSize={10} bg={t.pillBg} borderRadius="xl" color={t.pillColor}>
            <Icon as={FiUsers} boxSize={4} />
          </Center>
          <Text fontSize="xs" fontWeight="700" color={t.mutedColor}>
            {emptyText}
          </Text>
        </VStack>
      </Center>
    );
  }

  return (
    <SimpleGrid columns={{ base: 1, md: 2 }} spacing={2.5}>
      {items.slice(0, 8).map((user: any) => (
        <Flex
          key={user._id || `${user.username}-${user.name}`}
          p={3}
          borderRadius="14px"
          bg={t.subtleSurfaceBg}
          borderWidth="1px"
          borderColor={t.subtleBorderColor}
          gap={3}
          align="center"
        >
          <Avatar
            size="sm"
            borderRadius="10px"
            name={user.name || user.username || "Employee"}
            src={user?.pic?.url || (typeof user?.pic === "string" ? user.pic : undefined)}
            bgGradient={`linear(135deg, ${t.accentHex}, #7C3AED)`}
            color="white"
            fontWeight="bold"
            fontSize="xs"
            flexShrink={0}
          />
          <Box minW={0} flex="1">
            <Text fontSize="xs" fontWeight="800" color={t.headingColor} noOfLines={1}>
              {user.name || "Unnamed user"}
            </Text>
            <Text fontSize="11px" color={t.mutedColor} noOfLines={1}>
              {[user.designation, user.department, user.officeLocationName].filter(Boolean).join(" • ") || "Employee"}
            </Text>
          </Box>
          <Badge
            colorScheme={user.status === "active" ? "green" : user.status === "inactive" ? "red" : "orange"}
            variant="subtle"
            borderRadius="full"
            px={2.5}
            py={0.5}
            fontSize="10px"
            fontWeight="700"
            textTransform="capitalize"
            flexShrink={0}
          >
            {user.status}
          </Badge>
        </Flex>
      ))}
    </SimpleGrid>
  );
};

const HrDashboardPage = observer(() => {
  const { auth, dashboardStore } = stores;
  const router = useRouter();
  const isHrMobileApp = useIsHrAdminMobile();
  const t = useWorkspaceV2Tokens();
  const segTrackBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const workQueueActiveBg = useColorModeValue("orange.50", "rgba(234, 88, 12, 0.12)");
  const workQueueActiveBorder = useColorModeValue("orange.200", "rgba(234, 88, 12, 0.35)");
  const canViewDashboard = hasPermission(auth.user, PERMISSION_KEYS.VIEW_DASHBOARD);
  const summary = dashboardStore.hrSummary || {};
  const stats = summary.summary || {};
  const scope = summary.scope || {};
  const loading = dashboardStore.hrSummaryLoading || auth.isLoading || !auth.sessionReady;
  const error = dashboardStore.hrSummaryError;

  const totalEmployees = numberValue(stats.totalEmployees);
  const activeEmployees = numberValue(stats.activeEmployees);
  const pendingEmployees = numberValue(stats.pendingEmployees);
  const inactiveEmployees = Math.max(0, totalEmployees - activeEmployees - pendingEmployees);
  const managersCount = numberValue(stats.managers);
  const deptHeadsCount = numberValue(stats.departmentHeads);
  const incompleteProfiles = numberValue(stats.incompleteProfiles);

  const activeRatePct = totalEmployees > 0 ? Math.round((activeEmployees / totalEmployees) * 100) : 0;
  const pendingPct = totalEmployees > 0 ? Math.round((pendingEmployees / totalEmployees) * 100) : 0;
  const inactivePct = totalEmployees > 0 ? Math.max(0, 100 - activeRatePct - pendingPct) : 0;
  const completeProfiles = Math.max(0, totalEmployees - incompleteProfiles);
  const profileCompletePct = totalEmployees > 0 ? Math.round((completeProfiles / totalEmployees) * 100) : 0;

  useEffect(() => {
    if (!auth.sessionReady || !auth.user || !canViewDashboard) {
      return;
    }

    dashboardStore.fetchHrSummary().catch(() => undefined);
  }, [auth.sessionReady, auth.user, canViewDashboard, dashboardStore]);

  const workforceChartData = useMemo(
    () => ({
      labels: ["Active Employees", "Pending Setup", "Inactive"],
      datasets: [
        {
          data: [activeEmployees, pendingEmployees, inactiveEmployees],
          backgroundColor: [t.accentHex, "#F59E0B", "#94A3B8"],
          borderWidth: 0,
          hoverOffset: 6,
        },
      ],
    }),
    [activeEmployees, inactiveEmployees, pendingEmployees, t.accentHex]
  );

  const legendItems = [
    { label: "Active", count: activeEmployees, color: t.accentHex },
    { label: "Pending", count: pendingEmployees, color: "#F59E0B" },
    { label: "Inactive", count: inactiveEmployees, color: "#94A3B8" },
  ];

  const quickActions = [
    {
      num: "01",
      title: "Add Employee",
      description: "Onboard a new workforce member with role & shift defaults.",
      href: "/dashboard/users?action=add",
      icon: FiPlus,
      color: "blue",
      gradient: "linear(135deg, #2563EB, #3B82F6)",
      show: hasPermission(auth.user, PERMISSION_KEYS.CREATE_USERS),
    },
    {
      num: "02",
      title: "Bulk Upload",
      description: "Import employees via Excel with instant validation preview.",
      href: "/dashboard/users?action=bulk",
      icon: FiUsers,
      color: "purple",
      gradient: "linear(135deg, #7C3AED, #A855F7)",
      show: hasPermission(auth.user, PERMISSION_KEYS.CREATE_USERS),
    },
    {
      num: "03",
      title: "Reporting Lines",
      description: "Inspect and assign missing reporting managers quickly.",
      href: "/dashboard/users?issue=missing_manager",
      icon: FiUserCheck,
      color: "teal",
      gradient: "linear(135deg, #0D9488, #10B981)",
      show: hasPermission(auth.user, PERMISSION_KEYS.ASSIGN_MANAGERS),
    },
    {
      num: "04",
      title: "Add HR",
      description: "Create scoped or company-wide HR administrator accounts.",
      href: "/dashboard/users?action=add&role=hr",
      icon: FiShield,
      color: "orange",
      gradient: "linear(135deg, #EA580C, #F59E0B)",
      show: hasPermission(auth.user, PERMISSION_KEYS.CREATE_HR_USERS),
    },
    {
      num: "05",
      title: "Departments",
      description: "Manage organizational units and department leads.",
      href: "/dashboard/departments",
      icon: FiBriefcase,
      color: "cyan",
      gradient: "linear(135deg, #0891B2, #3B82F6)",
      show: hasPermission(auth.user, PERMISSION_KEYS.VIEW_DEPARTMENTS),
    },
    {
      num: "06",
      title: "Locations",
      description: "Configure registered office work sites and cities.",
      href: "/dashboard/locations",
      icon: FiMapPin,
      color: "green",
      gradient: "linear(135deg, #16A34A, #10B981)",
      show: hasPermission(auth.user, PERMISSION_KEYS.VIEW_LOCATIONS),
    },
  ].filter((action) => action.show);

  const infrastructureMetrics = [
    {
      name: "Departments",
      value: numberValue(stats.departments),
      detail: "Configured organizational units",
      icon: FiLayers,
      accent: "teal" as const,
      badgeText: "ORG UNITS",
    },
    {
      name: "Teams",
      value: numberValue(stats.teams),
      detail: "Department sub-team structures",
      icon: FiUsers,
      accent: "purple" as const,
      badgeText: "TEAMS",
    },
    {
      name: "Office Locations",
      value: numberValue(stats.locations),
      detail: "Registered company work sites",
      icon: FiMapPin,
      accent: "orange" as const,
      badgeText: "SITES",
    },
  ];

  if (isHrMobileApp) {
    return (
      <PermissionGate
        allowed={canViewDashboard}
        title="HR dashboard is disabled"
        description="This account does not currently have access to dashboard analytics."
        fallbackHref="/dashboard/profile"
      >
        <MobileHrDashboard />
      </PermissionGate>
    );
  }

  return (
    <PermissionGate
      allowed={canViewDashboard}
      title="HR dashboard is disabled"
      description="This account does not currently have access to dashboard analytics."
      fallbackHref="/dashboard/profile"
    >
      <Box w="full" minW={0}>
        <Stack spacing={{ base: 3, md: 3.5 }} maxW="1520px" mx="auto">
          <V2PageHeader
            eyebrow={scope.mode === "scoped" ? "Scoped HR View" : "Organization Overview"}
            titlePrefix="HR"
            titleHighlight="Dashboard"
            subtitle={`${scope.companyName || "Selected company"} employee health, setup gaps, organization coverage, and recent HR activity.`}
            icon={FiPieChart}
            actions={
              <>
                <Button
                  variant="outline"
                  size="sm"
                  h="36px"
                  borderRadius="full"
                  borderColor={t.borderColor}
                  bg={t.surfaceBg}
                  leftIcon={<FiRefreshCw />}
                  isLoading={loading}
                  onClick={() => dashboardStore.fetchHrSummary().catch(() => undefined)}
                  px={4}
                  whiteSpace="nowrap"
                  flexShrink={0}
                  _hover={{ bg: t.hoverSurfaceBg }}
                >
                  Refresh
                </Button>
                <Button
                  as={NextLink}
                  href="/dashboard/users"
                  size="sm"
                  h="36px"
                  borderRadius="full"
                  colorScheme="blue"
                  bgGradient={`linear(to-r, ${t.accentHex}, #7C3AED)`}
                  _hover={{
                    opacity: 0.94,
                    transform: "translateY(-1px)",
                    boxShadow: t.heroIconShadow,
                  }}
                  rightIcon={<FiArrowRight />}
                  px={4}
                  whiteSpace="nowrap"
                  flexShrink={0}
                >
                  Manage Employees
                </Button>
              </>
            }
          />

          {auth.sessionReady && auth.user ? <ManagerApprovalInbox /> : null}

          {loading ? (
            <Stack spacing={{ base: 3, md: 3.5 }}>
              <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={{ base: 3, md: 3.5 }}>
                <Skeleton h="170px" borderRadius="18px" />
                <Skeleton h="170px" borderRadius="18px" />
              </SimpleGrid>
              <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={{ base: 3, md: 3.5 }}>
                {[0, 1, 2].map((value) => (
                  <Skeleton key={value} h="120px" borderRadius="16px" />
                ))}
              </SimpleGrid>
              <Grid templateColumns={{ base: "1fr", lg: "1.08fr 0.92fr" }} gap={{ base: 3, md: 3.5 }}>
                <Skeleton h="300px" borderRadius="18px" />
                <Skeleton h="300px" borderRadius="18px" />
              </Grid>
            </Stack>
          ) : error ? (
            <Box bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor} borderRadius="18px" p={5} boxShadow={t.cardShadow}>
              <HStack align="flex-start" spacing={3}>
                <Icon as={FiAlertCircle} color="red.500" boxSize={5} mt={0.5} />
                <Box>
                  <Text fontWeight="800" color={t.headingColor}>Could not load HR dashboard</Text>
                  <Text mt={1} color={t.mutedColor} fontSize="sm">
                    {error}
                  </Text>
                  <Button
                    mt={3}
                    size="sm"
                    borderRadius="full"
                    colorScheme="blue"
                    onClick={() => dashboardStore.fetchHrSummary().catch(() => undefined)}
                  >
                    Retry
                  </Button>
                </Box>
              </HStack>
            </Box>
          ) : (
            <>
              {/* Row 1: 2 Featured Spotlight Bento Cards (Super Admin Parity) */}
              <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={{ base: 3, md: 3.5 }}>
                {/* Spotlight 1: Workforce Ecosystem */}
                <Box
                  bg={t.surfaceBg}
                  borderWidth="1px"
                  borderColor={t.borderColor}
                  borderRadius="18px"
                  p={{ base: 4, md: 5 }}
                  boxShadow={t.cardShadow}
                  position="relative"
                  overflow="hidden"
                  minW={0}
                >
                  <Box position="absolute" top={0} left={0} right={0} h="3px" bgGradient="linear(to-r, #2563EB, #06B6D4)" />
                  <Flex justify="space-between" align="flex-start" gap={2.5} flexWrap="wrap">
                    <HStack spacing={3.5} minW={0}>
                      <Flex
                        w="44px"
                        h="44px"
                        borderRadius="14px"
                        bgGradient="linear(135deg, #2563EB, #3B82F6)"
                        color="white"
                        align="center"
                        justify="center"
                        flexShrink={0}
                        boxShadow="sm"
                      >
                        <Icon as={FiUsers} boxSize="20px" />
                      </Flex>
                      <Box minW={0}>
                        <Text fontSize="11px" fontWeight="800" color={t.mutedColor} textTransform="uppercase" letterSpacing="0.08em">
                          Workforce Ecosystem
                        </Text>
                        <HStack spacing={2} align="baseline" mt={0.5}>
                          <Text fontSize={{ base: "2xl", md: "3xl" }} fontWeight="800" color={t.headingColor} sx={{ fontVariantNumeric: "tabular-nums" }}>
                            {totalEmployees.toLocaleString()}
                          </Text>
                          <Text fontSize="sm" fontWeight="600" color={t.mutedColor}>
                            Employees
                          </Text>
                        </HStack>
                      </Box>
                    </HStack>
                    <Badge colorScheme="green" variant="subtle" borderRadius="full" px={3} py={1} fontSize="xs" fontWeight="800" flexShrink={0}>
                      {activeRatePct}% Active
                    </Badge>
                  </Flex>

                  <Box mt={4}>
                    <Flex h="8px" w="full" borderRadius="full" overflow="hidden" bg={segTrackBg}>
                      <Box w={`${activeRatePct}%`} bgGradient="linear(to-r, #2563EB, #10B981)" transition="width 0.4s ease" />
                      <Box w={`${pendingPct}%`} bg="orange.400" transition="width 0.4s ease" />
                      <Box w={`${inactivePct}%`} bg="gray.400" transition="width 0.4s ease" />
                    </Flex>
                    <SimpleGrid columns={3} spacing={2.5} mt={3.5}>
                      <Box p={2.5} px={3} borderRadius="12px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                        <HStack spacing={1.5}>
                          <Box w="7px" h="7px" borderRadius="full" bg="green.400" flexShrink={0} />
                          <Text fontSize="11px" fontWeight="600" color={t.mutedColor} noOfLines={1}>Active</Text>
                        </HStack>
                        <Text fontSize="lg" fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {activeEmployees.toLocaleString()}
                        </Text>
                      </Box>
                      <Box p={2.5} px={3} borderRadius="12px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                        <HStack spacing={1.5}>
                          <Box w="7px" h="7px" borderRadius="full" bg="orange.400" flexShrink={0} />
                          <Text fontSize="11px" fontWeight="600" color={t.mutedColor} noOfLines={1}>Pending</Text>
                        </HStack>
                        <Text fontSize="lg" fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {pendingEmployees.toLocaleString()}
                        </Text>
                      </Box>
                      <Box p={2.5} px={3} borderRadius="12px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                        <HStack spacing={1.5}>
                          <Box w="7px" h="7px" borderRadius="full" bg="gray.400" flexShrink={0} />
                          <Text fontSize="11px" fontWeight="600" color={t.mutedColor} noOfLines={1}>Inactive</Text>
                        </HStack>
                        <Text fontSize="lg" fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {inactiveEmployees.toLocaleString()}
                        </Text>
                      </Box>
                    </SimpleGrid>
                  </Box>
                </Box>

                {/* Spotlight 2: Leadership & Data Health */}
                <Box
                  bg={t.surfaceBg}
                  borderWidth="1px"
                  borderColor={t.borderColor}
                  borderRadius="18px"
                  p={{ base: 4, md: 5 }}
                  boxShadow={t.cardShadow}
                  position="relative"
                  overflow="hidden"
                  minW={0}
                >
                  <Box position="absolute" top={0} left={0} right={0} h="3px" bgGradient="linear(to-r, #7C3AED, #EC4899)" />
                  <Flex justify="space-between" align="flex-start" gap={2.5} flexWrap="wrap">
                    <HStack spacing={3.5} minW={0}>
                      <Flex
                        w="44px"
                        h="44px"
                        borderRadius="14px"
                        bgGradient="linear(135deg, #7C3AED, #A855F7)"
                        color="white"
                        align="center"
                        justify="center"
                        flexShrink={0}
                        boxShadow="sm"
                      >
                        <Icon as={FiUserCheck} boxSize="20px" />
                      </Flex>
                      <Box minW={0}>
                        <Text fontSize="11px" fontWeight="800" color={t.mutedColor} textTransform="uppercase" letterSpacing="0.06em" wordBreak="normal" overflowWrap="normal">
                          Leadership &amp; Readiness
                        </Text>
                        <HStack spacing={2} align="baseline" mt={0.5}>
                          <Text fontSize={{ base: "2xl", md: "3xl" }} fontWeight="800" color={t.headingColor} sx={{ fontVariantNumeric: "tabular-nums" }}>
                            {managersCount.toLocaleString()}
                          </Text>
                          <Text fontSize="sm" fontWeight="600" color={t.mutedColor}>
                            {managersCount === 1 ? "Manager" : "Managers"}
                          </Text>
                        </HStack>
                      </Box>
                    </HStack>
                    <Badge colorScheme="purple" variant="subtle" borderRadius="full" px={3} py={1} fontSize="xs" fontWeight="800" flexShrink={0} alignSelf={{ base: "flex-start", sm: "auto" }}>
                      {profileCompletePct}% Profile Ready
                    </Badge>
                  </Flex>

                  <Box mt={4}>
                    <Flex h="8px" w="full" borderRadius="full" overflow="hidden" bg={segTrackBg}>
                      <Box w={`${profileCompletePct}%`} bg={t.accentHex} transition="width 0.4s ease" />
                    </Flex>
                    <SimpleGrid columns={3} spacing={{ base: 2, md: 2.5 }} mt={3.5}>
                      <Box p={{ base: 2, md: 2.5 }} px={{ base: 2, md: 3 }} borderRadius="12px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor} minW={0}>
                        <HStack spacing={1}>
                          <Box w="6px" h="6px" borderRadius="full" bg={t.accentHex} flexShrink={0} />
                          <Text fontSize={{ base: "10px", md: "11px" }} fontWeight="600" color={t.mutedColor} lineHeight="1.2">Managers</Text>
                        </HStack>
                        <Text fontSize={{ base: "md", md: "lg" }} fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {managersCount.toLocaleString()}
                        </Text>
                      </Box>
                      <Box p={{ base: 2, md: 2.5 }} px={{ base: 2, md: 3 }} borderRadius="12px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor} minW={0}>
                        <HStack spacing={1}>
                          <Box w="6px" h="6px" borderRadius="full" bg="purple.400" flexShrink={0} />
                          <Text fontSize={{ base: "10px", md: "11px" }} fontWeight="600" color={t.mutedColor} lineHeight="1.2">Heads</Text>
                        </HStack>
                        <Text fontSize={{ base: "md", md: "lg" }} fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {deptHeadsCount.toLocaleString()}
                        </Text>
                      </Box>
                      <Box p={{ base: 2, md: 2.5 }} px={{ base: 2, md: 3 }} borderRadius="12px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor} minW={0}>
                        <HStack spacing={1}>
                          <Box w="6px" h="6px" borderRadius="full" bg="orange.400" flexShrink={0} />
                          <Text fontSize={{ base: "10px", md: "11px" }} fontWeight="600" color={t.mutedColor} lineHeight="1.2">Missing</Text>
                        </HStack>
                        <Text fontSize={{ base: "md", md: "lg" }} fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {incompleteProfiles.toLocaleString()}
                        </Text>
                      </Box>
                    </SimpleGrid>
                  </Box>
                </Box>
              </SimpleGrid>

              {/* Row 2: 3 Infrastructure Telemetry Cards (Super Admin Parity) */}
              <SimpleGrid columns={{ base: 2, sm: 3 }} spacing={{ base: 2.5, md: 3.5 }}>
                {infrastructureMetrics.map((metric, idx) => (
                  <Box
                    key={metric.name}
                    gridColumn={{ base: idx === infrastructureMetrics.length - 1 ? "span 2" : "auto", sm: "auto" }}
                    minW={0}
                  >
                    <V2StatCard
                      label={metric.name}
                      value={metric.value}
                      detail={metric.detail}
                      icon={metric.icon}
                      accent={metric.accent}
                      badgeText={metric.badgeText}
                    />
                  </Box>
                ))}
              </SimpleGrid>

              {/* Row 3: Account Health Donut & Quick HR Actions Dock (Super Admin Parity) */}
              <Grid templateColumns={{ base: "1fr", lg: "1.08fr 0.92fr" }} gap={{ base: 3, md: 3.5 }} alignItems="stretch">
                {/* Workforce Adoption & Health Card */}
                <Box
                  bg={t.surfaceBg}
                  borderWidth="1px"
                  borderColor={t.borderColor}
                  borderRadius="18px"
                  p={{ base: 4, md: 5 }}
                  boxShadow={t.cardShadow}
                  minW={0}
                >
                  <Flex justify="space-between" align="center" gap={3} wrap="wrap" mb={4}>
                    <HStack spacing={3} minW={0}>
                      <Flex
                        w="38px"
                        h="38px"
                        borderRadius="12px"
                        bg={t.pillBg}
                        color={t.pillColor}
                        align="center"
                        justify="center"
                        flexShrink={0}
                      >
                        <Icon as={FiActivity} boxSize="18px" />
                      </Flex>
                      <Box minW={0}>
                        <Heading size="sm" fontWeight="800" color={t.headingColor}>
                          Workforce Adoption &amp; Account Health
                        </Heading>
                        <Text fontSize="xs" color={t.mutedColor} mt={0.5}>
                          Active employee ratio, profile readiness, and setup status
                        </Text>
                      </Box>
                    </HStack>
                    <Badge colorScheme="green" variant="subtle" borderRadius="full" px={3} py={1} fontSize="xs" fontWeight="800">
                      {activeRatePct}% employees active
                    </Badge>
                  </Flex>

                  <Grid templateColumns={{ base: "1fr", md: "190px 1fr" }} gap={5} alignItems="center">
                    <VStack spacing={3} align="center" w="full">
                      <Box h="155px" w="155px" position="relative">
                        {totalEmployees > 0 ? (
                          <>
                            <Doughnut
                              data={workforceChartData}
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
                              <Text fontSize="2xl" fontWeight="800" color={t.headingColor} lineHeight="1" sx={{ fontVariantNumeric: "tabular-nums" }}>
                                {totalEmployees}
                              </Text>
                              <Text fontSize="9px" fontWeight="800" color={t.mutedColor} mt={1} letterSpacing="0.08em">
                                EMPLOYEES
                              </Text>
                            </Flex>
                          </>
                        ) : (
                          <Flex
                            h="full"
                            align="center"
                            justify="center"
                            borderRadius="full"
                            bg={t.subtleSurfaceBg}
                            borderWidth="1px"
                            borderColor={t.subtleBorderColor}
                            textAlign="center"
                            px={3}
                          >
                            <Text fontSize="xs" color={t.mutedColor} fontWeight="600">
                              No employees yet
                            </Text>
                          </Flex>
                        )}
                      </Box>

                      <VStack spacing={1.5} w="full" align="stretch">
                        {legendItems.map((item) => (
                          <Flex
                            key={item.label}
                            px={2.5}
                            py={1}
                            borderRadius="lg"
                            bg={t.subtleSurfaceBg}
                            align="center"
                            justify="space-between"
                            gap={2}
                          >
                            <HStack spacing={2} minW={0}>
                              <Box w="8px" h="8px" borderRadius="full" bg={item.color} flexShrink={0} />
                              <Text fontSize="11px" fontWeight="600" color={t.mutedColor} noOfLines={1}>
                                {item.label}
                              </Text>
                            </HStack>
                            <Text fontSize="xs" fontWeight="800" color={t.headingColor} sx={{ fontVariantNumeric: "tabular-nums" }}>
                              {item.count}
                            </Text>
                          </Flex>
                        ))}
                      </VStack>
                    </VStack>

                    <Stack spacing={3} minW={0}>
                      <Box p={3.5} borderRadius="14px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                        <Flex justify="space-between" align="center" mb={2} gap={2}>
                          <Text fontSize="xs" fontWeight="700" color={t.headingColor}>
                            Active Workforce
                          </Text>
                          <Text fontSize="xs" fontWeight="800" color={t.pillColor} sx={{ fontVariantNumeric: "tabular-nums" }}>
                            {activeEmployees} / {totalEmployees} ({activeRatePct}%)
                          </Text>
                        </Flex>
                        <Progress value={activeRatePct} colorScheme="blue" size="xs" borderRadius="full" />
                      </Box>

                      <Box p={3.5} borderRadius="14px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                        <Flex justify="space-between" align="center" mb={2} gap={2}>
                          <Text fontSize="xs" fontWeight="700" color={t.headingColor}>
                            Profile Completeness
                          </Text>
                          <Text fontSize="xs" fontWeight="800" color="purple.500" sx={{ fontVariantNumeric: "tabular-nums" }}>
                            {completeProfiles} / {totalEmployees} ({profileCompletePct}%)
                          </Text>
                        </Flex>
                        <Progress value={profileCompletePct} colorScheme="purple" size="xs" borderRadius="full" />
                      </Box>

                      <SimpleGrid columns={2} spacing={3}>
                        <Box p={3} borderRadius="14px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                          <Text fontSize="10px" fontWeight="700" color={t.mutedColor} textTransform="uppercase" letterSpacing="0.06em">
                            Pending Setup
                          </Text>
                          <Text fontSize="xl" fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                            {pendingEmployees}
                          </Text>
                        </Box>
                        <Box p={3} borderRadius="14px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                          <Text fontSize="10px" fontWeight="700" color={t.mutedColor} textTransform="uppercase" letterSpacing="0.06em">
                            Incomplete Profiles
                          </Text>
                          <Text fontSize="xl" fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                            {incompleteProfiles}
                          </Text>
                        </Box>
                      </SimpleGrid>

                      {scope.mode === "scoped" && (
                        <Box p={3} borderRadius="14px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                          <Text fontSize="10px" fontWeight="800" color={t.mutedColor} textTransform="uppercase" letterSpacing="0.06em" mb={1.5}>
                            Assigned Departments
                          </Text>
                          <HStack wrap="wrap" spacing={1.5}>
                            {(scope.departments || []).length ? (
                              scope.departments.map((department: string) => (
                                <Badge key={department} colorScheme="orange" variant="subtle" borderRadius="full" px={2.5} py={0.5} fontSize="10px">
                                  {department}
                                </Badge>
                              ))
                            ) : (
                              <Text fontSize="xs" color={t.mutedColor}>No department scope</Text>
                            )}
                          </HStack>
                        </Box>
                      )}
                    </Stack>
                  </Grid>
                </Box>

                {/* Quick Actions Command Dock (Numbered 01..06 Tiles Matching Super Admin) */}
                <Flex
                  direction="column"
                  bg={t.surfaceBg}
                  borderWidth="1px"
                  borderColor={t.borderColor}
                  borderRadius="18px"
                  p={{ base: 4, md: 5 }}
                  boxShadow={t.cardShadow}
                  minW={0}
                >
                  <Flex justify="space-between" align="center" mb={4}>
                    <Box>
                      <Heading size="sm" fontWeight="800" color={t.headingColor}>
                        Quick Governance
                      </Heading>
                      <Text fontSize="xs" color={t.mutedColor} mt={0.5}>
                        Direct shortcuts to HR operations &amp; employee queues
                      </Text>
                    </Box>
                    <Badge bg={t.pillBg} color={t.pillColor} borderRadius="full" px={2.5} py={1} fontSize="10px" fontWeight="800">
                      {quickActions.length} MODULES
                    </Badge>
                  </Flex>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3} flex="1">
                    {quickActions.map((action, idx) => (
                      <Box
                        key={action.title}
                        as={NextLink}
                        href={action.href}
                        role="group"
                        p={3.5}
                        borderRadius="14px"
                        bg={t.subtleSurfaceBg}
                        borderWidth="1px"
                        borderColor={t.subtleBorderColor}
                        transition="all 0.2s cubic-bezier(0.22, 1, 0.36, 1)"
                        _hover={{
                          borderColor: `${action.color}.400`,
                          bg: t.hoverSurfaceBg,
                          transform: "translateY(-2px)",
                          boxShadow: t.cardShadow,
                        }}
                        display="flex"
                        flexDirection="column"
                        justifyContent="space-between"
                        minW={0}
                      >
                        <HStack justify="space-between" mb={2}>
                          <Flex
                            w="34px"
                            h="34px"
                            borderRadius="10px"
                            bgGradient={action.gradient}
                            color="white"
                            align="center"
                            justify="center"
                            boxShadow="sm"
                          >
                            <Icon as={action.icon} boxSize="15px" />
                          </Flex>
                          <HStack spacing={1.5}>
                            <Text fontSize="10px" fontWeight="800" color={t.mutedColor} fontFamily="mono">
                              {String(idx + 1).padStart(2, "0")}
                            </Text>
                            <Icon
                              as={FiArrowUpRight}
                              boxSize={4}
                              color={t.mutedColor}
                              transition="transform 0.2s ease"
                              _groupHover={{ transform: "translate(2px, -2px)", color: `${action.color}.500` }}
                            />
                          </HStack>
                        </HStack>
                        <Box>
                          <Text fontSize="sm" fontWeight="800" color={t.headingColor} lineHeight="1.3">
                            {action.title}
                          </Text>
                          <Text fontSize="11px" color={t.mutedColor} mt={0.5} lineHeight="1.4" noOfLines={2}>
                            {action.description}
                          </Text>
                        </Box>
                      </Box>
                    ))}
                  </SimpleGrid>
                </Flex>
              </Grid>

              {/* Row 4: Pending HR Work & Upcoming Milestones */}
              <Grid templateColumns={{ base: "1fr", lg: "1.35fr 0.65fr" }} gap={{ base: 3, md: 3.5 }} alignItems="stretch">
                <V2SectionCard
                  title="Pending HR Work"
                  subtitle="Operational gaps to clean up before employee records are reliable."
                  icon={FiAlertCircle}
                >
                  <SimpleGrid columns={{ base: 1, md: 2 }} spacing={2.5} alignItems="stretch">
                    {(summary.pendingWork || []).map((item: any) => {
                      const hasWork = !!numberValue(item.count);
                      return (
                        <Button
                          key={item.key}
                          variant="unstyled"
                          height="100%"
                          minH="74px"
                          p={3.5}
                          borderWidth="1px"
                          borderColor={hasWork ? workQueueActiveBorder : t.subtleBorderColor}
                          bg={hasWork ? workQueueActiveBg : t.subtleSurfaceBg}
                          borderRadius="14px"
                          whiteSpace="normal"
                          display="flex"
                          alignItems="center"
                          w="100%"
                          isDisabled={!hasWork}
                          onClick={() => router.push(item.href)}
                          _hover={
                            hasWork
                              ? {
                                  transform: "translateY(-1px)",
                                  boxShadow: t.cardShadow,
                                }
                              : undefined
                          }
                          transition="all 0.2s"
                          _disabled={{ opacity: 0.72, cursor: "not-allowed" }}
                        >
                          <Flex align="center" justify="space-between" gap={3} width="full">
                            <Box minW={0} textAlign="left" flex="1">
                              <Text
                                fontSize="xs"
                                fontWeight="800"
                                color={t.headingColor}
                                noOfLines={2}
                                lineHeight="1.35"
                              >
                                {item.label}
                              </Text>
                              <Text fontSize="11px" color={hasWork ? "orange.500" : t.mutedColor} fontWeight="600" mt={0.5}>
                                {hasWork ? "Open employee work queue" : "No action required"}
                              </Text>
                            </Box>
                            <Badge
                              colorScheme={hasWork ? "orange" : "green"}
                              borderRadius="full"
                              px={2.5}
                              py={0.5}
                              fontSize="11px"
                              fontWeight="800"
                              flexShrink={0}
                              variant={hasWork ? "solid" : "subtle"}
                            >
                              {numberValue(item.count)}
                            </Badge>
                          </Flex>
                        </Button>
                      );
                    })}
                  </SimpleGrid>
                </V2SectionCard>

                <V2SectionCard title="Upcoming Milestones" subtitle="Key dates from employee records." icon={FiCalendar}>
                  <Stack spacing={2.5}>
                    {[
                      {
                        title: "New Joiners",
                        icon: FiTrendingUp,
                        color: "green.500",
                        borderColor: "green.400",
                        items: summary.upcoming?.newJoiners || [],
                        empty: "No new joiners this month.",
                        dateKey: "joiningDate",
                      },
                      {
                        title: "Birthdays",
                        icon: FiCalendar,
                        color: "purple.500",
                        borderColor: "purple.400",
                        items: summary.upcoming?.birthdays || [],
                        empty: "No birthdays this month.",
                        dateKey: "dateOfBirth",
                      },
                      {
                        title: "Anniversaries",
                        icon: FiClock,
                        color: "orange.500",
                        borderColor: "orange.400",
                        items: summary.upcoming?.anniversaries || [],
                        empty: "No anniversaries this month.",
                        dateKey: "joiningDate",
                      },
                    ].map((group) => (
                      <Box
                        key={group.title}
                        p={3}
                        borderRadius="12px"
                        bg={t.subtleSurfaceBg}
                        borderLeftWidth="3px"
                        borderLeftColor={group.borderColor}
                      >
                        <HStack spacing={2} mb={1}>
                          <Icon as={group.icon} color={group.color} boxSize={3.5} />
                          <Text fontSize="xs" fontWeight="800" color={t.headingColor}>
                            {group.title}
                          </Text>
                        </HStack>
                        {group.items.length ? (
                          <Stack spacing={0.5}>
                            {group.items.slice(0, 3).map((user: any) => (
                              <Text key={`${group.title}-${user._id}`} fontSize="xs" color={t.mutedColor}>
                                <Text as="span" fontWeight="700" color={t.bodyColor}>{user.name}</Text> • {formatDate(user[group.dateKey])}
                              </Text>
                            ))}
                          </Stack>
                        ) : (
                          <Text fontSize="xs" color={t.mutedColor}>
                            {group.empty}
                          </Text>
                        )}
                      </Box>
                    ))}
                  </Stack>
                </V2SectionCard>
              </Grid>

              {/* Row 5: Organization Breakdown Bento Grid */}
              <SimpleGrid columns={{ base: 1, md: 2, xl: 4 }} spacing={{ base: 3, md: 3.5 }}>
                <V2SectionCard title="By Department" subtitle="Distribution across units." icon={FiBriefcase}>
                  <BreakdownList items={summary.breakdowns?.departments || []} total={totalEmployees} accentColor="purple" icon={FiBriefcase} />
                </V2SectionCard>
                <V2SectionCard title="By Location" subtitle="Distribution across sites." icon={FiMapPin}>
                  <BreakdownList items={summary.breakdowns?.locations || []} total={totalEmployees} accentColor="blue" icon={FiMapPin} />
                </V2SectionCard>
                <V2SectionCard title="By Team" subtitle="Team coverage." icon={FiUsers}>
                  <BreakdownList items={summary.breakdowns?.teams || []} total={totalEmployees} accentColor="pink" icon={FiUsers} />
                </V2SectionCard>
                <V2SectionCard title="Account Status" subtitle="Active, pending, inactive." icon={FiUserCheck}>
                  <BreakdownList items={summary.breakdowns?.statuses || []} total={totalEmployees} accentColor="orange" icon={FiUserCheck} />
                </V2SectionCard>
              </SimpleGrid>

              {/* Row 6: Recent Employees Launchpad */}
              <V2SectionCard
                title="Recent Employees"
                subtitle="Latest employee records created in this scope."
                icon={FiUsers}
                action={
                  <Button
                    as={NextLink}
                    href="/dashboard/users"
                    size="xs"
                    h="30px"
                    variant="outline"
                    borderColor={t.borderColor}
                    borderRadius="full"
                    px={3}
                    rightIcon={<FiArrowRight />}
                  >
                    View all ({totalEmployees})
                  </Button>
                }
              >
                <PersonList items={summary.recentEmployees || []} emptyText="No employees found in this scope." />
              </V2SectionCard>
            </>
          )}
        </Stack>
      </Box>
    </PermissionGate>
  );
});

export default HrDashboardPage;
