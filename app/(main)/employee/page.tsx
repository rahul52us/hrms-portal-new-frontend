"use client";

import stores from "@/app/store/stores";
import { getDefaultAuthenticatedRoute, isEmployeeDashboardRole } from "@/app/config/utils/roleAccess";
import ManagerApprovalInbox from "@/app/component/approvals/ManagerApprovalInbox";
import TodayPunchCard from "@/app/component/attendance/TodayPunchCard";
import { useWorkspaceV2Tokens, V2PageHeader } from "@/app/component/common/WorkspaceV2Primitives";
import {
  Badge,
  Box,
  Button,
  Center,
  Divider,
  Flex,
  Grid,
  GridItem,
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
  FiClock,
  FiCreditCard,
  FiFileText,
  FiHome,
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

function InfoItem({
  icon,
  label,
  value,
  accent = "brand",
}: {
  icon: any;
  label: string;
  value: string;
  accent?: "brand" | "purple" | "teal" | "orange" | "green";
}) {
  const t = useWorkspaceV2Tokens();
  const palette = {
    brand: { bg: t.pillBg, color: t.pillColor },
    purple: {
      bg: useColorModeValue("purple.50", "rgba(168, 85, 247, 0.16)"),
      color: useColorModeValue("purple.600", "purple.300"),
    },
    teal: {
      bg: useColorModeValue("teal.50", "rgba(20, 184, 166, 0.16)"),
      color: useColorModeValue("teal.600", "teal.300"),
    },
    orange: {
      bg: useColorModeValue("orange.50", "rgba(249, 115, 22, 0.16)"),
      color: useColorModeValue("orange.600", "orange.300"),
    },
    green: {
      bg: useColorModeValue("green.50", "rgba(34, 197, 94, 0.16)"),
      color: useColorModeValue("green.600", "green.300"),
    },
  }[accent];

  return (
    <HStack
      align="center"
      spacing={3}
      p={{ base: 2.5, md: 3 }}
      borderRadius="12px"
      bg={t.subtleSurfaceBg}
      borderWidth="1px"
      borderColor={t.subtleBorderColor}
      minW={0}
    >
      <Center
        flexShrink={0}
        w="36px"
        h="36px"
        borderRadius="10px"
        bg={palette.bg}
        color={palette.color}
      >
        <Icon as={icon} boxSize="16px" />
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
          noOfLines={2}
          wordBreak="break-word"
        >
          {value || "Not added"}
        </Text>
      </Box>
    </HStack>
  );
}

function ModuleCard({
  icon,
  title,
  description,
  status,
  accent,
}: {
  icon: any;
  title: string;
  description: string;
  status: string;
  accent: string;
}) {
  const t = useWorkspaceV2Tokens();
  const iconBg = useColorModeValue(`${accent}.50`, `rgba(255, 255, 255, 0.08)`);
  const iconColor = useColorModeValue(`${accent}.600`, `${accent}.300`);

  return (
    <Box
      bg={t.surfaceBg}
      borderWidth="1px"
      borderColor={t.borderColor}
      borderRadius="18px"
      p={{ base: 4, md: 4.5 }}
      boxShadow={t.cardShadow}
      transition="transform 0.16s ease, box-shadow 0.16s ease"
      _hover={{ transform: "translateY(-1px)", boxShadow: t.hoverShadow }}
      display="flex"
      flexDirection="column"
      h="full"
    >
      <Flex justify="space-between" align="center" gap={3}>
        <Center w="40px" h="40px" borderRadius="12px" bg={iconBg} color={iconColor} flexShrink={0}>
          <Icon as={icon} boxSize="18px" />
        </Center>
        <Badge
          colorScheme={status === "Next" ? "blue" : "gray"}
          variant="subtle"
          borderRadius="full"
          px={2.5}
          py={0.5}
          fontSize="10px"
          fontWeight="700"
          textTransform="uppercase"
        >
          {status}
        </Badge>
      </Flex>
      <Text mt={3.5} fontSize="15px" fontWeight="800" color={t.headingColor}>
        {title}
      </Text>
      <Text mt={1} fontSize="13px" lineHeight="1.55" color={t.mutedColor}>
        {description}
      </Text>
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
  accent: string;
}) {
  const t = useWorkspaceV2Tokens();
  const iconBg = useColorModeValue(`${accent}.50`, `rgba(255, 255, 255, 0.08)`);
  const iconColor = useColorModeValue(`${accent}.600`, `${accent}.300`);

  return (
    <Box
      as={Link}
      href={href}
      p={{ base: 3, md: 3.5 }}
      borderRadius="14px"
      bg={t.subtleSurfaceBg}
      borderWidth="1px"
      borderColor={t.subtleBorderColor}
      _hover={{
        bg: t.hoverSurfaceBg,
        borderColor: t.borderColor,
        transform: "translateY(-1px)",
      }}
      _active={{ transform: "scale(0.98)" }}
      transition="all 0.16s ease"
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      minH={{ base: "86px", md: "92px" }}
    >
      <VStack spacing={2} w="full">
        <Center
          w={{ base: "40px", md: "42px" }}
          h={{ base: "40px", md: "42px" }}
          borderRadius="12px"
          bg={iconBg}
          color={iconColor}
        >
          <Icon as={icon} boxSize={{ base: "18px", md: "19px" }} />
        </Center>
        <Text
          fontSize={{ base: "11px", md: "12px" }}
          fontWeight="700"
          color={t.headingColor}
          textAlign="center"
          lineHeight="1.25"
          noOfLines={2}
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
  const { user, sessionReady } = stores.auth;
  const role = String(stores.auth.role || user?.role || "");
  const normalizedRole = role.trim().toLowerCase();
  const isManager = normalizedRole === "departmenthead" || normalizedRole === "manager";
  const isEmployee = Boolean(user) && isEmployeeDashboardRole(role);

  useEffect(() => {
    if (!sessionReady) {
      return;
    }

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
  const location = [
    getProfileValue(user, personalInfo, "city"),
    getProfileValue(user, personalInfo, "state"),
    getProfileValue(user, personalInfo, "country"),
  ]
    .filter(Boolean)
    .join(", ");
  const reportingManager = user?.reportingManager || null;
  const displayName = text(user?.name || personalInfo?.name);

  if (!sessionReady || !user || !isEmployee) {
    return (
      <Center minH="60vh">
        <Spinner size="lg" color={t.accentHex} />
      </Center>
    );
  }

  return (
    <Box w="full" minW={0}>
      <Stack w="full" minW={0} maxW="1520px" mx="auto" spacing={{ base: 3, md: 3.5 }}>
        <V2PageHeader
          icon={FiHome}
          eyebrow={isManager ? "MANAGER WORKSPACE" : "EMPLOYEE WORKSPACE"}
          titlePrefix="My"
          titleHighlight="Dashboard"
          subtitle={
            displayName
              ? `Welcome back, ${displayName} · ${companyName}${designation ? ` · ${designation}` : ""}`
              : `Track your daily attendance, approvals, requests, and workplace details for ${companyName}.`
          }
          actions={
            <Button
              as={Link}
              href="/dashboard/user-profile"
              size="sm"
              h="36px"
              px={4}
              borderRadius="full"
              bg={t.accentHex}
              color="white"
              _hover={{ opacity: 0.92 }}
              leftIcon={<FiUser />}
              w={{ base: "full", sm: "auto" }}
            >
              View Profile
            </Button>
          }
        />

        <Grid templateColumns={{ base: "1fr", xl: "1.15fr 0.85fr" }} gap={{ base: 3, md: 3.5 }}>
          <GridItem minW={0}>
            <Stack spacing={{ base: 3, md: 3.5 }}>
              <TodayPunchCard dashboard />
              <ManagerApprovalInbox />

              <SimpleGrid columns={{ base: 1, md: 2 }} spacing={{ base: 3, md: 3.5 }}>
                <Box
                  bg={t.surfaceBg}
                  borderWidth="1px"
                  borderColor={t.borderColor}
                  borderRadius="18px"
                  p={{ base: 4, md: 4.5 }}
                  boxShadow={t.cardShadow}
                >
                  <HStack justify="space-between" mb={3.5}>
                    <Text fontSize="15px" fontWeight="800" color={t.headingColor}>
                      Employee Benefit
                    </Text>
                    <Badge borderRadius="full" px={2.5} py={0.5} bg={t.pillBg} color={t.pillColor} fontSize="10px" fontWeight="700">
                      Core
                    </Badge>
                  </HStack>
                  <Stack spacing={2.5}>
                    <InfoItem icon={FiCreditCard} label="Payroll" value="Payslips and download history" accent="brand" />
                    <InfoItem icon={FiFileText} label="Documents" value="Policy files & letters" accent="purple" />
                    <InfoItem icon={FiCalendar} label="Leave" value="Apply and track approvals" accent="teal" />
                  </Stack>
                </Box>

                <Box
                  bg={t.surfaceBg}
                  borderWidth="1px"
                  borderColor={t.borderColor}
                  borderRadius="18px"
                  p={{ base: 4, md: 4.5 }}
                  boxShadow={t.cardShadow}
                >
                  <HStack justify="space-between" mb={3.5}>
                    <Text fontSize="15px" fontWeight="800" color={t.headingColor}>
                      Value Add
                    </Text>
                    <Badge borderRadius="full" px={2.5} py={0.5} bg={t.pillBg} color={t.pillColor} fontSize="10px" fontWeight="700">
                      Support
                    </Badge>
                  </HStack>
                  <Stack spacing={2.5}>
                    <InfoItem icon={FiShield} label="Policy" value="Announcements and updates" accent="orange" />
                    <InfoItem icon={FiUsers} label="Support" value="HR and reporting team contacts" accent="brand" />
                    <InfoItem icon={FiCheckCircle} label="Status" value="Profile and attendance snapshot" accent="green" />
                  </Stack>
                </Box>
              </SimpleGrid>
            </Stack>
          </GridItem>

          <GridItem minW={0}>
            <Stack spacing={{ base: 3, md: 3.5 }}>
              <Box
                bg={t.surfaceBg}
                borderWidth="1px"
                borderColor={t.borderColor}
                borderRadius="18px"
                p={{ base: 4, md: 4.5 }}
                boxShadow={t.cardShadow}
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
                </Flex>
                <SimpleGrid columns={{ base: 3, sm: 3 }} spacing={{ base: 2.5, md: 3 }}>
                  <QuickLinkTile icon={FiCalendar} label="Monthly Att." href="/dashboard/my-attendance" accent="blue" />
                  <QuickLinkTile icon={FiClock} label="Requests" href="/dashboard/requests" accent="purple" />
                  <QuickLinkTile icon={FiShield} label="Holiday List" href="/dashboard/company/policy/holidays" accent="teal" />
                  <QuickLinkTile icon={FiCreditCard} label="Expense Claim" href="/dashboard/request" accent="orange" />
                  <QuickLinkTile icon={FiUsers} label="Help Desk" href="/contact-us" accent="green" />
                </SimpleGrid>
              </Box>

              <Box
                bg={t.surfaceBg}
                borderWidth="1px"
                borderColor={t.borderColor}
                borderRadius="18px"
                p={{ base: 4, md: 4.5 }}
                boxShadow={t.cardShadow}
              >
                <Flex justify="space-between" gap={3} align="flex-start" mb={3.5}>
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
                    bg={useColorModeValue("green.50", "rgba(34, 197, 94, 0.16)")}
                    color={useColorModeValue("green.600", "green.300")}
                    flexShrink={0}
                  >
                    <Icon as={FiCheckCircle} boxSize="16px" />
                  </Center>
                </Flex>

                <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={2.5}>
                  <InfoItem icon={FiBriefcase} label="Company" value={companyName} accent="brand" />
                  <InfoItem icon={FiUser} label="Designation" value={designation} accent="purple" />
                  <InfoItem icon={FiMail} label="Email" value={email} accent="teal" />
                  <InfoItem icon={FiPhone} label="Phone" value={phone} accent="orange" />
                  <InfoItem icon={FiMapPin} label="Location" value={location} accent="green" />
                  <InfoItem
                    icon={FiUsers}
                    label="Reporting Manager"
                    value={reportingManager?.name || reportingManager?.username || "Not assigned"}
                    accent="brand"
                  />
                </SimpleGrid>

                <Divider my={4} borderColor={t.subtleBorderColor} />

                <Box>
                  <Text
                    fontSize="11px"
                    fontWeight="800"
                    color={t.mutedColor}
                    textTransform="uppercase"
                    letterSpacing="0.06em"
                    mb={2.5}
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
                      borderRadius="12px"
                      px={3.5}
                      py={3}
                      direction={{ base: "column", sm: "row" }}
                    >
                      <Box minW={0}>
                        <Text fontSize="14px" fontWeight="800" color={t.headingColor}>
                          {text(reportingManager.name) || "Reporting Manager"}
                        </Text>
                        <Text fontSize="xs" color={t.mutedColor} wordBreak="break-word">
                          {text(reportingManager.username) || "--"}
                        </Text>
                      </Box>
                      <Badge colorScheme="green" variant="subtle" borderRadius="full" px={3} py={0.5} fontSize="10px" fontWeight="700">
                        Assigned
                      </Badge>
                    </Flex>
                  ) : (
                    <Box
                      borderWidth="1px"
                      borderStyle="dashed"
                      borderColor={t.borderColor}
                      borderRadius="12px"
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
            </Stack>
          </GridItem>
        </Grid>

        <Box>
          <Text fontSize="15px" fontWeight="800" color={t.headingColor} mb={3}>
            HR Modules
          </Text>
          <SimpleGrid columns={{ base: 1, sm: 2, xl: 4 }} spacing={{ base: 2.5, md: 3.5 }}>
            <ModuleCard
              icon={FiClock}
              title="Attendance"
              description="Clock-in, daily attendance, shift status, and attendance history."
              status="Next"
              accent="blue"
            />
            <ModuleCard
              icon={FiCalendar}
              title="Leave"
              description="Apply for leave, view balances, and track approvals."
              status="Next"
              accent="purple"
            />
            <ModuleCard
              icon={FiFileText}
              title="Documents"
              description="Access employee documents, policy files, and generated letters."
              status="Planned"
              accent="teal"
            />
            <ModuleCard
              icon={FiCreditCard}
              title="Payroll"
              description="Payslips, salary structure, reimbursements, and tax documents."
              status="Planned"
              accent="orange"
            />
          </SimpleGrid>
        </Box>
      </Stack>
    </Box>
  );
});

export default EmployeePage;
