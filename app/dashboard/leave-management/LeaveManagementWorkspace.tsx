"use client";

import PermissionGate from "@/app/component/common/PermissionGate";
import HrScopeNotice from "@/app/component/common/HrScopeNotice";
import { hasMissingHrDepartmentScope } from "@/app/config/utils/roleAccess";
import { useWorkspaceV2Tokens, V2PageHeader, V2StatCard } from "@/app/component/common/WorkspaceV2Primitives";
import { HrMobileKpiStrip } from "@/app/component/hradmin/mobile/HrModuleMobilePrimitives";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";
import { formatPolicyDate } from "@/app/config/utils/policyDates";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import { departmentStore } from "@/app/store/departmentStore/departmentStore";
import { locationStore } from "@/app/store/locationStore/locationStore";
import stores from "@/app/store/stores";
import {
  LeaveTypeItem,
  PolicyVersion,
  PolicyCatalogKey,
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
  Flex,
  HStack,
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
  Tabs,
  Text,
  useDisclosure,
  useToast,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useState } from "react";
import { FiArchive, FiCalendar, FiEdit2, FiGitBranch, FiLink, FiPlus, FiRefreshCw, FiSearch, FiTag, FiTrash2 } from "react-icons/fi";
import PolicyAssignmentDrawer, {
  AssignmentScopeOption,
} from "../workforce-policies/components/PolicyAssignmentDrawer";
import PolicyAssignmentsPanel from "../workforce-policies/components/PolicyAssignmentsPanel";
import PolicyHistoryDrawer from "../workforce-policies/components/PolicyHistoryDrawer";
import ArchiveLeaveDialog from "./components/ArchiveLeaveDialog";
import LeaveCoveragePanel from "./components/LeaveCoveragePanel";
import LeavePolicyDrawer from "./components/LeavePolicyDrawer";
import LeaveTypeDrawer from "./components/LeaveTypeDrawer";
import LeaveRequestsPanel from "./components/LeaveRequestsPanel";
import LeaveBalancesPanel from "./components/LeaveBalancesPanel";
import CompOffClaimsPanel from "./components/CompOffClaimsPanel";
import LeaveEncashmentsPanel from "./components/LeaveEncashmentsPanel";
import LeaveYearEndPanel from "./components/LeaveYearEndPanel";

const LEAVE_RESOURCE_TYPES = ["leave_policy"] as const;

type PolicyEditor = {
  mode: "create" | "edit_draft" | "new_version";
  resource: WorkforcePolicyItem | null;
  version: PolicyVersion | null;
};

type ArchiveTarget =
  | { kind: "type"; item: LeaveTypeItem }
  | { kind: "policy"; item: WorkforcePolicyItem }
  | null;

const formatDate = (value?: string | null) => {
  return formatPolicyDate(value, "Not published");
};

const LeaveManagementWorkspace = observer(function LeaveManagementWorkspace() {
  const { auth, companyStore } = stores;
  const toast = useToast();
  const role = String(auth.role || auth.user?.role || "").toLowerCase();
  const readContext = policyReadContextKey(auth.user, role);
  const isSuperadmin = role === "superadmin";
  const canViewConfiguration = hasPermission(auth.user, PERMISSION_KEYS.VIEW_WORKFORCE_POLICIES);
  const canViewOperations = hasPermission(auth.user, PERMISSION_KEYS.VIEW_LEAVE_REQUESTS);
  const canSettleEncashments = hasPermission(auth.user, PERMISSION_KEYS.MANAGE_LEAVE_BALANCES);
  const canManageBalances = hasPermission(auth.user, PERMISSION_KEYS.MANAGE_LEAVE_BALANCES);
  const canView = canViewConfiguration || canViewOperations;
  const configurationScopeMissing = hasMissingHrDepartmentScope(auth.user, role) && !hasPermission(auth.user, PERMISSION_KEYS.MANAGE_WORKFORCE_POLICIES);
  const canReadConfiguration = canViewConfiguration && !configurationScopeMissing;
  const canManage = ["superadmin", "admin", "hradmin"].includes(role) &&
    hasPermission(auth.user, PERMISSION_KEYS.MANAGE_WORKFORCE_POLICIES);
  const [tabIndex, setTabIndex] = useState(0);
  const [search, setSearch] = useState("");
  const [editingLeaveType, setEditingLeaveType] = useState<LeaveTypeItem | null>(null);
  const [policyEditor, setPolicyEditor] = useState<PolicyEditor>({ mode: "create", resource: null, version: null });
  const [historyResource, setHistoryResource] = useState<WorkforcePolicyItem | null>(null);
  const [endingAssignment, setEndingAssignment] = useState<WorkforcePolicyAssignment | null>(null);
  const [assignmentRevision, setAssignmentRevision] = useState(0);
  const [assignmentResourceId, setAssignmentResourceId] = useState("");
  const [archiveTarget, setArchiveTarget] = useState<ArchiveTarget>(null);
  const [draftCancelTarget, setDraftCancelTarget] = useState<WorkforcePolicyItem | null>(null);
  const typeDisclosure = useDisclosure();
  const policyDisclosure = useDisclosure();
  const historyDisclosure = useDisclosure();
  const assignmentDisclosure = useDisclosure();
  const archiveDisclosure = useDisclosure();
  const draftCancelDisclosure = useDisclosure();

  const t = useWorkspaceV2Tokens();
  const isHrMobile = useIsHrAdminMobile();
  const pageBg = t.subtleSurfaceBg;
  const surface = t.surfaceBg;
  const borderColor = t.borderColor;
  const muted = t.mutedColor;

  useEffect(() => {
    if (isSuperadmin) companyStore.getManagedCompanies().catch(() => undefined);
    else companyStore.initializeCompanyContext();
  }, [companyStore, isSuperadmin]);

  const companyId = companyStore.getActiveCompanyId() || "";
  const companies = companyStore.companies.data || [];
  const activeCompany = companies.find((company: any) => company._id === companyId) || auth.user?.companyDetails || null;

  const catalogKeys = Array.from(new Set<PolicyCatalogKey>([
    ...(canViewConfiguration && tabIndex === 0 ? ["leaveTypes" as const] : []),
    ...(canViewConfiguration && tabIndex === 1 ? ["leavePolicies" as const] : []),
    ...(policyDisclosure.isOpen ? ["leaveTypes", "approvalWorkflows"] as PolicyCatalogKey[] : []),
  ])).sort().join(",");
  const loadCatalogs = useCallback(async (force = false) => {
    if (!companyId || !canReadConfiguration) return;
    await workforcePolicyStore.fetchCatalogs(companyId, catalogKeys ? catalogKeys.split(",") as PolicyCatalogKey[] : [], force);
  }, [canReadConfiguration, companyId, readContext, catalogKeys]);
  const refresh = useCallback(async () => {
    workforcePolicyStore.invalidateCatalogs();
    await loadCatalogs(true);
  }, [loadCatalogs]);
  const assignmentSaved = async () => { await refresh(); setAssignmentRevision((value) => value + 1); };

  useEffect(() => {
    if (!companyId || !canViewConfiguration) return;
    loadCatalogs().catch(() => undefined);
  }, [canViewConfiguration, companyId, loadCatalogs]);

  useEffect(() => {
    if (!companyId || !canManage || !assignmentDisclosure.isOpen || endingAssignment) return;
    Promise.all([
      departmentStore.fetchDepartments(companyId, 1, 100),
      locationStore.fetchLocations(companyId, 1, 100, "", true),
    ])
      .catch(() => undefined);
  }, [canManage, companyId, assignmentDisclosure.isOpen, endingAssignment]);

  const scopeOptions: AssignmentScopeOption[] = [
    ...locationStore.locations.filter(location => location.is_active !== false).map((location) => ({
      id: location._id,
      label: `${location.name} (${location.code})`,
      type: "location" as const,
    })),
    ...departmentStore.departments.map((department) => ({
      id: department._id,
      label: `${department.departmentName} (${department.code})`,
      type: "department" as const,
    })),
    ...departmentStore.departments.flatMap((department) =>
      (department.teams || [])
        .filter((team) => team.isActive !== false)
        .map((team) => ({
          id: team._id,
          label: `${department.departmentName} / ${team.name}`,
          type: "team" as const,
        }))
    ),
  ];

  const normalizedSearch = search.trim().toLowerCase();
  const filteredTypes = workforcePolicyStore.leaveTypes.filter((item) =>
    `${item.name} ${item.code}`.toLowerCase().includes(normalizedSearch)
  );
  const filteredPolicies = workforcePolicyStore.leavePolicies.filter((item) =>
    `${item.name} ${item.code}`.toLowerCase().includes(normalizedSearch)
  );
  const activeScopeLabel = canReadConfiguration && workforcePolicyStore.assignmentsLoaded
    ? workforcePolicyStore.assignments.filter(
        (item) => item.resourceType === "leave_policy" && ["active", "scheduled"].includes(item.state)
      ).length
    : "--";

  const openType = (leaveType: LeaveTypeItem | null = null) => {
    setEditingLeaveType(leaveType);
    typeDisclosure.onOpen();
  };
  const openPolicy = (
    mode: PolicyEditor["mode"],
    resource: WorkforcePolicyItem | null = null,
    version: PolicyVersion | null = null
  ) => {
    setPolicyEditor({ mode, resource, version });
    policyDisclosure.onOpen();
  };
  const openHistory = async (resource: WorkforcePolicyItem) => {
    setHistoryResource(resource);
    historyDisclosure.onOpen();
    await workforcePolicyStore.fetchResourceDetail("leave_policy", resource._id, companyId).catch(() => undefined);
  };
  const openAssignment = (
    assignment: WorkforcePolicyAssignment | null = null,
    resourceId = ""
  ) => {
    setEndingAssignment(assignment);
    setAssignmentResourceId(resourceId);
    assignmentDisclosure.onOpen();
  };
  const openArchive = (target: ArchiveTarget) => {
    setArchiveTarget(target);
    archiveDisclosure.onOpen();
  };
  const archive = async (reason: string) => {
    if (!archiveTarget) return;
    try {
      if (archiveTarget.kind === "type") {
        await workforcePolicyStore.archiveLeaveType(archiveTarget.item._id, { companyId, reason });
      } else {
        await workforcePolicyStore.archiveLeavePolicy(archiveTarget.item._id, { companyId, reason });
      }
      await refresh();
      toast({ title: archiveTarget.kind === "type" ? "Leave type archived" : "Leave policy archived", status: "success" });
      archiveDisclosure.onClose();
      setArchiveTarget(null);
    } catch (error: any) {
      toast({ title: error?.message || "Could not archive configuration", status: "error", duration: 5000 });
    }
  };
  const cancelDraft = async (reason: string) => {
    if (!draftCancelTarget?.draftVersion?._id) return;
    try {
      await workforcePolicyStore.cancelLeavePolicyVersion(
        draftCancelTarget._id,
        draftCancelTarget.draftVersion._id,
        { companyId, reason }
      );
      await refresh();
      toast({ title: `Draft v${draftCancelTarget.draftVersion.versionNumber} discarded`, status: "success" });
      draftCancelDisclosure.onClose();
      setDraftCancelTarget(null);
    } catch (error: any) {
      toast({ title: error?.message || "Could not discard leave policy draft", status: "error", duration: 5000 });
    }
  };

  const LeaveTypeList = () => workforcePolicyStore.catalogIsLoading("leaveTypes") ? (
    <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={3}><Skeleton h="110px" borderRadius="14px" /><Skeleton h="110px" borderRadius="14px" /><Skeleton h="110px" borderRadius="14px" /></SimpleGrid>
  ) : filteredTypes.length === 0 ? (
    <Box py={12} borderWidth="1px" borderStyle="dashed" borderColor={borderColor} borderRadius="16px" bg={pageBg} textAlign="center">
      <Text fontWeight="600" color={muted}>No leave types found.</Text>
    </Box>
  ) : (
    <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={{ base: 2.5, md: 3 }}>
      {filteredTypes.map((item) => (
        <Box key={item._id} bg={pageBg} borderWidth="1px" borderColor={borderColor} borderLeftWidth="4px" borderLeftColor={item.color || t.accentHex} borderRadius="14px" p={{ base: 3.5, md: 4 }} minW={0} display="flex" flexDirection="column" justifyContent="space-between" gap={2.5}>
          <Box>
            <Flex justify="space-between" gap={2} align="center">
              <HStack spacing={2} minW={0} flex={1}>
                <Box boxSize="9px" borderRadius="full" bg={item.color || t.accentHex} flexShrink={0} />
                <Text fontWeight="800" fontSize="sm" color={t.headingColor} noOfLines={1}>{item.name}</Text>
                <Badge borderRadius="full" px={2} fontSize="10px" flexShrink={0}>{item.code}</Badge>
              </HStack>
              <Badge borderRadius="full" px={2} fontSize="10px" colorScheme={item.status === "active" ? "green" : "gray"} flexShrink={0}>{item.status}</Badge>
            </Flex>
            <Text mt={1} fontSize="xs" color={muted} noOfLines={2}>{item.description || "No description"}</Text>
          </Box>
          <Flex flexWrap="wrap" gap={1.5} align="center">
            <Badge borderRadius="full" px={2} py={0.5} fontSize="10px" colorScheme={item.paid ? "blue" : "orange"}>{item.paid ? "Paid" : "Unpaid"}</Badge>
            <Badge borderRadius="full" px={2} py={0.5} fontSize="10px">{item.balanceTracked ? "Tracked" : "No balance"}</Badge>
            <Badge borderRadius="full" px={2} py={0.5} fontSize="10px">{item.unit}</Badge>
            {item.allowHalfDay ? <Badge borderRadius="full" px={2} py={0.5} fontSize="10px">Half day</Badge> : null}
          </Flex>
          {canManage && item.status === "active" ? (
            <HStack pt={2} borderTopWidth="1px" borderColor={borderColor} justify="space-between" spacing={2}>
              <Text fontSize="11px" fontWeight="600" color={muted}>Configuration</Text>
              <HStack spacing={1.5}>
                <Button size="xs" h="28px" px={3} borderRadius="full" variant="outline" borderColor={borderColor} bg={surface} leftIcon={<FiEdit2 />} onClick={() => openType(item)}>Edit</Button>
                <Button size="xs" h="28px" px={2.5} borderRadius="full" variant="ghost" colorScheme="red" leftIcon={<FiArchive />} onClick={() => openArchive({ kind: "type", item })}>Archive</Button>
              </HStack>
            </HStack>
          ) : null}
        </Box>
      ))}
    </SimpleGrid>
  );

  const LeavePolicyList = () => workforcePolicyStore.catalogIsLoading("leavePolicies") ? (
    <Stack spacing={2.5}><Skeleton h="110px" borderRadius="14px" /><Skeleton h="110px" borderRadius="14px" /></Stack>
  ) : filteredPolicies.length === 0 ? (
    <Box py={12} borderWidth="1px" borderStyle="dashed" borderColor={borderColor} borderRadius="16px" bg={pageBg} textAlign="center">
      <Text fontWeight="600" color={muted}>No leave policies found. Create leave types first, then build a policy.</Text>
    </Box>
  ) : (
    <Stack spacing={2.5}>
      {filteredPolicies.map((item) => (
        <Flex key={item._id} bg={pageBg} borderWidth="1px" borderColor={borderColor} borderLeftWidth="4px" borderLeftColor={item.status === "active" ? "green.400" : "gray.400"} borderRadius="14px" p={4} direction={{ base: "column", lg: "row" }} justify="space-between" gap={3.5}>
          <Box minW={0}>
            <HStack flexWrap="wrap"><Text fontWeight="800" color={t.headingColor}>{item.name}</Text><Badge borderRadius="full" px={2}>{item.code}</Badge><Badge borderRadius="full" px={2.5} colorScheme={item.status === "active" ? "green" : "gray"}>{item.status}</Badge></HStack>
            <Text mt={1} fontSize="xs" color={muted}>{item.description || "No description"}</Text>
            <HStack mt={2} fontSize="xs" color={muted} flexWrap="wrap" spacing={3}>
              <Text>{item.latestPublishedVersion ? `Published v${item.latestPublishedVersion.versionNumber} from ${formatDate(item.latestPublishedVersion.effectiveFrom)}` : "Not published"}</Text>
              <Text>{item.assignmentCount || 0} assignment{item.assignmentCount === 1 ? "" : "s"}</Text>
              {item.draftVersion ? <Badge borderRadius="full" px={2} colorScheme="orange">Draft v{item.draftVersion.versionNumber}</Badge> : null}
            </HStack>
          </Box>
          <HStack alignSelf={{ lg: "center" }} flexWrap="wrap" spacing={2}>
            <Button size="xs" borderRadius="full" variant="outline" borderColor={borderColor} bg={surface} leftIcon={<FiGitBranch />} onClick={() => openHistory(item)}>History</Button>
            {canManage && item.latestPublishedVersion ? <Button size="xs" borderRadius="full" variant="outline" borderColor={borderColor} bg={surface} leftIcon={<FiLink />} onClick={() => openAssignment(null, item._id)}>Assign</Button> : null}
            {canManage && item.status === "active" && item.draftVersion ? (
              <>
                <Button size="xs" borderRadius="full" px={3} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} leftIcon={<FiEdit2 />} onClick={() => openPolicy("edit_draft", item, item.draftVersion)}>Edit draft</Button>
                <Button size="xs" borderRadius="full" variant="ghost" colorScheme="red" leftIcon={<FiTrash2 />} onClick={() => { setDraftCancelTarget(item); draftCancelDisclosure.onOpen(); }}>Discard draft</Button>
              </>
            ) : null}
            {canManage && item.status === "active" && !item.draftVersion ? (
              <Button size="xs" borderRadius="full" variant="outline" borderColor={borderColor} bg={surface} leftIcon={<FiPlus />} onClick={() => openPolicy("new_version", item, item.latestPublishedVersion || null)}>{item.latestPublishedVersion ? "New version" : "Create draft"}</Button>
            ) : null}
            {canManage && item.status === "active" ? <Button size="xs" borderRadius="full" variant="ghost" colorScheme="red" leftIcon={<FiArchive />} onClick={() => openArchive({ kind: "policy", item })}>Archive</Button> : null}
          </HStack>
        </Flex>
      ))}
    </Stack>
  );

  const tabStyle = {
    borderRadius: "12px",
    fontSize: "xs",
    fontWeight: "600",
    px: { base: 3, md: 3.5 },
    py: 2,
    whiteSpace: "nowrap" as const,
    flexShrink: 0,
    color: muted,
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
      title="Leave management is disabled"
      description="This account does not have permission to view leave operations or configurations."
      fallbackHref="/dashboard/profile"
    >
      <Box w="full" minW={0}>
        <Stack spacing={{ base: 3, md: 3.5 }} w="full" minW={0} maxW="1520px" mx="auto">
          <V2PageHeader
            icon={FiCalendar}
            eyebrow="TIME OFF & POLICIES"
            titlePrefix="Leave"
            titleHighlight="Management"
            subtitle={`Configure leave types, policies, balances, requests, and year-end closures for ${activeCompany?.company_name || "your company"}.`}
            actions={
              <HStack spacing={2} flexWrap="wrap">
                <Badge px={3} py={1} borderRadius="full" bg={pageBg} borderWidth="1px" borderColor={borderColor} color={t.pillColor} fontSize="xs" fontWeight="700">
                  {activeScopeLabel === "--" ? 0 : activeScopeLabel} Active Scope
                </Badge>
                <Button size="sm" h="34px" variant="outline" borderRadius="full" borderColor={borderColor} bg={surface} leftIcon={<FiRefreshCw />} onClick={() => { void refresh().catch(() => undefined); }}>
                  Refresh
                </Button>
              </HStack>
            }
          />
          {isHrMobile ? (
            <HrMobileKpiStrip
              items={[
                {
                  label: "Leave Types",
                  value: canReadConfiguration && workforcePolicyStore.catalogState.leaveTypes.loaded ? workforcePolicyStore.leaveTypes.filter((item) => item.status === "active").length : 0,
                  color: t.headingColor,
                },
                {
                  label: "Policies",
                  value: canReadConfiguration && workforcePolicyStore.catalogState.leavePolicies.loaded ? workforcePolicyStore.leavePolicies.filter((item) => item.status === "active").length : 0,
                  color: t.accentHex,
                },
                {
                  label: "Scope",
                  value: activeScopeLabel === "--" ? 0 : activeScopeLabel,
                  color: "teal.500",
                },
              ]}
            />
          ) : (
            <SimpleGrid columns={{ base: 2, sm: 3 }} spacing={{ base: 2.5, md: 3.5 }} w="full">
              <V2StatCard label="Leave Types" value={canReadConfiguration && workforcePolicyStore.catalogState.leaveTypes.loaded ? workforcePolicyStore.leaveTypes.filter((item) => item.status === "active").length : 0} detail="Active categories" icon={FiTag} accent="blue" />
              <V2StatCard label="Leave Policies" value={canReadConfiguration && workforcePolicyStore.catalogState.leavePolicies.loaded ? workforcePolicyStore.leavePolicies.filter((item) => item.status === "active").length : 0} detail="Configured rulesets" icon={FiCalendar} accent="purple" />
              <Box gridColumn={{ base: "span 2", sm: "auto" }} minW={0}>
                <V2StatCard label="Active Scope" value={activeScopeLabel === "--" ? 0 : activeScopeLabel} detail="Scoped assignments" icon={FiLink} accent="teal" />
              </Box>
            </SimpleGrid>
          )}

          {!companyId ? <Alert status="warning" borderRadius="14px"><AlertIcon /><AlertDescription>Select a company before managing leave policies.</AlertDescription></Alert> : null}
          {canReadConfiguration && (catalogKeys.split(",") as PolicyCatalogKey[]).some((key) => workforcePolicyStore.catalogState[key]?.error) ? <Alert status="error" borderRadius="14px"><AlertIcon /><AlertDescription>{(catalogKeys.split(",") as PolicyCatalogKey[]).map((key) => workforcePolicyStore.catalogState[key]?.error).filter(Boolean).join(" ")}</AlertDescription><Button ml="auto" size="xs" borderRadius="full" variant="outline" onClick={() => { void loadCatalogs(true).catch(() => undefined); }}>Retry</Button></Alert> : null}

          <Tabs index={tabIndex} onChange={setTabIndex} variant="unstyled" isLazy lazyBehavior="unmount" minW={0} maxW="100%">
            <TabList
              bg={surface}
              p={1.5}
              borderRadius="16px"
              borderWidth="1px"
              borderColor={borderColor}
              boxShadow={t.cardShadow}
              flexWrap={{ base: "nowrap", md: "wrap" }}
              overflowX={{ base: "auto", md: "visible" }}
              gap={1}
              display="flex"
              w={{ base: "full", md: "fit-content" }}
              maxW="100%"
              sx={{ scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}
            >
              {canViewConfiguration ? <Tab {...tabStyle}>Leave types</Tab> : null}
              {canViewConfiguration ? <Tab {...tabStyle}>Leave policies</Tab> : null}
              {canViewConfiguration ? <Tab {...tabStyle}>Assignments</Tab> : null}
              {canViewConfiguration ? <Tab {...tabStyle}>Coverage</Tab> : null}
              {canViewOperations ? <Tab {...tabStyle}>Requests</Tab> : null}
              {canViewOperations ? <Tab {...tabStyle}>Encashments</Tab> : null}
              {canViewOperations ? <Tab {...tabStyle}>Comp-off claims</Tab> : null}
              {canViewOperations ? <Tab {...tabStyle}>Balances</Tab> : null}
              {canManageBalances ? <Tab {...tabStyle}>Year-end</Tab> : null}
            </TabList>

            <Box mt={3} bg={surface} borderWidth="1px" borderColor={borderColor} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden" minW={0} maxW="100%">
              {canReadConfiguration && tabIndex < 3 ? (
                <Flex px={{ base: 3.5, md: 4 }} py={3} borderBottomWidth="1px" borderColor={borderColor} direction={{ base: "column", sm: "row" }} justify="space-between" align={{ base: "stretch", sm: "center" }} gap={2.5}>
                  <Box flex={1}>
                    {tabIndex < 2 ? (
                      <InputGroup size="sm" maxW={{ base: "full", md: "300px" }}>
                        <InputLeftElement pointerEvents="none" h="34px" color={muted}><FiSearch /></InputLeftElement>
                        <Input h="34px" borderRadius="full" bg={pageBg} borderColor={borderColor} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search leave configuration..." />
                      </InputGroup>
                    ) : (
                      <Text fontSize="sm" fontWeight="800" color={t.headingColor}>Leave Policy Assignments</Text>
                    )}
                  </Box>
                  {canManage && companyId ? (
                    <Button size="sm" h="34px" borderRadius="full" px={4} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} leftIcon={<FiPlus />} flexShrink={0} onClick={() => tabIndex === 0 ? openType() : tabIndex === 1 ? openPolicy("create") : openAssignment()}>
                      {tabIndex === 0 ? "New leave type" : tabIndex === 1 ? "New policy" : "New assignment"}
                    </Button>
                  ) : null}
                </Flex>
              ) : null}
              <TabPanels minW={0}>
                {canViewConfiguration ? <TabPanel p={{ base: 3.5, md: 4 }} minW={0}>{configurationScopeMissing ? <HrScopeNotice /> : <LeaveTypeList />}</TabPanel> : null}
                {canViewConfiguration ? <TabPanel p={{ base: 3.5, md: 4 }} minW={0}>{configurationScopeMissing ? <HrScopeNotice /> : <LeavePolicyList />}</TabPanel> : null}
                {canViewConfiguration ? <TabPanel p={{ base: 3.5, md: 4 }} minW={0}>{configurationScopeMissing ? <HrScopeNotice /> : <PolicyAssignmentsPanel companyId={companyId} canManage={canManage} borderColor={borderColor} muted={muted} lockedResourceType="leave_policy" onEndAssignment={(assignment) => openAssignment(assignment)} refreshKey={assignmentRevision} />}</TabPanel> : null}
                {canViewConfiguration ? <TabPanel p={{ base: 3.5, md: 4 }} minW={0}>{configurationScopeMissing ? <HrScopeNotice /> : <LeaveCoveragePanel companyId={companyId} borderColor={borderColor} muted={muted} onManageAssignments={() => setTabIndex(2)} />}</TabPanel> : null}
                {canViewOperations ? <TabPanel p={{ base: 3.5, md: 4 }} minW={0}><LeaveRequestsPanel companyId={companyId} borderColor={borderColor} muted={muted} /></TabPanel> : null}
                {canViewOperations ? <TabPanel p={{ base: 3.5, md: 4 }} minW={0}><LeaveEncashmentsPanel companyId={companyId} canSettle={canSettleEncashments} borderColor={borderColor} muted={muted} /></TabPanel> : null}
                {canViewOperations ? <TabPanel p={{ base: 3.5, md: 4 }} minW={0}><CompOffClaimsPanel companyId={companyId} borderColor={borderColor} muted={muted} /></TabPanel> : null}
                {canViewOperations ? <TabPanel p={{ base: 3.5, md: 4 }} minW={0}><LeaveBalancesPanel companyId={companyId} borderColor={borderColor} muted={muted} /></TabPanel> : null}
                {canManageBalances ? <TabPanel p={{ base: 3.5, md: 4 }} minW={0}><LeaveYearEndPanel companyId={companyId} borderColor={borderColor} muted={muted} /></TabPanel> : null}
              </TabPanels>
            </Box>
          </Tabs>
        </Stack>

        <LeaveTypeDrawer isOpen={typeDisclosure.isOpen} onClose={typeDisclosure.onClose} companyId={companyId} leaveType={editingLeaveType} onSaved={refresh} />
        <LeavePolicyDrawer isOpen={policyDisclosure.isOpen} onClose={policyDisclosure.onClose} companyId={companyId} mode={policyEditor.mode} resource={policyEditor.resource} version={policyEditor.version} leaveTypes={workforcePolicyStore.leaveTypes} onSaved={refresh} onPublished={(policyId) => openAssignment(null, policyId)} />
        <PolicyHistoryDrawer isOpen={historyDisclosure.isOpen} onClose={historyDisclosure.onClose} resourceType="leave_policy" resource={historyResource} />
        <PolicyAssignmentDrawer isOpen={assignmentDisclosure.isOpen} onClose={assignmentDisclosure.onClose} companyId={companyId} attendancePolicies={[]} workSchedules={[]} holidayCalendars={[]} leavePolicies={workforcePolicyStore.leavePolicies} allowedResourceTypes={LEAVE_RESOURCE_TYPES as any} initialResourceType="leave_policy" initialResourceId={assignmentResourceId} scopeOptions={scopeOptions} assignment={endingAssignment} onSaved={assignmentSaved} />
        <ArchiveLeaveDialog isOpen={archiveDisclosure.isOpen} onClose={archiveDisclosure.onClose} title={archiveTarget?.kind === "type" ? `Archive ${archiveTarget.item.name}` : archiveTarget?.kind === "policy" ? `Archive ${archiveTarget.item.name}` : "Archive configuration"} description={archiveTarget?.kind === "type" ? "Existing published policy versions keep their historical rule snapshot. This type cannot be used in new versions after archiving." : "Active or scheduled assignments must be ended before this policy can be archived."} submitting={workforcePolicyStore.submitting} onConfirm={archive} />
        <ArchiveLeaveDialog isOpen={draftCancelDisclosure.isOpen} onClose={draftCancelDisclosure.onClose} title={draftCancelTarget ? `Discard draft v${draftCancelTarget.draftVersion?.versionNumber}` : "Discard leave policy draft"} description="The published policy remains unchanged. This draft stays in version history as cancelled and cannot be edited or published afterward." reasonLabel="Reason for discarding" confirmLabel="Discard draft" submitting={workforcePolicyStore.submitting} onConfirm={cancelDraft} />
      </Box>
    </PermissionGate>
  );
});

export default observer(function ScopedLeaveManagementWorkspace() {
  return <LeaveManagementWorkspace key={`${policyReadContextKey(stores.auth.user, stores.auth.role)}:${stores.companyStore.getActiveCompanyId()}`} />;
});
