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
  Link,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  VStack,
  useColorModeValue,
  useTheme,
} from "@chakra-ui/react";
import { ArcElement, Chart as ChartJS, Legend, Tooltip } from "chart.js";
import { observer } from "mobx-react-lite";
import NextLink from "next/link";
import { useEffect, useMemo } from "react";
import { Doughnut } from "react-chartjs-2";
import {
  FiArrowRight,
  FiBell,
  FiBriefcase,
  FiFolder,
  FiLayers,
  FiMapPin,
  FiRefreshCw,
  FiShield,
  FiUser,
  FiUsers,
} from "react-icons/fi";
import stores from "@/app/store/stores";

ChartJS.register(ArcElement, Tooltip, Legend);

export default observer(function PlatformDashboard() {
  const {
    scopedSummary: summary,
    scopedSummaryLoading: loading,
    scopedSummaryError: error,
    fetchScopedSummary,
  } = stores.dashboardStore;

  const theme = useTheme();
  const brandScale = (theme.colors?.brand || {}) as Record<number, string>;
  const primaryThemeHex = brandScale[500] || "#10B981";
  const heroGlow = `${primaryThemeHex}47`;

  const border = useColorModeValue("gray.200", "whiteAlpha.150");
  const subtleBorder = useColorModeValue("gray.100", "whiteAlpha.100");
  const surface = useColorModeValue("white", "#131A26");
  const subtleSurface = useColorModeValue("gray.50", "whiteAlpha.50");
  const headingColor = useColorModeValue("gray.900", "white");
  const mutedColor = useColorModeValue("gray.600", "gray.400");
  const linkColor = useColorModeValue("blue.600", "blue.300");
  const tableHeadBg = useColorModeValue("gray.50", "#0E1522");
  const rowHoverBg = useColorModeValue("blue.50", "whiteAlpha.50");
  const chartTextColor = useColorModeValue("#334155", "#CBD5E1");
  const scopeBadgeBg = useColorModeValue("blue.50", "whiteAlpha.150");
  const scopeBadgeColor = useColorModeValue("blue.700", "blue.300");

  useEffect(() => {
    fetchScopedSummary().catch(() => undefined);
  }, [fetchScopedSummary]);

  const stats = summary?.stats;
  const recentCompanies = summary?.recentCompanies || [];

  const metrics = useMemo(() => {
    if (!stats) return [];
    const totalCompanies = Number(stats.totalCompanies || 0);
    const activeCompanies = Number(stats.activeCompanies || 0);
    const inactiveCompanies = Number(stats.inactiveCompanies || 0);
    const totalEmployees = Number(stats.totalEmployees || 0);
    const activeEmployees = Number(stats.activeEmployees || 0);
    const pendingEmployees = Number(stats.pendingEmployees || 0);

    return [
      {
        name: "Companies",
        value: totalCompanies,
        detail: `${activeCompanies} active · ${inactiveCompanies} inactive`,
        icon: FiBriefcase,
        accent: "blue",
        iconBgLight: "blue.50",
        iconBgDark: "rgba(59, 130, 246, 0.16)",
        iconColorLight: "blue.600",
        iconColorDark: "blue.300",
        barGradient: "linear(to-r, blue.500, cyan.400)",
      },
      {
        name: "Employee Accounts",
        value: totalEmployees,
        detail: `${activeEmployees} active · ${pendingEmployees} pending`,
        icon: FiUsers,
        accent: "purple",
        iconBgLight: "purple.50",
        iconBgDark: "rgba(139, 92, 246, 0.16)",
        iconColorLight: "purple.600",
        iconColorDark: "purple.300",
        barGradient: "linear(to-r, purple.500, pink.400)",
      },
      {
        name: "Departments",
        value: Number(stats.departments || 0),
        detail: "Structured across tenants",
        icon: FiLayers,
        accent: "teal",
        iconBgLight: "teal.50",
        iconBgDark: "rgba(20, 184, 166, 0.16)",
        iconColorLight: "teal.600",
        iconColorDark: "teal.300",
        barGradient: "linear(to-r, teal.500, emerald.400)",
      },
      {
        name: "Office Locations",
        value: Number(stats.locations || 0),
        detail: "Registered work sites",
        icon: FiMapPin,
        accent: "orange",
        iconBgLight: "orange.50",
        iconBgDark: "rgba(249, 115, 22, 0.16)",
        iconColorLight: "orange.600",
        iconColorDark: "orange.300",
        barGradient: "linear(to-r, orange.400, amber.400)",
      },
      {
        name: "Active Projects",
        value: Number(stats.activeProjects || 0),
        detail: "Ongoing tenant initiatives",
        icon: FiFolder,
        accent: "cyan",
        iconBgLight: "cyan.50",
        iconBgDark: "rgba(6, 182, 212, 0.16)",
        iconColorLight: "cyan.600",
        iconColorDark: "cyan.300",
        barGradient: "linear(to-r, cyan.500, blue.500)",
      },
    ];
  }, [stats]);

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

  const accountChartData = useMemo(
    () => ({
      labels: ["Active Accounts", "Setup Pending", "Other / Inactive"],
      datasets: [
        {
          data: [activeEmployeesCount, pendingEmployeesCount, inactiveEmployeesCount],
          backgroundColor: [primaryThemeHex, "#F59E0B", "#94A3B8"],
          borderWidth: 0,
          hoverOffset: 4,
        },
      ],
    }),
    [activeEmployeesCount, inactiveEmployeesCount, pendingEmployeesCount, primaryThemeHex]
  );

  const quickActions = [
    {
      title: "Companies & Admins",
      description: "Create tenants, inspect workspaces, and manage company admins.",
      href: "/dashboard/companies",
      icon: FiBriefcase,
      color: "blue",
    },
    {
      title: "Permissions Matrix",
      description: "Configure role defaults, access roles, and user exceptions.",
      href: "/dashboard/permissions",
      icon: FiShield,
      color: "teal",
    },
    {
      title: "Company Notifications",
      description: "Send targeted email announcements with live preview.",
      href: "/dashboard/notifications",
      icon: FiBell,
      color: "purple",
    },
    {
      title: "Account Profile",
      description: "Review your Super Admin identity and personal preferences.",
      href: "/dashboard/user-profile",
      icon: FiUser,
      color: "orange",
    },
  ];

  return (
    <Box w="full" minW={0}>
      <Stack spacing={{ base: 5, md: 6 }} maxW="1500px" mx="auto">
        {/* Unified Super Admin Hero Banner */}
        <Box
          bg={surface}
          borderWidth="1px"
          borderColor={border}
          borderRadius={{ base: "xl", md: "2xl" }}
          px={{ base: 4, md: 6 }}
          py={{ base: 4, md: 5 }}
          boxShadow="sm"
        >
          <Flex
            direction={{ base: "column", lg: "row" }}
            justify="space-between"
            align={{ base: "flex-start", lg: "center" }}
            gap={4}
          >
            <HStack spacing={{ base: 3, md: 4 }} align="center" minW={0}>
              <Flex
                flexShrink={0}
                w={{ base: "42px", md: "48px" }}
                h={{ base: "42px", md: "48px" }}
                bgGradient="linear(to-br, blue.500, purple.600)"
                borderRadius="2xl"
                align="center"
                justify="center"
                color="white"
                boxShadow={`0 8px 20px ${heroGlow}`}
              >
                <Icon as={FiShield} boxSize={{ base: 5, md: 6 }} />
              </Flex>
              <Box minW={0}>
                <Heading
                  size={{ base: "md", md: "lg" }}
                  fontWeight="800"
                  letterSpacing="tight"
                  color={headingColor}
                  lineHeight="1.2"
                >
                  Platform{" "}
                  <Box
                    as="span"
                    bgGradient="linear(to-r, blue.500, purple.500)"
                    bgClip="text"
                  >
                    Overview
                  </Box>
                </Heading>
                <Text
                  mt={1}
                  fontSize={{ base: "xs", md: "sm" }}
                  color={mutedColor}
                  fontWeight="500"
                >
                  Monitor tenant organizations, workforce onboarding, and platform health at a glance.
                </Text>
              </Box>
            </HStack>

            <Flex
              gap={2.5}
              wrap={{ base: "wrap", sm: "nowrap" }}
              align="center"
              w={{ base: "full", lg: "auto" }}
              justify={{ base: "flex-start", lg: "flex-end" }}
              flexShrink={0}
            >
              <Badge
                bg={scopeBadgeBg}
                color={scopeBadgeColor}
                borderRadius="full"
                px={3.5}
                py={1.5}
                fontSize="xs"
                fontWeight="700"
                letterSpacing="0.04em"
                whiteSpace="nowrap"
                flexShrink={0}
              >
                PLATFORM SCOPE
              </Badge>
              <Button
                variant="outline"
                size="sm"
                h="36px"
                borderRadius="full"
                borderColor={border}
                leftIcon={<FiRefreshCw />}
                isLoading={loading}
                onClick={() => fetchScopedSummary().catch(() => undefined)}
                px={4}
                whiteSpace="nowrap"
                flexShrink={0}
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
                bgGradient="linear(to-r, blue.500, purple.600)"
                _hover={{ bgGradient: "linear(to-r, blue.600, purple.700)", transform: "translateY(-1px)" }}
                rightIcon={<FiArrowRight />}
                px={4}
                whiteSpace="nowrap"
                flexShrink={0}
              >
                Manage Companies
              </Button>
            </Flex>
          </Flex>
        </Box>

        {error && (
          <Alert status="error" borderRadius="2xl" variant="left-accent">
            <AlertIcon />
            <Box flex="1">
              <AlertTitle fontSize="sm">Unable to load platform overview</AlertTitle>
              <AlertDescription fontSize="sm">{error}</AlertDescription>
            </Box>
          </Alert>
        )}

        {loading && !summary ? (
          <Stack spacing={5}>
            <SimpleGrid columns={{ base: 1, sm: 2, md: 3, xl: 5 }} spacing={4}>
              {[0, 1, 2, 3, 4].map((value) => (
                <Skeleton key={value} h="128px" borderRadius="2xl" />
              ))}
            </SimpleGrid>
            <Grid templateColumns={{ base: "1fr", lg: "1.1fr 0.9fr" }} gap={5}>
              <Skeleton h="280px" borderRadius="2xl" />
              <Skeleton h="280px" borderRadius="2xl" />
            </Grid>
            <Skeleton h="300px" borderRadius="2xl" />
          </Stack>
        ) : stats ? (
          <>
            {/* Symmetrical 5-Column KPI Grid */}
            <SimpleGrid columns={{ base: 1, sm: 2, lg: 3, xl: 5 }} spacing={4}>
              {metrics.map((metric) => (
                <Box
                  key={metric.name}
                  borderWidth="1px"
                  borderColor={border}
                  bg={surface}
                  borderRadius="2xl"
                  p={5}
                  h="full"
                  display="flex"
                  flexDirection="column"
                  justifyContent="space-between"
                  position="relative"
                  overflow="hidden"
                  boxShadow="sm"
                  transition="all 0.2s ease"
                  _hover={{ transform: "translateY(-2px)", boxShadow: "md", borderColor: `${metric.accent}.300` }}
                >
                  <Box
                    position="absolute"
                    top={0}
                    left={0}
                    right={0}
                    h="3px"
                    bgGradient={metric.barGradient}
                  />
                  <Flex justify="space-between" align="flex-start" gap={2.5}>
                    <Box minW={0} flex="1">
                      <Text
                        fontSize="11px"
                        fontWeight="700"
                        color={mutedColor}
                        textTransform="uppercase"
                        letterSpacing="0.04em"
                        lineHeight="1.3"
                        noOfLines={2}
                      >
                        {metric.name}
                      </Text>
                      <Text
                        mt={2}
                        fontSize={{ base: "2xl", md: "3xl" }}
                        fontWeight="800"
                        color={headingColor}
                        lineHeight="1.1"
                        sx={{ fontVariantNumeric: "tabular-nums" }}
                      >
                        {metric.value.toLocaleString()}
                      </Text>
                    </Box>
                    <Flex
                      flexShrink={0}
                      w="36px"
                      h="36px"
                      borderRadius="xl"
                      align="center"
                      justify="center"
                      bg={metric.iconBgLight}
                      color={metric.iconColorLight}
                      _dark={{ bg: metric.iconBgDark, color: metric.iconColorDark }}
                    >
                      <Icon as={metric.icon} boxSize={4} />
                    </Flex>
                  </Flex>
                  <Text mt={3} fontSize="xs" fontWeight="600" color={mutedColor} noOfLines={1}>
                    {metric.detail}
                  </Text>
                </Box>
              ))}
            </SimpleGrid>

            {/* Platform Health Analytics & Quick Actions */}
            <Grid templateColumns={{ base: "1fr", lg: "1.15fr 0.85fr" }} gap={5} alignItems="stretch">
              <Flex
                direction="column"
                justify="space-between"
                bg={surface}
                borderWidth="1px"
                borderColor={border}
                borderRadius="2xl"
                p={{ base: 4, md: 6 }}
                boxShadow="sm"
                minW={0}
                gap={5}
              >
                <Flex justify="space-between" align="center" gap={3} wrap="wrap">
                  <Box>
                    <Heading size="sm" fontWeight="800" color={headingColor}>
                      Platform Adoption &amp; Account Health
                    </Heading>
                    <Text fontSize="xs" color={mutedColor} mt={1}>
                      Active tenant ratio and employee account onboarding status
                    </Text>
                  </Box>
                  <Badge colorScheme="green" variant="subtle" borderRadius="full" px={3} py={1} fontSize="xs" whiteSpace="nowrap">
                    {companyActivePct}% tenants active
                  </Badge>
                </Flex>

                <Grid templateColumns={{ base: "1fr", md: "190px 1fr" }} gap={6} alignItems="center">
                  <Box h="180px" w="full" maxW="190px" mx="auto" position="relative">
                    {totalEmployeesCount > 0 ? (
                      <Doughnut
                        data={accountChartData}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          cutout: "70%",
                          plugins: {
                            legend: {
                              position: "bottom",
                              labels: {
                                color: chartTextColor,
                                usePointStyle: true,
                                boxWidth: 8,
                                padding: 10,
                                font: { size: 11 },
                              },
                            },
                          },
                        }}
                      />
                    ) : (
                      <Flex
                        h="full"
                        align="center"
                        justify="center"
                        borderRadius="xl"
                        bg={subtleSurface}
                        borderWidth="1px"
                        borderColor={subtleBorder}
                        textAlign="center"
                        px={3}
                      >
                        <Text fontSize="xs" color={mutedColor}>
                          No employee accounts yet
                        </Text>
                      </Flex>
                    )}
                  </Box>

                  <Stack spacing={4} minW={0}>
                    <Box
                      p={3.5}
                      borderRadius="xl"
                      bg={subtleSurface}
                      borderWidth="1px"
                      borderColor={subtleBorder}
                    >
                      <Flex justify="space-between" align="center" mb={1.5} gap={2}>
                        <Text fontSize="xs" fontWeight="700" color={headingColor}>
                          Active Companies
                        </Text>
                        <Text fontSize="xs" fontWeight="700" color={mutedColor} sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {activeCompaniesCount} / {totalCompaniesCount} ({companyActivePct}%)
                        </Text>
                      </Flex>
                      <Progress value={companyActivePct} colorScheme="blue" size="xs" borderRadius="full" />
                    </Box>

                    <Box
                      p={3.5}
                      borderRadius="xl"
                      bg={subtleSurface}
                      borderWidth="1px"
                      borderColor={subtleBorder}
                    >
                      <Flex justify="space-between" align="center" mb={1.5} gap={2}>
                        <Text fontSize="xs" fontWeight="700" color={headingColor}>
                          Active Employee Accounts
                        </Text>
                        <Text fontSize="xs" fontWeight="700" color={mutedColor} sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {activeEmployeesCount} / {totalEmployeesCount} ({employeeActivePct}%)
                        </Text>
                      </Flex>
                      <Progress value={employeeActivePct} colorScheme="purple" size="xs" borderRadius="full" />
                    </Box>

                    <SimpleGrid columns={2} spacing={3}>
                      <Box p={3} borderRadius="xl" bg={subtleSurface} borderWidth="1px" borderColor={subtleBorder}>
                        <Text fontSize="11px" fontWeight="700" color={mutedColor} textTransform="uppercase">
                          Inactive Tenants
                        </Text>
                        <Text fontSize="lg" fontWeight="800" color={headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {inactiveCompaniesCount}
                        </Text>
                      </Box>
                      <Box p={3} borderRadius="xl" bg={subtleSurface} borderWidth="1px" borderColor={subtleBorder}>
                        <Text fontSize="11px" fontWeight="700" color={mutedColor} textTransform="uppercase">
                          Pending Setup
                        </Text>
                        <Text fontSize="lg" fontWeight="800" color={headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {pendingEmployeesCount}
                        </Text>
                      </Box>
                    </SimpleGrid>
                  </Stack>
                </Grid>

                <SimpleGrid
                  columns={{ base: 1, sm: 3 }}
                  spacing={3}
                  pt={4}
                  borderTopWidth="1px"
                  borderColor={subtleBorder}
                >
                  <Flex align="center" justify="space-between" px={3} py={2} borderRadius="xl" bg={subtleSurface}>
                    <Text fontSize="xs" fontWeight="600" color={mutedColor}>Departments</Text>
                    <Text fontSize="sm" fontWeight="800" color={headingColor} sx={{ fontVariantNumeric: "tabular-nums" }}>
                      {Number(stats?.departments || 0).toLocaleString()}
                    </Text>
                  </Flex>
                  <Flex align="center" justify="space-between" px={3} py={2} borderRadius="xl" bg={subtleSurface}>
                    <Text fontSize="xs" fontWeight="600" color={mutedColor}>Locations</Text>
                    <Text fontSize="sm" fontWeight="800" color={headingColor} sx={{ fontVariantNumeric: "tabular-nums" }}>
                      {Number(stats?.locations || 0).toLocaleString()}
                    </Text>
                  </Flex>
                  <Flex align="center" justify="space-between" px={3} py={2} borderRadius="xl" bg={subtleSurface}>
                    <Text fontSize="xs" fontWeight="600" color={mutedColor}>Projects</Text>
                    <Text fontSize="sm" fontWeight="800" color={headingColor} sx={{ fontVariantNumeric: "tabular-nums" }}>
                      {Number(stats?.activeProjects || 0).toLocaleString()}
                    </Text>
                  </Flex>
                </SimpleGrid>
              </Flex>

              {/* Quick Governance Actions */}
              <Box
                bg={surface}
                borderWidth="1px"
                borderColor={border}
                borderRadius="2xl"
                p={{ base: 4, md: 6 }}
                boxShadow="sm"
                minW={0}
              >
                <Box mb={4}>
                  <Heading size="sm" fontWeight="800" color={headingColor}>
                    Quick Governance
                  </Heading>
                  <Text fontSize="xs" color={mutedColor} mt={1}>
                    Jump directly to Super Admin management workspaces
                  </Text>
                </Box>
                <SimpleGrid columns={{ base: 1, sm: 2, lg: 1, xl: 2 }} spacing={3}>
                  {quickActions.map((action) => (
                    <Box
                      key={action.href}
                      as={NextLink}
                      href={action.href}
                      p={3.5}
                      borderRadius="xl"
                      bg={subtleSurface}
                      borderWidth="1px"
                      borderColor={subtleBorder}
                      transition="all 0.2s ease"
                      _hover={{
                        borderColor: `${action.color}.300`,
                        transform: "translateY(-2px)",
                        boxShadow: "sm",
                      }}
                      display="flex"
                      flexDirection="column"
                      justifyContent="space-between"
                      minW={0}
                    >
                      <HStack justify="space-between" mb={2}>
                        <Flex
                          w="32px"
                          h="32px"
                          borderRadius="lg"
                          bg={`${action.color}.50`}
                          color={`${action.color}.600`}
                          _dark={{ bg: "whiteAlpha.100", color: `${action.color}.300` }}
                          align="center"
                          justify="center"
                        >
                          <Icon as={action.icon} boxSize={4} />
                        </Flex>
                        <Icon as={FiArrowRight} boxSize={3.5} color={mutedColor} />
                      </HStack>
                      <Text fontSize="sm" fontWeight="700" color={headingColor} lineHeight="1.3" noOfLines={2}>
                        {action.title}
                      </Text>
                      <Text fontSize="xs" color={mutedColor} mt={0.5} noOfLines={2}>
                        {action.description}
                      </Text>
                    </Box>
                  ))}
                </SimpleGrid>
              </Box>
            </Grid>

            {/* Recently Created Companies */}
            <Box
              bg={surface}
              borderWidth="1px"
              borderColor={border}
              borderRadius="2xl"
              overflow="hidden"
              boxShadow="sm"
              minW={0}
            >
              <Flex
                px={{ base: 4, md: 6 }}
                py={4}
                borderBottomWidth="1px"
                borderColor={border}
                align="center"
                justify="space-between"
                gap={3}
                wrap="wrap"
              >
                <Box>
                  <Heading size="sm" fontWeight="800" color={headingColor}>
                    Recently Created Companies
                  </Heading>
                  <Text fontSize="xs" color={mutedColor} mt={0.5}>
                    Click any organization to open its company workspace
                  </Text>
                </Box>
                <Button
                  as={NextLink}
                  href="/dashboard/companies"
                  size="xs"
                  variant="ghost"
                  colorScheme="blue"
                  rightIcon={<FiArrowRight />}
                  borderRadius="full"
                >
                  View all ({totalCompaniesCount})
                </Button>
              </Flex>

              {/* Desktop / Tablet Table */}
              <Box display={{ base: "none", md: "block" }}>
                <TableContainer>
                  <Table size="md">
                    <Thead bg={tableHeadBg}>
                      <Tr>
                        <Th fontSize="xs" color={mutedColor} py={3.5}>Company</Th>
                        <Th fontSize="xs" color={mutedColor} py={3.5}>Code</Th>
                        <Th fontSize="xs" color={mutedColor} py={3.5}>Status</Th>
                        <Th fontSize="xs" color={mutedColor} py={3.5}>Created</Th>
                        <Th fontSize="xs" color={mutedColor} py={3.5} textAlign="right">Workspace</Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {recentCompanies.map((company: any) => {
                        const companyHref = company?._id
                          ? `/dashboard/companies?company=${company._id}`
                          : "/dashboard/companies";
                        const isActive = company.is_active !== false;

                        return (
                          <Tr key={company._id} _hover={{ bg: rowHoverBg }} transition="background 0.15s ease">
                            <Td py={3.5} whiteSpace="normal">
                              <HStack spacing={3}>
                                <Avatar
                                  size="sm"
                                  name={company.company_name}
                                  bgGradient="linear(to-br, blue.500, purple.600)"
                                  color="white"
                                  borderRadius="lg"
                                  fontWeight="700"
                                />
                                <Link
                                  as={NextLink}
                                  href={companyHref}
                                  color={linkColor}
                                  fontWeight="700"
                                  fontSize="sm"
                                  _hover={{ textDecoration: "underline" }}
                                >
                                  {company.company_name}
                                </Link>
                              </HStack>
                            </Td>
                            <Td py={3.5}>
                              <Badge variant="subtle" colorScheme="gray" borderRadius="md" px={2} py={0.5} fontSize="xs">
                                {company.companyCode || "—"}
                              </Badge>
                            </Td>
                            <Td py={3.5}>
                              <Badge
                                colorScheme={isActive ? "green" : "gray"}
                                variant="subtle"
                                borderRadius="full"
                                px={2.5}
                                py={0.5}
                                fontSize="xs"
                              >
                                {isActive ? "Active" : "Inactive"}
                              </Badge>
                            </Td>
                            <Td py={3.5} fontSize="sm" color={mutedColor}>
                              {company.createdAt ? new Date(company.createdAt).toLocaleDateString() : "—"}
                            </Td>
                            <Td py={3.5} textAlign="right">
                              <Button
                                as={NextLink}
                                href={companyHref}
                                size="xs"
                                variant="ghost"
                                colorScheme="blue"
                                borderRadius="full"
                                rightIcon={<FiArrowRight />}
                              >
                                Open
                              </Button>
                            </Td>
                          </Tr>
                        );
                      })}
                    </Tbody>
                  </Table>
                </TableContainer>
              </Box>

              {/* Mobile Stacked Cards */}
              <VStack
                display={{ base: "flex", md: "none" }}
                spacing={3}
                p={3}
                align="stretch"
              >
                {recentCompanies.map((company: any) => {
                  const companyHref = company?._id
                    ? `/dashboard/companies?company=${company._id}`
                    : "/dashboard/companies";
                  const isActive = company.is_active !== false;

                  return (
                    <Box
                      key={company._id}
                      as={NextLink}
                      href={companyHref}
                      p={3.5}
                      borderRadius="xl"
                      bg={subtleSurface}
                      borderWidth="1px"
                      borderColor={subtleBorder}
                      _hover={{ borderColor: "blue.300" }}
                    >
                      <Flex justify="space-between" align="center" gap={3}>
                        <HStack spacing={3} minW={0}>
                          <Avatar
                            size="sm"
                            name={company.company_name}
                            bgGradient="linear(to-br, blue.500, purple.600)"
                            color="white"
                            borderRadius="lg"
                            fontWeight="700"
                          />
                          <Box minW={0}>
                            <Text fontSize="sm" fontWeight="700" color={linkColor} noOfLines={1}>
                              {company.company_name}
                            </Text>
                            <Text fontSize="xs" color={mutedColor} mt={0.5}>
                              {company.companyCode || "—"} ·{" "}
                              {company.createdAt ? new Date(company.createdAt).toLocaleDateString() : "—"}
                            </Text>
                          </Box>
                        </HStack>
                        <Badge
                          colorScheme={isActive ? "green" : "gray"}
                          variant="subtle"
                          borderRadius="full"
                          px={2.5}
                          py={0.5}
                          fontSize="xs"
                          flexShrink={0}
                        >
                          {isActive ? "Active" : "Inactive"}
                        </Badge>
                      </Flex>
                    </Box>
                  );
                })}
              </VStack>

              {!recentCompanies.length && (
                <Text p={8} color={mutedColor} fontSize="sm" textAlign="center">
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
