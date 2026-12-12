"use client";

import axios from "axios";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert, AlertDescription, AlertIcon, Badge, Box, Button, Center, Flex, Heading,
  HStack, IconButton, Input, InputGroup, InputLeftElement, Select, SimpleGrid,
  Skeleton, Stack, Table, TableContainer, Tbody, Td, Text, Th, Thead, Tooltip, Tr,
  useColorModeValue,
} from "@chakra-ui/react";
import { FiChevronLeft, FiChevronRight, FiClock, FiEdit2, FiGitBranch, FiLink, FiPlus, FiRefreshCw, FiSearch } from "react-icons/fi";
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
  const sequence = useRef(0);
  const border = useColorModeValue("gray.200", "gray.700");
  const muted = useColorModeValue("gray.600", "gray.400");
  const head = useColorModeValue("gray.50", "gray.800");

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
      <Button size="xs" variant="outline" leftIcon={<FiGitBranch />} onClick={() => openHistory(item)}>History</Button>
      {canManage && item.status === "active" ? <Button size="xs" leftIcon={item.draftVersion ? <FiEdit2 /> : <FiPlus />} onClick={() => setEditor({ mode: item.draftVersion ? "edit_draft" : "new_version", item, version: item.draftVersion || item.latestPublishedVersion || null })}>{item.draftVersion ? "Edit draft" : "New version"}</Button> : null}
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

  return <Stack spacing={4}>
    <Flex gap={3} justify="space-between" align={{ base: "start", sm: "center" }} direction={{ base: "column", sm: "row" }}>
      <Heading as="h2" size="md">Shift templates</Heading>
      <HStack flexWrap="wrap">
        <Tooltip label="Refresh shift templates"><IconButton aria-label="Refresh shift templates" icon={<FiRefreshCw />} variant="outline" size="sm" isLoading={loading} onClick={() => setReload((value) => value + 1)} /></Tooltip>
        <Button as="a" href="/dashboard/workforce-policies?tab=assignments" size="sm" variant="outline" leftIcon={<FiLink />}>Assignments</Button>
        {canManage ? <Button size="sm" colorScheme="blue" leftIcon={<FiPlus />} onClick={() => setEditor({ mode: "create", item: null, version: null })}>New shift template</Button> : null}
      </HStack>
    </Flex>
    <Flex gap={3} direction={{ base: "column", sm: "row" }}>
      <InputGroup maxW={{ sm: "400px" }}><InputLeftElement pointerEvents="none"><FiSearch /></InputLeftElement><Input aria-label="Search shift templates" placeholder="Shift name or code" value={search} maxLength={100} onChange={(event) => setSearch(event.target.value)} /></InputGroup>
      <Select aria-label="Shift template status" maxW={{ sm: "180px" }} value={query.status} onChange={(event) => setQuery((current) => ({ ...current, status: event.target.value, page: 1 }))}><option value="active">Active</option><option value="archived">Archived</option><option value="">All statuses</option></Select>
    </Flex>
    {error ? <Alert status="error" borderRadius="md"><AlertIcon /><AlertDescription>{error}</AlertDescription><Button size="sm" ml="auto" flexShrink={0} onClick={() => setReload((value) => value + 1)}>Retry</Button></Alert> : null}
    {loading ? <Stack aria-label="Loading shift templates"><Skeleton h="70px" /><Skeleton h="70px" /><Skeleton h="70px" /></Stack> : error ? null : !items.length ? <Center py={12}><Stack align="center"><FiClock size={28} /><Text color={muted}>{query.search || query.status !== "active" ? "No shift templates match these filters." : "No shift templates yet."}</Text></Stack></Center> : <>
      <TableContainer display={{ base: "none", lg: "block" }} borderWidth="1px" borderColor={border} borderRadius="md" whiteSpace="normal">
        <Table size="sm" sx={{ td: { py: 4, whiteSpace: "normal" } }}><Thead bg={head}><Tr><Th>Shift</Th><Th>Hours and timezone</Th><Th>Working days</Th><Th>Version</Th><Th isNumeric>Scope assignments</Th><Th textAlign="right">Actions</Th></Tr></Thead><Tbody>{items.map((item) => <Tr key={item._id}><Td><Text fontWeight="700">{item.name}</Text><Text fontSize="xs" color={muted}>{item.code}</Text></Td><Td>{timing(item)}</Td><Td>{days(item)}</Td><Td>{version(item)}</Td><Td isNumeric>{item.assignmentCount || 0}</Td><Td>{actions(item)}</Td></Tr>)}</Tbody></Table>
      </TableContainer>
      <Stack display={{ base: "flex", lg: "none" }} spacing={3}>{items.map((item) => <Box key={item._id} borderWidth="1px" borderColor={border} borderRadius="md" p={4}><Flex justify="space-between" gap={3}><Box minW={0}><Text fontWeight="700" overflowWrap="anywhere">{item.name}</Text><Text fontSize="xs" color={muted}>{item.code}</Text></Box>{version(item)}</Flex><SimpleGrid columns={{ base: 1, sm: 2 }} gap={3} my={3}>{timing(item)}{days(item)}</SimpleGrid><Text color={muted} fontSize="xs" mb={3}>{item.assignmentCount || 0} scope assignments</Text>{actions(item)}</Box>)}</Stack>
    </>}
    <Flex gap={3} justify="space-between" align="center" flexWrap="wrap"><Text fontSize="sm" color={muted}>{loading ? "Loading..." : error ? "Results unavailable" : `${pagination.total} matching templates`}</Text><HStack><Tooltip label="Previous page"><IconButton aria-label="Previous shift page" icon={<FiChevronLeft />} variant="outline" size="sm" isDisabled={loading || !!error || query.page <= 1} onClick={() => setQuery((current) => ({ ...current, page: current.page - 1 }))} /></Tooltip><Text fontSize="sm">{query.page} / {pagination.totalPages}</Text><Tooltip label="Next page"><IconButton aria-label="Next shift page" icon={<FiChevronRight />} variant="outline" size="sm" isDisabled={loading || !!error || query.page >= pagination.totalPages} onClick={() => setQuery((current) => ({ ...current, page: current.page + 1 }))} /></Tooltip></HStack></Flex>
    {editor ? <WorkScheduleDrawer isOpen templateMode onClose={() => setEditor(null)} companyId={companyId} mode={editor.mode} resource={editor.item} version={editor.version} onSaved={saved} /> : null}
    {history ? <PolicyHistoryDrawer isOpen onClose={() => setHistory(null)} resourceType="work_schedule" resource={history} /> : null}
  </Stack>;
});

export default ShiftTemplatesPanel;
