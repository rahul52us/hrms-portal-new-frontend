"use client";

import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import stores from "@/app/store/stores";
import Link from "next/link";
import { hasInsufficientAttendanceHours } from "./attendanceFeedback";
import {
  TodayAttendance,
  fetchTodayAttendance,
  getAttendanceDeviceIdentity,
  punchIn,
  punchOut,
  registerAttendanceDevice,
} from "./attendanceApi";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Icon,
  IconButton,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  VStack,
  useColorModeValue,
  useToast,
} from "@chakra-ui/react";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import {
  MobileCard,
  useMobileAppTokens,
} from "@/app/component/superadmin/mobile/MobilePrimitives";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";
import { hexToRgba } from "@/app/theme/theme";
import { useCallback, useEffect, useState } from "react";
import { FiClock, FiLogIn, FiLogOut, FiRefreshCw } from "react-icons/fi";

const statusColor = (status: string) =>
  ({
    present: "green",
    half_day: "orange",
    absent: "red",
    incomplete: "red",
    pending: "blue",
    holiday: "purple",
    weekly_off: "gray",
    leave: "cyan",
  })[status] || "gray";

const titleCase = (value: string) =>
  String(value || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatMinutes = (value: number) => {
  const minutes = Math.max(0, Number(value || 0));
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (!hours) return `${remainder}m`;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`));

const formatTime = (value: string | null | undefined, timezone: string) =>
  value
    ? new Intl.DateTimeFormat("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
        timeZone: timezone,
      }).format(new Date(value))
    : "Not recorded";

async function browserLocation() {
  if (typeof navigator === "undefined" || !navigator.geolocation) return {};

  return new Promise<Record<string, number>>((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyMeters: position.coords.accuracy,
        }),
      () => resolve({}),
      { enableHighAccuracy: false, timeout: 5000, maximumAge: 60_000 }
    );
  });
}

type TodayPunchCardProps = {
  dashboard?: boolean;
  onAttendanceChanged?: () => void | Promise<void>;
  refreshKey?: number;
};

export default function TodayPunchCard({
  dashboard = false,
  onAttendanceChanged,
  refreshKey = 0,
}: TodayPunchCardProps) {
  const toast = useToast();
  const t = useWorkspaceV2Tokens();
  const m = useMobileAppTokens();
  const isMobileApp = useIsHrAdminMobile();
  const surface = t.surfaceBg;
  const pageBg = t.subtleSurfaceBg;
  const border = t.borderColor;
  const muted = t.mutedColor;
  const [today, setToday] = useState<TodayAttendance | null>(null);
  const [loading, setLoading] = useState(true);
  const [punching, setPunching] = useState(false);
  const [registeringDevice, setRegisteringDevice] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setToday(await fetchTodayAttendance(getAttendanceDeviceIdentity().deviceId));
    } catch (requestError: any) {
      setError(
        getApiErrorMessage(
          requestError?.response?.data || requestError,
          "Could not load today's attendance"
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  const act = async (action: "in" | "out") => {
    setPunching(true);
    try {
      const collectLocation = action === "in"
        ? today?.officeGeofence?.collectOnPunchIn
        : today?.officeGeofence?.collectOnPunchOut;
      const location = collectLocation ? await browserLocation() : {};
      const device = getAttendanceDeviceIdentity();
      if (action === "in") {
        await punchIn({ ...location, ...device });
        toast({ title: "Punched in", status: "success" });
      } else {
        const result = await punchOut({ ...location, ...device });
        toast({ title: result.message, status: "success" });
      }

      await load();
      if (onAttendanceChanged) {
        void Promise.resolve(onAttendanceChanged()).catch(() => undefined);
      }
    } catch (requestError: any) {
      setError(getApiErrorMessage(requestError?.response?.data || requestError, `Could not punch ${action}`));
      toast({
        title: getApiErrorMessage(
          requestError?.response?.data || requestError,
          `Could not punch ${action}`
        ),
        status: "error",
        duration: 5000,
      });
    } finally {
      setPunching(false);
    }
  };

  const registerBrowser = async () => {
    setRegisteringDevice(true);
    try {
      const result = await registerAttendanceDevice(getAttendanceDeviceIdentity());
      toast({ title: result.message, status: result.device?.status === "trusted" ? "success" : "info" });
      await load();
    } catch (requestError: any) {
      toast({
        title: getApiErrorMessage(requestError?.response?.data || requestError, "Could not register this browser"),
        status: "error",
        duration: 5000,
      });
    } finally {
      setRegisteringDevice(false);
    }
  };

  if (loading && !today) {
    return <Skeleton h="230px" borderRadius="18px" />;
  }

  if (!today) {
    return (
      <Alert status="error" borderRadius="18px">
        <AlertIcon />
        <AlertDescription>{error || "Today's attendance is unavailable."}</AlertDescription>
        <Button ml="auto" size="sm" variant="outline" onClick={load} isLoading={loading}>
          Retry
        </Button>
      </Alert>
    );
  }

  const record = today.record || null;
  const activeSession = record?.punchSessions?.find(
    (session) => session.punchIn && !session.punchOut
  );
  const lastSession = record?.punchSessions?.[record.punchSessions.length - 1];
  const firstSession = record?.punchSessions?.find((session) => session.punchIn);
  const hasPunchOut = Boolean(lastSession?.punchOut);
  const canManagePolicies = hasPermission(stores.auth.user, PERMISSION_KEYS.MANAGE_WORKFORCE_POLICIES);

  if (isMobileApp) {
    return (
      <VStack align="stretch" spacing={2.5} w="full">
        {error ? (
          <Alert status="error" borderRadius="16px" fontSize="12.5px">
            <AlertIcon />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <MobileCard p={4}>
          {/* Header Row */}
          <Flex align="center" justify="space-between" gap={2.5} mb={3.5}>
            <Box minW={0} flex="1">
              <Flex align="center" gap={1.5}>
                <Box
                  w="7px"
                  h="7px"
                  borderRadius="full"
                  bg={activeSession ? "green.400" : hasPunchOut ? "blue.400" : "gray.400"}
                  flexShrink={0}
                />
                <Text fontSize="10px" fontWeight="800" color={m.muted} letterSpacing="0.07em" textTransform="uppercase">
                  {activeSession
                    ? "On Shift"
                    : hasPunchOut
                      ? "Shift Logged"
                      : "Today's Attendance"}
                </Text>
              </Flex>
              <Text mt={1} fontSize="18px" fontWeight="800" color={m.heading} letterSpacing="-0.02em" lineHeight="1.15">
                {formatDate(today.attendanceDate)}
              </Text>
              <Flex mt={1} align="center" gap={1.5} color={m.muted} fontSize="11.5px" fontWeight="600">
                <Icon as={FiClock} boxSize="12px" />
                <Text noOfLines={1}>
                  {today.context.schedule.startTime || "--:--"} – {today.context.schedule.endTime || "--:--"}
                </Text>
              </Flex>
            </Box>

            <Flex align="center" gap={1.5} flexShrink={0}>
              <Badge
                colorScheme={statusColor(
                  record?.status || today.context.defaultAttendanceStatus
                )}
                variant="subtle"
                borderRadius="full"
                px={2.5}
                py="3px"
                fontSize="10px"
                fontWeight="800"
              >
                {titleCase(record?.status || today.context.defaultAttendanceStatus)}
              </Badge>
              <IconButton
                aria-label="Refresh today's attendance"
                icon={<FiRefreshCw size={15} />}
                onClick={load}
                isLoading={loading}
                w="34px"
                h="34px"
                minW="34px"
                borderRadius="full"
                bg={m.subtleBg}
                color={m.heading}
                _active={{ transform: "scale(0.92)" }}
              />
            </Flex>
          </Flex>

          {/* Compact Contextual Alerts */}
          <VStack align="stretch" spacing={2} mb={today.context.holiday || today.remoteWorkAuthorization || (!today.remoteWorkAuthorization && today.context.schedule.defaultWorkMode === "remote") || today.context.missingPolicies.length || hasInsufficientAttendanceHours(record) || today.officeGeofence?.setupError || (today.officeGeofence?.enabled && !today.officeGeofence.remoteWorkBypass) || (today.punchAccess?.network?.applies && !today.punchAccess.network.allowed) || (today.punchAccess?.trustedDevice?.applies && today.punchAccess.trustedDevice.status !== "trusted") ? 3.5 : 0}>
            {today.context.holiday ? (
              <Alert status="info" borderRadius="14px" py={2.5} fontSize="12px">
                <AlertIcon />
                <AlertDescription>
                  {today.context.holiday.name}
                  {today.context.holiday.isHalfDay ? " (half day)" : ""}
                </AlertDescription>
              </Alert>
            ) : null}
            {today.remoteWorkAuthorization ? (
              <Alert status="info" borderRadius="14px" py={2.5} fontSize="12px">
                <AlertIcon />
                <AlertDescription>
                  Approved {today.remoteWorkAuthorization.portion === "full" ? "WFH" : "half-day WFH"} applies today.
                </AlertDescription>
              </Alert>
            ) : null}
            {!today.remoteWorkAuthorization && today.context.schedule.defaultWorkMode === "remote" ? (
              <Alert status="info" borderRadius="14px" py={2.5} fontSize="12px">
                <AlertIcon />
                <AlertDescription>Permanent WFH applies through your assigned work schedule.</AlertDescription>
              </Alert>
            ) : null}
            {today.context.missingPolicies.length ? (
              <Alert status="warning" borderRadius="14px" py={2.5} fontSize="12px">
                <AlertIcon />
                <AlertDescription>
                  Setup incomplete: {today.context.missingPolicies.map(titleCase).join(", ")}. Contact HR.
                  {canManagePolicies ? (
                    <Button as={Link} href="/dashboard/workforce-policies?tab=assignments" size="xs" variant="link" ml={1.5}>
                      Assign
                    </Button>
                  ) : null}
                </AlertDescription>
              </Alert>
            ) : null}
            {hasInsufficientAttendanceHours(record) ? (
              <Alert status="warning" borderRadius="14px" py={2.5} fontSize="12px">
                <AlertIcon />
                <AlertDescription>
                  Minimum hours not met; status is Absent.{" "}
                  <Button as={Link} href={`/dashboard/requests?applyDate=${record!.attendanceDate}&requestType=attendance_correction`} size="xs" variant="link">
                    Request correction
                  </Button>
                </AlertDescription>
              </Alert>
            ) : null}
            {today.officeGeofence?.setupError ? (
              <Alert status="warning" borderRadius="14px" py={2.5} fontSize="12px">
                <AlertIcon />
                <AlertDescription>{today.officeGeofence.setupError}</AlertDescription>
              </Alert>
            ) : today.officeGeofence?.enabled && !today.officeGeofence.remoteWorkBypass ? (
              <Alert status="info" borderRadius="14px" py={2.5} fontSize="12px">
                <AlertIcon />
                <AlertDescription>
                  Geofence active ({today.officeGeofence.radiusMeters}m · {today.officeGeofence.officeLocationName || "office"}).
                </AlertDescription>
              </Alert>
            ) : null}
            {today.punchAccess?.network?.applies && !today.punchAccess.network.allowed ? (
              <Alert status="error" borderRadius="14px" py={2.5} fontSize="12px">
                <AlertIcon />
                <AlertDescription>{today.punchAccess.network.reason}</AlertDescription>
              </Alert>
            ) : null}
            {today.punchAccess?.trustedDevice?.applies && today.punchAccess.trustedDevice.status !== "trusted" ? (
              <Alert status={today.punchAccess.trustedDevice.status === "revoked" ? "error" : "warning"} borderRadius="14px" py={2.5} fontSize="12px">
                <AlertIcon />
                <Box flex="1">
                  <AlertDescription>{today.punchAccess.trustedDevice.reason}</AlertDescription>
                  {["missing", "invalid", "unregistered"].includes(today.punchAccess.trustedDevice.status) ? (
                    <Button mt={2} size="xs" borderRadius="full" colorScheme="blue" onClick={registerBrowser} isLoading={registeringDevice}>
                      Register device
                    </Button>
                  ) : null}
                </Box>
              </Alert>
            ) : null}
          </VStack>

          {/* Single Hairline-Divided 4-Stat Strip */}
          <SimpleGrid
            columns={4}
            spacing={1}
            p={2.5}
            borderRadius="16px"
            bg={m.subtleBg}
            mb={3.5}
          >
            {[
              {
                label: "Mode",
                value: titleCase(
                  record?.workMode ||
                    today.remoteWorkAuthorization?.workMode ||
                    today.context.schedule.defaultWorkMode ||
                    "office"
                ),
              },
              { label: "Worked", value: formatMinutes(record?.workedMinutes || 0), color: m.accentSoftText },
              { label: "Expected", value: formatMinutes(today.context.expectedWorkMinutes || 0) },
              {
                label: "First In",
                value: firstSession?.punchIn
                  ? new Intl.DateTimeFormat("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true,
                      timeZone: record?.timezone || today.timezone,
                    }).format(new Date(firstSession.punchIn))
                  : "—",
              },
            ].map((item, idx) => (
              <Box
                key={item.label}
                textAlign="center"
                px={1}
                minW={0}
                borderRightWidth={idx < 3 ? "1px" : "0"}
                borderColor={m.divider}
              >
                <Text fontSize="12.5px" fontWeight="800" color={item.color || m.heading} lineHeight="1.15" noOfLines={1} sx={{ fontVariantNumeric: "tabular-nums" }}>
                  {item.value}
                </Text>
                <Text fontSize="9.5px" fontWeight="700" color={m.muted} mt={1} noOfLines={1}>
                  {item.label}
                </Text>
              </Box>
            ))}
          </SimpleGrid>

          {/* Live Stamp + Full-Width Tactile Punch Button */}
          <Flex align="center" justify="space-between" gap={3} mb={3} px={1}>
            <Box minW={0}>
              <Text fontSize="11px" fontWeight="700" color={m.muted}>
                {activeSession
                  ? "Punched in at"
                  : record?.punchSessions?.length
                    ? "Last punch-out"
                    : "Ready to check in"}
              </Text>
              <Text fontSize="18px" fontWeight="800" color={m.heading} sx={{ fontVariantNumeric: "tabular-nums" }}>
                {activeSession
                  ? formatTime(activeSession.punchIn, record?.timezone || today.timezone)
                  : formatTime(lastSession?.punchOut, record?.timezone || today.timezone)}
              </Text>
            </Box>
            {record && record.attendanceDate !== today.attendanceDate ? (
              <Badge colorScheme="orange" variant="subtle" borderRadius="full" px={2.5} py="2px" fontSize="10px" fontWeight="800">
                From {formatDate(record.attendanceDate)}
              </Badge>
            ) : null}
          </Flex>

          {today.actions.canPunchOut ? (
            <Button
              w="full"
              h="48px"
              borderRadius="16px"
              bg="red.500"
              color="white"
              fontSize="14.5px"
              fontWeight="800"
              leftIcon={<FiLogOut size={18} />}
              boxShadow="0 10px 22px -8px rgba(239, 68, 68, 0.55)"
              _hover={{ bg: "red.600" }}
              _active={{ transform: "scale(0.97)" }}
              transition="transform 0.14s ease"
              onClick={() => act("out")}
              isLoading={punching}
            >
              {hasPunchOut ? "Update Punch-Out" : "Punch Out"}
            </Button>
          ) : (
            <Button
              w="full"
              h="48px"
              borderRadius="16px"
              backgroundImage={m.accentGradient}
              color="white"
              fontSize="14.5px"
              fontWeight="800"
              leftIcon={<FiLogIn size={18} />}
              boxShadow={`0 10px 22px -8px ${hexToRgba(m.accent, 0.55)}`}
              _hover={{ opacity: 0.96 }}
              _active={{ transform: "scale(0.97)" }}
              transition="transform 0.14s ease"
              onClick={() => act("in")}
              isLoading={punching}
              isDisabled={!today.actions.canPunchIn}
            >
              Punch In
            </Button>
          )}
          {!today.actions.canPunchIn && !today.actions.canPunchOut ? (
            <Text mt={2} color={m.muted} fontSize="11.5px" textAlign="center" fontWeight="600">
              Punching is unavailable for this attendance day.
            </Text>
          ) : null}
        </MobileCard>
      </VStack>
    );
  }

  return (
    <Stack spacing={3} h="full">
      {error ? (
        <Alert status="error" borderRadius="14px">
          <AlertIcon />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Box
        bg={surface}
        borderWidth="1px"
        borderColor={border}
        borderRadius="20px"
        boxShadow={t.cardShadow}
        overflow="hidden"
        flex="1"
        display="flex"
        flexDirection="column"
      >
        <Flex direction={{ base: "column", lg: "row" }} flex="1" h="full">
          <Stack flex="1" spacing={4} p={{ base: 4, md: dashboard ? 6 : 5 }} justify="space-between">
            <Flex justify="space-between" align="flex-start" gap={3}>
              <Box>
                <Text fontSize="11px" color={muted} fontWeight="800" letterSpacing="0.08em">
                  TODAY&apos;S ATTENDANCE
                </Text>
                <Text mt={1} fontSize={{ base: "xl", md: "2xl" }} fontWeight="800" color={t.headingColor} letterSpacing="-0.02em">
                  {formatDate(today.attendanceDate)}
                </Text>
                <HStack mt={1.5} color={muted} fontSize="xs" fontWeight="600" flexWrap="wrap">
                  <Icon as={FiClock} />
                  <Text>
                    {today.context.schedule.startTime || "--:--"} to{" "}
                    {today.context.schedule.endTime || "--:--"}
                  </Text>
                  <Text>({today.timezone})</Text>
                </HStack>
              </Box>
              <HStack align="center" spacing={1.5}>
                <Badge
                  colorScheme={statusColor(
                    record?.status || today.context.defaultAttendanceStatus
                  )}
                  px={3}
                  py={1}
                  fontSize="10px"
                  fontWeight="800"
                  letterSpacing="0.04em"
                  borderRadius="full"
                >
                  {titleCase(record?.status || today.context.defaultAttendanceStatus)}
                </Badge>
                <IconButton
                  size="sm"
                  h="32px"
                  w="32px"
                  minW="32px"
                  borderRadius="full"
                  variant="ghost"
                  aria-label="Refresh today's attendance"
                  title="Refresh today's attendance"
                  icon={<FiRefreshCw />}
                  onClick={load}
                  isLoading={loading}
                />
              </HStack>
            </Flex>

            {today.context.holiday ? (
              <Alert status="info" borderRadius="md">
                <AlertIcon />
                <AlertDescription>
                  {today.context.holiday.name}
                  {today.context.holiday.isHalfDay ? " (half day)" : ""}
                </AlertDescription>
              </Alert>
            ) : null}
            {today.remoteWorkAuthorization ? (
              <Alert status="info" borderRadius="md">
                <AlertIcon />
                <AlertDescription>
                  Approved{" "}
                  {today.remoteWorkAuthorization.portion === "full"
                    ? "WFH"
                    : "half-day WFH"}{" "}
                  applies today. Punch in normally; attendance will use{" "}
                  {today.remoteWorkAuthorization.workMode} work mode.
                </AlertDescription>
              </Alert>
            ) : null}
            {!today.remoteWorkAuthorization && today.context.schedule.defaultWorkMode === "remote" ? (
              <Alert status="info" borderRadius="md">
                <AlertIcon />
                <AlertDescription>
                  Permanent WFH applies through your assigned work schedule. Punch in normally; office-only location, network, and trusted-browser checks do not apply.
                </AlertDescription>
              </Alert>
            ) : null}
            {today.context.missingPolicies.length ? (
              <Alert status="warning" borderRadius="md">
                <AlertIcon />
                <AlertDescription>
                  Attendance setup is incomplete:{" "}
                  {today.context.missingPolicies.map(titleCase).join(", ")}.
                  {" "}Contact HR to publish and assign the missing configuration for your work date.
                  {canManagePolicies ? <Button as={Link} href="/dashboard/workforce-policies?tab=assignments" size="sm" variant="link" ml={2}>Manage policy assignments</Button> : null}
                </AlertDescription>
              </Alert>
            ) : null}
            {hasInsufficientAttendanceHours(record) ? (
              <Alert status="warning" borderRadius="md">
                <AlertIcon />
                <AlertDescription>
                  Your punches were saved, but the recorded work does not meet your attendance policy's minimum hours. The calculated status is Absent.
                  {today.actions.canPunchOut ? " If you are still working, update punch-out when you finish; the last permitted punch-out is used." : " If the punches are incorrect, request an attendance correction or contact HR."}
                  <Button as={Link} href={`/dashboard/requests?applyDate=${record!.attendanceDate}&requestType=attendance_correction`} size="sm" variant="link" ml={2}>Request correction</Button>
                </AlertDescription>
              </Alert>
            ) : null}
            {today.officeGeofence?.setupError ? (
              <Alert status="warning" borderRadius="md">
                <AlertIcon />
                <AlertDescription>{today.officeGeofence.setupError} Ask HR to update the office location.</AlertDescription>
              </Alert>
            ) : today.officeGeofence?.enabled && !today.officeGeofence.remoteWorkBypass ? (
              <Alert status="info" borderRadius="md">
                <AlertIcon />
                <AlertDescription>
                  Location verification applies within {today.officeGeofence.radiusMeters} meters of {today.officeGeofence.officeLocationName || "your assigned office"}
                  {today.officeGeofence.validateOn === "punch_in_and_out" ? " for punch-in and punch-out" : " for punch-in"}.
                  {today.officeGeofence.unavailableAction === "allow" ? " A denied or unavailable location is recorded but does not block the punch." : " Browser location access is required."}
                </AlertDescription>
              </Alert>
            ) : null}
            {today.punchAccess?.network?.applies && !today.punchAccess.network.allowed ? (
              <Alert status="error" borderRadius="md">
                <AlertIcon />
                <AlertDescription>{today.punchAccess.network.reason}</AlertDescription>
              </Alert>
            ) : null}
            {today.punchAccess?.trustedDevice?.applies && today.punchAccess.trustedDevice.status !== "trusted" ? (
              <Alert status={today.punchAccess.trustedDevice.status === "revoked" ? "error" : "warning"} borderRadius="md" alignItems="center">
                <AlertIcon />
                <AlertDescription flex="1">{today.punchAccess.trustedDevice.reason}</AlertDescription>
                {["missing", "invalid", "unregistered"].includes(today.punchAccess.trustedDevice.status) ? (
                  <Button ml={3} size="sm" colorScheme="blue" onClick={registerBrowser} isLoading={registeringDevice}>
                    Register browser
                  </Button>
                ) : null}
              </Alert>
            ) : null}

            <SimpleGrid columns={{ base: 2, sm: 4 }} spacing={{ base: 2.5, md: 3 }} fontSize="sm">
              <Box p={3} borderRadius="14px" bg={pageBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                <Text color={muted} fontSize="10px" fontWeight="800" letterSpacing="0.05em" textTransform="uppercase">Work mode</Text>
                <Text fontWeight="800" fontSize="sm" mt={1} color={t.headingColor} noOfLines={1}>
                  {titleCase(
                    record?.workMode ||
                      today.remoteWorkAuthorization?.workMode ||
                      today.context.schedule.defaultWorkMode ||
                      "office"
                  )}
                </Text>
              </Box>
              <Box p={3} borderRadius="14px" bg={pageBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                <Text color={muted} fontSize="10px" fontWeight="800" letterSpacing="0.05em" textTransform="uppercase">Worked</Text>
                <Text fontWeight="800" fontSize="sm" mt={1} color={t.headingColor} sx={{ fontVariantNumeric: "tabular-nums" }} noOfLines={1}>
                  {formatMinutes(record?.workedMinutes || 0)}
                </Text>
              </Box>
              <Box p={3} borderRadius="14px" bg={pageBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                <Text color={muted} fontSize="10px" fontWeight="800" letterSpacing="0.05em" textTransform="uppercase">Expected</Text>
                <Text fontWeight="800" fontSize="sm" mt={1} color={t.headingColor} sx={{ fontVariantNumeric: "tabular-nums" }} noOfLines={1}>
                  {formatMinutes(today.context.expectedWorkMinutes || 0)}
                </Text>
              </Box>
              <Box p={3} borderRadius="14px" bg={pageBg} borderWidth="1px" borderColor={t.subtleBorderColor}>
                <Text color={muted} fontSize="10px" fontWeight="800" letterSpacing="0.05em" textTransform="uppercase">First in</Text>
                <Text fontWeight="800" fontSize="sm" mt={1} color={firstSession?.punchIn ? t.headingColor : muted} sx={{ fontVariantNumeric: "tabular-nums" }} noOfLines={1}>
                  {firstSession?.punchIn
                    ? formatTime(firstSession.punchIn, record?.timezone || today.timezone)
                    : "—"}
                </Text>
              </Box>
            </SimpleGrid>
          </Stack>

          <Stack
            minW={{ lg: dashboard ? "255px" : "320px" }}
            justify="center"
            align="center"
            spacing={3.5}
            p={{ base: 5, md: dashboard ? 6 : 7 }}
            borderTopWidth={{ base: "1px", lg: 0 }}
            borderLeftWidth={{ base: 0, lg: "1px" }}
            borderColor={border}
            bg={pageBg}
            backgroundImage={t.heroMeshBg}
          >
            <Badge
              variant="subtle"
              colorScheme={activeSession ? "green" : hasPunchOut ? "blue" : "gray"}
              borderRadius="full"
              px={3}
              py={1}
              fontSize="10px"
              fontWeight="800"
              letterSpacing="0.05em"
              display="inline-flex"
              alignItems="center"
              gap={1.5}
            >
              <Box
                w="6px"
                h="6px"
                borderRadius="full"
                bg={activeSession ? "green.400" : hasPunchOut ? "blue.400" : "gray.400"}
              />
              {activeSession
                ? "ON SHIFT"
                : hasPunchOut
                  ? "SHIFT LOGGED"
                  : "READY TO CHECK IN"}
            </Badge>
            <Box textAlign="center">
              <Text fontSize="xs" fontWeight="600" color={muted}>
                {activeSession
                  ? "Punched in at"
                  : record?.punchSessions?.length
                    ? "Last punch-out"
                    : "Not punched in"}
              </Text>
              <Text mt={0.5} fontSize={{ base: "xl", md: "2xl" }} fontWeight="800" color={t.headingColor} letterSpacing="-0.02em" sx={{ fontVariantNumeric: "tabular-nums" }}>
                {activeSession
                  ? formatTime(activeSession.punchIn, record?.timezone || today.timezone)
                  : formatTime(lastSession?.punchOut, record?.timezone || today.timezone)}
              </Text>
              {record && record.attendanceDate !== today.attendanceDate ? (
                <Text mt={1} color={muted} fontSize="xs">
                  Open session from {formatDate(record.attendanceDate)}
                </Text>
              ) : null}
            </Box>
            {today.actions.canPunchOut ? (
              <Button
                colorScheme="red"
                size="lg"
                h="46px"
                borderRadius="full"
                minW={{ base: "full", sm: "184px" }}
                boxShadow="0 10px 24px -8px rgba(220, 38, 38, 0.45)"
                leftIcon={<FiLogOut />}
                onClick={() => act("out")}
                isLoading={punching}
              >
                {hasPunchOut ? "Update punch-out" : "Punch out"}
              </Button>
            ) : (
              <Button
                bg={t.accentHex}
                color="white"
                _hover={{ opacity: 0.94, transform: "translateY(-1px)" }}
                _active={{ opacity: 0.88, transform: "translateY(0)" }}
                transition="all 0.16s ease"
                size="lg"
                h="46px"
                borderRadius="full"
                minW={{ base: "full", sm: "184px" }}
                boxShadow={t.heroIconShadow}
                leftIcon={<FiLogIn />}
                onClick={() => act("in")}
                isLoading={punching}
                isDisabled={!today.actions.canPunchIn}
              >
                Punch in
              </Button>
            )}
            {!today.actions.canPunchIn && !today.actions.canPunchOut ? (
              <Text color={muted} fontSize="xs" textAlign="center">
                Punching is unavailable for this attendance day.
              </Text>
            ) : null}
          </Stack>
        </Flex>
      </Box>
    </Stack>
  );
}
