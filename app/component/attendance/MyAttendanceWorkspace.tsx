"use client";

import { useWorkspaceV2Tokens, V2PageHeader, V2StatCard, type V2StatCardProps } from "@/app/component/common/WorkspaceV2Primitives";
import { HrMobileKpiStrip } from "@/app/component/hradmin/mobile/HrModuleMobilePrimitives";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Center,
  Flex,
  HStack,
  Icon,
  IconButton,
  Input,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Tooltip,
  useToast,
} from "@chakra-ui/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { hasInsufficientAttendanceHours } from "./attendanceFeedback";
import {
  FiAlertCircle,
  FiCalendar,
  FiCheckSquare,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiDownload,
  FiEye,
  FiGrid,
  FiList,
  FiMapPin,
  FiRefreshCw,
} from "react-icons/fi";
import {
  AttendanceHistorySummary,
  AttendanceEmploymentWindow,
  AttendanceRecord,
  downloadMyAttendanceStatement,
  fetchMyAttendance,
} from "./attendanceApi";
import MyAttendanceDayDrawer from "./MyAttendanceDayDrawer";
import TodayPunchCard from "./TodayPunchCard";

const EMPTY_SUMMARY: AttendanceHistorySummary = {
  recordedDays: 0,
  presentDays: 0,
  halfDayDays: 0,
  absentDays: 0,
  incompleteDays: 0,
  leaveDays: 0,
  holidayDays: 0,
  weeklyOffDays: 0,
  workedMinutes: 0,
  lateDays: 0,
  exceptionDays: 0,
};

const STATUS_OPTIONS = [
  ["all", "All statuses"],
  ["pending", "Pending"],
  ["present", "Present"],
  ["half_day", "Half day"],
  ["absent", "Absent"],
  ["incomplete", "Incomplete"],
  ["leave", "Leave"],
  ["holiday", "Holiday"],
  ["weekly_off", "Weekly off"],
];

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
  return hours ? `${hours}h${remainder ? ` ${remainder}m` : ""}` : `${remainder}m`;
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
        hour12: true,
        timeZone: timezone,
      }).format(new Date(value))
    : "Not recorded";

function currentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function localToday() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function monthRange(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  return { from: `${month}-01`, to: `${month}-${String(lastDay).padStart(2, "0")}` };
}

function moveMonth(month: string, offset: number) {
  const [year, monthNumber] = month.split("-").map(Number);
  const next = new Date(year, monthNumber - 1 + offset, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
}

function Metric(props: V2StatCardProps) {
  return (
    <Box role="group" aria-label={`${props.label} attendance summary`} minW={0}>
      <V2StatCard {...props} />
    </Box>
  );
}

export default function MyAttendanceWorkspace() {
  const t = useWorkspaceV2Tokens();
  const isHrMobile = useIsHrAdminMobile();
  const toast = useToast();
  const downloadInFlight = useRef(false);
  const loadSequence = useRef(0);
  const surface = t.surfaceBg;
  const pageBg = t.subtleSurfaceBg;
  const border = t.borderColor;
  const muted = t.mutedColor;
  const hoverBg = t.hoverSurfaceBg;
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState<AttendanceHistorySummary>(EMPTY_SUMMARY);
  const [employment, setEmployment] = useState<AttendanceEmploymentWindow | null>(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [month, setMonth] = useState(currentMonthKey);
  const [attendanceDate, setAttendanceDate] = useState("");
  const [status, setStatus] = useState("all");
  const [view, setView] = useState<"list" | "calendar">("list");
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);

  const range = useMemo(
    () => attendanceDate ? { from: attendanceDate, to: attendanceDate } : monthRange(month),
    [attendanceDate, month]
  );

  const load = useCallback(async () => {
    const sequence = ++loadSequence.current;
    setLoading(true);
    setError("");
    try {
      const history = await fetchMyAttendance({
        ...range,
        status,
        page: view === "calendar" ? 1 : page,
        limit: view === "calendar" ? 31 : 10,
      });
      if (sequence !== loadSequence.current) return;
      setRecords(history.items || []);
      setSummary({ ...EMPTY_SUMMARY, ...(history.summary || {}) });
      setEmployment(history.employment || null);
      setPagination(history.pagination);
    } catch (requestError: any) {
      if (sequence !== loadSequence.current) return;
      setRecords([]);
      setSummary(EMPTY_SUMMARY);
      setEmployment(null);
      setError(getApiErrorMessage(requestError?.response?.data || requestError, "Could not load attendance history"));
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }, [page, range, status, view]);

  useEffect(() => { void load(); return () => { loadSequence.current += 1; }; }, [load, refreshKey]);

  const refreshAll = () => setRefreshKey((value) => value + 1);
  const chooseMonth = (value: string) => {
    if (!value) return;
    setMonth(value);
    setAttendanceDate("");
    setPage(1);
  };
  const chooseDate = (value: string) => {
    setAttendanceDate(value);
    if (value) setMonth(value.slice(0, 7));
    setPage(1);
  };
  const chooseStatus = (value: string) => {
    setStatus(value);
    setPage(1);
  };
  const chooseView = (value: "list" | "calendar") => {
    setView(value);
    setPage(1);
  };
  const changeMonth = (offset: number) => chooseMonth(moveMonth(month, offset));

  const download = async () => {
    if (downloadInFlight.current) return;
    downloadInFlight.current = true;
    setDownloading(true);
    setError("");
    try {
      const result = await downloadMyAttendanceStatement(month);
      toast({ title: result.empty ? "No attendance records for this month" : "Attendance statement downloaded", status: result.empty ? "info" : "success" });
    } catch (requestError: any) {
      setError(getApiErrorMessage(requestError?.response?.data || requestError, "Could not download attendance statement"));
    } finally {
      downloadInFlight.current = false;
      setDownloading(false);
    }
  };

  const monthLabel = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(
    new Date(`${month}-01T00:00:00`)
  );
  const calendarDays = useMemo(() => {
    const [year, monthNumber] = month.split("-").map(Number);
    const firstWeekday = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
    const totalDays = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    const recordByDate = new Map(records.map((record) => [record.attendanceDate, record]));
    return [
      ...Array.from({ length: firstWeekday }, () => null),
      ...Array.from({ length: totalDays }, (_, index) => {
        const date = `${month}-${String(index + 1).padStart(2, "0")}`;
        return { date, day: index + 1, record: recordByDate.get(date) || null };
      }),
    ];
  }, [month, records]);

  return (
    <Box w="full" minW={0}>
      <Stack w="full" minW={0} maxW="1520px" mx="auto" spacing={{ base: 3, md: 3.5 }}>
        <V2PageHeader
          icon={FiClock}
          eyebrow="SELF-SERVICE TIMEKEEPING"
          titlePrefix="My"
          titleHighlight="Attendance"
          subtitle="Record daily punches, track worked hours, and inspect your monthly attendance log."
          actions={
            <HStack spacing={2}>
              <Badge px={3} py={1} borderRadius="full" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={border} color={t.pillColor} fontSize="xs" fontWeight="700">
                {summary.presentDays} Present Days
              </Badge>
              <Button variant="outline" size="sm" h="34px" borderRadius="full" borderColor={border} bg={surface} leftIcon={<FiRefreshCw />} onClick={refreshAll} isLoading={loading}>Refresh</Button>
            </HStack>
          }
        />

        {isHrMobile ? (
          <HrMobileKpiStrip
            items={[
              { label: "Recorded", value: summary.recordedDays },
              { label: "Present", value: summary.presentDays, color: "green.500" },
              { label: "Worked", value: formatMinutes(summary.workedMinutes), color: "purple.500" },
              { label: "Exc.", value: summary.exceptionDays, color: "orange.500" },
            ]}
          />
        ) : (
        <SimpleGrid columns={{ base: 2, lg: 4 }} spacing={{ base: 2.5, md: 3.5 }}>
          <Metric icon={FiCalendar} label="Recorded" value={summary.recordedDays} detail="Days with a record" accent="blue" />
          <Metric icon={FiCheckSquare} label="Present" value={summary.presentDays} detail="Full attendance days" accent="green" />
          <Metric icon={FiClock} label="Worked" value={formatMinutes(summary.workedMinutes)} detail="Selected period" accent="purple" />
          <Metric icon={FiAlertCircle} label="Exceptions" value={summary.exceptionDays} detail="Days late, incomplete, or absent" accent="orange" />
        </SimpleGrid>
        )}

        {error ? <Alert status="error" borderRadius="14px"><AlertIcon /><AlertDescription>{error}</AlertDescription></Alert> : null}

        <TodayPunchCard refreshKey={refreshKey} onAttendanceChanged={refreshAll} />

        <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden" w="full" minW={0} maxW="100%">
          <Stack p={{ base: 3.5, md: 4 }} spacing={3.5} borderBottomWidth="1px" borderColor={border}>
            <Flex justify="space-between" align={{ base: "stretch", lg: "center" }} direction={{ base: "column", lg: "row" }} gap={3}>
              <HStack justify={{ base: "space-between", lg: "flex-start" }} spacing={2}>
                <Tooltip label="Previous month"><IconButton aria-label="Previous month" size="sm" borderRadius="full" borderColor={border} variant="outline" icon={<FiChevronLeft />} onClick={() => changeMonth(-1)} /></Tooltip>
                <Text fontWeight="800" fontSize="md" color={t.headingColor} minW={{ md: "150px" }} textAlign="center">{monthLabel}</Text>
                <Tooltip label="Next month"><IconButton aria-label="Next month" size="sm" borderRadius="full" borderColor={border} variant="outline" icon={<FiChevronRight />} onClick={() => changeMonth(1)} /></Tooltip>
              </HStack>
              <HStack flexWrap="wrap" spacing={2}>
                <HStack p={1} bg={t.subtleSurfaceBg} borderRadius="full" borderWidth="1px" borderColor={border} spacing={0.5}>
                  <Button size="xs" borderRadius="full" leftIcon={<FiList />} variant="ghost" fontWeight={view === "list" ? "700" : "600"} bg={view === "list" ? t.pillBg : "transparent"} color={view === "list" ? t.pillColor : muted} _hover={{ bg: view === "list" ? t.pillBg : hoverBg }} _active={{ bg: t.pillBg }} onClick={() => chooseView("list")}>List</Button>
                  <Button size="xs" borderRadius="full" leftIcon={<FiGrid />} variant="ghost" fontWeight={view === "calendar" ? "700" : "600"} bg={view === "calendar" ? t.pillBg : "transparent"} color={view === "calendar" ? t.pillColor : muted} _hover={{ bg: view === "calendar" ? t.pillBg : hoverBg }} _active={{ bg: t.pillBg }} onClick={() => chooseView("calendar")}>Calendar</Button>
                </HStack>
                <Button size="sm" h="34px" borderRadius="full" borderColor={border} variant="outline" leftIcon={<FiDownload />} onClick={download} isLoading={downloading} loadingText="Preparing CSV">Download CSV</Button>
              </HStack>
            </Flex>
            <SimpleGrid columns={{ base: 1, md: 3 }} spacing={3}>
              <Box><Text fontSize="xs" fontWeight="700" color={muted} mb={1}>Month</Text><Input type="month" size="sm" h="34px" borderRadius="full" bg={pageBg} borderColor={border} value={month} onChange={(event) => chooseMonth(event.target.value)} /></Box>
              <Box><Text fontSize="xs" fontWeight="700" color={muted} mb={1}>Specific date</Text><Input type="date" size="sm" h="34px" borderRadius="full" bg={pageBg} borderColor={border} value={attendanceDate} onChange={(event) => chooseDate(event.target.value)} /></Box>
              <Box><Text fontSize="xs" fontWeight="700" color={muted} mb={1}>Status</Text><Select size="sm" h="34px" borderRadius="full" bg={pageBg} borderColor={border} value={status} onChange={(event) => chooseStatus(event.target.value)}>{STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Box>
            </SimpleGrid>
          </Stack>

          {loading ? (
            <Stack p={4} spacing={2.5}><Skeleton h="64px" borderRadius="14px" /><Skeleton h="64px" borderRadius="14px" /><Skeleton h="64px" borderRadius="14px" /></Stack>
          ) : view === "calendar" ? (
            <Box p={{ base: 2.5, md: 4 }} w="full" minW={0} maxW="100%" overflowX="auto">
              <SimpleGrid columns={7} spacing={1.5} minW="620px">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <Text key={day} py={2} textAlign="center" fontSize="xs" fontWeight="800" color={muted}>{day}</Text>)}
                {calendarDays.map((item, index) => {
                  if (!item) return <Box key={`blank-${index}`} minH="92px" />;
                  const beforeJoining = Boolean(employment?.startDate && item.date < employment.startDate);
                  const afterEmployment = Boolean(employment?.endDate && item.date > employment.endDate);
                  const canOpen = Boolean(employment && !error && !beforeJoining && !afterEmployment && item.date <= localToday());
                  return (
                    <Box
                      as={canOpen ? "button" : "div"}
                      key={item.date}
                      aria-label={`Attendance ${item.date}${beforeJoining ? ": before joining" : afterEmployment ? ": after employment" : ""}`}
                      minH="92px"
                      p={2.5}
                      textAlign="left"
                      borderWidth="1px"
                      borderColor={border}
                      borderRadius="12px"
                      bg={item.record ? surface : pageBg}
                      cursor={canOpen ? "pointer" : "default"}
                      _hover={canOpen ? { borderColor: t.accentHex, bg: hoverBg } : undefined}
                      onClick={() => {
                        if (!canOpen) return;
                        setSelectedDate(item.date);
                        setSelectedRecord(item.record);
                      }}
                    >
                      <Text fontSize="sm" fontWeight="800" color={t.headingColor}>{item.day}</Text>
                      {beforeJoining || afterEmployment ? <Text mt={2} fontSize="xs" color={muted}>{beforeJoining ? "Before joining" : "After employment"}</Text> : item.record ? (
                        <Stack mt={1.5} spacing={1}>
                          <Badge alignSelf="flex-start" borderRadius="full" px={2} colorScheme={statusColor(item.record.status)} fontSize="10px">{titleCase(item.record.status)}</Badge>
                          {hasInsufficientAttendanceHours(item.record) ? <Badge borderRadius="full" px={2} colorScheme="orange" fontSize="9px">Insufficient hours</Badge> : null}
                          {item.record.regularization ? <Badge alignSelf="flex-start" borderRadius="full" px={2} colorScheme={item.record.regularization.status === "approved" ? "green" : item.record.regularization.status === "rejected" ? "red" : "orange"} fontSize="9px">Correction {titleCase(item.record.regularization.status)}</Badge> : null}
                          <Text fontSize="xs" color={muted}>{formatMinutes(item.record.workedMinutes)}</Text>
                        </Stack>
                      ) : canOpen ? <Text mt={2} fontSize="xs" color={muted}>Review day</Text> : null}
                    </Box>
                  );
                })}
              </SimpleGrid>
            </Box>
          ) : records.length === 0 ? (
            <Box py={14} textAlign="center"><Icon as={FiClock} boxSize={7} color={muted} /><Text mt={2} fontWeight="700" color={t.headingColor}>No attendance records match these filters.</Text><Text fontSize="sm" color={muted}>Try another month, date, or status.</Text></Box>
          ) : (
            <Stack spacing={2.5} p={{ base: 3, md: 4 }}>
              {records.map((item) => (
                <Flex key={item._id} direction={{ base: "column", md: "row" }} justify="space-between" align={{ md: "center" }} gap={3} p={3.5} borderRadius="14px" borderWidth="1px" borderColor={border} borderLeftWidth="4px" borderLeftColor={`${statusColor(item.status)}.400`} bg={pageBg} _hover={{ bg: hoverBg }}>
                  <HStack minW={{ md: "220px" }}>
                    <Center boxSize="38px" borderRadius="10px" bg={t.pillBg} color={t.pillColor}><FiCalendar /></Center>
                    <Box><Text fontWeight="700" fontSize="sm" color={t.headingColor}>{formatDate(item.attendanceDate)}</Text><Text fontSize="xs" color={muted}>{titleCase(item.workMode)} work</Text></Box>
                  </HStack>
                  <SimpleGrid columns={{ base: 2, sm: 4 }} spacing={{ base: 3, md: 6 }} flex="1">
                    <Box><Text fontSize="xs" color={muted}>First in</Text><Text fontSize="sm" fontWeight="600">{formatTime(item.punchSessions?.[0]?.punchIn, item.timezone)}</Text></Box>
                    <Box><Text fontSize="xs" color={muted}>Final out</Text><Text fontSize="sm" fontWeight="600">{formatTime(item.punchSessions?.[item.punchSessions.length - 1]?.punchOut, item.timezone)}</Text></Box>
                    <Box><Text fontSize="xs" color={muted}>Worked</Text><Text fontSize="sm" fontWeight="600">{formatMinutes(item.workedMinutes)}</Text></Box>
                    <Box><Text fontSize="xs" color={muted}>Location</Text><HStack spacing={1}><FiMapPin /><Text fontSize="sm" fontWeight="600" noOfLines={1}>{item.officeLocationNameSnapshot || "Not assigned"}</Text></HStack></Box>
                  </SimpleGrid>
                  <HStack justify={{ base: "space-between", md: "flex-end" }} minW={{ md: "160px" }} flexWrap="wrap">
                    <Badge borderRadius="full" px={2.5} colorScheme={statusColor(item.status)}>{titleCase(item.status)}</Badge>
                    {hasInsufficientAttendanceHours(item) ? <Badge borderRadius="full" px={2} colorScheme="orange">Insufficient hours</Badge> : null}
                    {item.regularization ? <Badge borderRadius="full" px={2} colorScheme={item.regularization.status === "approved" ? "green" : item.regularization.status === "rejected" ? "red" : "orange"}>Correction {titleCase(item.regularization.status)}</Badge> : null}
                    <Tooltip label="View attendance details"><IconButton aria-label={`View attendance for ${item.attendanceDate}`} size="sm" borderRadius="full" variant="ghost" icon={<FiEye />} onClick={() => { setSelectedDate(item.attendanceDate); setSelectedRecord(item); }} /></Tooltip>
                  </HStack>
                </Flex>
              ))}
            </Stack>
          )}

          {view === "list" && pagination.total > 0 ? (
            <Flex px={{ base: 3.5, md: 4 }} py={3} borderTopWidth="1px" borderColor={border} justify="space-between" align="center" gap={3}>
              <Text fontSize="xs" fontWeight="600" color={muted}>Page {pagination.page} of {pagination.totalPages} · {pagination.total} records</Text>
              <HStack spacing={2}><Button size="xs" borderRadius="full" borderColor={border} variant="outline" isDisabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</Button><Button size="xs" borderRadius="full" borderColor={border} variant="outline" isDisabled={page >= pagination.totalPages} onClick={() => setPage((value) => Math.min(pagination.totalPages, value + 1))}>Next</Button></HStack>
            </Flex>
          ) : null}
        </Box>
      </Stack>

      <MyAttendanceDayDrawer
        attendanceDate={selectedDate}
        record={selectedRecord}
        onClose={() => { setSelectedDate(null); setSelectedRecord(null); }}
      />
    </Box>
  );
}
