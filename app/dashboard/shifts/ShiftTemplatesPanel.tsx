"use client";

import axios from "axios";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert, AlertDescription, AlertIcon, Badge, Box, Button, Center, Flex, Heading,
  HStack, IconButton, Input, InputGroup, InputLeftElement, Select, SimpleGrid,
  Skeleton, Stack, Table, TableContainer, Tbody, Td, Text, Th, Thead, Tooltip, Tr,
} from "@chakra-ui/react";
import { FiCheckCircle, FiChevronLeft, FiChevronRight, FiClock, FiEdit2, FiFileText, FiGitBranch, FiLayers, FiLink, FiList, FiPlus, FiRefreshCw, FiSearch } from "react-icons/fi";
import { useWorkspaceV2Tokens, V2StatCard } from "@/app/component/common/WorkspaceV2Primitives";
import { HrMobileKpiStrip } from "@/app/component/hradmin/mobile/HrModuleMobilePrimitives";
import MobileShiftsScreen from "@/app/component/hradmin/mobile/MobileShiftsScreen";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";
import WorkScheduleDrawer from "../workforce-policies/components/WorkScheduleDrawer";
import PolicyHistoryDrawer from "../workforce-policies/components/PolicyHistoryDrawer";
import PolicyLifecycleActions from "../workforce-policies/components/PolicyLifecycleActions";
import { formatPolicyDate } from "@/app/config/utils/policyDates";
import { PolicyVersion, WorkforcePolicyItem, WorkScheduleRules, workforcePolicyStore } from "@/app/store/workforcePolicyStore/workforcePolicyStore";
import { displayedShiftVersion, saturdaySummary, shiftHours, shiftTiming } from "./shiftTemplate.utils";

type Editor = { mode: "create" | "edit_draft" | "new_version"; item: WorkforcePolicyItem | null; version: PolicyVersion | null };
const PAGE_SIZE = 20;

const ShiftTemplatesPanel = observer(function ShiftTemplatesPanel({ companyId, canManage, onTotalChange }: {
  companyId: string;
  canManage: boolean;
  onTotalChange?: (total: number | null) => void;
}) {
  const [query, setQuery] = useState({ search: "", status: "active", page: 1 });
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<WorkforcePolicyItem[]>([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [history, setHistory] = useState<WorkforcePolicyItem | null>(null);
  const [viewMode, setViewMode] = useState<"table" | "compact">("table");
  const sequence = useRef(0);
  const t = useWorkspaceV2Tokens();
  const muted = t.mutedColor;

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery((current) => current.search === search.trim() ? current : { ...current, search: search.trim(), page: 1 }), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const request = ++sequence.current, controller = new AbortController();
    setLoading(true); setError(""); onTotalChange?.(null);
    if (!companyId) { setItems([]); setLoading(false); return () => controller.abort(); }
    // Reuse the scoped schedule endpoint, with bounded pages rather than the first 100 catalog rows.
    axios.get("/workforce-policies/work-schedules", {
      params: { companyId, ...query, limit: PAGE_SIZE }, signal: controller.signal, timeout: 30_000,
    }).then((response) => {
      if (request !== sequence.current || controller.signal.aborted) return;
      const page = response.data?.pagination || { total: 0, totalPages: 1 };
      if (query.page > Math.max(1, page.totalPages)) {
        setQuery((current) => ({ ...current, page: Math.max(1, page.totalPages) })); return;
      }
      setItems(response.data?.data || []); setPagination(page); onTotalChange?.(page.total);
    }).catch((failure) => {
      if (request !== sequence.current || controller.signal.aborted) return;
      setError(failure?.response?.data?.message || failure?.message || "Could not load shift templates");
    }).finally(() => {
      if (request === sequence.current && !controller.signal.aborted) setLoading(false);
    });
    return () => { controller.abort(); sequence.current += 1; };
  }, [companyId, query, reload, onTotalChange]);

  const saved = useCallback(async () => {
    workforcePolicyStore.invalidateCatalogs();
    setReload((value) => value + 1);
  }, []);
  const openHistory = (item: WorkforcePolicyItem) => {
    setHistory(item);
    void workforcePolicyStore.fetchResourceDetail("work_schedule", item._id, companyId).catch(() => undefined);
  };
  const actions = (item: WorkforcePolicyItem) => (
    <HStack spacing={2} flexWrap="wrap" justify={{ base: "flex-start", lg: "flex-end" }}>
      <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} leftIcon={<FiGitBranch />} onClick={() => openHistory(item)}>History</Button>
      {canManage && item.status === "active" ? <Button size="xs" borderRadius="full" variant="outline" borderColor={t.borderColor} leftIcon={item.draftVersion ? <FiEdit2 /> : <FiPlus />} onClick={() => setEditor({ mode: item.draftVersion ? "edit_draft" : "new_version", item, version: item.draftVersion || item.latestPublishedVersion || null })}>{item.draftVersion ? "Edit draft" : "New version"}</Button> : null}
      {canManage ? <PolicyLifecycleActions item={item} type="work_schedule" companyId={companyId} onChanged={saved} /> : null}
    </HStack>
  );
  const timing = (item: WorkforcePolicyItem) => {
    const rules = displayedShiftVersion(item)?.rules as WorkScheduleRules | undefined;
    const value = shiftTiming(rules);
    return <Box>{value ? <><Text fontWeight="600">{rules?.startTime} - {rules?.endTime}{value.overnight ? " (+1 day)" : ""}</Text><Text color={muted} fontSize="xs">{shiftHours(value.workMinutes)} work / {value.breakMinutes}m unpaid break</Text></> : <Text color={muted}>Not configured</Text>}<Text color={muted} fontSize="xs">{rules?.timezone || "Timezone not set"}</Text></Box>;
  };
  const days = (item: WorkforcePolicyItem) => {
    const rules = displayedShiftVersion(item)?.rules as WorkScheduleRules | undefined;
    return <Box><Text>{rules?.workingDays?.map((day) => day.slice(0, 3)).join(", ") || "No regular weekdays"}</Text><Text color={muted} fontSize="xs">{saturdaySummary(rules)}</Text><Text color={muted} fontSize="xs">{rules?.defaultWorkMode === "remote" ? "Permanent WFH" : "Office"}</Text></Box>;
  };
  const version = (item: WorkforcePolicyItem) => <Stack spacing={1} align="start">
    {item.latestPublishedVersion ? <><Badge colorScheme="green">Published v{item.latestPublishedVersion.versionNumber}</Badge><Text fontSize="xs" color={muted}>From {formatPolicyDate(item.latestPublishedVersion.effectiveFrom)}</Text></> : <Badge colorScheme="orange">Draft only</Badge>}
    {item.draftVersion && item.latestPublishedVersion ? <Badge colorScheme="yellow">Draft v{item.draftVersion.versionNumber}</Badge> : null}
    {item.status === "archived" ? <Badge>Archived</Badge> : null}
  </Stack>;

  const publishedCount = items.filter((item) => Boolean(item.latestPublishedVersion)).length;
  const isHrMobile = useIsHrAdminMobile();
  return <Stack spacing={{ base: 3, md: 3.5 }}>
    {isHrMobile ? (
      <MobileShiftsScreen
        items={items}
        loading={loading}
        error={error}
        total={pagination.total}
        publishedCount={publishedCount}
        page={query.page}
        totalPages={pagination.totalPages}
        search={search}
        status={query.status}
        canManage={canManage}
        onSearchChange={setSearch}
        onStatusChange={(nextStatus) => setQuery((current) => ({ ...current, status: nextStatus, page: 1 }))}
        onPageChange={(nextPage) => setQuery((current) => ({ ...current, page: nextPage }))}
        onRefresh={() => setReload((value) => value + 1)}
        onCreate={() => setEditor({ mode: "create", item: null, version: null })}
        onEdit={(item) => setEditor({ mode: item.draftVersion ? "edit_draft" : "new_version", item, version: item.draftVersion || item.latestPublishedVersion || null })}
        onHistory={openHistory}
      />
    ) : (
    <>
    <SimpleGrid columns={3} spacing={{ base: 2, md: 3.5 }}>
      <V2StatCard label="Templates" value={loading ? "..." : pagination.total} detail="Scoped shift templates" icon={FiClock} accent="blue" />
      <V2StatCard label="Published" value={loading ? "..." : publishedCount} detail={`Out of ${items.length} shown`} icon={FiCheckCircle} accent="green" />
      <V2StatCard label="Page" value={`${query.page} / ${pagination.totalPages}`} detail="Schedule directory page" icon={FiFileText} accent="purple" />
    </SimpleGrid>

    <Box bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden" minW={0}>
      <Box p={{ base: 3.5, md: 4 }} borderBottomWidth="1px" borderColor={t.borderColor}>
        <Flex gap={3} justify="space-between" align={{ base: "stretch", lg: "center" }} direction={{ base: "column", lg: "row" }} mb={3}>
          <Box>
            <Heading as="h2" size="sm" fontWeight="800" color={t.headingColor}>Shift templates</Heading>
            <Text fontSize="xs" color={t.mutedColor}>Reusable schedule rules and published policy versions</Text>
          </Box>
          <HStack flexWrap="wrap" spacing={2}>
            <HStack display={{ base: "none", lg: "flex" }} p={1} bg={t.subtleSurfaceBg} borderRadius="full" borderWidth="1px" borderColor={t.borderColor} spacing={0.5}>
              <Button size="xs" borderRadius="full" leftIcon={<FiList />} variant="ghost" fontWeight={viewMode === "table" ? "700" : "600"} bg={viewMode === "table" ? t.pillBg : "transparent"} color={viewMode === "table" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "table" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("table")}>Table</Button>
              <Button size="xs" borderRadius="full" leftIcon={<FiLayers />} variant="ghost" fontWeight={viewMode === "compact" ? "700" : "600"} bg={viewMode === "compact" ? t.pillBg : "transparent"} color={viewMode === "compact" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "compact" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("compact")}>Compact</Button>
            </HStack>
            <Tooltip label="Refresh shift templates"><IconButton aria-label="Refresh shift templates" icon={<FiRefreshCw />} variant="outline" borderRadius="full" borderColor={t.borderColor} size="sm" isLoading={loading} onClick={() => setReload((value) => value + 1)} /></Tooltip>
            <Button as="a" href="/dashboard/workforce-policies?tab=assignments" size="sm" variant="outline" borderRadius="full" borderColor={t.borderColor} leftIcon={<FiLink />}>Assignments</Button>
            {canManage ? <Button size="sm" borderRadius="full" px={4} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} leftIcon={<FiPlus />} onClick={() => setEditor({ mode: "create", item: null, version: null })}>New shift template</Button> : null}
          </HStack>
        </Flex>
        <Flex gap={2.5} direction={{ base: "column", sm: "row" }}>
          <InputGroup size="sm" maxW={{ sm: "380px" }}><InputLeftElement pointerEvents="none" color={t.mutedColor}><FiSearch /></InputLeftElement><Input aria-label="Search shift templates" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} placeholder="Shift name or code" value={search} maxLength={100} onChange={(event) => setSearch(event.target.value)} /></InputGroup>
          <Select aria-label="Shift template status" size="sm" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} maxW={{ sm: "190px" }} value={query.status} onChange={(event) => setQuery((current) => ({ ...current, status: event.target.value, page: 1 }))}><option value="active">Active</option><option value="archived">Archived</option><option value="">All statuses</option></Select>
        </Flex>
      </Box>

      {error ? <Box p={3.5}><Alert status="error" borderRadius="12px"><AlertIcon /><AlertDescription>{error}</AlertDescription><Button size="sm" borderRadius="full" ml="auto" flexShrink={0} onClick={() => setReload((value) => value + 1)}>Retry</Button></Alert></Box> : null}
      {loading ? <Stack p={4} aria-label="Loading shift templates" spacing={3}><Skeleton h="64px" borderRadius="12px" /><Skeleton h="64px" borderRadius="12px" /><Skeleton h="64px" borderRadius="12px" /></Stack> : error ? null : !items.length ? <Center py={12}><Stack align="center"><FiClock size={28} color={t.mutedColor} /><Text fontSize="sm" color={muted}>{query.search || query.status !== "active" ? "No shift templates match these filters." : "No shift templates yet."}</Text></Stack></Center> : <>
        {viewMode === "table" && (
          <Box display={{ base: "none", lg: "block" }}>
            <TableContainer whiteSpace="normal" overflowX="auto">
              <Table size="sm" sx={{ td: { py: 3.5, whiteSpace: "normal" } }}><Thead bg={t.tableHeadBg}><Tr><Th>Shift</Th><Th>Hours and timezone</Th><Th>Working days</Th><Th>Version</Th><Th isNumeric>Scope assignments</Th><Th textAlign="right">Actions</Th></Tr></Thead><Tbody>{items.map((item) => <Tr key={item._id} _hover={{ bg: t.hoverSurfaceBg }}><Td><Text fontWeight="700" color={t.headingColor}>{item.name}</Text><Text fontSize="xs" color={muted}>{item.code}</Text></Td><Td>{timing(item)}</Td><Td>{days(item)}</Td><Td>{version(item)}</Td><Td isNumeric fontWeight="700">{item.assignmentCount || 0}</Td><Td>{actions(item)}</Td></Tr>)}</Tbody></Table>
            </TableContainer>
          </Box>
        )}
        <Stack display={{ base: "flex", lg: viewMode === "compact" ? "flex" : "none" }} spacing={2.5} p={{ base: 3, md: 3.5 }}>
          {items.map((item) => (
            <Box key={item._id} borderWidth="1px" borderColor={t.borderColor} borderLeftWidth="4px" borderLeftColor={item.latestPublishedVersion ? "green.400" : "orange.400"} bg={t.subtleSurfaceBg} borderRadius="14px" p={3.5}>
              <Flex justify="space-between" gap={3} align="start" flexWrap="wrap">
                <Box minW={0}>
                  <Text fontWeight="700" fontSize="sm" overflowWrap="anywhere" color={t.headingColor}>{item.name}</Text>
                  <Text fontSize="xs" color={muted}>{item.code}</Text>
                </Box>
                {version(item)}
              </Flex>
              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3} my={2.5}>{timing(item)}{days(item)}</SimpleGrid>
              <Flex justify="space-between" align={{ base: "start", sm: "center" }} direction={{ base: "column", sm: "row" }} gap={2} pt={2} borderTopWidth="1px" borderColor={t.borderColor}>
                <Text color={muted} fontSize="xs" fontWeight="600">{item.assignmentCount || 0} scope assignments</Text>
                {actions(item)}
              </Flex>
            </Box>
          ))}
        </Stack>
      </>}
      <Flex gap={3} justify="space-between" align="center" flexWrap="wrap" px={{ base: 3.5, md: 4 }} py={3} borderTopWidth="1px" borderColor={t.borderColor}>
        <Text fontSize="xs" fontWeight="600" color={muted}>{loading ? "Loading..." : error ? "Results unavailable" : `${pagination.total} matching templates`}</Text>
        <HStack spacing={2}>
          <Tooltip label="Previous page"><IconButton aria-label="Previous shift page" icon={<FiChevronLeft />} variant="outline" borderRadius="full" borderColor={t.borderColor} size="xs" isDisabled={loading || !!error || query.page <= 1} onClick={() => setQuery((current) => ({ ...current, page: current.page - 1 }))} /></Tooltip>
          <Text fontSize="xs" fontWeight="700" color={muted}>{query.page} / {pagination.totalPages}</Text>
          <Tooltip label="Next page"><IconButton aria-label="Next shift page" icon={<FiChevronRight />} variant="outline" borderRadius="full" borderColor={t.borderColor} size="xs" isDisabled={loading || !!error || query.page >= pagination.totalPages} onClick={() => setQuery((current) => ({ ...current, page: current.page + 1 }))} /></Tooltip>
        </HStack>
      </Flex>
    </Box>
    </>
    )}
    {editor ? <WorkScheduleDrawer isOpen templateMode onClose={() => setEditor(null)} companyId={companyId} mode={editor.mode} resource={editor.item} version={editor.version} onSaved={saved} /> : null}
    {history ? <PolicyHistoryDrawer isOpen onClose={() => setHistory(null)} resourceType="work_schedule" resource={history} /> : null}
  </Stack>;
});

export default ShiftTemplatesPanel;
