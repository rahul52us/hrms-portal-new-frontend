"use client";

import stores from "@/app/store/stores";
import { getDefaultAuthenticatedRoute, isEmployeeDashboardRole } from "@/app/config/utils/roleAccess";
import ManagerApprovalInbox from "@/app/component/approvals/ManagerApprovalInbox";
import TodayPunchCard from "@/app/component/attendance/TodayPunchCard";
import { PrivateAvatar } from "@/app/component/common/PrivateImage";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import MobileEmployeeDashboard from "@/app/component/employee/mobile/MobileEmployeeDashboard";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";
import {
  Badge,
  Box,
  Button,
  Center,
  Divider,
  Flex,
  Grid,
  HStack,
  Icon,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  useColorModeValue,
  VStack,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import {
  FiBriefcase,
  FiCalendar,
  FiCheckCircle,
  FiChevronRight,
  FiClock,
  FiCreditCard,
  FiFileText,
  FiMail,
  FiMapPin,
  FiPhone,
  FiShield,
  FiUser,
  FiUsers,
} from "react-icons/fi";

function text(value: any) {
  if (value === null || value === undefined || typeof value === "object") {
    return "";
  }
  return String(value).trim();
}

function getProfileValue(user: any, personalInfo: any, key: string) {
  return text(user?.[key]) || text(personalInfo?.[key]);
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function getFormattedToday() {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date());
  } catch {
    return "";
  }
}

type AccentTone = "brand" | "purple" | "teal" | "orange" | "green" | "blue";

function useAccentStyle(accent: AccentTone) {
  const t = useWorkspaceV2Tokens();
  const purpleBg = useColorModeValue("purple.50", "rgba(168, 85, 247, 0.16)");
  const purpleColor = useColorModeValue("purple.600", "purple.300");
  const tealBg = useColorModeValue("teal.50", "rgba(20, 184, 166, 0.16)");
  const tealColor = useColorModeValue("teal.600", "teal.300");
  const orangeBg = useColorModeValue("orange.50", "rgba(249, 115, 22, 0.16)");
  const orangeColor = useColorModeValue("orange.600", "orange.300");
  const greenBg = useColorModeValue("green.50", "rgba(34, 197, 94, 0.16)");
  const greenColor = useColorModeValue("green.600", "green.300");
  const blueBg = useColorModeValue("blue.50", "rgba(59, 130, 246, 0.16)");
  const blueColor = useColorModeValue("blue.600", "blue.300");

  switch (accent) {
    case "purple":
      return { bg: purpleBg, color: purpleColor };
    case "teal":
      return { bg: tealBg, color: tealColor };
    case "orange":
      return { bg: orangeBg, color: orangeColor };
    case "green":
      return { bg: greenBg, color: greenColor };
    case "blue":
      return { bg: blueBg, color: blueColor };
    default:
      return { bg: t.pillBg, color: t.pillColor };
  }
}

function InfoRow({
  icon,
  label,
  value,
  accent = "brand",
  href,
  capitalize = false,
}: {
  icon: any;
  label: string;
  value: string;
  accent?: AccentTone;
  href?: string;
  capitalize?: boolean;
}) {
  const t = useWorkspaceV2Tokens();
  const palette = useAccentStyle(accent);
  const interactiveProps = href
    ? {
        as: Link as any,
        href,
        cursor: "pointer",
        _hover: {
          bg: t.hoverSurfaceBg,
          borderColor: t.borderColor,
          transform: "translateX(2px)",
        },
      }
    : {};

  return (
    <HStack
      align="center"
      spacing={3}
      p={3}
      borderRadius="14px"
      bg={t.subtleSurfaceBg}
      borderWidth="1px"
      borderColor={t.subtleBorderColor}
      minW={0}
      transition="all 0.16s ease"
      {...interactiveProps}
    >
      <Center
        flexShrink={0}
        w="38px"
        h="38px"
        borderRadius="11px"
        bg={palette.bg}
        color={palette.color}
      >
        <Icon as={icon} boxSize="17px" />
      </Center>
      <Box minW={0} flex="1">
        <Text
          fontSize="10px"
          fontWeight="800"
          color={t.mutedColor}
          textTransform="uppercase"
          letterSpacing="0.06em"
        >
          {label}
        </Text>
        <Text
          fontSize="13px"
          fontWeight="700"
          color={t.headingColor}
          noOfLines={1}
          textTransform={capitalize ? "capitalize" : undefined}
        >
          {value || "Not added"}
        </Text>
      </Box>
      {href ? (
        <Icon as={FiChevronRight} boxSize="16px" color={t.mutedColor} flexShrink={0} />
      ) : null}
    </HStack>
  );
}

function ModuleCard({
  icon,
  title,
  description,
  status,
  accent,
  href,
}: {
  icon: any;
  title: string;
  description: string;
  status: string;
  accent: AccentTone;
  href: string;
}) {
  const t = useWorkspaceV2Tokens();
  const palette = useAccentStyle(accent);
  const cardMesh = useColorModeValue(
    "radial-gradient(circle at 95% 0%, rgba(37, 99, 235, 0.05) 0%, transparent 55%)",
    "radial-gradient(circle at 95% 0%, rgba(96, 165, 250, 0.10) 0%, transparent 55%)"
  );

  return (
    <Box
      as={Link}
      href={href}
      bg={t.surfaceBg}
      backgroundImage={cardMesh}
      borderWidth="1px"
      borderColor={t.borderColor}
      borderRadius="20px"
      p={{ base: 4, md: 5 }}
      boxShadow={t.cardShadow}
      transition="all 0.18s ease"
      _hover={{
        transform: "translateY(-2px)",
        boxShadow: t.hoverShadow,
        borderColor: t.accentHex,
      }}
      display="flex"
      flexDirection="column"
      justifyContent="space-between"
      h="full"
    >
      <Box>
        <Flex justify="space-between" align="center" gap={3}>
          <Center w="42px" h="42px" borderRadius="13px" bg={palette.bg} color={palette.color} flexShrink={0}>
            <Icon as={icon} boxSize="19px" />
          </Center>
          <Badge
            colorScheme={status === "Next" ? "blue" : "gray"}
            variant="subtle"
            borderRadius="full"
            px={2.5}
            py={0.5}
            fontSize="10px"
            fontWeight="800"
            letterSpacing="0.04em"
            textTransform="uppercase"
          >
            {status}
          </Badge>
        </Flex>
        <Text mt={4} fontSize="15px" fontWeight="800" color={t.headingColor}>
          {title}
        </Text>
        <Text mt={1} fontSize="13px" lineHeight="1.55" color={t.mutedColor}>
          {description}
        </Text>
      </Box>
      <HStack mt={4} spacing={1} color={t.pillColor} fontSize="xs" fontWeight="700">
        <Text>Open module</Text>
        <Icon as={FiChevronRight} boxSize="14px" />
      </HStack>
    </Box>
  );
}

function QuickLinkTile({
  icon,
  label,
  href,
  accent,
}: {
  icon: any;
  label: string;
  href: string;
  accent: AccentTone;
}) {
  const t = useWorkspaceV2Tokens();
  const palette = useAccentStyle(accent);

  return (
    <Box
      as={Link}
      href={href}
      p={{ base: 3, md: 3.5 }}
      borderRadius="16px"
      bg={t.subtleSurfaceBg}
      borderWidth="1px"
      borderColor={t.subtleBorderColor}
      _hover={{
        bg: t.hoverSurfaceBg,
        borderColor: t.borderColor,
        transform: "translateY(-2px)",
        boxShadow: t.cardShadow,
      }}
      _active={{ transform: "scale(0.97)" }}
      transition="all 0.16s ease"
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      minH={{ base: "88px", md: "96px" }}
      h="full"
    >
      <VStack spacing={2.5} w="full">
        <Center
          w={{ base: "42px", md: "44px" }}
          h={{ base: "42px", md: "44px" }}
          borderRadius="13px"
          bg={palette.bg}
          color={palette.color}
        >
          <Icon as={icon} boxSize="19px" />
        </Center>
        <Text
          fontSize={{ base: "11px", md: "12px" }}
          fontWeight="700"
          color={t.headingColor}
          textAlign="center"
          lineHeight="1.25"
          noOfLines={1}
        >
          {label}
        </Text>
      </VStack>
    </Box>
  );
}

const EmployeePage = observer(() => {
  const router = useRouter();
  const t = useWorkspaceV2Tokens();
  const isMobileApp = useIsHrAdminMobile();
  const { user, sessionReady } = stores.auth;
  const role = String(stores.auth.role || user?.role || "");
  const normalizedRole = role.trim().toLowerCase();
  const isManager = normalizedRole === "departmenthead" || normalizedRole === "manager";
  const isEmployee = Boolean(user) && isEmployeeDashboardRole(role);

  useEffect(() => {
    if (!sessionReady) return;
    if (!user) {
      router.replace("/login?redirect=/employee");
      return;
    }
    if (!isEmployeeDashboardRole(role)) {
      router.replace(getDefaultAuthenticatedRoute(user));
    }
  }, [role, router, sessionReady, user]);

  const personalInfo = useMemo(
    () => user?.profile_details?.personalInfo || {},
    [user?.profile_details?.personalInfo]
  );

  const company = user?.companyDetails || {};
  const companyName = text(company?.company_name || company?.name) || "Company not added";
  const designation =
    getProfileValue(user, personalInfo, "designation") ||
    getProfileValue(user, personalInfo, "title");
  const email = text(user?.username || personalInfo?.username);
  const phone = getProfileValue(user, personalInfo, "mobileNumber");
  const officeLocationName = text(
    user?.officeLocation?.name ||
      user?.officeLocationName ||
      personalInfo?.officeLocation?.name ||
      personalInfo?.officeLocationName
  );
  const location =
    officeLocationName ||
    [
      getProfileValue(user, personalInfo, "city"),
      getProfileValue(user, personalInfo, "state"),
      getProfileValue(user, personalInfo, "country"),
    ]
      .filter(Boolean)
      .join(", ");
  const reportingManager = user?.reportingManager || null;
  const displayName = text(user?.name || personalInfo?.name);
  const avatarUrl = user?.pic?.url || "";
  const heroBg = useColorModeValue(
    `linear-gradient(135deg, #FFFFFF 0%, #F8FAFF 62%, #F1F5FF 100%)`,
    `linear-gradient(135deg, #0F172A 0%, #111C33 65%, #172038 100%)`
  );
  const greenBadgeBg = useColorModeValue("green.50", "rgba(34, 197, 94, 0.16)");
  const greenBadgeColor = useColorModeValue("green.600", "green.300");

  if (!sessionReady || !user || !isEmployee) {
    return (
      <Center minH="60vh">
        <Spinner size="lg" color={t.accentHex} />
      </Center>
    );
  }

  if (isMobileApp) {
    return <MobileEmployeeDashboard />;
  }

  return (
    <Box w="full" minW={0}>
      <Stack w="full" minW={0} maxW="1520px" mx="auto" spacing={{ base: 3.5, md: 4 }}>
        {/* Row 1 — Executive Greeting Hero */}
        <Box
          position="relative"
          overflow="hidden"
          bg={t.surfaceBg}
          backgroundImage={heroBg}
          borderWidth="1px"
          borderColor={t.borderColor}
          borderRadius="20px"
          px={{ base: 4, md: 6 }}
          py={{ base: 4, md: 5 }}
          boxShadow={t.cardShadow}
        >
          <Box
            position="absolute"
            top="-60px"
            right="-40px"
            w="240px"
            h="240px"
            borderRadius="full"
            bg={t.pillBg}
            opacity={0.55}
            filter="blur(50px)"
            pointerEvents="none"
          />
          <Flex
            position="relative"
            direction={{ base: "column", lg: "row" }}
            justify="space-between"
            align={{ base: "stretch", lg: "center" }}
            gap={{ base: 4, lg: 5 }}
          >
            <HStack spacing={{ base: 3.5, md: 4 }} align="center" minW={0}>
              <Box
                p="3px"
                borderRadius="full"
                bgGradient={`linear(135deg, ${t.accentHex}, #7C3AED)`}
                flexShrink={0}
                boxShadow={t.heroIconShadow}
              >
                <PrivateAvatar
                  size="md"
                  w={{ base: "48px", md: "54px" }}
                  h={{ base: "48px", md: "54px" }}
                  name={displayName || "Manager"}
                  src={avatarUrl}
                  borderWidth="2px"
                  borderColor={t.surfaceBg}
                />
              </Box>
              <Box minW={0}>
                <HStack spacing={2} flexWrap="wrap" mb={0.5}>
                  <Badge
                    bg={t.pillBg}
                    color={t.pillColor}
                    borderRadius="full"
                    px={2.5}
                    py={0.5}
                    fontSize="10px"
                    fontWeight="800"
                    letterSpacing="0.06em"
                  >
                    {isManager ? "MANAGER WORKSPACE" : "EMPLOYEE WORKSPACE"}
                  </Badge>
                  <Badge
                    bg={t.subtleSurfaceBg}
                    color={t.mutedColor}
                    borderWidth="1px"
                    borderColor={t.subtleBorderColor}
                    borderRadius="full"
                    px={2.5}
                    py={0.5}
                    fontSize="10px"
                    fontWeight="700"
                    display={{ base: "none", sm: "inline-flex" }}
                  >
                    {getFormattedToday()}
                  </Badge>
                </HStack>
                <Text
                  fontSize={{ base: "xl", md: "2xl" }}
                  fontWeight="800"
                  letterSpacing="-0.025em"
                  color={t.headingColor}
                  lineHeight="1.2"
                  noOfLines={1}
                >
                  {getGreeting()}
                  {displayName ? (
                    <>
                      ,{" "}
                      <Box as="span" bgGradient={`linear(to-r, ${t.accentHex}, #7C3AED)`} bgClip="text">
                        {displayName}
                      </Box>
                    </>
                  ) : null}
                </Text>
                <Text mt={0.5} fontSize="xs" fontWeight="600" color={t.mutedColor} noOfLines={1}>
                  {companyName}
                  {designation ? ` · ${designation}` : ""}
                  {email ? ` · ${email}` : ""}
                </Text>
              </Box>
            </HStack>

            <Flex gap={2} flexWrap="wrap" w={{ base: "full", lg: "auto" }} justify={{ base: "stretch", lg: "flex-end" }}>
              <Button
                as={Link}
                href="/dashboard/requests"
                size="sm"
                h="38px"
                px={4}
                borderRadius="full"
                variant="outline"
                borderColor={t.borderColor}
                bg={t.surfaceBg}
                leftIcon={<FiClock />}
                flex={{ base: 1, sm: "0 0 auto" }}
              >
                Requests
              </Button>
              <Button
                as={Link}
                href="/dashboard/my-attendance"
                size="sm"
                h="38px"
                px={4}
                borderRadius="full"
                variant="outline"
                borderColor={t.borderColor}
                bg={t.surfaceBg}
                leftIcon={<FiCalendar />}
                flex={{ base: 1, sm: "0 0 auto" }}
              >
                Attendance
              </Button>
              <Button
                as={Link}
                href="/dashboard/user-profile"
                size="sm"
                h="38px"
                px={4}
                borderRadius="full"
                bg={t.accentHex}
                color="white"
                boxShadow={t.heroIconShadow}
                _hover={{ opacity: 0.92, transform: "translateY(-1px)" }}
                transition="all 0.16s ease"
                leftIcon={<FiUser />}
                w={{ base: "full", sm: "auto" }}
              >
                View Profile
              </Button>
            </Flex>
          </Flex>
        </Box>

        {/* Row 2 — Today's Attendance + Balanced 3x2 Quick Links */}
        <Grid templateColumns={{ base: "1fr", xl: "1.45fr 1fr" }} gap={{ base: 3.5, md: 4 }} alignItems="stretch">
          <Box minW={0} h="full">
            <TodayPunchCard dashboard />
          </Box>

          <Box
            bg={t.surfaceBg}
            borderWidth="1px"
            borderColor={t.borderColor}
            borderRadius="20px"
            p={{ base: 4, md: 5 }}
            boxShadow={t.cardShadow}
            display="flex"
            flexDirection="column"
            h="full"
          >
            <Flex justify="space-between" align="center" mb={3.5}>
              <Box>
                <Text fontSize="15px" fontWeight="800" color={t.headingColor}>
                  Quick Links
                </Text>
                <Text fontSize="xs" color={t.mutedColor}>
                  Frequently used self-service shortcuts
                </Text>
              </Box>
              <Badge
                bg={t.subtleSurfaceBg}
                color={t.mutedColor}
                borderWidth="1px"
                borderColor={t.subtleBorderColor}
                borderRadius="full"
                px={2.5}
                py={0.5}
                fontSize="10px"
                fontWeight="700"
              >
                6 Shortcuts
              </Badge>
            </Flex>
            <SimpleGrid columns={{ base: 2, sm: 3 }} spacing={{ base: 2.5, md: 3 }} flex="1">
              <QuickLinkTile icon={FiCalendar} label="Monthly Att." href="/dashboard/my-attendance" accent="blue" />
              <QuickLinkTile icon={FiClock} label="Requests" href="/dashboard/requests" accent="purple" />
              <QuickLinkTile icon={FiCreditCard} label="My Payslips" href="/dashboard/my-payslips" accent="green" />
              <QuickLinkTile icon={FiShield} label="Holiday List" href="/dashboard/calendar" accent="teal" />
              <QuickLinkTile icon={FiFileText} label="Expense Claim" href="/dashboard/request" accent="orange" />
              <QuickLinkTile icon={FiUsers} label="Help Desk" href="/dashboard/requests" accent="brand" />
            </SimpleGrid>
          </Box>
        </Grid>

        {/* Row 3 — Manager Approval Inbox (auto-hides when 0 pending) */}
        <ManagerApprovalInbox />

        {/* Row 4 — Balanced 3-Column Bento Grid */}
        <Grid
          templateColumns={{ base: "1fr", md: "repeat(2, 1fr)", xl: "1.2fr 0.9fr 0.9fr" }}
          gap={{ base: 3.5, md: 4 }}
          alignItems="stretch"
        >
          <Box
            bg={t.surfaceBg}
            borderWidth="1px"
            borderColor={t.borderColor}
            borderRadius="20px"
            p={{ base: 4, md: 5 }}
            boxShadow={t.cardShadow}
            display="flex"
            flexDirection="column"
            justifyContent="space-between"
            gridColumn={{ base: "auto", md: "span 2", xl: "auto" }}
            h="full"
          >
            <Box>
              <Flex justify="space-between" gap={3} align="flex-start" mb={4}>
                <Box minW={0}>
                  <Text fontSize="15px" fontWeight="800" color={t.headingColor}>
                    Employee Details
                  </Text>
                  <Text fontSize="xs" color={t.mutedColor}>
                    Your company, contact, and reporting information.
                  </Text>
                </Box>
                <Center
                  w="32px"
                  h="32px"
                  borderRadius="full"
                  bg={greenBadgeBg}
                  color={greenBadgeColor}
                  flexShrink={0}
                >
                  <Icon as={FiCheckCircle} boxSize="16px" />
                </Center>
              </Flex>

              <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={2.5}>
                <InfoRow icon={FiBriefcase} label="Company" value={companyName} accent="brand" />
                <InfoRow icon={FiUser} label="Designation" value={designation} accent="purple" />
                <InfoRow icon={FiMail} label="Email" value={email} accent="teal" />
                <InfoRow icon={FiPhone} label="Phone" value={phone} accent="orange" />
                <InfoRow icon={FiMapPin} label="Location" value={location} accent="green" capitalize />
                <InfoRow
                  icon={FiUsers}
                  label="Reporting Manager"
                  value={reportingManager?.name || reportingManager?.username || "Not assigned"}
                  accent="blue"
                />
              </SimpleGrid>
            </Box>

            <Box mt={4}>
              <Divider mb={3.5} borderColor={t.subtleBorderColor} />
              <Text
                fontSize="10px"
                fontWeight="800"
                color={t.mutedColor}
                textTransform="uppercase"
                letterSpacing="0.07em"
                mb={2}
              >
                Reporting Line
              </Text>
              {reportingManager ? (
                <Flex
                  align={{ base: "flex-start", sm: "center" }}
                  justify="space-between"
                  gap={3}
                  bg={t.subtleSurfaceBg}
                  borderWidth="1px"
                  borderColor={t.borderColor}
                  borderRadius="14px"
                  px={3.5}
                  py={2.5}
                  direction={{ base: "column", sm: "row" }}
                >
                  <HStack spacing={3} minW={0}>
                    <PrivateAvatar
                      size="sm"
                      name={text(reportingManager.name) || "Manager"}
                      src={reportingManager?.pic?.url || ""}
                      flexShrink={0}
                    />
                    <Box minW={0}>
                      <Text fontSize="13px" fontWeight="800" color={t.headingColor} noOfLines={1}>
                        {text(reportingManager.name) || "Reporting Manager"}
                      </Text>
                      <Text fontSize="xs" color={t.mutedColor} noOfLines={1}>
                        {text(reportingManager.username) || "--"}
                      </Text>
                    </Box>
                  </HStack>
                  <Badge colorScheme="green" variant="subtle" borderRadius="full" px={3} py={0.5} fontSize="10px" fontWeight="800">
                    Assigned
                  </Badge>
                </Flex>
              ) : (
                <Box
                  borderWidth="1px"
                  borderStyle="dashed"
                  borderColor={t.borderColor}
                  borderRadius="14px"
                  bg={t.subtleSurfaceBg}
                  p={3.5}
                >
                  <Text fontSize="xs" color={t.mutedColor}>
                    No reporting manager has been assigned yet.
                  </Text>
                </Box>
              )}
            </Box>
          </Box>

          <Box
            bg={t.surfaceBg}
            borderWidth="1px"
            borderColor={t.borderColor}
            borderRadius="20px"
            p={{ base: 4, md: 5 }}
            boxShadow={t.cardShadow}
            display="flex"
            flexDirection="column"
            h="full"
          >
            <Flex justify="space-between" align="center" mb={4}>
              <Box>
                <Text fontSize="15px" fontWeight="800" color={t.headingColor}>
                  Employee Benefit
                </Text>
                <Text fontSize="xs" color={t.mutedColor}>
                  Pay, policies, and time-off tools
                </Text>
              </Box>
              <Badge borderRadius="full" px={2.5} py={0.5} bg={t.pillBg} color={t.pillColor} fontSize="10px" fontWeight="800">
                Core
              </Badge>
            </Flex>
            <Stack spacing={2.5} flex="1" justify="center">
              <InfoRow icon={FiCreditCard} label="Payroll" value="Payslips and download history" accent="brand" href="/dashboard/my-payslips" />
              <InfoRow icon={FiFileText} label="Documents" value="Policy files & letters" accent="purple" href="/dashboard/user-profile" />
              <InfoRow icon={FiCalendar} label="Leave" value="Apply and track approvals" accent="teal" href="/dashboard/requests" />
            </Stack>
          </Box>

          <Box
            bg={t.surfaceBg}
            borderWidth="1px"
            borderColor={t.borderColor}
            borderRadius="20px"
            p={{ base: 4, md: 5 }}
            boxShadow={t.cardShadow}
            display="flex"
            flexDirection="column"
            h="full"
          >
            <Flex justify="space-between" align="center" mb={4}>
              <Box>
                <Text fontSize="15px" fontWeight="800" color={t.headingColor}>
                  Value Add
                </Text>
                <Text fontSize="xs" color={t.mutedColor}>
                  Updates, contacts, and status
                </Text>
              </Box>
              <Badge borderRadius="full" px={2.5} py={0.5} bg={t.pillBg} color={t.pillColor} fontSize="10px" fontWeight="800">
                Support
              </Badge>
            </Flex>
            <Stack spacing={2.5} flex="1" justify="center">
              <InfoRow icon={FiShield} label="Policy" value="Announcements and updates" accent="orange" href="/dashboard/workforce-policies" />
              <InfoRow icon={FiUsers} label="Support" value="HR and reporting team contacts" accent="blue" href="/dashboard/organization" />
              <InfoRow icon={FiCheckCircle} label="Status" value="Profile and attendance snapshot" accent="green" href="/dashboard/my-attendance" />
            </Stack>
          </Box>
        </Grid>

        {/* Row 5 — HR Modules Strip */}
        <Box>
          <Flex justify="space-between" align="center" mb={3}>
            <Text fontSize="15px" fontWeight="800" color={t.headingColor}>
              HR Modules
            </Text>
            <Text fontSize="xs" fontWeight="600" color={t.mutedColor}>
              Quick access to core workspaces
            </Text>
          </Flex>
          <SimpleGrid columns={{ base: 1, sm: 2, xl: 4 }} spacing={{ base: 2.5, md: 3.5 }}>
            <ModuleCard
              icon={FiClock}
              title="Attendance"
              description="Clock-in, daily attendance, shift status, and attendance history."
              status="Next"
              accent="blue"
              href="/dashboard/my-attendance"
            />
            <ModuleCard
              icon={FiCalendar}
              title="Leave"
              description="Apply for leave, view balances, and track approvals."
              status="Next"
              accent="purple"
              href="/dashboard/requests"
            />
            <ModuleCard
              icon={FiFileText}
              title="Documents"
              description="Access employee documents, policy files, and generated letters."
              status="Planned"
              accent="teal"
              href="/dashboard/user-profile"
            />
            <ModuleCard
              icon={FiCreditCard}
              title="Payroll"
              description="Payslips, salary structure, reimbursements, and tax documents."
              status="Planned"
              accent="orange"
              href="/dashboard/my-payslips"
            />
          </SimpleGrid>
        </Box>
      </Stack>
    </Box>
  );
});

export default EmployeePage;
