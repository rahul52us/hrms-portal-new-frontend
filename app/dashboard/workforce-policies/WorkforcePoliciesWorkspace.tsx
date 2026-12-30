"use client";

import PermissionGate from "@/app/component/common/PermissionGate";
import { formatPolicyDate } from "@/app/config/utils/policyDates";
import { useWorkspaceV2Tokens, V2PageHeader, V2StatCard } from "@/app/component/common/WorkspaceV2Primitives";
import { HrMobileKpiStrip } from "@/app/component/hradmin/mobile/HrModuleMobilePrimitives";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import { departmentStore } from "@/app/store/departmentStore/departmentStore";
import { locationStore } from "@/app/store/locationStore/locationStore";
import stores from "@/app/store/stores";
import {
  ApprovalWorkflowItem,
  ApprovalWorkflowVersion,
  PolicyResourceType,
  PolicyCatalogKey,
  PolicyVersion,
  WorkforcePolicyAssignment,
  WorkforcePolicyItem,
  workforcePolicyStore,
  policyReadContextKey,
} from "@/app/store/workforcePolicyStore/workforcePolicyStore";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Center,
  Flex,
  Heading,
  HStack,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  SimpleGrid,
  Skeleton,
  Stack,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  Tabs,
  useColorModeValue,
  useDisclosure,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useState } from "react";
import {
  FiCalendar,
  FiBriefcase,
  FiCheckSquare,
  FiClock,
  FiEdit2,
  FiGitBranch,
  FiLayers,
  FiLink,
  FiList,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiWifi,
} from "react-icons/fi";
import AttendancePolicyDrawer from "./components/AttendancePolicyDrawer";
import HolidayCalendarDrawer from "./components/HolidayCalendarDrawer";
import PolicyAssignmentDrawer, {
  AssignmentScopeOption,
} from "./components/PolicyAssignmentDrawer";
import PolicyHistoryDrawer from "./components/PolicyHistoryDrawer";
import ShiftTemplatesPanel from "../shifts/ShiftTemplatesPanel";
import PolicyLifecycleActions from "./components/PolicyLifecycleActions";
import PolicyAssignmentsPanel from "./components/PolicyAssignmentsPanel";
import PolicyAuditPanel from "./components/PolicyAuditPanel";
import PolicyCoveragePanel from "./components/PolicyCoveragePanel";
import RemoteWorkPolicyDrawer from "./components/RemoteWorkPolicyDrawer";
import ApprovalWorkflowsPanel from "./components/ApprovalWorkflowsPanel";
import ApprovalWorkflowDrawer from "./components/ApprovalWorkflowDrawer";
import ApprovalWorkflowHistoryDrawer from "./components/ApprovalWorkflowHistoryDrawer";
import TimesheetPoliciesPanel from "./components/TimesheetPoliciesPanel";

type EditorState = {
  type: PolicyResourceType;
  mode: "create" | "edit_draft" | "new_version";
  resource: WorkforcePolicyItem | null;
  version: PolicyVersion | null;
};

function formatDate(value?: string | null) {
  return formatPolicyDate(value, "Not published");
}

const WorkforcePoliciesWorkspace = observer(() => {
  const { auth, companyStore } = stores;
  const role = String(auth.role || auth.user?.role || "").toLowerCase();
  const readContext = policyReadContextKey(auth.user, role);
  const isSuperadmin = role === "superadmin";
  const canView = hasPermission(auth.user, PERMISSION_KEYS.VIEW_WORKFORCE_POLICIES);
  const canManage = hasPermission(
    auth.user,
    PERMISSION_KEYS.MANAGE_WORKFORCE_POLICIES
  );
  const [tabIndex, setTabIndex] = useState(0);
  const [scheduleTotal, setScheduleTotal] = useState<number | null>(null);
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (requested === "approval-flows") setTabIndex(4);
    if (requested === "assignments") setTabIndex(5);
    if (requested === "work-schedules" || requested === "shifts") setTabIndex(1);
  }, []);
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<EditorState>({
    type: "attendance_policy",
    mode: "create",
    resource: null,
    version: null,
  });
  const [history, setHistory] = useState<{
    type: PolicyResourceType;
    resource: WorkforcePolicyItem | null;
  }>({ type: "attendance_policy", resource: null });
  const [endingAssignment, setEndingAssignment] = useState<WorkforcePolicyAssignment | null>(null);
  const [assignmentRevision, setAssignmentRevision] = useState(0);
  const [approvalEditor, setApprovalEditor] = useState<{
    mode: "create" | "edit_draft" | "new_version";
    workflow: ApprovalWorkflowItem | null;
    version: ApprovalWorkflowVersion | null;
  }>({ mode: "create", workflow: null, version: null });
  const [approvalHistory, setApprovalHistory] = useState<ApprovalWorkflowItem | null>(null);
  const editorDisclosure = useDisclosure();
  const approvalEditorDisclosure = useDisclosure();
  const approvalHistoryDisclosure = useDisclosure();
  const historyDisclosure = useDisclosure();
  const assignmentDisclosure = useDisclosure();

  const t = useWorkspaceV2Tokens();
  const isHrMobile = useIsHrAdminMobile();
  const [viewMode, setViewMode] = useState<"table" | "compact">("table");
  const surface = t.surfaceBg;
  const borderColor = t.borderColor;
  const muted = t.mutedColor;
  const tableHeadBg = t.tableHeadBg;

  useEffect(() => {
    if (isSuperadmin) {
      companyStore.getManagedCompanies().catch(() => undefined);
    } else {
      companyStore.initializeCompanyContext();
    }
  }, [companyStore, isSuperadmin]);

  const companyId = companyStore.getActiveCompanyId() || "";
  const companies = companyStore.companies.data || [];
  const activeCompany =
    companies.find((company: any) => company._id === companyId) ||
    auth.user?.companyDetails ||
    null;

  const catalogKeys = Array.from(new Set<PolicyCatalogKey>([
    ...(["attendancePolicies", "workSchedules", "holidayCalendars", "remoteWorkPolicies", "approvalWorkflows"] as PolicyCatalogKey[]).filter((_, index) => index === tabIndex && index !== 1),
    ...(editorDisclosure.isOpen && ["attendance_policy", "remote_work_policy"].includes(editor.type) ? ["approvalWorkflows" as const] : []),
  ])).sort().join(",");
  const loadCatalogs = useCallback(async (force = false) => {
    if (!companyId || !canView) return;
    await workforcePolicyStore.fetchCatalogs(companyId, catalogKeys ? catalogKeys.split(",") as PolicyCatalogKey[] : [], force);
  }, [canView, companyId, readContext, catalogKeys]);
  const refresh = useCallback(async () => {
    workforcePolicyStore.invalidateCatalogs();
    await loadCatalogs(true);
  }, [loadCatalogs]);
  const assignmentSaved = async () => { await refresh(); setAssignmentRevision((value) => value + 1); };

  useEffect(() => {
    if (!companyId || !canView) {
      workforcePolicyStore.clear();
      return;
    }
    loadCatalogs().catch(() => undefined);
  }, [canView, companyId, loadCatalogs]);

  useEffect(() => {
    if (!companyId || !canManage || !assignmentDisclosure.isOpen || endingAssignment) return;
    Promise.all([
      departmentStore.fetchDepartments(companyId, 1, 100),
      locationStore.fetchLocations(companyId, 1, 100, "", true),
    ])
      .catch(() => undefined);
  }, [canManage, companyId, assignmentDisclosure.isOpen, endingAssignment]);

  const scopeOptions: AssignmentScopeOption[] = (() => {
    const locationOptions: AssignmentScopeOption[] = locationStore.locations.filter(location => location.is_active !== false).map((location) => ({
      id: location._id,
      label: `${location.name} (${location.code})`,
      type: "location",
    }));
    const departmentOptions: AssignmentScopeOption[] = departmentStore.departments.map((department) => ({
      id: department._id,
      label: `${department.departmentName} (${department.code})`,
      type: "department",
    }));
    const teamOptions: AssignmentScopeOption[] = departmentStore.departments.flatMap((department) =>
      (department.teams || [])
        .filter((team) => team.isActive !== false)
        .map((team) => ({
          id: team._id,
          label: `${department.departmentName} / ${team.name}`,
          type: "team" as const,
        }))
    );
    return [...locationOptions, ...departmentOptions, ...teamOptions];
  })();

  const filteredAttendance = workforcePolicyStore.attendancePolicies.filter((item) =>
    `${item.name} ${item.code}`.toLowerCase().includes(search.toLowerCase())
  );
  const filteredCalendars = workforcePolicyStore.holidayCalendars.filter((item) =>
    `${item.name} ${item.code}`.toLowerCase().includes(search.toLowerCase())
  );
  const filteredRemoteWork = workforcePolicyStore.remoteWorkPolicies.filter((item) =>
    `${item.name} ${item.code}`.toLowerCase().includes(search.toLowerCase())
  );
  const activeAssignments = workforcePolicyStore.assignments.filter(
    (assignment) => assignment.state === "active" || assignment.state === "scheduled"
  ).length;

  const openEditor = (
    type: PolicyResourceType,
    mode: EditorState["mode"],
    resource: WorkforcePolicyItem | null = null,
    version: PolicyVersion | null = null
  ) => {
    setEditor({ type, mode, resource, version });
    editorDisclosure.onOpen();
  };

  const openHistory = async (type: PolicyResourceType, resource: WorkforcePolicyItem) => {
    setHistory({ type, resource });
    historyDisclosure.onOpen();
    await workforcePolicyStore.fetchResourceDetail(type, resource._id, companyId).catch(() => undefined);
  };

  const openAssignment = (assignment: WorkforcePolicyAssignment | null = null) => {
    setEndingAssignment(assignment);
    assignmentDisclosure.onOpen();
  };

  const openApprovalEditor = (
    mode: "create" | "edit_draft" | "new_version",
    workflow: ApprovalWorkflowItem | null = null,
    version: ApprovalWorkflowVersion | null = null
  ) => {
    setApprovalEditor({ mode, workflow, version });
    approvalEditorDisclosure.onOpen();
  };

  const openApprovalHistory = (workflow: ApprovalWorkflowItem) => {
    setApprovalHistory(workflow);
    approvalHistoryDisclosure.onOpen();
  };

  const PolicyList = ({
    type,
    items,
  }: {
    type: PolicyResourceType;
    items: WorkforcePolicyItem[];
  }) => {
    const emptyLabel =
      type === "attendance_policy"
        ? "attendance policies"
        : type === "work_schedule"
          ? "work schedules"
          : type === "holiday_calendar"
            ? "holiday calendars"
            : "WFH policies";
    const createLabel =
      type === "attendance_policy" ? "policy" : type === "work_schedule" ? "schedule" : type === "holiday_calendar" ? "calendar" : "WFH policy";
    const catalog = ({ attendance_policy: "attendancePolicies", work_schedule: "workSchedules", holiday_calendar: "holidayCalendars", remote_work_policy: "remoteWorkPolicies" } as Record<string, PolicyCatalogKey>)[type];
    if (workforcePolicyStore.catalogIsLoading(catalog)) {
      return <Stack p={4} spacing={3}><Skeleton h="52px" borderRadius="12px" /><Skeleton h="52px" borderRadius="12px" /><Skeleton h="52px" borderRadius="12px" /></Stack>;
    }
    if (!items.length) {
      return (
        <Box p={{ base: 4, md: 6 }}>
          <Center borderWidth="1px" borderStyle="dashed" borderColor={t.borderColor} borderRadius="16px" py={14} bg={t.subtleSurfaceBg}>
            <Stack align="center" spacing={3.5}>
              <Center bg={t.pillBg} w={14} h={14} borderRadius="full">
                <Icon as={type === "attendance_policy" ? FiClock : type === "work_schedule" ? FiBriefcase : type === "holiday_calendar" ? FiCalendar : FiWifi} boxSize={7} color={t.pillColor} />
              </Center>
              <Stack spacing={1} align="center" textAlign="center" px={4}>
                <Text fontWeight="800" fontSize="md" color={t.headingColor}>No {emptyLabel} found</Text>
                <Text color={t.mutedColor} fontSize="sm">Get started by creating a new {createLabel}</Text>
              </Stack>
              {canManage ? (
                <Button size="sm" borderRadius="full" px={5} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} leftIcon={<FiPlus />} onClick={() => openEditor(type, "create")}>Create {createLabel}</Button>
              ) : null}
            </Stack>
          </Center>
        </Box>
      );
    }

    return (
      <>
        {viewMode === "table" && (
          <Box display={{ base: "none", lg: "block" }}>
            <TableContainer overflowX="auto">
              <Table size="sm">
                <Thead bg={t.tableHeadBg}>
                  <Tr><Th>Configuration</Th><Th>Published version</Th><Th>Assignments</Th><Th>Status</Th><Th textAlign="right">Actions</Th></Tr>
                </Thead>
                <Tbody>
                  {items.map((item) => (
                    <Tr key={item._id} _hover={{ bg: t.hoverSurfaceBg }}>
                      <Td><Text fontWeight="700" color={t.headingColor}>{item.name}</Text><Text fontSize="xs" color={t.mutedColor}>{item.code}</Text></Td>
                      <Td>
                        {item.latestPublishedVersion ? (
                          <>
                            <Text fontWeight="600" fontSize="sm">v{item.latestPublishedVersion.versionNumber}</Text>
                            <Text fontSize="xs" color={t.mutedColor}>From {formatDate(item.latestPublishedVersion.effectiveFrom)}</Text>
                            {type === "work_schedule" ? (
                              <Text fontSize="xs" color={t.mutedColor}>
                                {(item.latestPublishedVersion.rules as any)?.defaultWorkMode === "remote" ? "Permanent WFH" : "Office"}
                              </Text>
                            ) : null}
                          </>
                        ) : <Badge borderRadius="full" px={2} colorScheme="orange">Draft only</Badge>}
                        {item.draftVersion ? <Badge ml={2} borderRadius="full" px={2} colorScheme="yellow">Draft v{item.draftVersion.versionNumber}</Badge> : null}
                      </Td>
                      <Td fontWeight="600">{item.assignmentCount || 0}</Td>
                      <Td><Badge borderRadius="full" px={2.5} colorScheme={item.status === "active" ? "green" : "gray"}>{item.status}</Badge></Td>
                      <Td>
                        <HStack justify="flex-end" spacing={1.5} flexWrap="wrap">
                          <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} leftIcon={<FiGitBranch />} onClick={() => openHistory(type, item)}>History</Button>
                          {canManage && item.status === "active" ? (
                            item.draftVersion ? (
                              <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} leftIcon={<FiEdit2 />} onClick={() => openEditor(type, "edit_draft", item, item.draftVersion)}>Edit draft</Button>
                            ) : (
                              <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} leftIcon={<FiPlus />} onClick={() => openEditor(type, "new_version", item, item.latestPublishedVersion || null)}>New version</Button>
                            )
                          ) : null}
                          {canManage ? <PolicyLifecycleActions item={item} type={type} companyId={companyId} onChanged={refresh} /> : null}
                        </HStack>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>
          </Box>
        )}

        <Stack display={{ base: "flex", lg: viewMode === "compact" ? "flex" : "none" }} spacing={2.5} p={{ base: 3, md: 4 }} w="full" minW={0}>
          {items.map((item) => (
            <Box key={item._id} bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.borderColor} borderLeftWidth="4px" borderLeftColor={item.status === "active" ? "green.400" : "gray.400"} borderRadius="14px" p={3.5} minW={0} maxW="100%" overflow="hidden">
              <HStack justify="space-between" align="start" gap={2} flexWrap="wrap" minW={0}>
                <Box minW={0} flex={1}>
                  <Text fontWeight="700" fontSize="sm" color={t.headingColor} wordBreak="break-word">{item.name}</Text>
                  <Text fontSize="xs" color={t.mutedColor} wordBreak="break-word">{item.code}</Text>
                </Box>
                <HStack spacing={1.5} flexWrap="wrap">
                  {item.draftVersion ? <Badge borderRadius="full" px={2} colorScheme="yellow">Draft v{item.draftVersion.versionNumber}</Badge> : null}
                  <Badge borderRadius="full" px={2.5} colorScheme={item.status === "active" ? "green" : "gray"}>{item.status}</Badge>
                </HStack>
              </HStack>
              <SimpleGrid mt={2.5} columns={2} spacing={3}>
                <Box><Text fontSize="xs" color={t.mutedColor}>Published</Text><Text fontSize="sm" fontWeight="600">{item.latestPublishedVersion ? `v${item.latestPublishedVersion.versionNumber}` : "None"}</Text></Box>
                <Box><Text fontSize="xs" color={t.mutedColor}>Assignments</Text><Text fontSize="sm" fontWeight="600">{item.assignmentCount || 0}</Text></Box>
              </SimpleGrid>
              <HStack mt={3} spacing={2} flexWrap="wrap">
                <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} leftIcon={<FiGitBranch />} onClick={() => openHistory(type, item)}>History</Button>
                {canManage && item.status === "active" ? (item.draftVersion ? <Button size="xs" borderRadius="full" variant="outline" borderColor={t.borderColor} onClick={() => openEditor(type, "edit_draft", item, item.draftVersion)}>Edit draft</Button> : <Button size="xs" borderRadius="full" variant="outline" borderColor={t.borderColor} onClick={() => openEditor(type, "new_version", item, item.latestPublishedVersion || null)}>New version</Button>) : null}
                {canManage ? <PolicyLifecycleActions item={item} type={type} companyId={companyId} onChanged={refresh} /> : null}
              </HStack>
            </Box>
          ))}
        </Stack>
      </>
    );
  };

  const tabStyle = {
    borderRadius: "12px",
    fontSize: "xs",
    fontWeight: "600",
    px: { base: 3, md: 3.5 },
    py: 2,
    whiteSpace: "nowrap" as const,
    flexShrink: 0,
    color: t.mutedColor,
    _selected: {
      bg: t.pillBg,
      color: t.pillColor,
      fontWeight: "700",
      boxShadow: "xs",
    },
  };

  return (
    <PermissionGate
      allowed={canView}
      title="Workforce policies are disabled"
      description="This account does not have permission to view workforce configurations."
      fallbackHref="/dashboard/profile"
    >
      <Box w="full" minW={0}>
        <Stack spacing={{ base: 3, md: 3.5 }} w="full" minW={0} maxW="1520px" mx="auto">
          <V2PageHeader
            icon={FiBriefcase}
            eyebrow="GOVERNANCE & RULES"
            titlePrefix="Workforce"
            titleHighlight="Policies"
            subtitle={`Configure effective-dated attendance, schedule, holiday, WFH, and timesheet policies for ${activeCompany?.company_name || "your company"}.`}
            actions={
              <HStack spacing={2} flexWrap="wrap">
                <Badge px={3} py={1} borderRadius="full" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.borderColor} color={t.pillColor} fontSize="xs" fontWeight="700">
                  {workforcePolicyStore.assignmentsLoaded ? activeAssignments : "--"} Active on page
                </Badge>
                <Button size="sm" h="34px" variant="outline" borderRadius="full" borderColor={t.borderColor} bg={t.surfaceBg} leftIcon={<FiRefreshCw />} onClick={() => { void refresh(); }}>
                  Refresh
                </Button>
              </HStack>
            }
          />

          {isHrMobile ? (
            <HrMobileKpiStrip
              items={[
                { label: "Policies", value: workforcePolicyStore.catalogState.attendancePolicies.loaded ? workforcePolicyStore.attendancePolicies.length : "--" },
                { label: "Shifts", value: scheduleTotal ?? "--", color: "purple.500" },
                { label: "Flows", value: workforcePolicyStore.catalogState.approvalWorkflows.loaded ? workforcePolicyStore.approvalWorkflows.length : "--", color: "teal.500" },
                { label: "Active", value: workforcePolicyStore.assignmentsLoaded ? activeAssignments : "--", color: "orange.500" },
              ]}
            />
          ) : (
          <SimpleGrid columns={{ base: 2, md: 4 }} spacing={{ base: 2.5, md: 3.5 }} w="full">
            <V2StatCard label="Attendance Policies" value={workforcePolicyStore.catalogState.attendancePolicies.loaded ? workforcePolicyStore.attendancePolicies.length : "--"} detail="Configured rulesets" icon={FiClock} accent="blue" />
            <V2StatCard label="Matching Shifts" value={scheduleTotal ?? "--"} detail="Work schedules" icon={FiBriefcase} accent="purple" />
            <V2StatCard label="Approval Flows" value={workforcePolicyStore.catalogState.approvalWorkflows.loaded ? workforcePolicyStore.approvalWorkflows.length : "--"} detail="Multi-level routes" icon={FiCheckSquare} accent="teal" />
            <V2StatCard label="Active on Page" value={workforcePolicyStore.assignmentsLoaded ? activeAssignments : "--"} detail="Scoped assignments" icon={FiLink} accent="orange" />
          </SimpleGrid>
          )}

          {!companyId ? (
            <Alert status="warning" borderRadius="14px"><AlertIcon /><AlertDescription>Select a company before managing workforce policies.</AlertDescription></Alert>
          ) : null}
          {(catalogKeys.split(",") as PolicyCatalogKey[]).some((key) => workforcePolicyStore.catalogState[key]?.error) ? (
            <Alert status="error" borderRadius="14px"><AlertIcon /><AlertDescription>{(catalogKeys.split(",") as PolicyCatalogKey[]).map((key) => workforcePolicyStore.catalogState[key]?.error).filter(Boolean).join(" ")}</AlertDescription><Button ml="auto" size="sm" borderRadius="full" variant="outline" onClick={() => { void loadCatalogs(true).catch(() => undefined); }}>Retry</Button></Alert>
          ) : null}

          <Tabs index={tabIndex} onChange={setTabIndex} variant="unstyled" isLazy lazyBehavior="unmount" minW={0} maxW="100%">
            <TabList
              bg={t.surfaceBg}
              p={1.5}
              borderRadius="16px"
              borderWidth="1px"
              borderColor={t.borderColor}
              boxShadow={t.cardShadow}
              flexWrap={{ base: "nowrap", md: "wrap" }}
              overflowX={{ base: "auto", md: "visible" }}
              gap={1}
              display="flex"
              w={{ base: "full", md: "fit-content" }}
              maxW="100%"
              sx={{ scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}
            >
              {[
                "Attendance policies",
                "Work schedules",
                "Holiday calendars",
                "WFH policies",
                "Approval flows",
                "Assignments",
                "Coverage",
                "Audit log",
                "Timesheet policies",
              ].map((tabLabel, idx) => (
                <Tab key={idx} {...tabStyle}>
                  {tabLabel}
                </Tab>
              ))}
            </TabList>

            <Box mt={3} minW={0} maxW="100%">
              {tabIndex === 1 ? (
                companyId ? <ShiftTemplatesPanel companyId={companyId} canManage={canManage} onTotalChange={setScheduleTotal} /> : null
              ) : (
                <Box bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden" minW={0} maxW="100%">
                  {(tabIndex < 5 || (canManage && companyId && tabIndex <= 5)) && (
                    <Flex
                      px={{ base: 3.5, md: 4 }}
                      py={3}
                      borderBottomWidth="1px"
                      borderColor={t.borderColor}
                      justify="space-between"
                      align={{ base: "stretch", sm: "center" }}
                      direction={{ base: "column", sm: "row" }}
                      gap={2.5}
                    >
                      <Box flex={1}>
                        {tabIndex < 4 ? (
                          <InputGroup size="sm" maxW={{ base: "full", md: "300px" }}>
                            <InputLeftElement pointerEvents="none" color={t.mutedColor} h="34px"><FiSearch /></InputLeftElement>
                            <Input h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search policy name or code..." />
                          </InputGroup>
                        ) : (
                          <Text fontSize="sm" fontWeight="800" color={t.headingColor}>
                            {tabIndex === 4 ? "Approval Workflows" : "Policy Assignments"}
                          </Text>
                        )}
                      </Box>
                      <HStack spacing={2} flexWrap="wrap">
                        {tabIndex < 5 && (
                          <HStack display={{ base: "none", lg: "flex" }} p={1} bg={t.subtleSurfaceBg} borderRadius="full" borderWidth="1px" borderColor={t.borderColor} spacing={0.5}>
                            <Button size="xs" borderRadius="full" leftIcon={<FiList />} variant="ghost" fontWeight={viewMode === "table" ? "700" : "600"} bg={viewMode === "table" ? t.pillBg : "transparent"} color={viewMode === "table" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "table" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("table")}>Table</Button>
                            <Button size="xs" borderRadius="full" leftIcon={<FiLayers />} variant="ghost" fontWeight={viewMode === "compact" ? "700" : "600"} bg={viewMode === "compact" ? t.pillBg : "transparent"} color={viewMode === "compact" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "compact" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("compact")}>Compact</Button>
                          </HStack>
                        )}
                        {canManage && companyId && tabIndex <= 5 ? (
                          <Button size="sm" h="34px" borderRadius="full" px={4} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} leftIcon={<FiPlus />} onClick={() => tabIndex === 0 ? openEditor("attendance_policy", "create") : tabIndex === 2 ? openEditor("holiday_calendar", "create") : tabIndex === 3 ? openEditor("remote_work_policy", "create") : tabIndex === 4 ? openApprovalEditor("create") : openAssignment()}>
                            {tabIndex === 0 ? "New policy" : tabIndex === 2 ? "New calendar" : tabIndex === 3 ? "New WFH policy" : tabIndex === 4 ? "New approval flow" : "New assignment"}
                          </Button>
                        ) : null}
                      </HStack>
                    </Flex>
                  )}

                  <TabPanels minW={0}>
                    <TabPanel p={0} minW={0}><PolicyList type="attendance_policy" items={filteredAttendance} /></TabPanel>
                    <TabPanel p={0} minW={0} />
                    <TabPanel p={0} minW={0}><PolicyList type="holiday_calendar" items={filteredCalendars} /></TabPanel>
                    <TabPanel p={0} minW={0}><PolicyList type="remote_work_policy" items={filteredRemoteWork} /></TabPanel>
                    <TabPanel p={0} minW={0}>
                      <ApprovalWorkflowsPanel canManage={canManage} borderColor={borderColor} muted={muted} tableHeadBg={tableHeadBg} viewMode={viewMode} onEdit={openApprovalEditor} onHistory={openApprovalHistory} />
                    </TabPanel>
                    <TabPanel p={{ base: 3.5, md: 4 }} minW={0}>
                      <PolicyAssignmentsPanel companyId={companyId} canManage={canManage} borderColor={borderColor} muted={muted} onEndAssignment={openAssignment} refreshKey={assignmentRevision} />
                    </TabPanel>
                    <TabPanel p={{ base: 3.5, md: 4 }} minW={0}>
                      <PolicyCoveragePanel
                        companyId={companyId}
                        borderColor={borderColor}
                        muted={muted}
                        onManageAssignments={() => setTabIndex(5)}
                      />
                    </TabPanel>
                    <TabPanel p={{ base: 3.5, md: 4 }} minW={0}><PolicyAuditPanel companyId={companyId} borderColor={borderColor} muted={muted} /></TabPanel>
                    <TabPanel p={{ base: 3.5, md: 4 }} minW={0}><TimesheetPoliciesPanel companyId={companyId} canManage={canManage} onAssignments={() => setTabIndex(5)} onChanged={refresh} /></TabPanel>
                  </TabPanels>
                </Box>
              )}
            </Box>
          </Tabs>
        </Stack>

        <AttendancePolicyDrawer isOpen={editorDisclosure.isOpen && editor.type === "attendance_policy"} onClose={editorDisclosure.onClose} companyId={companyId} mode={editor.mode} resource={editor.resource} version={editor.version} onSaved={refresh} />
        <HolidayCalendarDrawer isOpen={editorDisclosure.isOpen && editor.type === "holiday_calendar"} onClose={editorDisclosure.onClose} companyId={companyId} mode={editor.mode} resource={editor.resource} version={editor.version} onSaved={refresh} />
        <RemoteWorkPolicyDrawer isOpen={editorDisclosure.isOpen && editor.type === "remote_work_policy"} onClose={editorDisclosure.onClose} companyId={companyId} mode={editor.mode} resource={editor.resource} version={editor.version} onSaved={refresh} />
        <ApprovalWorkflowDrawer isOpen={approvalEditorDisclosure.isOpen} onClose={approvalEditorDisclosure.onClose} companyId={companyId} mode={approvalEditor.mode} workflow={approvalEditor.workflow} version={approvalEditor.version} onSaved={refresh} />
        <ApprovalWorkflowHistoryDrawer isOpen={approvalHistoryDisclosure.isOpen} onClose={approvalHistoryDisclosure.onClose} companyId={companyId} workflow={approvalHistory} canManage={canManage} onSaved={refresh} />
        <PolicyHistoryDrawer isOpen={historyDisclosure.isOpen} onClose={historyDisclosure.onClose} resourceType={history.type} resource={history.resource} />
        <PolicyAssignmentDrawer isOpen={assignmentDisclosure.isOpen} onClose={assignmentDisclosure.onClose} companyId={companyId} attendancePolicies={workforcePolicyStore.attendancePolicies} workSchedules={workforcePolicyStore.workSchedules} holidayCalendars={workforcePolicyStore.holidayCalendars} leavePolicies={workforcePolicyStore.leavePolicies} remoteWorkPolicies={workforcePolicyStore.remoteWorkPolicies} timesheetPolicies={workforcePolicyStore.timesheetPolicies} scopeOptions={scopeOptions} assignment={endingAssignment} onSaved={assignmentSaved} />
      </Box>
    </PermissionGate>
  );
});

export default observer(function ScopedWorkforcePoliciesWorkspace() {
  return <WorkforcePoliciesWorkspace key={`${policyReadContextKey(stores.auth.user, stores.auth.role)}:${stores.companyStore.getActiveCompanyId()}`} />;
});
