"use client";

import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { useWorkspaceV2Tokens, V2PageHeader } from "@/app/component/common/WorkspaceV2Primitives";
import { HrMobileKpiStrip } from "@/app/component/hradmin/mobile/HrModuleMobilePrimitives";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";
import stores from "@/app/store/stores";
import { Alert, AlertDescription, AlertIcon, Badge, Box, Button, Checkbox, Flex, FormControl, FormLabel, HStack, Icon, IconButton, Input, Select, SimpleGrid, Skeleton, Stack, Text, Tooltip, useBreakpointValue } from "@chakra-ui/react";
import { addDays, addMonths, endOfMonth, endOfWeek, format, parseISO, startOfMonth, startOfWeek } from "date-fns";
import { observer } from "mobx-react-lite";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import AsyncSelect from "react-select/async";
import { FiCalendar, FiChevronLeft, FiChevronRight, FiClock, FiFilter, FiLayers, FiPlus, FiRefreshCw } from "react-icons/fi";
import CalendarDayDrawer, { displayDate } from "./CalendarDayDrawer";
import { CalendarCategory, CalendarDay, CalendarOptions, CalendarScope, PlannerCategory, fetchCalendarEmployees, fetchCalendarOptions, fetchCalendarSummary } from "./calendarApi";
import { getTimesheetPlanner, TimesheetPlanner } from "./timesheetApi";
import { formatMinutes, timesheetColors, timesheetLabels } from "./timesheetUi.utils";
import "./calendar.css";

const CalendarGrid = dynamic(() => import("./CalendarGrid"), { ssr: false, loading: () => <Skeleton h="560px" /> });
const scopeLabel: Record<CalendarScope, string> = { mine: "My planner", reportees: "Direct Reportees", organization: "Organization" };
const emptyOptions: CalendarOptions = { scopes: ["mine"], departments: [], locations: [] };
const today = () => format(new Date(), "yyyy-MM-dd");
const validDate = (date: string | null): date is string => Boolean(date && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(`${date}T00:00:00Z`)) && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date);
const monthRange = (date: string) => ({ fromDate: `${date.slice(0, 7)}-01`, toDate: format(endOfMonth(parseISO(date)), "yyyy-MM-dd") });

function CalendarWorkspace() {
  const workDate = useSearchParams().get("workDate");
  const t = useWorkspaceV2Tokens();
  const isHrMobile = useIsHrAdminMobile();
  const surface = t.surfaceBg;
  const border = t.borderColor;
  const muted = t.mutedColor;
  const mobile = useBreakpointValue({ base: true, md: false });
  const [anchor, setAnchor] = useState(today);
  const [mode, setMode] = useState<"month" | "week" | "agenda">("month");
  const [scope, setScope] = useState<CalendarScope>("mine");
  const [options, setOptions] = useState<CalendarOptions>(emptyOptions);
  const [initialized, setInitialized] = useState("");
  const [initializationError, setInitializationError] = useState("");
  const [initializationAttempt, setInitializationAttempt] = useState(0);
  const [optionsRange, setOptionsRange] = useState("");
  const [serverToday, setServerToday] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [officeLocationId, setOfficeLocationId] = useState("");
  const [employee, setEmployee] = useState<{ value: string; label: string } | null>(null);
  const [category, setCategory] = useState<PlannerCategory>("all");
  const [includePending, setIncludePending] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [days, setDays] = useState<CalendarDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [diagnostics, setDiagnostics] = useState({ currentAssignmentFallbackEmployees: 0, missingHistoryEmployees: 0 });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [dayCategory, setDayCategory] = useState<CalendarCategory>("all");
  const [initialPane, setInitialPane] = useState<"details" | "timesheet">("details");
  const [planner, setPlanner] = useState<{ key: string; data: TimesheetPlanner | null; error: string; loading: boolean }>({ key: "", data: null, error: "", loading: false });
  useEffect(() => {
    const date = workDate;
    if (validDate(date)) {
      setScope("mine"); setDepartmentId(""); setTeamId(""); setOfficeLocationId(""); setEmployee(null); setAnchor(date); setSelectedDate(date); setInitialPane("timesheet");
    }
  }, [workDate]);
  const [revision, setRevision] = useState(0);
  const ready = stores.auth.sessionReady && Boolean(stores.auth.user);
  const role = String(stores.auth.user?.role || "").toLowerCase();
  const initializationKey = `${stores.auth.user?._id}:${stores.auth.user?.company}:${workDate || ""}`;
  const calendarReady = ready && initialized === initializationKey;
  const range = useMemo(() => {
    const date = parseISO(anchor);
    const from = mode === "week" ? startOfWeek(date, { weekStartsOn: 1 }) : startOfMonth(date);
    const to = mode === "week" ? endOfWeek(date, { weekStartsOn: 1 }) : endOfMonth(date);
    return { fromDate: format(from, "yyyy-MM-dd"), toDate: format(to, "yyyy-MM-dd") };
  }, [anchor, mode]);
  const params = useMemo(() => ({ scope, departmentId: departmentId || undefined, teamId: teamId || undefined, officeLocationId: officeLocationId || undefined, employeeId: employee?.value, includePending: String(includePending) }), [scope, departmentId, teamId, officeLocationId, employee, includePending]);
  const plannerKey = `${stores.auth.user?._id}:${scope}:${range.fromDate}:${range.toDate}:${revision}`;
  const ownPlanner = scope === "mine" && planner.key === plannerKey ? planner.data : null;
  const plannerLoading = calendarReady && scope === "mine" && (planner.key !== plannerKey || planner.loading);
  const plannerError = scope === "mine" && planner.key === plannerKey ? planner.error : "";
  const timesheetDays = useMemo(() => new Map(ownPlanner?.data.map((day) => [day.attendanceDate, day]) || []), [ownPlanner]);
  useEffect(() => {
    if (!ready || role === "superadmin") return;
    const controller = new AbortController();
    setInitialized(""); setInitializationError(""); setOptions(emptyOptions); setLoading(true);
    setScope("mine"); setDepartmentId(""); setTeamId(""); setOfficeLocationId(""); setEmployee(null);
    const requestedRange = validDate(workDate) ? monthRange(workDate) : undefined;
    // Resolve the effective schedule's date before issuing period requests.
    fetchCalendarOptions(requestedRange || {}, controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      const initialDate = validDate(workDate) ? workDate : data.today || today();
      const initialRange = requestedRange || data.range || monthRange(initialDate);
      setAnchor(initialDate); setOptions(data); setOptionsRange(`${initialRange.fromDate}:${initialRange.toDate}`);
      setServerToday(data.today || ""); setInitialized(initializationKey);
    }).catch((err) => { if (!controller.signal.aborted) { setInitializationError(getApiErrorMessage(err?.response?.data || err, "Could not initialize calendar")); setLoading(false); } });
    return () => controller.abort();
  }, [initializationKey, initializationAttempt, ready, role, workDate]);
  useEffect(() => {
    if (!calendarReady || role === "superadmin" || optionsRange === `${range.fromDate}:${range.toDate}`) return;
    const controller = new AbortController();
    fetchCalendarOptions(range, controller.signal).then((data) => { if (!controller.signal.aborted) { setOptions(data); setOptionsRange(`${range.fromDate}:${range.toDate}`); } }).catch((err) => { if (!controller.signal.aborted) setError(getApiErrorMessage(err?.response?.data || err, "Could not load calendar access")); });
    return () => controller.abort();
  }, [range, calendarReady, role, optionsRange]);
  useEffect(() => {
    if (!calendarReady || role === "superadmin") return;
    const controller = new AbortController();
    setLoading(true); setError(""); setDays([]);
    fetchCalendarSummary({ ...range, ...params }, controller.signal).then((data) => { if (!controller.signal.aborted) { setDays(data.days); setDiagnostics(data.diagnostics); } })
      .catch((err) => { if (!controller.signal.aborted) setError(getApiErrorMessage(err?.response?.data || err, "Could not load calendar")); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [range, params, revision, calendarReady, role]);
  useEffect(() => {
    if (!calendarReady || role === "superadmin" || scope !== "mine") return;
    const controller = new AbortController(); setPlanner({ key: plannerKey, data: null, error: "", loading: true });
    getTimesheetPlanner(range.fromDate, range.toDate, controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      setPlanner({ key: plannerKey, data, error: "", loading: false });
      setServerToday(data.today);
    }).catch((err) => { if (!controller.signal.aborted) setPlanner({ key: plannerKey, data: null, error: getApiErrorMessage(err?.response?.data || err, "Could not load timesheets"), loading: false }); });
    return () => controller.abort();
  }, [plannerKey, calendarReady, role, scope, range]);
  const onDay = useCallback((date: string, nextCategory?: PlannerCategory) => { const selected = nextCategory || category; setDayCategory(selected === "timesheet" ? "all" : selected); setInitialPane(selected === "timesheet" ? "timesheet" : "details"); setSelectedDate(date); }, [category]);
  const changeScope = (value: CalendarScope) => { setScope(value); setDepartmentId(""); setTeamId(""); setOfficeLocationId(""); setEmployee(null); setSelectedDate(null); if (category === "timesheet") setCategory("all"); };
  const navigate = (direction: number) => { setAnchor(format(mode === "week" ? addDays(parseISO(anchor), direction * 7) : addMonths(parseISO(anchor), direction), "yyyy-MM-dd")); };
  const loadEmployees = async (search: string) => {
    try {
      const employees = await fetchCalendarEmployees({ ...params, ...range, employeeId: undefined, search });
      setLookupError("");
      return employees.map((item) => ({ value: item.id, label: `${item.name}${item.code ? ` (${item.code})` : ""}` }));
    } catch (err: any) { setLookupError(getApiErrorMessage(err?.response?.data || err, "Employee search unavailable")); return []; }
  };
  const teams = departmentId ? options.departments.find((item) => item.id === departmentId)?.teams || [] : options.departments.flatMap((item) => item.teams.map((team) => ({ ...team, name: `${item.name} / ${team.name}` })));
  const agenda = mode === "agenda" || mobile;
  const shownDays = days.filter((day) => (mode === "week" || day.date >= format(startOfMonth(parseISO(anchor)), "yyyy-MM-dd") && day.date <= format(endOfMonth(parseISO(anchor)), "yyyy-MM-dd")) && (category === "all" || (scope === "mine" && category === "timesheet") ||
    (category === "leave" && (day.onLeave || day.pendingLeave)) || (category === "wfh" && (day.wfh || day.pendingWfh)) || (category === "holiday" && day.holidays.length) || (category === "weekly_off" && day.weeklyOff)));
  if (role === "superadmin") return <Box w="full" minW={0}><Alert status="info" borderRadius="14px"><AlertIcon />Calendar is available in company accounts.</Alert></Box>;
  return <Box w="full" minW={0} maxW="100%" overflowX="hidden" className="workforce-calendar">
    <Stack spacing={{ base: 3, md: 3.5 }} w="full" minW={0} maxW="1520px" mx="auto">
      <V2PageHeader
        icon={FiCalendar}
        eyebrow="TIMEKEEPING & SCHEDULE"
        titlePrefix="Workforce"
        titleHighlight="Planner"
        subtitle="Track leave, remote work, holidays, weekly offs, and timesheet logs across your schedule."
        actions={
          <HStack spacing={2} flexWrap="wrap">
            <Tooltip label="Refresh planner">
              <Button size="sm" h="34px" variant="outline" borderRadius="full" borderColor={border} bg={surface} leftIcon={<FiRefreshCw />} isLoading={loading || plannerLoading} onClick={() => setRevision((value) => value + 1)}>
                Refresh
              </Button>
            </Tooltip>
            {scope === "mine" ? (
              <Button as={Link} href={`/dashboard/requests?applyDate=${anchor}`} size="sm" h="34px" borderRadius="full" px={4} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} leftIcon={<FiPlus />}>
                New request
              </Button>
            ) : null}
          </HStack>
        }
      />

      {scope === "mine" ? (
        isHrMobile ? (
          <HrMobileKpiStrip
            items={[
              { label: "Today", value: plannerLoading ? "--:--" : formatMinutes(ownPlanner?.totals.todayMinutes) },
              { label: "This Week", value: plannerLoading ? "--:--" : formatMinutes(ownPlanner?.totals.weekMinutes), color: "purple.500" },
              { label: "This Month", value: plannerLoading ? "--:--" : formatMinutes(ownPlanner?.totals.monthMinutes), color: "teal.500" },
            ]}
          />
        ) : (
        <SimpleGrid columns={3} spacing={{ base: 2, md: 3.5 }}>
          {[
            { label: "Today", fullLabel: "Today Logged", detail: "Current day entries", icon: FiClock, iconBg: "blue.500", testId: "planner-today-total", minutes: ownPlanner?.totals.todayMinutes },
            { label: "Week", fullLabel: "This Week Logged", detail: "Weekly timesheet total", icon: FiCalendar, iconBg: "purple.500", testId: "planner-week-total", minutes: ownPlanner?.totals.weekMinutes },
            { label: "Month", fullLabel: "This Month Logged", detail: "Period logged hours", icon: FiLayers, iconBg: "teal.500", testId: "planner-month-total", minutes: ownPlanner?.totals.monthMinutes },
          ].map((stat) => (
            <Box key={stat.label} bg={surface} borderWidth="1px" borderColor={border} borderRadius={{ base: "18px", md: "16px" }} p={{ base: 3, md: 4 }} boxShadow={t.cardShadow} minW={0}>
              <Flex justify="space-between" align={{ base: "center", sm: "start" }} gap={2} direction={{ base: "column-reverse", sm: "row" }}>
                <Box minW={0} w="full" textAlign={{ base: "center", sm: "left" }}>
                  <Text fontSize={{ base: "10px", sm: "11px" }} fontWeight="700" color={muted} textTransform="uppercase" letterSpacing="0.06em" noOfLines={1}>
                    <Box as="span" display={{ base: "inline", sm: "none" }}>{stat.label}</Box>
                    <Box as="span" display={{ base: "none", sm: "inline" }}>{stat.fullLabel}</Box>
                  </Text>
                  <Text mt={{ base: 0.5, sm: 1.5 }} fontSize={{ base: "16px", sm: "xl", md: "2xl" }} fontWeight="800" color={t.headingColor} lineHeight="1.1" sx={{ fontVariantNumeric: "tabular-nums" }} data-testid={stat.testId}>
                    {plannerLoading ? "--:--" : formatMinutes(stat.minutes)}
                  </Text>
                  <Text display={{ base: "none", sm: "block" }} mt={1.5} fontSize="xs" color={muted}>{stat.detail}</Text>
                </Box>
                <Flex boxSize={{ base: "28px", sm: "38px" }} borderRadius={{ base: "9px", sm: "12px" }} bg={stat.iconBg} color="white" align="center" justify="center" flexShrink={0}>
                  <Icon as={stat.icon} boxSize={{ base: 3.5, sm: 4 }} />
                </Flex>
              </Flex>
            </Box>
          ))}
        </SimpleGrid>
        )
      ) : null}

      <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" p={{ base: 3.5, md: 4 }} boxShadow={t.cardShadow}>
        <Stack spacing={3.5}>
          <Flex align="end" gap={2.5} flexWrap="wrap">
            <FormControl w={mobile && scope !== "mine" ? "calc(100% - 105px)" : { base: "100%", sm: "200px" }} minW={0}>
              <FormLabel fontSize="xs" fontWeight="700" color={muted} mb={1}>Calendar view</FormLabel>
              <Select aria-label="Calendar scope" size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} value={scope} onChange={(event) => changeScope(event.target.value as CalendarScope)}>
                {options.scopes.map((value) => <option key={value} value={value}>{scopeLabel[value]}</option>)}
              </Select>
            </FormControl>
            {mobile && scope !== "mine" && <Button size="sm" h="34px" borderRadius="full" borderColor={border} variant="outline" leftIcon={<FiFilter />} aria-expanded={filtersOpen} onClick={() => setFiltersOpen((value) => !value)}>Filters{[departmentId, teamId, officeLocationId, employee?.value].filter(Boolean).length ? ` (${[departmentId, teamId, officeLocationId, employee?.value].filter(Boolean).length})` : ""}</Button>}
            {scope !== "mine" && (!mobile || filtersOpen) && <>
              <FormControl w={{ base: "100%", sm: "190px" }}><FormLabel fontSize="xs" fontWeight="700" color={muted} mb={1}>Department</FormLabel><Select aria-label="Calendar department" size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} value={departmentId} onChange={(event) => { setDepartmentId(event.target.value); setTeamId(""); setEmployee(null); }}><option value="">All departments</option>{options.departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></FormControl>
              <FormControl w={{ base: "100%", sm: "190px" }}><FormLabel fontSize="xs" fontWeight="700" color={muted} mb={1}>Team</FormLabel><Select aria-label="Calendar team" size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} value={teamId} onChange={(event) => { setTeamId(event.target.value); setEmployee(null); }}><option value="">All teams</option>{teams.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></FormControl>
              <FormControl w={{ base: "100%", sm: "190px" }}><FormLabel fontSize="xs" fontWeight="700" color={muted} mb={1}>Location</FormLabel><Select aria-label="Calendar location" size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} value={officeLocationId} onChange={(event) => { setOfficeLocationId(event.target.value); setEmployee(null); }}><option value="">All locations</option>{options.locations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></FormControl>
              <FormControl flex="1" minW={{ base: 0, sm: "240px" }}><FormLabel fontSize="xs" fontWeight="700" color={muted} mb={1}>Employee</FormLabel><AsyncSelect key={`${scope}:${departmentId}:${teamId}:${officeLocationId}:${anchor}`} inputId="calendar-employee" aria-label="Calendar employee" isClearable defaultOptions loadOptions={loadEmployees} value={employee} onChange={(value) => setEmployee(value)} placeholder="Search employees" styles={{ control: (base) => ({ ...base, minHeight: 34, height: 34, borderRadius: 9999, backgroundColor: t.subtleSurfaceBg === "white" ? "white" : surface === "white" ? "#F8FAFC" : "#1E293B", borderColor: "inherit", fontSize: "0.875rem" }), valueContainer: (base) => ({ ...base, paddingTop: 0, paddingBottom: 0 }), menu: (base) => ({ ...base, zIndex: 20 }), input: (base) => ({ ...base, color: "inherit", margin: 0 }), singleValue: (base) => ({ ...base, color: "inherit" }) }} /></FormControl>
            </>}
          </Flex>
          <Flex justify="space-between" gap={3} align="center" flexWrap="wrap" pt={1} borderTopWidth="1px" borderColor={border}>
            <HStack flexWrap="wrap" spacing={2}>
              <Tooltip label="Previous period"><IconButton size="sm" h="34px" w="34px" borderRadius="full" borderColor={border} aria-label="Previous calendar period" icon={<FiChevronLeft />} variant="outline" isDisabled={!calendarReady} onClick={() => navigate(-1)} /></Tooltip>
              <Button size="sm" h="34px" borderRadius="full" borderColor={border} variant="outline" isDisabled={!calendarReady} onClick={() => setAnchor(serverToday || today())}>Today</Button>
              <Tooltip label="Next period"><IconButton size="sm" h="34px" w="34px" borderRadius="full" borderColor={border} aria-label="Next calendar period" icon={<FiChevronRight />} variant="outline" isDisabled={!calendarReady} onClick={() => navigate(1)} /></Tooltip>
              <Input aria-label="Calendar month" type="month" w="170px" size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} isDisabled={!calendarReady} value={anchor.slice(0, 7)} onChange={(event) => { if (/^\d{4}-\d{2}$/.test(event.target.value)) setAnchor(`${event.target.value}-01`); }} />
            </HStack>
            <HStack flexWrap="wrap" gap={2}>
              <Select aria-label="Calendar category" size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} w="165px" value={category} onChange={(event) => setCategory(event.target.value as PlannerCategory)}>
                <option value="all">All items</option>{scope === "mine" ? <option value="timesheet">Timesheets</option> : null}<option value="leave">Leave</option><option value="wfh">Work from home</option><option value="holiday">Holidays</option><option value="weekly_off">Weekly offs</option>
              </Select>
              <Checkbox id="calendar-include-pending" isChecked={includePending} onChange={(event) => setIncludePending(event.target.checked)}>Pending</Checkbox>
              {!mobile && (
                <HStack p={1} bg={t.subtleSurfaceBg} borderRadius="full" borderWidth="1px" borderColor={border} spacing={0.5}>
                  {(["month", "week", "agenda"] as const).map((value) => {
                    const active = mode === value;
                    return (
                      <Button
                        key={value}
                        size="xs"
                        borderRadius="full"
                        aria-pressed={active}
                        variant="ghost"
                        fontWeight={active ? "700" : "600"}
                        bg={active ? t.pillBg : "transparent"}
                        color={active ? t.pillColor : muted}
                        _hover={{ bg: active ? t.pillBg : t.hoverSurfaceBg }}
                        _active={{ bg: t.pillBg }}
                        onClick={() => setMode(value)}
                      >
                        {value.charAt(0).toUpperCase() + value.slice(1)}
                      </Button>
                    );
                  })}
                </HStack>
              )}
            </HStack>
          </Flex>
        </Stack>
      </Box>

      <Flex px={1} justify="space-between" align="center" flexWrap="wrap" gap={2}>
        <Text fontWeight="800" fontSize="md" color={t.headingColor}>{mode === "week" ? `${displayDate(range.fromDate)} - ${displayDate(range.toDate)}` : format(parseISO(anchor), "MMMM yyyy")}</Text>
        <HStack spacing={4} color={muted} fontSize="xs" flexWrap="wrap">
          <Text><Box as="span" display="inline-block" boxSize="8px" borderRadius="full" bg="blue.500" mr={1.5} />Leave</Text>
          <Text><Box as="span" display="inline-block" boxSize="8px" borderRadius="full" bg="teal.500" mr={1.5} />WFH</Text>
          <Text><Box as="span" display="inline-block" boxSize="8px" borderRadius="full" bg="pink.500" mr={1.5} />Holiday</Text>
          <Text><Box as="span" display="inline-block" boxSize="8px" borderRadius="full" bg="gray.400" mr={1.5} />Weekly off</Text>
        </HStack>
      </Flex>
      {error && <Alert status="error" borderRadius="14px"><AlertIcon /><AlertDescription>{error}</AlertDescription></Alert>}
      {initializationError && <Alert status="error" borderRadius="14px"><AlertIcon /><AlertDescription>{initializationError}</AlertDescription><Button ml="auto" size="xs" borderRadius="full" variant="outline" onClick={() => setInitializationAttempt((value) => value + 1)}>Retry</Button></Alert>}
      {options.scopeNotice && <Alert status="info" borderRadius="14px"><AlertIcon /><AlertDescription>{options.scopeNotice}</AlertDescription></Alert>}
      {plannerError && <Alert status="error" borderRadius="14px"><AlertIcon /><AlertDescription>{plannerError}</AlertDescription><Button ml="auto" size="xs" borderRadius="full" variant="outline" onClick={() => setRevision((r) => r + 1)}>Retry</Button></Alert>}
      {scope === "mine" ? <HStack fontSize="xs" color={muted} flexWrap="wrap" spacing={2} aria-label="Timesheet legend"><Text fontWeight="600">Timesheet:</Text><Badge borderRadius="full" px={2} colorScheme="blue">Draft</Badge><Badge borderRadius="full" px={2} colorScheme="red">Missing</Badge><Badge borderRadius="full" px={2} colorScheme="orange">Short hours</Badge><Badge borderRadius="full" px={2}>Not required</Badge></HStack> : null}
      {lookupError && scope !== "mine" && <Alert status="error" borderRadius="14px"><AlertIcon /><AlertDescription>{lookupError}</AlertDescription></Alert>}
      {!loading && (diagnostics.currentAssignmentFallbackEmployees > 0 || diagnostics.missingHistoryEmployees > 0) && (() => {
        const incompleteCount = diagnostics.currentAssignmentFallbackEmployees + diagnostics.missingHistoryEmployees;
        return (
          <Alert status="warning" borderRadius="14px">
            <AlertIcon />
            <AlertDescription fontSize="xs">
              Historical assignment data is incomplete for {incompleteCount} {incompleteCount === 1 ? "employee" : "employees"} in this view.
            </AlertDescription>
          </Alert>
        );
      })()}

      <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden" p={agenda ? { base: 3, md: 4 } : { base: 2, md: 3 }} minW={0}>
        {loading || plannerLoading ? <Skeleton h={{ base: "400px", md: "620px" }} borderRadius="14px" /> : !error && calendarReady && (agenda ? <Stack spacing={2.5}>
          {shownDays.length ? shownDays.map((day) => <Flex key={day.date} as="button" aria-label={`Open planner day ${day.date}`} textAlign="left" w="full" p={3.5} gap={4} align="start" onClick={() => onDay(day.date)} bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={border} _hover={{ borderColor: t.accentHex, bg: t.hoverSurfaceBg }} borderRadius="14px">
            <Box w="85px" flexShrink={0}><Text fontWeight="800" fontSize="sm" color={t.headingColor}>{format(parseISO(day.date), "EEE, d")}</Text><Text fontSize="xs" color={muted}>{format(parseISO(day.date), "MMM yyyy")}</Text></Box>
            <HStack flexWrap="wrap" gap={2} minW={0}>
              {category === "all" && day.shift && (
                <Text fontSize="xs" fontWeight="600">
                  {day.shift.name || "Shift"}: {day.shift.start} - {day.shift.end}
                  {day.shift.end < day.shift.start ? " (next day)" : ""}
                </Text>
              )}
              {category === "all" && !day.onLeave && !day.wfh && !day.pendingLeave && !day.pendingWfh && !day.weeklyOff && !day.holidays.length && scope !== "mine" ? <Text fontSize="xs" color={muted}>{day.employees} {day.employees === 1 ? "employee" : "employees"}</Text> : null}
              {scope === "mine" && (category === "all" || category === "timesheet") && timesheetDays.get(day.date) ? <Badge borderRadius="full" px={2.5} colorScheme={timesheetColors[timesheetDays.get(day.date)!.state]} textTransform="none">{timesheetLabels[timesheetDays.get(day.date)!.state]} | {formatMinutes(timesheetDays.get(day.date)!.loggedMinutes)}{timesheetDays.get(day.date)!.shortHours ? " | Short hours" : ""}{timesheetDays.get(day.date)!.hrExemption ? " | HR exemption" : ""}</Badge> : null}
              {(category === "all" || category === "leave") && day.onLeave > 0 && <Badge borderRadius="full" px={2.5} colorScheme="blue">{day.onLeave} on leave</Badge>}
              {(category === "all" || category === "wfh") && day.wfh > 0 && <Badge borderRadius="full" px={2.5} colorScheme="teal">{day.wfh} WFH</Badge>}
              {(category === "all" || category === "leave") && day.pendingLeave > 0 && <Badge borderRadius="full" px={2.5} colorScheme="yellow">{day.pendingLeave} pending leave</Badge>}
              {(category === "all" || category === "wfh") && day.pendingWfh > 0 && <Badge borderRadius="full" px={2.5} colorScheme="yellow">{day.pendingWfh} pending WFH</Badge>}
              {(category === "all" || category === "holiday") && day.holidays.map((holiday) => <Text key={`${holiday.name}:${holiday.type}:${holiday.isHalfDay}`} fontSize="xs" fontWeight="600" color="pink.500">{holiday.name}{holiday.type === "optional" ? " (optional)" : ""}{holiday.isHalfDay ? " (half day)" : ""}</Text>)}
              {(category === "all" || category === "weekly_off") && day.weeklyOff > 0 && <Badge borderRadius="full" px={2.5}>{day.weeklyOff} weekly off</Badge>}
            </HStack>
          </Flex>) : <Text py={12} textAlign="center" fontSize="sm" color={muted}>No calendar items in this period.</Text>}
        </Stack> : <Box minW={0}><CalendarGrid anchor={anchor} mode={mode === "week" ? "week" : "month"} days={days} category={category} timesheets={scope === "mine" ? timesheetDays : undefined} onDay={onDay} /></Box>)}
      </Box>
    </Stack>
    <CalendarDayDrawer date={selectedDate} initialCategory={dayCategory} initialPane={initialPane} params={params} canApplyForSelf={scope === "mine"} onClose={() => setSelectedDate(null)} onChanged={() => setRevision((value) => value + 1)} />
  </Box>;
}
export default observer(CalendarWorkspace);
export function CalendarLoading() { return <Box w="full" minW={0}><Skeleton h="650px" borderRadius="18px" /></Box>; }
