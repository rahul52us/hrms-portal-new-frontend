"use client";
import {
  Alert,
  AlertIcon,
  Badge,
  Box,
  Button,
  Divider,
  Flex,
  FormControl,
  FormLabel,
  HStack,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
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
  Tooltip,
  Tr,
} from "@chakra-ui/react";
import { useEffect, useMemo, useState } from "react";
import {
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiChevronUp,
  FiClock,
  FiDownload,
  FiList,
  FiRefreshCw,
  FiSearch,
  FiSliders,
  FiTable,
} from "react-icons/fi";
import { format } from "date-fns";
import stores from "@/app/store/stores";
import { observer } from "mobx-react-lite";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import AppSelect from "@/app/component/common/AppSelect/AppSelect";
import DashboardDrawer from "@/app/component/common/Drawer/DashboardDrawer";
import {
  V2PageHeader,
  useWorkspaceV2Tokens,
} from "@/app/component/common/WorkspaceV2Primitives";
import { formatMinutes, timesheetColors, timesheetLabels } from "../calendar/timesheetUi.utils";
import OperationsLookup from "./OperationsLookup";
import OperationsDayDrawer from "./OperationsDayDrawer";
import {
  Choice,
  DayRow,
  EffortRow,
  MonthRow,
  operationsExport,
  operationsOptions,
  operationsReport,
  ReportData,
  ReportView,
  Scope,
} from "./timesheetOperationsApi";

const labels: Record<Scope, string> = {
  organization: "Organization",
  reportees: "Direct reports",
  projects: "Managed projects",
};
const filterKinds = [
  "department",
  "team",
  "location",
  "employee",
  "manager",
  "project",
  "work_type",
] as const;
const filterKeys: Record<string, string> = {
  department: "departmentId",
  team: "teamId",
  location: "officeLocationId",
  employee: "employeeId",
  manager: "managerId",
  project: "projectId",
  work_type: "workTypeId",
};
const filterLabels: Record<string, string> = {
  department: "Department",
  team: "Team",
  location: "Location",
  employee: "Employee",
  manager: "Reporting manager",
  project: "Project",
  work_type: "Work type",
};
const statuses: Record<string, string> = {
  all: "All statuses",
  required: "Required",
  missing: "Missing",
  draft: "Draft",
  submitted: "Pending approval",
  approved: "Approved",
  returned: "Returned",
  rejected: "Rejected",
  not_required: "Not required",
  setup_incomplete: "Setup incomplete",
  short_hours: "Short hours",
  overdue: "Overdue",
  stale: "Changed context",
  upcoming: "Upcoming",
  exempt: "HR exemption",
};

function Workspace() {
  const t = useWorkspaceV2Tokens();
  const cardBg = t.surfaceBg;
  const border = t.borderColor;
  const muted = t.mutedColor;
  const labelColor = t.bodyColor;
  const head = t.tableHeadBg;
  const subtleBg = t.subtleSurfaceBg;
  const rowHoverBg = t.hoverSurfaceBg;

  const [options, setOptions] = useState<{ scopes: Scope[]; canExport: boolean } | null>(null),
    [scope, setScope] = useState<Scope>("organization"),
    [view, setView] = useState<ReportView>("register");
  const [date, setDate] = useState(() => format(new Date(), "yyyy-MM-dd")),
    [month, setMonth] = useState(() => format(new Date(), "yyyy-MM"));
  const [from, setFrom] = useState(() => format(new Date(), "yyyy-MM-01")),
    [to, setTo] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [search, setSearch] = useState(""),
    [query, setQuery] = useState(""),
    [status, setStatus] = useState("all"),
    [filters, setFilters] = useState<Record<string, Choice | null>>({}),
    [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1),
    [limit, setLimit] = useState(25),
    [revision, setRevision] = useState(0),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [result, setResult] = useState<ReportData | null>(null),
    [exportFormat, setExportFormat] = useState("csv"),
    [exporting, setExporting] = useState(false),
    [exportError, setExportError] = useState("");
  const [day, setDay] = useState<{ employeeId: string; date: string } | null>(null),
    [monthlyDetail, setMonthlyDetail] = useState<MonthRow | null>(null);
  const [viewMode, setViewMode] = useState<"table" | "compact">("table");
  const ready = stores.auth.sessionReady && Boolean(stores.auth.user),
    actorId = stores.auth.user?._id;

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setOptions(null);
    operationsOptions(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setOptions(data);
          setScope(data.scopes[0]);
          if (data.scopes[0] === "projects") setView("effort");
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(
            getApiErrorMessage(err?.response?.data || err, "Timesheet access is not available")
          );
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [ready, actorId]);

  const params = useMemo(() => {
    const values: Record<string, any> = {
      scope,
      page,
      limit,
      search: scope === "projects" ? undefined : query,
    };
    if (view === "register") {
      values.date = date;
      values.status = status;
    } else if (view === "monthly") values.month = month;
    else {
      values.from = from;
      values.to = to;
      values.status = ["all", "draft", "submitted", "approved", "returned", "rejected"].includes(
        status
      )
        ? status
        : "all";
    }
    for (const kind of filterKinds)
      if (
        filters[kind] &&
        !(view === "monthly" && ["project", "work_type"].includes(kind)) &&
        !(scope === "projects" && !["project", "work_type"].includes(kind))
      )
        values[filterKeys[kind]] = filters[kind]!._id;
    return values;
  }, [scope, view, page, limit, query, date, month, status, from, to, filters]);

  useEffect(() => {
    if (!options || !options.scopes.includes(scope)) return;
    if (scope === "projects" && view !== "effort") return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setResult(null);
    operationsReport(view, params, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult(data);
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setError(getApiErrorMessage(err?.response?.data || err, "Could not load timesheets"));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [options, scope, view, params, revision]);

  const chooseView = (value: ReportView) => {
    setResult(null);
    setLoading(true);
    setView(value);
    setPage(1);
    setStatus("all");
    setDay(null);
    setMonthlyDetail(null);
  };

  const changeFilter = (kind: string, value: Choice | null) => {
    setFilters((old) => ({
      ...old,
      [kind]: value,
      ...(kind === "department" ? { team: null } : {}),
      ...(kind === "project" ? { work_type: null } : {}),
    }));
    setPage(1);
  };

  const lookupParams = (kind: string) => {
    const values = {
      ...params,
      date: view === "register" ? date : view === "monthly" ? `${month}-01` : to,
      status: "all",
      search: undefined,
      page: undefined,
      limit: undefined,
    };
    delete values[filterKeys[kind]];
    return values;
  };

  async function download() {
    if (exporting) return;
    setExporting(true);
    setExportError("");
    try {
      const blob = await operationsExport(view, exportFormat, params),
        url = URL.createObjectURL(blob),
        anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `timesheets-${view}-${view === "monthly" ? month : view === "effort" ? from : date}.${exportFormat}`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setExportError(
        getApiErrorMessage(err?.response?.data || err, err?.message || "Could not export timesheets")
      );
    } finally {
      setExporting(false);
    }
  }

  const summary = result?.summary || {},
    total = result?.pagination.total || 0,
    pages = result?.pagination.totalPages || 1;
  const columns =
    view === "effort"
      ? ["Project / work type", "Employees", "Employee-days", "Logged", "Approved"]
      : view === "monthly"
        ? [
            "Employee",
            "Required",
            "Logged",
            "Approved",
            "Shortfall",
            "Missing",
            "Pending",
            "Setup",
            "",
          ]
        : ["Employee", "Department / team", "Required", "Daily logged", "Shortfall", "Status", ""];

  const summaryMetrics =
    view === "effort"
      ? [
          ["Logged", formatMinutes(summary.loggedMinutes)],
          ["Approved", formatMinutes(summary.approvedMinutes)],
          ["Employee-days", summary.employeeDays],
          ["Work groups", summary.rows],
        ]
      : [
          ["Required", formatMinutes(summary.requiredMinutes)],
          ["Logged", formatMinutes(summary.loggedMinutes)],
          ["Shortfall", formatMinutes(summary.shortfallMinutes)],
          ["Missing", summary.missing],
          ["Pending", summary.submitted],
          ["Setup issues", summary.setup_incomplete],
        ];

  const renderStatusBadges = (row: DayRow) => (
    <Flex gap={1.5} wrap="wrap" align="center">
      <Badge colorScheme={timesheetColors[row.state]} borderRadius="full" px={2.5} py={0.5}>
        {timesheetLabels[row.state]}
      </Badge>
      {row.shortHours ? (
        <Badge colorScheme="orange" borderRadius="full" px={2.5} py={0.5}>
          Short hours
        </Badge>
      ) : null}
      {row.overdue ? (
        <Badge colorScheme="red" borderRadius="full" px={2.5} py={0.5}>
          Overdue
        </Badge>
      ) : null}
      {row.stale ? (
        <Badge colorScheme="orange" borderRadius="full" px={2.5} py={0.5}>
          Changed context
        </Badge>
      ) : null}
      {row.hrExemption ? (
        <Badge colorScheme="teal" borderRadius="full" px={2.5} py={0.5}>
          HR exemption
        </Badge>
      ) : null}
      {row.deadlineExtended ? (
        <Badge colorScheme="blue" borderRadius="full" px={2.5} py={0.5}>
          Deadline extended
        </Badge>
      ) : null}
    </Flex>
  );

  return (
    <Box minW={0} w="full">
      <Stack spacing={{ base: 3, md: 3.5 }} maxW="1520px" mx="auto">
        <V2PageHeader
          eyebrow="Time Tracking"
          titlePrefix="Timesheet"
          titleHighlight="Operations"
          subtitle="Track daily logs, monthly summaries, and project effort across your scope."
          icon={FiClock}
          actions={
            <Flex gap={2} align="center" wrap="wrap" w={{ base: "full", sm: "auto" }}>
              <Tooltip label="Refresh timesheets" hasArrow>
                <IconButton
                  aria-label="Refresh timesheets"
                  icon={<FiRefreshCw />}
                  variant="outline"
                  borderColor={border}
                  bg={cardBg}
                  borderRadius="full"
                  h="36px"
                  w="36px"
                  isDisabled={!options}
                  isLoading={loading && Boolean(options)}
                  onClick={() => setRevision((r) => r + 1)}
                />
              </Tooltip>
              {options?.canExport ? (
                <HStack spacing={2} flex={{ base: "1", sm: "initial" }}>
                  <AppSelect
                    aria-label="Timesheet export format"
                    w={{ base: "full", sm: "104px" }}
                    h="36px"
                    borderRadius="full"
                    value={exportFormat}
                    onChange={(e) => setExportFormat(e.target.value)}
                  >
                    <option value="csv">CSV</option>
                    <option value="xlsx">XLSX</option>
                  </AppSelect>
                  <Tooltip
                    label={
                      total > 5000 ? "Narrow filters to at most 5,000 rows" : "Export filtered report"
                    }
                    hasArrow
                  >
                    <Button
                      aria-label="Export timesheet report"
                      leftIcon={<FiDownload />}
                      colorScheme="blue"
                      bgGradient={`linear(to-r, ${t.accentHex}, #7C3AED)`}
                      color="white"
                      borderRadius="full"
                      h="36px"
                      px={4}
                      size="sm"
                      isLoading={exporting}
                      isDisabled={loading || !result || !total || total > 5000}
                      onClick={download}
                    >
                      Export
                    </Button>
                  </Tooltip>
                </HStack>
              ) : null}
            </Flex>
          }
        />

        {options ? (
          <Box
            bg={cardBg}
            borderWidth="1px"
            borderColor={border}
            borderRadius="18px"
            p={{ base: 4, md: 5 }}
            boxShadow={t.cardShadow}
          >
            <Stack spacing={4}>
              <SimpleGrid columns={{ base: 1, sm: 2, lg: view === "effort" ? 4 : 3 }} spacing={3.5} alignItems="end">
                <FormControl minW={0}>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} mb={1.5}>
                    Scope
                  </FormLabel>
                  <AppSelect
                    aria-label="Timesheet scope"
                    value={scope}
                    h="40px"
                    onChange={(e) => {
                      const nextScope = e.target.value as Scope;
                      setResult(null);
                      setLoading(true);
                      setScope(nextScope);
                      setFilters({});
                      setSearch("");
                      setQuery("");
                      setStatus("all");
                      setPage(1);
                      if (nextScope === "projects") setView("effort");
                    }}
                  >
                    {options.scopes.map((s) => (
                      <option key={s} value={s}>
                        {labels[s]}
                      </option>
                    ))}
                  </AppSelect>
                </FormControl>

                <FormControl minW={0}>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} mb={1.5}>
                    Report
                  </FormLabel>
                  <AppSelect
                    aria-label="Timesheet report"
                    value={view}
                    h="40px"
                    onChange={(e) => chooseView(e.target.value as ReportView)}
                  >
                    {scope !== "projects" ? (
                      <>
                        <option value="register">Daily register</option>
                        <option value="monthly">Monthly summary</option>
                      </>
                    ) : null}
                    <option value="effort">Project effort</option>
                  </AppSelect>
                </FormControl>

                {view === "monthly" ? (
                  <FormControl minW={0}>
                    <FormLabel fontSize="xs" fontWeight="700" color={labelColor} mb={1.5}>
                      Month
                    </FormLabel>
                    <Input
                      aria-label="Timesheet month"
                      type="month"
                      h="40px"
                      borderRadius="xl"
                      value={month}
                      onChange={(e) => {
                        if (e.target.value) {
                          setMonth(e.target.value);
                          setPage(1);
                        }
                      }}
                    />
                  </FormControl>
                ) : view === "register" ? (
                  <FormControl minW={0}>
                    <FormLabel fontSize="xs" fontWeight="700" color={labelColor} mb={1.5}>
                      Work date
                    </FormLabel>
                    <Input
                      aria-label="Timesheet work date"
                      type="date"
                      h="40px"
                      borderRadius="xl"
                      value={date}
                      onChange={(e) => {
                        if (e.target.value) {
                          setDate(e.target.value);
                          setPage(1);
                        }
                      }}
                    />
                  </FormControl>
                ) : (
                  <>
                    {[
                      ["From", from, setFrom],
                      ["To", to, setTo],
                    ].map(([label, value, setter]) => (
                      <FormControl key={label as string} minW={0}>
                        <FormLabel fontSize="xs" fontWeight="700" color={labelColor} mb={1.5}>
                          {label as string}
                        </FormLabel>
                        <Input
                          aria-label={`Timesheet ${String(label).toLowerCase()} date`}
                          type="date"
                          h="40px"
                          borderRadius="xl"
                          value={value as string}
                          onChange={(e) => {
                            if (e.target.value) {
                              (setter as (value: string) => void)(e.target.value);
                              setPage(1);
                            }
                          }}
                        />
                      </FormControl>
                    ))}
                  </>
                )}
              </SimpleGrid>

              <Divider borderColor={border} />

              {(() => {
                const activeAdvancedCount =
                  Object.values(filters).filter(Boolean).length +
                  (view !== "monthly" && status !== "all" ? 1 : 0);
                return (
                  <>
                    <Flex
                      display={{ base: "flex", lg: "none" }}
                      direction={{ base: "column", sm: "row" }}
                      gap={3}
                      align={{ base: "stretch", sm: "flex-end" }}
                    >
                      {scope !== "projects" ? (
                        <FormControl minW={0} flex={1}>
                          <FormLabel fontSize="xs" fontWeight="700" color={labelColor} mb={1.5}>
                            Employee search
                          </FormLabel>
                          <InputGroup>
                            <InputLeftElement pointerEvents="none" h="40px">
                              <Icon as={FiSearch} color={muted} boxSize={4} />
                            </InputLeftElement>
                            <Input
                              aria-label="Timesheet employee search"
                              placeholder="Name or employee code"
                              h="40px"
                              borderRadius="xl"
                              value={search}
                              onChange={(e) => setSearch(e.target.value)}
                            />
                          </InputGroup>
                        </FormControl>
                      ) : null}
                      <Button
                        size="md"
                        h="40px"
                        variant={filtersOpen ? "solid" : "outline"}
                        colorScheme={filtersOpen || activeAdvancedCount > 0 ? "blue" : "gray"}
                        borderRadius="xl"
                        leftIcon={<FiSliders />}
                        rightIcon={filtersOpen ? <FiChevronUp /> : <FiChevronDown />}
                        flexShrink={0}
                        onClick={() => setFiltersOpen((prev) => !prev)}
                      >
                        <HStack spacing={2}>
                          <Text fontSize="sm">More filters</Text>
                          {activeAdvancedCount > 0 ? (
                            <Badge
                              colorScheme="blue"
                              variant={filtersOpen ? "subtle" : "solid"}
                              borderRadius="full"
                              px={1.5}
                              fontSize="10px"
                            >
                              {activeAdvancedCount}
                            </Badge>
                          ) : null}
                        </HStack>
                      </Button>
                    </Flex>

                    <SimpleGrid
                      display={{ base: filtersOpen ? "grid" : "none", lg: "grid" }}
                      columns={{ base: 1, sm: 2, lg: 3, xl: 4 }}
                      spacing={3.5}
                    >
                      {scope !== "projects" ? (
                        <FormControl minW={0} display={{ base: "none", lg: "block" }}>
                          <FormLabel fontSize="xs" fontWeight="700" color={labelColor} mb={1.5}>
                            Employee search
                          </FormLabel>
                          <InputGroup>
                            <InputLeftElement pointerEvents="none" h="40px">
                              <Icon as={FiSearch} color={muted} boxSize={4} />
                            </InputLeftElement>
                            <Input
                              aria-label="Timesheet employee search desktop"
                              placeholder="Name or employee code"
                              h="40px"
                              borderRadius="xl"
                              value={search}
                              onChange={(e) => setSearch(e.target.value)}
                            />
                          </InputGroup>
                        </FormControl>
                      ) : null}

                      {filterKinds
                        .filter(
                          (kind) =>
                            !(scope === "projects" && !["project", "work_type"].includes(kind)) &&
                            !(view === "monthly" && ["project", "work_type"].includes(kind)) &&
                            !(scope === "reportees" && kind === "manager")
                        )
                        .map((kind) => (
                          <FormControl key={kind} minW={0}>
                            <FormLabel
                              htmlFor={`timesheet-filter-${kind}`}
                              fontSize="xs"
                              fontWeight="700"
                              color={labelColor}
                              mb={1.5}
                            >
                              {filterLabels[kind]}
                            </FormLabel>
                            <OperationsLookup
                              kind={kind}
                              label={filterLabels[kind]}
                              params={lookupParams(kind)}
                              value={filters[kind] || null}
                              onChange={(value) => changeFilter(kind, value)}
                              disabled={kind === "work_type" && !filters.project}
                            />
                          </FormControl>
                        ))}

                      {view !== "monthly" ? (
                        <FormControl minW={0}>
                          <FormLabel fontSize="xs" fontWeight="700" color={labelColor} mb={1.5}>
                            Status
                          </FormLabel>
                          <AppSelect
                            aria-label="Timesheet status"
                            h="40px"
                            value={
                              view === "effort" &&
                              !["all", "draft", "submitted", "approved", "returned", "rejected"].includes(
                                status
                              )
                                ? "all"
                                : status
                            }
                            onChange={(e) => {
                              setStatus(e.target.value);
                              setPage(1);
                            }}
                          >
                            {Object.entries(statuses)
                              .filter(
                                ([key]) =>
                                  view !== "effort" ||
                                  ["all", "draft", "submitted", "approved", "returned", "rejected"].includes(
                                    key
                                  )
                              )
                              .map(([key, label]) => (
                                <option key={key} value={key}>
                                  {label}
                                </option>
                              ))}
                          </AppSelect>
                        </FormControl>
                      ) : null}
                    </SimpleGrid>
                  </>
                );
              })()}

              {result ? (
                <>
                  <Divider borderColor={t.subtleBorderColor} />
                  <Box>
                    <Text
                      fontSize="10px"
                      fontWeight="800"
                      textTransform="uppercase"
                      letterSpacing="0.08em"
                      color={muted}
                      mb={2.5}
                    >
                      {result.summaryScope === "page" ? "Page totals" : "Filtered totals"}
                    </Text>
                    <SimpleGrid columns={{ base: 2, sm: 3, xl: 6 }} spacing={2.5}>
                      {summaryMetrics.map(([label, value]) => (
                        <Box
                          key={label as string}
                          bg={subtleBg}
                          borderWidth="1px"
                          borderColor={t.subtleBorderColor}
                          borderRadius="14px"
                          px={3.5}
                          py={2.5}
                        >
                          <Text fontSize="10px" textTransform="uppercase" letterSpacing="0.06em" color={muted} fontWeight="800" noOfLines={1}>
                            {label}
                          </Text>
                          <Text fontSize={{ base: "md", md: "lg" }} fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                            {value ?? 0}
                          </Text>
                        </Box>
                      ))}
                    </SimpleGrid>
                  </Box>
                </>
              ) : null}
            </Stack>
          </Box>
        ) : null}

        {error ? (
          <Alert status="error" borderRadius="xl">
            <AlertIcon />
            {error}
          </Alert>
        ) : null}
        {exportError ? (
          <Alert status="error" borderRadius="xl">
            <AlertIcon />
            {exportError}
          </Alert>
        ) : null}

        {loading ? (
          <Skeleton h="350px" borderRadius="18px" />
        ) : result ? (
          <Box
            minW={0}
            bg={cardBg}
            borderWidth="1px"
            borderColor={border}
            borderRadius="18px"
            overflow="hidden"
            boxShadow={t.cardShadow}
          >
            {/* Unified Table / Compact View Toolbar (Super Admin Parity) */}
            <Flex
              px={{ base: 4, md: 5 }}
              py={3}
              borderBottomWidth="1px"
              borderColor={border}
              justify="space-between"
              align="center"
              gap={3}
              wrap="wrap"
            >
              <HStack spacing={2}>
                <Text fontSize="xs" fontWeight="800" color={t.headingColor} textTransform="uppercase" letterSpacing="0.06em">
                  {view === "monthly" ? "Monthly Summary" : view === "effort" ? "Project Effort" : "Daily Register"}
                </Text>
                <Badge bg={t.pillBg} color={t.pillColor} borderRadius="full" px={2.5} py={0.5} fontSize="11px" fontWeight="700">
                  {total} {view === "monthly" ? "employees" : view === "effort" ? "groups" : "rows"}
                </Badge>
              </HStack>
              <HStack
                display={{ base: "none", lg: "flex" }}
                spacing={1}
                bg={subtleBg}
                p={1}
                borderRadius="full"
                borderWidth="1px"
                borderColor={border}
              >
                <Button
                  size="xs"
                  h="26px"
                  borderRadius="full"
                  px={3}
                  leftIcon={<FiTable />}
                  variant={viewMode === "table" ? "solid" : "ghost"}
                  colorScheme={viewMode === "table" ? "blue" : "gray"}
                  onClick={() => setViewMode("table")}
                >
                  Table
                </Button>
                <Button
                  size="xs"
                  h="26px"
                  borderRadius="full"
                  px={3}
                  leftIcon={<FiList />}
                  variant={viewMode === "compact" ? "solid" : "ghost"}
                  colorScheme={viewMode === "compact" ? "blue" : "gray"}
                  onClick={() => setViewMode("compact")}
                >
                  Compact
                </Button>
              </HStack>
            </Flex>

            {/* Desktop Table View */}
            {viewMode === "table" && (
            <Box display={{ base: "none", lg: "block" }}>
              <TableContainer overflowX="auto" className="customScrollBar">
                <Table size="sm" variant="simple">
                  <Thead bg={head}>
                    <Tr>
                      {columns.map((label, index) => (
                        <Th
                          key={`${label}:${index}`}
                          whiteSpace="nowrap"
                          py={3.5}
                          px={4}
                          fontSize="xs"
                          letterSpacing="wider"
                        >
                          {label}
                        </Th>
                      ))}
                    </Tr>
                  </Thead>
                  <Tbody>
                    {view === "register"
                      ? (result.data as DayRow[]).map((row) => (
                          <Tr
                            key={`${row.employee._id}:${row.attendanceDate}`}
                            _hover={{ bg: rowHoverBg }}
                            transition="background 0.15s ease"
                          >
                            <Td py={3} px={4}>
                              <Text
                                fontWeight="700"
                                maxW="230px"
                                whiteSpace="normal"
                                overflowWrap="anywhere"
                              >
                                {row.employee.name}
                              </Text>
                              <Text fontSize="xs" color={muted}>
                                {row.employee.code}
                              </Text>
                            </Td>
                            <Td py={3} px={4}>
                              <Text fontWeight="500">
                                {row.organization.departmentNameSnapshot || "Not assigned"}
                              </Text>
                              <Text fontSize="xs" color={muted}>
                                {[
                                  row.organization.teamNameSnapshot,
                                  row.organization.officeLocationNameSnapshot,
                                ]
                                  .filter(Boolean)
                                  .join(" | ")}
                              </Text>
                            </Td>
                            <Td py={3} px={4} whiteSpace="nowrap">
                              {formatMinutes(row.requiredMinutes)}
                            </Td>
                            <Td py={3} px={4} whiteSpace="nowrap">
                              {formatMinutes(row.loggedMinutes)}
                            </Td>
                            <Td py={3} px={4} whiteSpace="nowrap">
                              {formatMinutes(row.shortfallMinutes)}
                            </Td>
                            <Td py={3} px={4}>{renderStatusBadges(row)}</Td>
                            <Td py={3} px={4} textAlign="right" whiteSpace="nowrap">
                              <Button
                                size="sm"
                                variant="outline"
                                borderRadius="lg"
                                onClick={() =>
                                  setDay({ employeeId: row.employee._id, date: row.attendanceDate })
                                }
                              >
                                View day
                              </Button>
                            </Td>
                          </Tr>
                        ))
                      : view === "monthly"
                        ? (result.data as MonthRow[]).map((row) => (
                            <Tr
                              key={row.employee._id}
                              _hover={{ bg: rowHoverBg }}
                              transition="background 0.15s ease"
                            >
                              <Td py={3} px={4}>
                                <Text fontWeight="700" maxW="230px" whiteSpace="normal">
                                  {row.employee.name}
                                </Text>
                                <Text fontSize="xs" color={muted}>
                                  {row.employee.code}
                                </Text>
                              </Td>
                              {[
                                row.requiredMinutes,
                                row.loggedMinutes,
                                row.approvedMinutes,
                                row.shortfallMinutes,
                              ].map((minutes, i) => (
                                <Td key={i} py={3} px={4} whiteSpace="nowrap">
                                  {formatMinutes(minutes)}
                                </Td>
                              ))}
                              <Td py={3} px={4}>{row.missing}</Td>
                              <Td py={3} px={4}>{row.submitted}</Td>
                              <Td py={3} px={4}>{row.setup_incomplete}</Td>
                              <Td py={3} px={4} textAlign="right" whiteSpace="nowrap">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  borderRadius="lg"
                                  onClick={() => setMonthlyDetail(row)}
                                >
                                  View month
                                </Button>
                              </Td>
                            </Tr>
                          ))
                        : (result.data as EffortRow[]).map((row, idx) => (
                            <Tr
                              key={`${row.projectId ?? "p"}:${row.workTypeId ?? "w"}:${idx}`}
                              _hover={{ bg: rowHoverBg }}
                              transition="background 0.15s ease"
                            >
                              <Td py={3} px={4}>
                                <Text fontWeight="700" whiteSpace="normal">
                                  {row.projectName}
                                </Text>
                                <Text fontSize="xs" color={muted}>
                                  {row.workTypeName}
                                </Text>
                              </Td>
                              <Td py={3} px={4}>{row.employees}</Td>
                              <Td py={3} px={4}>{row.employeeDays}</Td>
                              <Td py={3} px={4} whiteSpace="nowrap">
                                {formatMinutes(row.loggedMinutes)}
                              </Td>
                              <Td py={3} px={4} whiteSpace="nowrap">
                                {formatMinutes(row.approvedMinutes)}
                              </Td>
                            </Tr>
                          ))}
                    {!result.data.length ? (
                      <Tr>
                        <Td colSpan={columns.length}>
                          <Text py={10} textAlign="center" color={muted}>
                            No timesheets match these filters.
                          </Text>
                        </Td>
                      </Tr>
                    ) : null}
                  </Tbody>
                </Table>
              </TableContainer>
            </Box>
            )}

            {/* Compact Card View (Desktop when Compact selected, plus Mobile/Tablet cards) */}
            <Box display={viewMode === "compact" ? "block" : { base: "block", lg: "none" }} p={{ base: 3, lg: 4 }}>
              {!result.data.length ? (
                <Text py={8} textAlign="center" color={muted} fontSize="sm">
                  No timesheets match these filters.
                </Text>
              ) : view === "register" ? (
                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3}>
                  {(result.data as DayRow[]).map((row) => (
                    <Box
                      key={`${row.employee._id}:${row.attendanceDate}`}
                      borderWidth="1px"
                      borderColor={border}
                      borderRadius="xl"
                      p={3.5}
                      bg={subtleBg}
                    >
                      <Flex justify="space-between" align="flex-start" gap={2} mb={2}>
                        <Box minW={0}>
                          <Text fontWeight="700" fontSize="sm" noOfLines={1}>
                            {row.employee.name}
                          </Text>
                          <Text fontSize="xs" color={muted}>
                            {row.employee.code}
                          </Text>
                        </Box>
                        <Badge
                          colorScheme={timesheetColors[row.state]}
                          borderRadius="full"
                          px={2.5}
                          py={0.5}
                          flexShrink={0}
                        >
                          {timesheetLabels[row.state]}
                        </Badge>
                      </Flex>
                      <Text fontSize="xs" color={muted} mb={2.5} noOfLines={2}>
                        {row.organization.departmentNameSnapshot || "Not assigned"}
                        {[
                          row.organization.teamNameSnapshot,
                          row.organization.officeLocationNameSnapshot,
                        ]
                          .filter(Boolean)
                          .join(" | ")
                          ? ` • ${[
                              row.organization.teamNameSnapshot,
                              row.organization.officeLocationNameSnapshot,
                            ]
                              .filter(Boolean)
                              .join(" | ")}`
                          : ""}
                      </Text>
                      <SimpleGrid columns={3} spacing={2} mb={3}>
                        <Box>
                          <Text fontSize="10px" textTransform="uppercase" color={muted}>
                            Required
                          </Text>
                          <Text fontSize="xs" fontWeight="700">
                            {formatMinutes(row.requiredMinutes)}
                          </Text>
                        </Box>
                        <Box>
                          <Text fontSize="10px" textTransform="uppercase" color={muted}>
                            Logged
                          </Text>
                          <Text fontSize="xs" fontWeight="700">
                            {formatMinutes(row.loggedMinutes)}
                          </Text>
                        </Box>
                        <Box>
                          <Text fontSize="10px" textTransform="uppercase" color={muted}>
                            Shortfall
                          </Text>
                          <Text fontSize="xs" fontWeight="700">
                            {formatMinutes(row.shortfallMinutes)}
                          </Text>
                        </Box>
                      </SimpleGrid>
                      {row.shortHours ||
                      row.overdue ||
                      row.stale ||
                      row.hrExemption ||
                      row.deadlineExtended ? (
                        <Box mb={3}>{renderStatusBadges(row)}</Box>
                      ) : null}
                      <Button
                        size="sm"
                        w="full"
                        variant="outline"
                        borderRadius="lg"
                        onClick={() =>
                          setDay({ employeeId: row.employee._id, date: row.attendanceDate })
                        }
                      >
                        View day
                      </Button>
                    </Box>
                  ))}
                </SimpleGrid>
              ) : view === "monthly" ? (
                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3}>
                  {(result.data as MonthRow[]).map((row) => (
                    <Box
                      key={row.employee._id}
                      borderWidth="1px"
                      borderColor={border}
                      borderRadius="xl"
                      p={3.5}
                      bg={subtleBg}
                    >
                      <Text fontWeight="700" fontSize="sm">
                        {row.employee.name}
                      </Text>
                      <Text fontSize="xs" color={muted} mb={2.5}>
                        {row.employee.code}
                      </Text>
                      <SimpleGrid columns={2} spacing={2} mb={3}>
                        <Box>
                          <Text fontSize="10px" color={muted}>
                            Required / Logged
                          </Text>
                          <Text fontSize="xs" fontWeight="700">
                            {formatMinutes(row.requiredMinutes)} / {formatMinutes(row.loggedMinutes)}
                          </Text>
                        </Box>
                        <Box>
                          <Text fontSize="10px" color={muted}>
                            Approved / Shortfall
                          </Text>
                          <Text fontSize="xs" fontWeight="700">
                            {formatMinutes(row.approvedMinutes)} /{" "}
                            {formatMinutes(row.shortfallMinutes)}
                          </Text>
                        </Box>
                      </SimpleGrid>
                      <Button
                        size="sm"
                        w="full"
                        variant="outline"
                        borderRadius="lg"
                        onClick={() => setMonthlyDetail(row)}
                      >
                        View month
                      </Button>
                    </Box>
                  ))}
                </SimpleGrid>
              ) : (
                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3}>
                  {(result.data as EffortRow[]).map((row, idx) => (
                    <Box
                      key={`${row.projectId ?? "p"}:${row.workTypeId ?? "w"}:${idx}`}
                      borderWidth="1px"
                      borderColor={border}
                      borderRadius="xl"
                      p={3.5}
                      bg={subtleBg}
                    >
                      <Text fontWeight="700" fontSize="sm">
                        {row.projectName}
                      </Text>
                      <Text fontSize="xs" color={muted} mb={2.5}>
                        {row.workTypeName}
                      </Text>
                      <SimpleGrid columns={2} spacing={2}>
                        <Box>
                          <Text fontSize="10px" color={muted}>
                            Employees / Days
                          </Text>
                          <Text fontSize="xs" fontWeight="700">
                            {row.employees} / {row.employeeDays}
                          </Text>
                        </Box>
                        <Box>
                          <Text fontSize="10px" color={muted}>
                            Logged / Approved
                          </Text>
                          <Text fontSize="xs" fontWeight="700">
                            {formatMinutes(row.loggedMinutes)} / {formatMinutes(row.approvedMinutes)}
                          </Text>
                        </Box>
                      </SimpleGrid>
                    </Box>
                  ))}
                </SimpleGrid>
              )}
            </Box>

            <Divider borderColor={border} />
            <Flex
              px={{ base: 3.5, md: 4 }}
              py={3}
              justify="space-between"
              align="center"
              gap={3}
              wrap="wrap"
            >
              <Text fontSize="sm" color={muted} fontWeight="500">
                {total}{" "}
                {view === "monthly"
                  ? "employees"
                  : view === "effort"
                    ? "work groups"
                    : "employee-days"}
              </Text>
              <HStack spacing={2}>
                <AppSelect
                  aria-label="Timesheet page size"
                  value={limit}
                  w="88px"
                  size="sm"
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  {[10, 25, 50, 100].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </AppSelect>
                <Tooltip label="Previous page" hasArrow>
                  <IconButton
                    aria-label="Previous timesheet page"
                    icon={<FiChevronLeft />}
                    size="sm"
                    variant="outline"
                    borderRadius="lg"
                    isDisabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  />
                </Tooltip>
                <Text fontSize="sm" fontWeight="600" minW="40px" textAlign="center">
                  {page}/{pages}
                </Text>
                <Tooltip label="Next page" hasArrow>
                  <IconButton
                    aria-label="Next timesheet page"
                    icon={<FiChevronRight />}
                    size="sm"
                    variant="outline"
                    borderRadius="lg"
                    isDisabled={page >= pages}
                    onClick={() => setPage((p) => p + 1)}
                  />
                </Tooltip>
              </HStack>
            </Flex>
          </Box>
        ) : null}
      </Stack>

      {monthlyDetail ? (
        <DashboardDrawer
          isOpen={!day}
          onClose={() => setMonthlyDetail(null)}
          titlePrefix={monthlyDetail.employee.name}
          titleSuffix={month}
          maxW={{ base: "100%", md: "720px" }}
        >
          <Stack spacing={0}>
            {monthlyDetail.days.map((row) => (
              <Flex
                key={row.attendanceDate}
                py={3}
                borderBottomWidth="1px"
                align={{ base: "flex-start", sm: "center" }}
                direction={{ base: "column", sm: "row" }}
                justify="space-between"
                gap={3}
              >
                <Box>
                  <HStack spacing={2} flexWrap="wrap">
                    <Text fontWeight="600">{row.attendanceDate}</Text>
                    <Badge colorScheme={timesheetColors[row.state]}>
                      {timesheetLabels[row.state]}
                    </Badge>
                  </HStack>
                  <Text fontSize="sm" mt={1}>
                    {formatMinutes(row.loggedMinutes)} / {formatMinutes(row.requiredMinutes)} logged
                  </Text>
                </Box>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setDay({ employeeId: monthlyDetail.employee._id, date: row.attendanceDate })
                  }
                >
                  View day
                </Button>
              </Flex>
            ))}
          </Stack>
        </DashboardDrawer>
      ) : null}

      {day ? (
        <OperationsDayDrawer
          employeeId={day.employeeId}
          date={day.date}
          scope={scope}
          onClose={() => setDay(null)}
          onChanged={() => setRevision((r) => r + 1)}
        />
      ) : null}
    </Box>
  );
}

export default observer(Workspace);
