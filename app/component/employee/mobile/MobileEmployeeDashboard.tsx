"use client";

import React, { useMemo } from "react";
import {
  Badge,
  Box,
  Flex,
  Icon,
  SimpleGrid,
  Text,
  VStack,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useRouter } from "next/navigation";
import {
  FiBriefcase,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiCreditCard,
  FiFileText,
  FiMail,
  FiMapPin,
  FiPhone,
  FiSearch,
  FiShield,
  FiUser,
  FiUsers,
} from "react-icons/fi";
import ManagerApprovalInbox from "@/app/component/approvals/ManagerApprovalInbox";
import TodayPunchCard from "@/app/component/attendance/TodayPunchCard";
import { PrivateAvatar } from "@/app/component/common/PrivateImage";
import { formatRoleLabel, normalizeRole } from "@/app/config/utils/roleAccess";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import { hexToRgba } from "@/app/theme/theme";
import stores from "@/app/store/stores";
import {
  MobileListGroup,
  MobileListRow,
  MobileScreen,
  MobileSectionHeader,
  useMobileAppTokens,
} from "@/app/component/superadmin/mobile/MobilePrimitives";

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
    }).format(new Date());
  } catch {
    return "";
  }
}

const MobileEmployeeDashboard = observer(() => {
  const router = useRouter();
  const t = useMobileAppTokens();
  const { user, sessionReady } = stores.auth;
  const normalizedRole = normalizeRole(
    user?.effectiveRole || user?.activeMembership?.role || user?.role
  );
  const isManager =
    normalizedRole === "departmenthead" ||
    normalizedRole === "manager" ||
    /^l\d+-manager$/i.test(normalizedRole);
  const canViewAttendanceAdmin = hasPermission(user, PERMISSION_KEYS.VIEW_ATTENDANCE);
  const canViewLeaveAdmin = hasPermission(user, PERMISSION_KEYS.VIEW_LEAVE_REQUESTS);
  const canViewUsers = hasPermission(user, PERMISSION_KEYS.VIEW_USERS);

  const personalInfo = useMemo(
    () => user?.profile_details?.personalInfo || {},
    [user?.profile_details?.personalInfo]
  );

  const company = user?.companyDetails || {};
  const companyName = text(company?.company_name || company?.name) || "Company";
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
  const displayName = text(user?.name || personalInfo?.name) || formatRoleLabel(normalizedRole);
  const avatarUrl = user?.pic?.url || "";
  const firstName = displayName.split(" ")[0] || displayName;
  const roleShort = formatRoleLabel(normalizedRole);

  const quickDock = useMemo(
    () => [
      {
        label: "Attend",
        sub: "Punch",
        icon: FiClock,
        href: "/dashboard/my-attendance",
        grad: "linear-gradient(135deg, #2563EB 0%, #38BDF8 100%)",
        glow: "rgba(37,99,235,0.35)",
      },
      {
        label: "Requests",
        sub: "Leave",
        icon: FiFileText,
        href: "/dashboard/requests",
        grad: "linear-gradient(135deg, #7C3AED 0%, #C084FC 100%)",
        glow: "rgba(124,58,237,0.35)",
      },
      {
        label: "Payslips",
        sub: "Salary",
        icon: FiCreditCard,
        href: "/dashboard/my-payslips",
        grad: "linear-gradient(135deg, #0D9488 0%, #34D399 100%)",
        glow: "rgba(13,148,136,0.35)",
      },
      {
        label: isManager && canViewUsers ? "Team" : "Planner",
        sub: isManager && canViewUsers ? "Directory" : "Calendar",
        icon: isManager && canViewUsers ? FiUsers : FiCalendar,
        href: isManager && canViewUsers ? "/dashboard/users" : "/dashboard/calendar",
        grad: "linear-gradient(135deg, #EA580C 0%, #FBBF24 100%)",
        glow: "rgba(234,88,12,0.35)",
      },
    ],
    [canViewUsers, isManager]
  );

  const infoCards = useMemo(
    () => [
      {
        label: "Company",
        value: companyName,
        icon: FiBriefcase,
        color: "#3B82F6",
        bg: "rgba(59,130,246,0.12)",
      },
      {
        label: "Role",
        value: designation || roleShort,
        icon: FiUser,
        color: "#8B5CF6",
        bg: "rgba(139,92,246,0.12)",
      },
      {
        label: "Location",
        value: location || "Not set",
        icon: FiMapPin,
        color: "#14B8A6",
        bg: "rgba(20,184,166,0.12)",
      },
      {
        label: "Phone",
        value: phone || "Not added",
        icon: FiPhone,
        color: "#F59E0B",
        bg: "rgba(245,158,11,0.14)",
      },
    ],
    [companyName, designation, location, phone, roleShort]
  );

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
              {canViewUsers ? "Search pages or employees..." : "Search pages or workspace..."}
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

        {/* Executive Hero Greeting Card (1:1 Super Admin & HR Admin Parity) */}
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
                {isManager ? "Manager Workspace" : "Employee Workspace"}
              </Text>
            </Flex>
            <Badge
              bg="rgba(255,255,255,0.14)"
              borderWidth="1px"
              borderColor="rgba(255,255,255,0.18)"
              color="white"
              borderRadius="full"
              px={2.5}
              py="4px"
              fontSize="10px"
              fontWeight="700"
              textTransform="none"
              flexShrink={0}
            >
              {getFormattedToday()}
            </Badge>
          </Flex>

          <Flex position="relative" align="center" justify="space-between" gap={3.5}>
            <Box minW={0} flex="1">
              <Text
                fontSize="11px"
                fontWeight="700"
                color="whiteAlpha.700"
                textTransform="uppercase"
                letterSpacing="0.08em"
              >
                {getGreeting()}
              </Text>
              <Text
                fontSize={{ base: "28px", md: "32px" }}
                fontWeight="800"
                lineHeight="1.12"
                letterSpacing="-0.03em"
                mt={1}
                noOfLines={1}
              >
                {firstName}
              </Text>
              <Text fontSize="12.5px" color="whiteAlpha.800" mt={1.5} fontWeight="600" noOfLines={1}>
                {companyName}
                {designation ? ` · ${designation}` : ""}
              </Text>
            </Box>

            <Box
              as="button"
              type="button"
              aria-label="Open my profile"
              onClick={() => router.push("/dashboard/user-profile")}
              p="3px"
              borderRadius="20px"
              bg="rgba(255,255,255,0.22)"
              borderWidth="1px"
              borderColor="rgba(255,255,255,0.28)"
              flexShrink={0}
              _active={{ transform: "scale(0.94)" }}
              transition="transform 0.14s ease"
            >
              <PrivateAvatar
                size="lg"
                w="62px"
                h="62px"
                borderRadius="17px"
                name={displayName}
                src={avatarUrl || undefined}
                bg="rgba(255,255,255,0.18)"
                color="white"
                fontWeight="800"
              />
            </Box>
          </Flex>

          {/* Frosted Glass Profile Mini-Strip */}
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
              { label: "Role", val: designation || roleShort },
              { label: "Office", val: location || "Not set" },
              { label: "Manager", val: reportingManager ? text(reportingManager.name).split(" ")[0] || "Assigned" : "None" },
            ].map((item, idx) => (
              <Box
                key={item.label}
                textAlign="center"
                py={1.5}
                px={1.5}
                minW={0}
                borderRadius="14px"
                bg="rgba(255,255,255,0.09)"
                borderWidth="1px"
                borderColor={idx === 1 ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.1)"}
              >
                <Text
                  fontSize="12.5px"
                  fontWeight="800"
                  color="white"
                  lineHeight="1.2"
                  noOfLines={1}
                >
                  {item.val}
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

        {/* Today's Punch Card */}
        <TodayPunchCard dashboard />

        {/* Manager Approval Inbox (auto-hides when 0 pending) */}
        {sessionReady && user ? <ManagerApprovalInbox /> : null}

        {/* Interactive Work Profile Cards (Swipe on Phone, 4-Col Grid on Tablet) */}
        <Box>
          <MobileSectionHeader
            title="Work Profile"
            actionLabel="View profile"
            onAction={() => router.push("/dashboard/user-profile")}
          />
          <Box
            w="full"
            display={{ base: "flex", md: "grid" }}
            gridTemplateColumns={{ md: "repeat(4, minmax(0, 1fr))" }}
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
            {infoCards.map((card) => (
              <Box
                key={card.label}
                as="button"
                type="button"
                textAlign="left"
                flex={{ base: "0 0 136px", md: "initial" }}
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
                onClick={() => router.push("/dashboard/user-profile")}
                _active={{ transform: "scale(0.96)" }}
                transition="transform 0.14s ease"
              >
                <Box
                  position="absolute"
                  top={0}
                  left={0}
                  right={0}
                  h="3px"
                  bg={card.color}
                  opacity={0.85}
                />
                <Flex
                  w="34px"
                  h="34px"
                  borderRadius="11px"
                  bg={card.bg}
                  color={card.color}
                  align="center"
                  justify="center"
                  mb={2.5}
                >
                  <Icon as={card.icon} boxSize="17px" />
                </Flex>
                <Text fontSize="13px" fontWeight="800" color={t.heading} lineHeight="1.2" noOfLines={1}>
                  {card.value}
                </Text>
                <Text fontSize="10.5px" fontWeight="600" color={t.muted} mt={1} noOfLines={1}>
                  {card.label}
                </Text>
              </Box>
            ))}
          </Box>
        </Box>

        {/* Contact & Reporting Line */}
        <Box>
          <MobileSectionHeader title="Reporting & Contact" />
          <MobileListGroup>
            <MobileListRow
              icon={FiMail}
              iconBg="rgba(20,184,166,0.12)"
              iconColor="#0D9488"
              title="Email Address"
              subtitle={email || "Not added"}
            />
            <MobileListRow
              leading={
                reportingManager ? (
                  <PrivateAvatar
                    size="sm"
                    w="38px"
                    h="38px"
                    borderRadius="13px"
                    name={text(reportingManager.name) || "Manager"}
                    src={reportingManager?.pic?.url || undefined}
                    bgGradient={t.accentGradient}
                    color="white"
                    fontWeight="800"
                  />
                ) : undefined
              }
              icon={!reportingManager ? FiUsers : undefined}
              iconBg="rgba(59,130,246,0.12)"
              iconColor="#2563EB"
              title={
                reportingManager
                  ? text(reportingManager.name) || "Reporting Manager"
                  : "Reporting Manager"
              }
              subtitle={
                reportingManager
                  ? text(reportingManager.username) || "Assigned manager"
                  : "Not assigned yet"
              }
              trailing={
                reportingManager ? (
                  <Badge
                    colorScheme="green"
                    variant="subtle"
                    borderRadius="full"
                    px={2.5}
                    py="2px"
                    fontSize="10px"
                    fontWeight="800"
                  >
                    Assigned
                  </Badge>
                ) : undefined
              }
            />
          </MobileListGroup>
        </Box>

        {/* Self-Service & Workspaces Responsive 2-Col on Large Tablets */}
        <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={4} w="full">
          <Box>
            <MobileSectionHeader title="Self-Service & Benefits" />
            <MobileListGroup>
              <MobileListRow
                icon={FiCreditCard}
                iconBg="rgba(16,185,129,0.12)"
                iconColor="#059669"
                title="My Payslips"
                subtitle="Download finalized salary statements"
                showChevron
                onClick={() => router.push("/dashboard/my-payslips")}
              />
              <MobileListRow
                icon={FiCalendar}
                iconBg="rgba(124,58,237,0.12)"
                iconColor="#7C3AED"
                title="Leave & Requests"
                subtitle="Leave, WFH, comp-off & corrections"
                showChevron
                onClick={() => router.push("/dashboard/requests")}
              />
              <MobileListRow
                icon={FiFileText}
                iconBg="rgba(37,99,235,0.12)"
                iconColor="#2563EB"
                title="Documents & Profile"
                subtitle="Personal records, IDs & policy files"
                showChevron
                onClick={() => router.push("/dashboard/user-profile")}
              />
              <MobileListRow
                icon={FiCheckCircle}
                iconBg="rgba(245,158,11,0.14)"
                iconColor="#D97706"
                title="Planner & Holidays"
                subtitle="Events, holidays & logged hours"
                showChevron
                onClick={() => router.push("/dashboard/calendar")}
              />
            </MobileListGroup>
          </Box>

          <Box>
            <MobileSectionHeader title="Workspaces & Support" />
            <MobileListGroup>
              {canViewAttendanceAdmin && (
                <MobileListRow
                  icon={FiClock}
                  title="Team Attendance"
                  subtitle="Daily register & exception review"
                  showChevron
                  onClick={() => router.push("/dashboard/attendance")}
                />
              )}
              {canViewLeaveAdmin && (
                <MobileListRow
                  icon={FiCalendar}
                  title="Leave Management"
                  subtitle="Manage team leave requests & policies"
                  showChevron
                  onClick={() => router.push("/dashboard/leave-management")}
                />
              )}
              <MobileListRow
                icon={FiShield}
                iconBg="rgba(234,88,12,0.12)"
                iconColor="#EA580C"
                title="Workforce Policies"
                subtitle="Announcements, rules & schedules"
                showChevron
                onClick={() => router.push("/dashboard/workforce-policies")}
              />
              <MobileListRow
                icon={FiUsers}
                iconBg="rgba(8,145,178,0.12)"
                iconColor="#0891B2"
                title="Organization Chart"
                subtitle="HR & reporting team directory"
                showChevron
                onClick={() => router.push("/dashboard/organization")}
              />
            </MobileListGroup>
          </Box>
        </SimpleGrid>
      </VStack>
    </MobileScreen>
  );
});

export default MobileEmployeeDashboard;
