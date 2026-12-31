"use client";

import PermissionGate from "@/app/component/common/PermissionGate";
import { useWorkspaceV2Tokens, V2StatCard } from "@/app/component/common/WorkspaceV2Primitives";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import stores from "@/app/store/stores";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Checkbox,
  Collapse,
  Flex,
  HStack,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tooltip,
  Tr,
  TableContainer,
  useBreakpointValue,
  useColorModeValue,
  useDisclosure,
} from "@chakra-ui/react";
import { PrivateAvatar as Avatar } from "@/app/component/common/PrivateImage";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiAlertCircle,
  FiCalendar,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiFilter,
  FiEdit3,
  FiLock,
  FiPlay,
  FiRefreshCw,
  FiSearch,
  FiUpload,
  FiUsers,
} from "react-icons/fi";
import AttendanceDayDrawer from "./AttendanceDayDrawer";
import AttendanceBulkActionDrawer from "./AttendanceBulkActionDrawer";
import AttendanceImportDrawer from "./AttendanceImportDrawer";
import AttendanceProcessorDrawer from "./AttendanceProcessorDrawer";
import AttendancePeriodDrawer from "./AttendancePeriodDrawer";
import MobileAttendanceScreen from "@/app/component/hradmin/mobile/MobileAttendanceScreen";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";
import {
  AttendancePeriodView,
  AttendanceOverviewOptions,
  AttendanceOverviewRow,
  AttendanceOverviewSummary,
  fetchAttendanceOverview,
  fetchAttendanceOverviewOptions,
  fetchAttendancePeriodForDate,
} from "./attendanceAdminApi";

const EMPTY_SUMMARY: AttendanceOverviewSummary = {
  employees: 0,
  expected: 0,
  exceptions: 0,
  punchedIn: 0,
  present: 0,
  absent: 0,
  halfDay: 0,
  onLeave: 0,
  wfh: 0,
  holiday: 0,
  weeklyOff: 0,
  late: 0,
  incomplete: 0,
  pending: 0,
  notMarked: 0,
  unconfigured: 0,
};

const EMPTY_OPTIONS: AttendanceOverviewOptions = {
  departments: [],
  locations: [],
  managers: [],
  managersTruncated: false,
};

const emptyFilters = {
  search: "",
  departmentId: "",
  teamId: "",
  officeLocationId: "",
  managerId: "",
  status: "all",
  workMode: "all",
  exception: "all",
};

const dateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const moveDate = (value: string, offset: number) => {
  const [year, month, day] = value.split("-").map(Number);
  const next = new Date(year, month - 1, day);
  next.setDate(next.getDate() + offset);
  return dateKey(next);
};

const displayDate = (value: string) =>
  new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));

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

const formatTime = (value: string | null | undefined, timezone: string) =>
  value
    ? new Intl.DateTimeFormat("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZone: timezone || "Asia/Kolkata",
      }).format(new Date(value))
    : "-";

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
    not_marked: "yellow",
  })[status] || "gray";

function Metric({
  label,
  value,
  helper,
  icon,
  color,
}: {
  label: string;
  value: number;
  helper: string;
  icon: any;
  color: string;
}) {
  const surface = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");
  return (
    <HStack bg={surface} borderWidth="1px" borderColor={border} borderRadius="md" p={4} spacing={3}>
      <Flex boxSize="40px" borderRadius="md" bg={`${color}.50`} color={`${color}.600`} align="center" justify="center" flexShrink={0}>
        <Icon as={icon} boxSize={5} />
      </Flex>
      <Box minW={0}>
        <Text fontSize="xs" color="gray.500" fontWeight="700" noOfLines={1}>
          {label}
        </Text>
        <Text fontSize="xl" fontWeight="800" lineHeight="1.2">
          {value}
        </Text>
        <Text fontSize="xs" color="gray.500" noOfLines={1}>
          {helper}
        </Text>
      </Box>
    </HStack>
  );
}

function EmployeeIdentity({ row }: { row: AttendanceOverviewRow }) {
  return (
    <HStack align="flex-start" spacing={3} minW={0}>
      <Avatar size="sm" name={row.employee.name} src={row.employee.picture || undefined} />
      <Box minW={0}>
        <Text fontWeight="700" fontSize="sm" overflowWrap="anywhere">
          {row.employee.name}
        </Text>
        <Text fontSize="xs" color="gray.500">
          {[row.employee.code, row.employee.designation].filter(Boolean).join(" | ")}
        </Text>
      </Box>
    </HStack>
  );
}

const AttendanceWorkspace = observer(function AttendanceWorkspace() {
  const canView = hasPermission(stores.auth.user, PERMISSION_KEYS.VIEW_ATTENDANCE);
  const canAdjust = hasPermission(stores.auth.user, PERMISSION_KEYS.ADJUST_ATTENDANCE);
  const canFinalize = hasPermission(stores.auth.user, PERMISSION_KEYS.FINALIZE_ATTENDANCE);
  const canReopen = hasPermission(stores.auth.user, PERMISSION_KEYS.REOPEN_ATTENDANCE);
  const canLockPeriod = hasPermission(stores.auth.user, PERMISSION_KEYS.LOCK_ATTENDANCE_PERIOD);
  const canReopenPeriod = hasPermission(stores.auth.user, PERMISSION_KEYS.REOPEN_ATTENDANCE_PERIOD);
  const canImport = hasPermission(stores.auth.user, PERMISSION_KEYS.IMPORT_ATTENDANCE);
  const normalizedRole = String(stores.auth.user?.role || "").toLowerCase().replace(/[-\s]/g, "");
  const canProcess = canAdjust && ["admin", "hradmin", "headhr"].includes(normalizedRole);
  const isHrMobile = useIsHrAdminMobile();
  const t = useWorkspaceV2Tokens();
  const surface = t.surfaceBg;
  const border = t.borderColor;
  const muted = t.mutedColor;
  const rowHover = t.hoverSurfaceBg;
  const [attendanceDate, setAttendanceDate] = useState(() => dateKey(new Date()));
  const [filters, setFilters] = useState(emptyFilters);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [options, setOptions] = useState(EMPTY_OPTIONS);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [items, setItems] = useState<AttendanceOverviewRow[]>([]);
  const [diagnostics, setDiagnostics] = useState<any>({});
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [selectedRow, setSelectedRow] = useState<AttendanceOverviewRow | null>(null);
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [processorOpen, setProcessorOpen] = useState(false);
  const [periodOpen, setPeriodOpen] = useState(false);
  const [periodView, setPeriodView] = useState<AttendancePeriodView | null>(null);
  const filterDisclosure = useDisclosure();
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const filtersVisible =
    useBreakpointValue({ base: filterDisclosure.isOpen, lg: true }) ?? false;

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(filters.search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    setPage(1);
    setSelectedEmployeeIds(new Set());
  }, [attendanceDate, debouncedSearch, filters.departmentId, filters.teamId, filters.officeLocationId, filters.managerId, filters.status, filters.workMode, filters.exception]);

  useEffect(() => {
    if (!canView) return;
    const controller = new AbortController();
    setOptionsLoading(true);
    fetchAttendanceOverviewOptions(attendanceDate, controller.signal)
      .then((result) => setOptions(result || EMPTY_OPTIONS))
      .catch(() => {
        if (!controller.signal.aborted) setOptions(EMPTY_OPTIONS);
      })
      .finally(() => {
        if (!controller.signal.aborted) setOptionsLoading(false);
      });
    return () => controller.abort();
  }, [attendanceDate, canView]);

  const periodKey = attendanceDate.slice(0, 7);
  useEffect(() => {
    if (!canView) return;
    const controller = new AbortController();
    fetchAttendancePeriodForDate(attendanceDate, controller.signal)
      .then(setPeriodView)
      .catch(() => {
        if (!controller.signal.aborted) setPeriodView(null);
      });
    return () => controller.abort();
  }, [attendanceDate, canView, revision]);

  const params = useMemo(
    () => ({
      date: attendanceDate,
      page,
      limit: 25,
      search: debouncedSearch || undefined,
      departmentId: filters.departmentId || undefined,
      teamId: filters.teamId || undefined,
      officeLocationId: filters.officeLocationId || undefined,
      managerId: filters.managerId || undefined,
      status: filters.status,
      workMode: filters.workMode,
      exception: filters.exception,
    }),
    [attendanceDate, debouncedSearch, filters, page]
  );

  const load = useCallback(() => {
    if (!canView) return () => undefined;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetchAttendanceOverview(params, controller.signal)
      .then((result) => {
        setSummary(result.summary || EMPTY_SUMMARY);
        setItems(result.items || []);
        setDiagnostics(result.diagnostics || {});
        setPagination(result.pagination);
      })
      .catch((requestError: any) => {
        if (!controller.signal.aborted) {
          setError(
            getApiErrorMessage(
              requestError?.response?.data || requestError,
              "Could not load organization attendance"
            )
          );
          setItems([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [canView, params]);

  useEffect(() => load(), [load, revision]);

  const selectedDepartment = options.departments.find(
    (department) => department.id === filters.departmentId
  );
  const hasFilters = Object.entries(filters).some(
    ([key, value]) =>
      value && !(["status", "workMode", "exception"].includes(key) && value === "all")
  );
  const historyWarnings =
    Number(diagnostics.currentAssignmentFallbackEmployees || 0) +
    Number(diagnostics.missingHistoryEmployees || 0);
  const selectedRows = items.filter((row) => selectedEmployeeIds.has(row.employee.id));
  const allPageSelected = Boolean(items.length) && selectedRows.length === items.length;
  const periodLocked = periodView?.period.status === "locked" &&
    attendanceDate >= periodView.period.startDate &&
    attendanceDate <= periodView.period.endDate;

  const toggleEmployee = (employeeId: string) => {
    setSelectedEmployeeIds((current) => {
      const next = new Set(current);
      if (next.has(employeeId)) next.delete(employeeId);
      else next.add(employeeId);
      return next;
    });
  };

  const togglePage = () => {
    setSelectedEmployeeIds(
      allPageSelected ? new Set() : new Set(items.map((row) => row.employee.id))
    );
  };

  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  const setFilter = (key: keyof typeof emptyFilters, value: string) =>
    setFilters((current) => ({
      ...current,
      [key]: value,
      ...(key === "departmentId" ? { teamId: "" } : {}),
    }));

  const renderMobileRow = (row: AttendanceOverviewRow) => (
    <Box
      key={row.employee.id}
      borderWidth="1px"
      borderColor={border}
      borderLeftWidth="4px"
      borderLeftColor={`${statusColor(row.status)}.400`}
      borderRadius="14px"
      bg={t.subtleSurfaceBg}
      p={3.5}
      cursor="pointer"
      onClick={() => setSelectedRow(row)}
    >
      <Flex justify="space-between" align="flex-start" gap={3}>
        <HStack align="flex-start">
          {(canAdjust || canFinalize || canReopen) && !periodLocked ? (
            <Checkbox
              mt={2}
              isChecked={selectedEmployeeIds.has(row.employee.id)}
              onClick={(event) => event.stopPropagation()}
              onChange={() => toggleEmployee(row.employee.id)}
              aria-label={`Select ${row.employee.name}`}
            />
          ) : null}
          <EmployeeIdentity row={row} />
        </HStack>
        <Badge borderRadius="full" px={2.5} colorScheme={statusColor(row.status)}>{titleCase(row.status)}</Badge>
      </Flex>
      <SimpleGrid columns={2} spacing={3} mt={3}>
        <Box>
          <Text fontSize="xs" color={muted}>Organization</Text>
          <Text fontSize="xs" fontWeight="600">{[row.organization.department, row.organization.team].filter(Boolean).join(" | ") || "Not assigned"}</Text>
        </Box>
        <Box>
          <Text fontSize="xs" color={muted}>Shift</Text>
          <Text fontSize="xs" fontWeight="600">{row.schedule.startTime && row.schedule.endTime ? `${row.schedule.startTime} - ${row.schedule.endTime}` : "Not configured"}</Text>
        </Box>
        <Box>
          <Text fontSize="xs" color={muted}>Setup</Text>
          {row.setupGaps?.length ? (
            <Text fontSize="xs" fontWeight="600" color="red.500">Missing {row.setupGaps.map(titleCase).join(", ")}</Text>
          ) : (
            <Text fontSize="xs" fontWeight="600" color="green.500">Complete</Text>
          )}
        </Box>
        <Box>
          <Text fontSize="xs" color={muted}>First in / Final out</Text>
          <Text fontSize="xs" fontWeight="600">{formatTime(row.firstIn, row.timezone)} / {formatTime(row.lastOut, row.timezone)}</Text>
        </Box>
        <Box>
          <Text fontSize="xs" color={muted}>Worked</Text>
          <Text fontSize="xs" fontWeight="600">{formatMinutes(row.workedMinutes)} | {titleCase(row.workMode)}</Text>
          {row.overtimeApprovalRequired && row.overtimeApprovalStatus !== "not_required" ? (
            <Badge mt={1} borderRadius="full" px={2} size="sm" colorScheme={row.overtimeApprovalStatus === "approved" ? "green" : row.overtimeApprovalStatus === "rejected" ? "red" : "orange"}>
              OT {titleCase(row.overtimeApprovalStatus)}
            </Badge>
          ) : null}
        </Box>
      </SimpleGrid>
    </Box>
  );

  return (
    <PermissionGate
      allowed={canView}
      title="Attendance access required"
      description="Your role does not have permission to view organization attendance."
    >
      {isHrMobile ? (
        <MobileAttendanceScreen
          attendanceDate={attendanceDate}
          displayDateLabel={displayDate(attendanceDate)}
          onMoveDate={(offset) => setAttendanceDate((value) => moveDate(value, offset))}
          onToday={() => setAttendanceDate(dateKey(new Date()))}
          summary={summary}
          items={items}
          loading={loading}
          pagination={pagination}
          page={page}
          setPage={setPage}
          filters={filters}
          setFilter={setFilter}
          resetFilters={() => {
            setFilters(emptyFilters);
            setPage(1);
          }}
          options={options}
          hasFilters={hasFilters}
          periodView={periodView}
          periodLocked={Boolean(periodLocked)}
          canAdjust={canAdjust}
          canFinalize={canFinalize}
          canReopen={canReopen}
          canProcess={canProcess}
          canImport={canImport}
          selectedEmployeeIds={selectedEmployeeIds}
          toggleEmployee={toggleEmployee}
          onSelectRow={setSelectedRow}
          onOpenPeriod={() => setPeriodOpen(true)}
          onOpenProcessor={() => setProcessorOpen(true)}
          onOpenBulk={() => setBulkOpen(true)}
          onOpenImport={() => setImportOpen(true)}
          onRefresh={refresh}
        />
      ) : (
      <Stack maxW="1520px" mx="auto" spacing={{ base: 3, md: 3.5 }}>
        <Flex bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" p={{ base: 3.5, md: 4 }} boxShadow={t.cardShadow} justify="space-between" align={{ base: "stretch", lg: "center" }} gap={3} direction={{ base: "column", lg: "row" }}>
          <Box>
            <Text fontSize="md" fontWeight="800" color={t.headingColor}>Daily Attendance Register</Text>
            <Text fontSize="xs" color={muted}>Organization attendance, exceptions, and recorded work for {displayDate(attendanceDate)}.</Text>
          </Box>
          <Flex gap={2} flexWrap="wrap" align="center" justify={{ base: "flex-start", lg: "flex-end" }}>
            <HStack spacing={1.5}>
              <Tooltip label="Previous day"><IconButton aria-label="Previous day" size="sm" borderRadius="full" borderColor={border} icon={<FiChevronLeft />} variant="outline" onClick={() => setAttendanceDate((value) => moveDate(value, -1))} /></Tooltip>
              <Input aria-label="Attendance date" size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} type="date" value={attendanceDate} onChange={(event) => setAttendanceDate(event.target.value)} maxW={{ base: "155px", md: "165px" }} />
              <Tooltip label="Next day"><IconButton aria-label="Next day" size="sm" borderRadius="full" borderColor={border} icon={<FiChevronRight />} variant="outline" onClick={() => setAttendanceDate((value) => moveDate(value, 1))} /></Tooltip>
              <Button size="sm" h="34px" borderRadius="full" borderColor={border} variant="outline" onClick={() => setAttendanceDate(dateKey(new Date()))}>Today</Button>
            </HStack>
            {canView ? (
              <Flex gap={2} flexWrap="wrap" w={{ base: "full", md: "auto" }}>
                <Button
                  size="sm"
                  h={{ base: "36px", md: "34px" }}
                  flex={{ base: "1 1 calc(50% - 4px)", sm: "0 0 auto" }}
                  borderRadius="full"
                  leftIcon={<FiLock />}
                  colorScheme={periodLocked ? "red" : "gray"}
                  variant="outline"
                  onClick={() => setPeriodOpen(true)}
                >
                  {periodView?.period.status === "locked" ? "Cycle locked" : "Cycle open"}
                </Button>
                {canProcess ? (
                  <Button
                    size="sm"
                    h={{ base: "36px", md: "34px" }}
                    flex={{ base: "1 1 calc(50% - 4px)", sm: "0 0 auto" }}
                    borderRadius="full"
                    leftIcon={<FiPlay />}
                    colorScheme="blue"
                    variant="outline"
                    isDisabled={periodLocked}
                    onClick={() => setProcessorOpen(true)}
                  >
                    Process day
                  </Button>
                ) : null}
                {canAdjust || canFinalize || canReopen ? (
                  <Button
                    size="sm"
                    h={{ base: "36px", md: "34px" }}
                    flex={{ base: "1 1 calc(50% - 4px)", sm: "0 0 auto" }}
                    borderRadius="full"
                    leftIcon={<FiEdit3 />}
                    colorScheme="blue"
                    variant="outline"
                    isDisabled={periodLocked || !selectedRows.length}
                    onClick={() => setBulkOpen(true)}
                  >
                    Bulk action{selectedRows.length ? ` (${selectedRows.length})` : ""}
                  </Button>
                ) : null}
                {canImport ? (
                  <Button
                    size="sm"
                    h={{ base: "36px", md: "34px" }}
                    flex={{ base: "1 1 calc(50% - 4px)", sm: "0 0 auto" }}
                    borderRadius="full"
                    px={4}
                    leftIcon={<FiUpload />}
                    bg={t.accentHex}
                    color="white"
                    _hover={{ opacity: 0.92 }}
                    isDisabled={periodLocked}
                    onClick={() => setImportOpen(true)}
                  >
                    Import attendance
                  </Button>
                ) : null}
              </Flex>
            ) : null}
          </Flex>
        </Flex>

        {periodLocked ? (
          <Alert status="warning" borderRadius="14px">
            <AlertIcon />
            <AlertDescription>
              Attendance for this date is inside the locked cycle {periodView?.period.startDate} to {periodView?.period.endDate}. Reopen the cycle before processing, importing, or correcting records.
            </AlertDescription>
          </Alert>
        ) : null}

        <SimpleGrid columns={{ base: 2, lg: 4 }} spacing={{ base: 2.5, md: 3.5 }}>
          <V2StatCard label="Employees" value={summary.employees} detail={`${summary.expected} expected`} icon={FiUsers} accent="blue" />
          <V2StatCard label="Present" value={summary.present} detail={`${summary.punchedIn} punched in`} icon={FiCheckCircle} accent="green" />
          <V2StatCard label="Not Marked" value={summary.notMarked} detail="Not finalized as absent" icon={FiClock} accent="orange" />
          <V2StatCard label="Exceptions" value={summary.exceptions} detail={`${summary.late} late | ${summary.incomplete} incomplete`} icon={FiAlertCircle} accent="purple" />
        </SimpleGrid>

        <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden">
          <Flex px={{ base: 3.5, md: 4 }} py={3} borderBottomWidth="1px" borderColor={border} justify="space-between" align="center" gap={2.5} flexWrap="wrap">
            <HStack spacing={2} flexWrap="wrap">
              <Icon as={FiFilter} color={t.accentHex} />
              <Text fontWeight="700" fontSize="sm" display={{ base: "none", lg: "block" }}>Filters</Text>
              <Button display={{ base: "inline-flex", lg: "none" }} size="xs" borderRadius="full" variant="outline" borderColor={border} px={3} onClick={filterDisclosure.onToggle}>
                {filterDisclosure.isOpen ? "Hide filters" : "Show filters"}
              </Button>
              {[
                ["Half day", summary.halfDay],
                ["Leave", summary.onLeave],
                ["WFH", summary.wfh],
                ["Holiday", summary.holiday],
                ["Weekly off", summary.weeklyOff],
              ].map(([label, value]) => <Badge key={String(label)} borderRadius="full" px={2.5} variant="subtle" colorScheme="gray">{label}: {value}</Badge>)}
            </HStack>
            <HStack spacing={2}>
              {hasFilters ? <Button size="xs" borderRadius="full" variant="ghost" onClick={() => setFilters(emptyFilters)}>Clear</Button> : null}
              <Tooltip label="Refresh attendance"><IconButton aria-label="Refresh attendance" size="sm" borderRadius="full" borderColor={border} variant="outline" icon={<FiRefreshCw />} isLoading={loading} onClick={refresh} /></Tooltip>
            </HStack>
          </Flex>
          <Collapse in={filtersVisible} animateOpacity>
          <Box p={{ base: 3.5, md: 3.5 }} borderBottomWidth="1px" borderColor={border}>
            <SimpleGrid columns={{ base: 1, sm: 2, lg: 5 }} spacing={2.5} alignItems="center">
              <InputGroup size="sm">
                <InputLeftElement pointerEvents="none" h="34px" color={muted}><FiSearch /></InputLeftElement>
                <Input h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} aria-label="Search employees" value={filters.search} onChange={(event) => setFilter("search", event.target.value)} placeholder="Employee name or code" />
              </InputGroup>
              <Select size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} aria-label="Department" value={filters.departmentId} onChange={(event) => setFilter("departmentId", event.target.value)} isDisabled={optionsLoading}>
                <option value="">All departments</option>
                {options.departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
              </Select>
              <Select size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} aria-label="Office location" value={filters.officeLocationId} onChange={(event) => setFilter("officeLocationId", event.target.value)} isDisabled={optionsLoading}>
                <option value="">All locations</option>
                {options.locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}
              </Select>
              <Select size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} aria-label="Attendance status" value={filters.status} onChange={(event) => setFilter("status", event.target.value)}>
                <option value="all">All statuses</option>
                <option value="not_marked">Not marked</option>
                <option value="pending">Punched in</option>
                <option value="present">Present</option>
                <option value="half_day">Half day</option>
                <option value="absent">Absent</option>
                <option value="incomplete">Incomplete</option>
                <option value="leave">Leave</option>
                <option value="holiday">Holiday</option>
                <option value="weekly_off">Weekly off</option>
              </Select>
              <Button
                size="sm"
                h="34px"
                borderRadius="full"
                variant={showMoreFilters ? "solid" : "outline"}
                colorScheme={showMoreFilters ? "blue" : "gray"}
                borderColor={border}
                fontWeight="600"
                onClick={() => setShowMoreFilters((prev) => !prev)}
              >
                {showMoreFilters ? "Hide extra filters" : "More filters"}
              </Button>
            </SimpleGrid>
            <Collapse in={showMoreFilters} animateOpacity>
              <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={2.5} mt={2.5}>
                <Select size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} aria-label="Team" value={filters.teamId} onChange={(event) => setFilter("teamId", event.target.value)} isDisabled={!selectedDepartment || optionsLoading}>
                  <option value="">All teams</option>
                  {(selectedDepartment?.teams || []).map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
                </Select>
                <Select size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} aria-label="Reporting manager" value={filters.managerId} onChange={(event) => setFilter("managerId", event.target.value)} isDisabled={optionsLoading}>
                  <option value="">All managers</option>
                  {options.managers.map((manager) => <option key={manager.id} value={manager.id}>{manager.name}{manager.code ? ` (${manager.code})` : ""}</option>)}
                </Select>
                <Select size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} aria-label="Work mode" value={filters.workMode} onChange={(event) => setFilter("workMode", event.target.value)}>
                  <option value="all">All work modes</option>
                  <option value="office">Office</option>
                  <option value="remote">Remote</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="field">Field</option>
                </Select>
                <Select size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} aria-label="Exception type" value={filters.exception} onChange={(event) => setFilter("exception", event.target.value)}>
                  <option value="all">All exception types</option>
                  <option value="missing_punch">Missing punch</option>
                  <option value="late_arrival">Late arrival</option>
                  <option value="early_exit">Early exit</option>
                  <option value="absence">Absence</option>
                  <option value="overtime">Overtime</option>
                  <option value="setup_gap">Setup gap</option>
                </Select>
              </SimpleGrid>
            </Collapse>
          </Box>
          </Collapse>

          {(error || historyWarnings) ? <Stack p={3.5} spacing={2}>
            {error ? <Alert status="error" borderRadius="12px"><AlertIcon /><AlertDescription>{error}</AlertDescription></Alert> : null}
            {historyWarnings ? <Alert status="warning" borderRadius="12px"><AlertIcon /><AlertDescription>{historyWarnings} employee record(s) are using fallback or missing assignment history. Historical scope may be incomplete until assignment history is repaired.</AlertDescription></Alert> : null}
          </Stack> : null}

          {loading ? <Stack p={4} spacing={2.5}><Skeleton h="52px" borderRadius="12px" /><Skeleton h="52px" borderRadius="12px" /><Skeleton h="52px" borderRadius="12px" /></Stack> : items.length === 0 ? (
            <Box py={14} px={4} textAlign="center"><Icon as={FiCalendar} boxSize={7} color={muted} /><Text mt={3} fontWeight="700" color={t.headingColor}>No attendance rows match these filters.</Text><Text fontSize="sm" color={muted}>Try another date or clear the active filters.</Text></Box>
          ) : <>
            <Box display={{ base: "none", lg: "block" }} minW={0}>
              <TableContainer
                w="full"
                maxW="100%"
                overflowX="auto"
                sx={{
                  scrollbarWidth: "thin",
                  "&::-webkit-scrollbar": { height: "8px" },
                  "&::-webkit-scrollbar-thumb": { background: "rgba(100,116,139,0.35)", borderRadius: "9999px" },
                }}
              >
                <Table size="sm" minW="860px" sx={{ "th, td": { px: 2 } }}>
                  <Thead bg={t.tableHeadBg}><Tr>
                    {(canAdjust || canFinalize || canReopen) && !periodLocked ? (
                      <Th w="38px"><Checkbox isChecked={allPageSelected} isIndeterminate={selectedRows.length > 0 && !allPageSelected} onChange={togglePage} aria-label="Select employees on this page" /></Th>
                    ) : null}
                    <Th>Employee</Th><Th>Organization</Th><Th>Shift</Th><Th>Setup</Th><Th>In</Th><Th>Out</Th><Th>Worked</Th><Th>Late / Early</Th><Th>Mode</Th><Th>Status</Th>
                  </Tr></Thead>
                  <Tbody>{items.map((row) => <Tr key={row.employee.id} cursor="pointer" _hover={{ bg: rowHover }} onClick={() => setSelectedRow(row)}>
                    {(canAdjust || canFinalize || canReopen) && !periodLocked ? (
                      <Td onClick={(event) => event.stopPropagation()}><Checkbox isChecked={selectedEmployeeIds.has(row.employee.id)} onChange={() => toggleEmployee(row.employee.id)} aria-label={`Select ${row.employee.name}`} /></Td>
                    ) : null}
                    <Td><EmployeeIdentity row={row} /></Td>
                    <Td><Text fontSize="xs" fontWeight="600" noOfLines={1}>{row.organization.department || "Not assigned"}</Text><Text fontSize="11px" color={muted} noOfLines={1}>{[row.organization.team, row.organization.officeLocation].filter(Boolean).join(" · ")}</Text></Td>
                    <Td><Text fontSize="xs" whiteSpace="nowrap">{row.schedule.startTime && row.schedule.endTime ? `${row.schedule.startTime} - ${row.schedule.endTime}` : "Not configured"}</Text><Text fontSize="11px" color={muted}>{row.timezone}</Text></Td>
                    <Td>
                      {row.setupGaps?.length ? (
                        <Tooltip label={`Missing ${row.setupGaps.map(titleCase).join(", ")}`} hasArrow>
                          <Badge borderRadius="full" px={2.5} py={0.5} colorScheme="red" variant="subtle" fontSize="10px" cursor="help" whiteSpace="nowrap">
                            Setup Incomplete
                          </Badge>
                        </Tooltip>
                      ) : (
                        <Badge borderRadius="full" px={2} py={0.5} colorScheme="green" variant="subtle" fontSize="10px" whiteSpace="nowrap">
                          Complete
                        </Badge>
                      )}
                    </Td>
                    <Td fontSize="xs" whiteSpace="nowrap">{formatTime(row.firstIn, row.timezone)}</Td><Td fontSize="xs" whiteSpace="nowrap">{formatTime(row.lastOut, row.timezone)}</Td><Td fontSize="xs" fontWeight="600" whiteSpace="nowrap">{formatMinutes(row.workedMinutes)}</Td>
                    <Td fontSize="xs" whiteSpace="nowrap"><Text fontSize="xs">{formatMinutes(row.lateMinutes)} / {formatMinutes(row.earlyExitMinutes)}</Text>{row.overtimeMinutes ? <Text fontSize="11px" color="green.500">OT {formatMinutes(row.overtimeMinutes)}</Text> : null}{row.overtimeApprovalRequired && row.overtimeApprovalStatus !== "not_required" ? <Badge mt={1} borderRadius="full" px={2} colorScheme={row.overtimeApprovalStatus === "approved" ? "green" : row.overtimeApprovalStatus === "rejected" ? "red" : "orange"}>{titleCase(row.overtimeApprovalStatus)}</Badge> : null}</Td>
                    <Td><Badge borderRadius="full" px={2} fontSize="10px" variant="outline" whiteSpace="nowrap">{titleCase(row.workMode)}</Badge></Td><Td><Badge borderRadius="full" px={2.5} fontSize="10px" colorScheme={statusColor(row.status)} whiteSpace="nowrap">{titleCase(row.status)}</Badge></Td>
                  </Tr>)}</Tbody>
                </Table>
              </TableContainer>
            </Box>
            <Stack display={{ base: "flex", lg: "none" }} spacing={2.5} p={3}>{items.map(renderMobileRow)}</Stack>
          </>}
          <Flex borderTopWidth="1px" borderColor={border} px={{ base: 3.5, md: 4 }} py={3} justify="space-between" align="center" gap={3} flexWrap="wrap">
            <Text fontSize="xs" fontWeight="600" color={muted}>{pagination.total} matching {pagination.total === 1 ? "employee" : "employees"}</Text>
            <HStack spacing={2}><IconButton aria-label="Previous page" icon={<FiChevronLeft />} size="xs" borderRadius="full" borderColor={border} variant="outline" isDisabled={loading || page <= 1} onClick={() => setPage((value) => value - 1)} /><Text fontSize="xs" fontWeight="700" color={muted} minW="64px" textAlign="center">{page} / {pagination.totalPages}</Text><IconButton aria-label="Next page" icon={<FiChevronRight />} size="xs" borderRadius="full" borderColor={border} variant="outline" isDisabled={loading || page >= pagination.totalPages} onClick={() => setPage((value) => value + 1)} /></HStack>
          </Flex>
        </Box>
      </Stack>
      )}
      <AttendanceDayDrawer row={selectedRow} periodLocked={periodLocked} onClose={() => setSelectedRow(null)} onChanged={refresh} />
      <AttendanceBulkActionDrawer
        isOpen={bulkOpen}
        rows={selectedRows}
        attendanceDate={attendanceDate}
        canAdjust={canAdjust}
        canFinalize={canFinalize}
        canReopen={canReopen}
        onClose={() => {
          setBulkOpen(false);
          setSelectedEmployeeIds(new Set());
        }}
        onSaved={refresh}
      />
      <AttendanceImportDrawer
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        onApplied={refresh}
      />
      <AttendanceProcessorDrawer
        isOpen={processorOpen}
        attendanceDate={attendanceDate}
        onClose={() => setProcessorOpen(false)}
        onProcessed={refresh}
      />
      <AttendancePeriodDrawer
        isOpen={periodOpen}
        periodKey={periodView?.period.periodKey || periodKey}
        canLock={canLockPeriod}
        canPrepare={canProcess && canFinalize}
        canReopen={canReopenPeriod}
        onClose={() => setPeriodOpen(false)}
        onChanged={(view) => {
          setPeriodView(view);
          setSelectedEmployeeIds(new Set());
          refresh();
        }}
      />
    </PermissionGate>
  );
});

export default AttendanceWorkspace;
