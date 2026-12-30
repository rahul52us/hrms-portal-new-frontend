"use client";

import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Avatar,
  Badge,
  Box,
  Button,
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
import { observer } from "mobx-react-lite";
import NextLink from "next/link";
import { useEffect, useMemo } from "react";
import { Doughnut } from "react-chartjs-2";
import {
  FiActivity,
  FiArrowRight,
  FiArrowUpRight,
  FiBell,
  FiBriefcase,
  FiCalendar,
  FiFolder,
  FiLayers,
  FiMapPin,
  FiRefreshCw,
  FiShield,
  FiUser,
  FiUsers,
} from "react-icons/fi";
import {
  V2PageHeader,
  V2StatCard,
  useSuperadminV2Tokens,
} from "@/app/component/superadmin/SuperadminV2Primitives";
import stores from "@/app/store/stores";
import MobilePlatformHome from "@/app/component/superadmin/mobile/MobilePlatformHome";
import { useIsSuperadminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";

ChartJS.register(ArcElement, Tooltip, Legend);

export default observer(function PlatformDashboard() {
  const {
    scopedSummary: summary,
    scopedSummaryLoading: loading,
    scopedSummaryError: error,
    fetchScopedSummary,
  } = stores.dashboardStore;

  const isMobileApp = useIsSuperadminMobile();
  const t = useSuperadminV2Tokens();
  const codePillBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const segTrackBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const tileHoverBorder = useColorModeValue("blue.400", "blue.400");

  useEffect(() => {
    fetchScopedSummary().catch(() => undefined);
  }, [fetchScopedSummary]);

  const stats = summary?.stats;
  const recentCompanies = summary?.recentCompanies || [];

  const totalCompaniesCount = Number(stats?.totalCompanies || 0);
  const activeCompaniesCount = Number(stats?.activeCompanies || 0);
  const inactiveCompaniesCount = Number(stats?.inactiveCompanies || 0);
  const totalEmployeesCount = Number(stats?.totalEmployees || 0);
  const activeEmployeesCount = Number(stats?.activeEmployees || 0);
  const pendingEmployeesCount = Number(stats?.pendingEmployees || 0);
  const inactiveEmployeesCount = Math.max(
    0,
    totalEmployeesCount - activeEmployeesCount - pendingEmployeesCount
  );

  const companyActivePct = totalCompaniesCount
    ? Math.round((activeCompaniesCount / totalCompaniesCount) * 100)
    : 0;
  const employeeActivePct = totalEmployeesCount
    ? Math.round((activeEmployeesCount / totalEmployeesCount) * 100)
    : 0;
  const employeePendingPct = totalEmployeesCount
    ? Math.round((pendingEmployeesCount / totalEmployeesCount) * 100)
    : 0;
  const employeeInactivePct = Math.max(0, 100 - employeeActivePct - employeePendingPct);

  const infrastructureMetrics = useMemo(() => {
    if (!stats) return [];
    return [
      {
        name: "Departments",
        value: Number(stats.departments || 0),
        detail: "Structured across tenants",
        icon: FiLayers,
        accent: "teal" as const,
        badgeText: "Org Units",
      },
      {
        name: "Office Locations",
        value: Number(stats.locations || 0),
        detail: "Registered work sites",
        icon: FiMapPin,
        accent: "orange" as const,
        badgeText: "Sites",
      },
      {
        name: "Active Projects",
        value: Number(stats.activeProjects || 0),
        detail: "Ongoing tenant initiatives",
        icon: FiFolder,
        accent: "cyan" as const,
        badgeText: "Initiatives",
      },
    ];
  }, [stats]);

  const accountChartData = useMemo(
    () => ({
      labels: ["Active Accounts", "Setup Pending", "Other / Inactive"],
      datasets: [
        {
          data: [activeEmployeesCount, pendingEmployeesCount, inactiveEmployeesCount],
          backgroundColor: [t.accentHex, "#F59E0B", "#94A3B8"],
          borderWidth: 0,
          hoverOffset: 6,
        },
      ],
    }),
    [activeEmployeesCount, inactiveEmployeesCount, pendingEmployeesCount, t.accentHex]
  );

  const quickActions = [
    {
      num: "01",
      title: "Companies & Admins",
      description: "Create tenants, inspect workspaces, and manage company admins.",
      href: "/dashboard/companies",
      icon: FiBriefcase,
      color: "blue",
      gradient: "linear(135deg, #2563EB, #3B82F6)",
    },
    {
      num: "02",
      title: "Permissions Matrix",
      description: "Configure role defaults, access roles, and user exceptions.",
      href: "/dashboard/permissions",
      icon: FiShield,
      color: "teal",
      gradient: "linear(135deg, #0D9488, #10B981)",
    },
    {
      num: "03",
      title: "Company Notifications",
      description: "Send targeted email announcements with live preview.",
      href: "/dashboard/notifications",
      icon: FiBell,
      color: "purple",
      gradient: "linear(135deg, #7C3AED, #A855F7)",
    },
    {
      num: "04",
      title: "Account Profile",
      description: "Review your Super Admin identity and personal preferences.",
      href: "/dashboard/user-profile",
      icon: FiUser,
      color: "orange",
      gradient: "linear(135deg, #EA580C, #F59E0B)",
    },
  ];

  const accountLegendItems = [
    { label: "Active Accounts", count: activeEmployeesCount, color: t.accentHex },
    { label: "Setup Pending", count: pendingEmployeesCount, color: "#F59E0B" },
    { label: "Other / Inactive", count: inactiveEmployeesCount, color: "#94A3B8" },
  ];

  if (isMobileApp) {
    return <MobilePlatformHome />;
  }

  return (
    <Box w="full" minW={0}>
      <Stack spacing={{ base: 3, md: 3.5 }} maxW="1520px" mx="auto">
        <V2PageHeader
          eyebrow="Platform Scope"
          titlePrefix="Platform"
          titleHighlight="Command Center"
          subtitle="Monitor tenant organizations, workforce onboarding, and platform health at a glance."
          icon={FiShield}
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
                onClick={() => fetchScopedSummary().catch(() => undefined)}
                px={4}
                whiteSpace="nowrap"
                flexShrink={0}
                _hover={{ bg: t.hoverSurfaceBg }}
              >
                Refresh
              </Button>
              <Button
                as={NextLink}
                href="/dashboard/companies"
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
                Manage Companies
              </Button>
            </>
          }
        />

        {error && (
          <Alert status="error" borderRadius="18px" variant="left-accent" boxShadow={t.cardShadow}>
            <AlertIcon />
            <Box flex="1">
              <AlertTitle fontSize="sm">Unable to load platform overview</AlertTitle>
              <AlertDescription fontSize="sm">{error}</AlertDescription>
            </Box>
          </Alert>
        )}

        {loading && !summary ? (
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
            <Grid templateColumns={{ base: "1fr", lg: "1.1fr 0.9fr" }} gap={{ base: 3, md: 3.5 }}>
              <Skeleton h="280px" borderRadius="18px" />
              <Skeleton h="280px" borderRadius="18px" />
            </Grid>
          </Stack>
        ) : stats ? (
          <>
            {/* Row 1: 2 Featured Spotlight Bento Cards */}
            <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={{ base: 3, md: 3.5 }}>
              {/* Spotlight 1: Tenant Ecosystem */}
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
                <Flex justify="space-between" align="flex-start" gap={3}>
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
                      <Icon as={FiBriefcase} boxSize="20px" />
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="11px" fontWeight="800" color={t.mutedColor} textTransform="uppercase" letterSpacing="0.08em">
                        Tenant Ecosystem
                      </Text>
                      <HStack spacing={2} align="baseline" mt={0.5}>
                        <Text fontSize={{ base: "2xl", md: "3xl" }} fontWeight="800" color={t.headingColor} sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {totalCompaniesCount.toLocaleString()}
                        </Text>
                        <Text fontSize="sm" fontWeight="600" color={t.mutedColor}>
                          Companies
                        </Text>
                      </HStack>
                    </Box>
                  </HStack>
                  <Badge colorScheme="green" variant="subtle" borderRadius="full" px={3} py={1} fontSize="xs" fontWeight="800" flexShrink={0}>
                    {companyActivePct}% Active
                  </Badge>
                </Flex>

                <Box mt={4}>
                  <Flex h="8px" w="full" borderRadius="full" overflow="hidden" bg={segTrackBg}>
                    <Box w={`${companyActivePct}%`} bgGradient="linear(to-r, #2563EB, #10B981)" transition="width 0.4s ease" />
                  </Flex>
                  <SimpleGrid columns={2} spacing={3} mt={3.5}>
                    <Box p={2.5} px={3} borderRadius="12px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                      <HStack spacing={1.5}>
                        <Box w="7px" h="7px" borderRadius="full" bg="emerald.400" />
                        <Text fontSize="xs" fontWeight="600" color={t.mutedColor}>Active Tenants</Text>
                      </HStack>
                      <Text fontSize="lg" fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                        {activeCompaniesCount.toLocaleString()}
                      </Text>
                    </Box>
                    <Box p={2.5} px={3} borderRadius="12px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                      <HStack spacing={1.5}>
                        <Box w="7px" h="7px" borderRadius="full" bg="gray.400" />
                        <Text fontSize="xs" fontWeight="600" color={t.mutedColor}>Inactive Tenants</Text>
                      </HStack>
                      <Text fontSize="lg" fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                        {inactiveCompaniesCount.toLocaleString()}
                      </Text>
                    </Box>
                  </SimpleGrid>
                </Box>
              </Box>

              {/* Spotlight 2: Workforce Accounts */}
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
                <Flex justify="space-between" align="flex-start" gap={3}>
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
                      <Icon as={FiUsers} boxSize="20px" />
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="11px" fontWeight="800" color={t.mutedColor} textTransform="uppercase" letterSpacing="0.08em">
                        Workforce Accounts
                      </Text>
                      <HStack spacing={2} align="baseline" mt={0.5}>
                        <Text fontSize={{ base: "2xl", md: "3xl" }} fontWeight="800" color={t.headingColor} sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {totalEmployeesCount.toLocaleString()}
                        </Text>
                        <Text fontSize="sm" fontWeight="600" color={t.mutedColor}>
                          Employee Accounts
                        </Text>
                      </HStack>
                    </Box>
                  </HStack>
                  <Badge colorScheme="purple" variant="subtle" borderRadius="full" px={3} py={1} fontSize="xs" fontWeight="800" flexShrink={0}>
                    {employeeActivePct}% Active
                  </Badge>
                </Flex>

                <Box mt={4}>
                  <Flex h="8px" w="full" borderRadius="full" overflow="hidden" bg={segTrackBg}>
                    <Box w={`${employeeActivePct}%`} bg={t.accentHex} transition="width 0.4s ease" />
                    <Box w={`${employeePendingPct}%`} bg="orange.400" transition="width 0.4s ease" />
                    <Box w={`${employeeInactivePct}%`} bg="gray.400" transition="width 0.4s ease" />
                  </Flex>
                  <SimpleGrid columns={3} spacing={2.5} mt={3.5}>
                    <Box p={2.5} px={3} borderRadius="12px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                      <HStack spacing={1.5}>
                        <Box w="7px" h="7px" borderRadius="full" bg={t.accentHex} flexShrink={0} />
                        <Text fontSize="11px" fontWeight="600" color={t.mutedColor} noOfLines={1}>Active</Text>
                      </HStack>
                      <Text fontSize="lg" fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                        {activeEmployeesCount.toLocaleString()}
                      </Text>
                    </Box>
                    <Box p={2.5} px={3} borderRadius="12px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                      <HStack spacing={1.5}>
                        <Box w="7px" h="7px" borderRadius="full" bg="orange.400" flexShrink={0} />
                        <Text fontSize="11px" fontWeight="600" color={t.mutedColor} noOfLines={1}>Pending</Text>
                      </HStack>
                      <Text fontSize="lg" fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                        {pendingEmployeesCount.toLocaleString()}
                      </Text>
                    </Box>
                    <Box p={2.5} px={3} borderRadius="12px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                      <HStack spacing={1.5}>
                        <Box w="7px" h="7px" borderRadius="full" bg="gray.400" flexShrink={0} />
                        <Text fontSize="11px" fontWeight="600" color={t.mutedColor} noOfLines={1}>Inactive</Text>
                      </HStack>
                      <Text fontSize="lg" fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                        {inactiveEmployeesCount.toLocaleString()}
                      </Text>
                    </Box>
                  </SimpleGrid>
                </Box>
              </Box>
            </SimpleGrid>

            {/* Row 2: 3 Infrastructure Telemetry Cards */}
            <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={{ base: 3, md: 3.5 }}>
              {infrastructureMetrics.map((metric) => (
                <V2StatCard
                  key={metric.name}
                  label={metric.name}
                  value={metric.value}
                  detail={metric.detail}
                  icon={metric.icon}
                  accent={metric.accent}
                  badgeText={metric.badgeText}
                />
              ))}
            </SimpleGrid>

            {/* Row 3: Account Health Telemetry & Quick Governance Dock */}
            <Grid templateColumns={{ base: "1fr", lg: "1.08fr 0.92fr" }} gap={{ base: 3, md: 3.5 }} alignItems="stretch">
              {/* Redesigned Platform Adoption & Account Health Card (Zero Vertical Dead Space) */}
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
                        Platform Adoption &amp; Account Health
                      </Heading>
                      <Text fontSize="xs" color={t.mutedColor} mt={0.5}>
                        Active tenant ratio and employee account onboarding status
                      </Text>
                    </Box>
                  </HStack>
                  <Badge colorScheme="green" variant="subtle" borderRadius="full" px={3} py={1} fontSize="xs" fontWeight="800">
                    {companyActivePct}% tenants active
                  </Badge>
                </Flex>

                <Grid templateColumns={{ base: "1fr", md: "190px 1fr" }} gap={5} alignItems="center">
                  {/* Left: Clean Centered Doughnut Ring + Custom Compact Legend Pills */}
                  <VStack spacing={3} align="center" w="full">
                    <Box h="155px" w="155px" position="relative">
                      {totalEmployeesCount > 0 ? (
                        <>
                          <Doughnut
                            data={accountChartData}
                            options={{
                              responsive: true,
                              maintainAspectRatio: false,
                              cutout: "74%",
                              plugins: {
                                legend: { display: false },
                              },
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
                              {totalEmployeesCount}
                            </Text>
                            <Text fontSize="9px" fontWeight="800" color={t.mutedColor} mt={1} letterSpacing="0.08em">
                              ACCOUNTS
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
                            No accounts yet
                          </Text>
                        </Flex>
                      )}
                    </Box>

                    <VStack spacing={1.5} w="full" align="stretch">
                      {accountLegendItems.map((item) => (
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

                  {/* Right: Structured Health Telemetry Matrix */}
                  <Stack spacing={3} minW={0}>
                    <Box p={3.5} borderRadius="14px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                      <Flex justify="space-between" align="center" mb={2} gap={2}>
                        <Text fontSize="xs" fontWeight="700" color={t.headingColor}>
                          Active Companies
                        </Text>
                        <Text fontSize="xs" fontWeight="800" color={t.pillColor} sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {activeCompaniesCount} / {totalCompaniesCount} ({companyActivePct}%)
                        </Text>
                      </Flex>
                      <Progress value={companyActivePct} colorScheme="blue" size="xs" borderRadius="full" />
                    </Box>

                    <Box p={3.5} borderRadius="14px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                      <Flex justify="space-between" align="center" mb={2} gap={2}>
                        <Text fontSize="xs" fontWeight="700" color={t.headingColor}>
                          Active Employee Accounts
                        </Text>
                        <Text fontSize="xs" fontWeight="800" color="purple.500" sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {activeEmployeesCount} / {totalEmployeesCount} ({employeeActivePct}%)
                        </Text>
                      </Flex>
                      <Progress value={employeeActivePct} colorScheme="purple" size="xs" borderRadius="full" />
                    </Box>

                    <SimpleGrid columns={2} spacing={3}>
                      <Box p={3} borderRadius="14px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                        <Text fontSize="10px" fontWeight="700" color={t.mutedColor} textTransform="uppercase" letterSpacing="0.06em">
                          Inactive Tenants
                        </Text>
                        <Text fontSize="xl" fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {inactiveCompaniesCount}
                        </Text>
                      </Box>
                      <Box p={3} borderRadius="14px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                        <Text fontSize="10px" fontWeight="700" color={t.mutedColor} textTransform="uppercase" letterSpacing="0.06em">
                          Pending Setup
                        </Text>
                        <Text fontSize="xl" fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {pendingEmployeesCount}
                        </Text>
                      </Box>
                    </SimpleGrid>
                  </Stack>
                </Grid>
              </Box>

              {/* Quick Governance Command Dock */}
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
                      Direct shortcuts to Super Admin workspaces
                    </Text>
                  </Box>
                  <Badge bg={t.pillBg} color={t.pillColor} borderRadius="full" px={2.5} py={1} fontSize="10px" fontWeight="800">
                    4 MODULES
                  </Badge>
                </Flex>

                <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3} flex="1">
                  {quickActions.map((action) => (
                    <Box
                      key={action.href}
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
                      <HStack justify="space-between" mb={2.5}>
                        <Flex
                          w="36px"
                          h="36px"
                          borderRadius="10px"
                          bgGradient={action.gradient}
                          color="white"
                          align="center"
                          justify="center"
                          boxShadow="sm"
                        >
                          <Icon as={action.icon} boxSize="16px" />
                        </Flex>
                        <HStack spacing={1.5}>
                          <Text fontSize="10px" fontWeight="800" color={t.mutedColor} fontFamily="mono">
                            {action.num}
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
                        <Text fontSize="xs" color={t.mutedColor} mt={1} lineHeight="1.4">
                          {action.description}
                        </Text>
                      </Box>
                    </Box>
                  ))}
                </SimpleGrid>
              </Flex>
            </Grid>

            {/* Row 4: Recently Created Companies — Horizontal Tenant Launchpad Grid (Replaces Plain Table) */}
            <Box
              bg={t.surfaceBg}
              borderWidth="1px"
              borderColor={t.borderColor}
              borderRadius="18px"
              p={{ base: 4, md: 5 }}
              boxShadow={t.cardShadow}
              minW={0}
            >
              <Flex
                mb={4}
                align="center"
                justify="space-between"
                gap={3}
                wrap="wrap"
              >
                <HStack spacing={3}>
                  <Flex
                    w="36px"
                    h="36px"
                    borderRadius="10px"
                    bg={t.pillBg}
                    color={t.pillColor}
                    align="center"
                    justify="center"
                  >
                    <Icon as={FiBriefcase} boxSize="17px" />
                  </Flex>
                  <Box>
                    <Heading size="sm" fontWeight="800" color={t.headingColor}>
                      Recently Created Companies
                    </Heading>
                    <Text fontSize="xs" color={t.mutedColor} mt={0.5}>
                      Select any tenant tile to launch its company workspace
                    </Text>
                  </Box>
                </HStack>
                <Button
                  as={NextLink}
                  href="/dashboard/companies"
                  size="xs"
                  variant="outline"
                  colorScheme="blue"
                  borderColor={t.borderColor}
                  rightIcon={<FiArrowRight />}
                  borderRadius="full"
                  px={3.5}
                  h="32px"
                >
                  View all ({totalCompaniesCount})
                </Button>
              </Flex>

              {recentCompanies.length ? (
                <SimpleGrid
                  columns={{ base: 1, sm: 2, md: 3, xl: 5 }}
                  spacing={3.5}
                >
                  {recentCompanies.map((company: any) => {
                    const companyHref = company?._id
                      ? `/dashboard/companies?company=${company._id}`
                      : "/dashboard/companies";
                    const isActive = company.is_active !== false;

                    return (
                      <Flex
                        key={company._id}
                        as={NextLink}
                        href={companyHref}
                        role="group"
                        direction="column"
                        justify="space-between"
                        p={4}
                        borderRadius="16px"
                        bg={t.subtleSurfaceBg}
                        borderWidth="1px"
                        borderColor={t.subtleBorderColor}
                        transition="all 0.2s cubic-bezier(0.22, 1, 0.36, 1)"
                        _hover={{
                          borderColor: tileHoverBorder,
                          bg: t.surfaceBg,
                          transform: "translateY(-2px)",
                          boxShadow: t.cardShadow,
                        }}
                        minW={0}
                        h="full"
                      >
                        <Box>
                          <Flex justify="space-between" align="center" gap={2} mb={3}>
                            <Avatar
                              size="sm"
                              name={company.company_name}
                              bgGradient={`linear(135deg, ${t.accentHex}, #7C3AED)`}
                              color="white"
                              borderRadius="10px"
                              fontWeight="700"
                              flexShrink={0}
                            />
                            <Badge
                              colorScheme={isActive ? "green" : "gray"}
                              variant="subtle"
                              borderRadius="full"
                              px={2}
                              py={0.5}
                              fontSize="10px"
                              fontWeight="700"
                              display="inline-flex"
                              alignItems="center"
                              gap={1}
                              flexShrink={0}
                            >
                              <Box w="5px" h="5px" borderRadius="full" bg={isActive ? "green.400" : "gray.400"} />
                              {isActive ? "Active" : "Inactive"}
                            </Badge>
                          </Flex>

                          <Text
                            fontSize="sm"
                            fontWeight="800"
                            color={t.headingColor}
                            noOfLines={1}
                            _groupHover={{ color: t.pillColor }}
                            transition="color 0.15s ease"
                          >
                            {company.company_name}
                          </Text>

                          <HStack spacing={2} mt={1.5} flexWrap="wrap">
                            <Badge
                              bg={codePillBg}
                              color={t.bodyColor}
                              borderRadius="md"
                              px={2}
                              py={0.5}
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                            >
                              {company.companyCode || "—"}
                            </Badge>
                            <HStack spacing={1} color={t.mutedColor} fontSize="11px">
                              <Icon as={FiCalendar} boxSize="11px" />
                              <Text fontWeight="500">
                                {company.createdAt ? new Date(company.createdAt).toLocaleDateString() : "—"}
                              </Text>
                            </HStack>
                          </HStack>
                        </Box>

                        <Flex
                          mt={4}
                          pt={2.5}
                          borderTopWidth="1px"
                          borderColor={t.subtleBorderColor}
                          align="center"
                          justify="space-between"
                          color={t.mutedColor}
                          _groupHover={{ color: t.pillColor }}
                          transition="color 0.15s ease"
                        >
                          <Text fontSize="xs" fontWeight="700">
                            Open Workspace
                          </Text>
                          <Icon
                            as={FiArrowRight}
                            boxSize="14px"
                            transition="transform 0.15s ease"
                            _groupHover={{ transform: "translateX(3px)" }}
                          />
                        </Flex>
                      </Flex>
                    );
                  })}
                </SimpleGrid>
              ) : (
                <Text p={6} color={t.mutedColor} fontSize="sm" textAlign="center">
                  No companies created yet.
                </Text>
              )}
            </Box>
          </>
        ) : null}
      </Stack>
    </Box>
  );
});
