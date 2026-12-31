"use client";

import { Alert, AlertIcon, Badge, Box, Button, Center, Flex, FormControl, FormLabel, HStack, Icon, Input, InputGroup, InputLeftElement, Select, SimpleGrid, Skeleton, Stack, Table, TableContainer, Tbody, Td, Text, Th, Thead, Tr } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { FiBriefcase, FiCheckCircle, FiLayers, FiList, FiPlus, FiRefreshCw, FiSearch, FiSliders } from "react-icons/fi";
import stores from "@/app/store/stores";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { emptyPage, PageResult, Project, projectGet, ProjectOptions } from "./projectApi";
import ProjectPagination from "./ProjectPagination";
import ProjectDrawer from "./ProjectDrawer";
import PermissionGate from "@/app/component/common/PermissionGate";
import { useWorkspaceV2Tokens, V2PageHeader, V2StatCard } from "@/app/component/common/WorkspaceV2Primitives";
import { HrMobileKpiStrip } from "@/app/component/hradmin/mobile/HrModuleMobilePrimitives";
import MobileProjectsScreen from "@/app/component/hradmin/mobile/MobileProjectsScreen";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";

export default observer(function ProjectsWorkspace() {
  const t = useWorkspaceV2Tokens();
  const isHrMobile = useIsHrAdminMobile();
  const [options, setOptions] = useState<ProjectOptions | null>(null);
  const [scope, setScope] = useState<"all" | "managed" | "">("");
  const [status, setStatus] = useState("active");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<"table" | "compact">("table");
  const [rows, setRows] = useState<Project[]>([]);
  const [pagination, setPagination] = useState(emptyPage);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [opened, setOpened] = useState<{ id?: string } | null>(null);
  const ready = stores.auth.sessionReady && Boolean(stores.auth.user);
  const superadmin = String(stores.auth.user?.role || "").toLowerCase() === "superadmin";
  const sessionAccess = stores.auth.user?.projectAccess?.canAccessWorkspace === true;
  const canAccessWorkspace = sessionAccess && (options?.canAccessWorkspace ?? true);
  useEffect(() => {
    const timeout = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(timeout);
  }, [search]);
  useEffect(() => {
    if (!ready || superadmin || !sessionAccess) return;
    const controller = new AbortController();
    projectGet<{ data: ProjectOptions }>("/options", undefined, controller.signal).then(({ data }) => {
      if (controller.signal.aborted) return;
      setOptions(data); setScope((value) => value && data.scopes.includes(value) ? value : data.scopes.includes("all") ? "all" : data.scopes.includes("managed") ? "managed" : "");
      if (!data.canAccessWorkspace) setLoading(false);
    }).catch((err) => { if (!controller.signal.aborted) { setError(getApiErrorMessage(err?.response?.data || err, "Unable to load project access")); setLoading(false); } });
    return () => controller.abort();
  }, [ready, superadmin, sessionAccess, revision]);
  useEffect(() => {
    if (!ready || !canAccessWorkspace || !scope) return;
    const controller = new AbortController();
    setLoading(true); setError("");
    projectGet<PageResult<Project>>("", { scope, status, search: query || undefined, page, limit: 20 }, controller.signal)
      .then((result) => { if (!controller.signal.aborted) { setRows(result.data); setPagination(result.pagination); } })
      .catch((err) => { if (!controller.signal.aborted) { setRows([]); setError(getApiErrorMessage(err?.response?.data || err, "Unable to load projects")); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [ready, canAccessWorkspace, scope, status, query, page, revision]);
  if (superadmin) return <Box w="full" minW={0}><Alert status="info" borderRadius="14px"><AlertIcon />Projects are available from company accounts.</Alert></Box>;
  if (!ready) return <Stack w="full" minW={0} spacing={3}><Skeleton h="84px" borderRadius="18px" /><Skeleton h="220px" borderRadius="18px" /></Stack>;
  const activeCount = rows.filter((project) => project.status === "active").length;
  return <PermissionGate allowed={canAccessWorkspace} title="Project management only" description="This workspace is available to project managers and authorized HR users." fallbackHref="/dashboard/calendar"><Box w="full" minW={0}><Stack spacing={{ base: 3, md: 3.5 }} w="full" minW={0} maxW="1520px" mx="auto">
    {isHrMobile ? (
      <MobileProjectsScreen
        rows={rows}
        loading={loading}
        error={error}
        pagination={pagination}
        activeCount={activeCount}
        search={search}
        status={status}
        scope={scope}
        scopes={options?.scopes || []}
        canCreate={Boolean(options?.canCreate)}
        onSearchChange={setSearch}
        onStatusChange={(nextStatus) => { setStatus(nextStatus); setPage(1); }}
        onScopeChange={(nextScope) => { setScope(nextScope); setPage(1); }}
        onPageChange={setPage}
        onRefresh={() => setRevision((value) => value + 1)}
        onCreate={() => setOpened({})}
        onOpenProject={(id) => setOpened({ id })}
      />
    ) : (
    <>
    <V2PageHeader
      icon={FiBriefcase}
      eyebrow="DELIVERY & WORKSTREAMS"
      titlePrefix="Project"
      titleHighlight="Directory"
      subtitle="Manage client and internal projects, work types, managers, and employee assignments."
      actions={
        <HStack spacing={2} flexWrap="wrap">
          <Button size="sm" h="34px" variant="outline" borderRadius="full" borderColor={t.borderColor} bg={t.surfaceBg} leftIcon={<FiRefreshCw />} onClick={() => setRevision((value) => value + 1)} isLoading={loading}>
            Refresh
          </Button>
          {options?.canCreate ? (
            <Button size="sm" h="34px" borderRadius="full" px={4} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} leftIcon={<FiPlus />} onClick={() => setOpened({})}>
              New project
            </Button>
          ) : null}
        </HStack>
      }
    />
    {isHrMobile ? (
      <HrMobileKpiStrip
        items={[
          { label: "Total", value: pagination.total },
          { label: "Showing", value: rows.length, color: "purple.500" },
          { label: "Active", value: activeCount, color: "green.500" },
          { label: "Page", value: `${pagination.page}/${pagination.totalPages}`, color: "orange.500" },
        ]}
      />
    ) : (
    <SimpleGrid columns={{ base: 2, lg: 4 }} spacing={{ base: 2.5, md: 3.5 }}>
      <V2StatCard label="Total Projects" value={pagination.total} detail="Matching scope" icon={FiBriefcase} accent="blue" />
      <V2StatCard label="Showing" value={rows.length} detail="On current page" icon={FiLayers} accent="purple" />
      <V2StatCard label="Active in View" value={activeCount} detail="Live workstreams" icon={FiCheckCircle} accent="green" />
      <V2StatCard label="Page" value={`${pagination.page} / ${pagination.totalPages}`} detail="Directory index" icon={FiSliders} accent="orange" />
    </SimpleGrid>
    )}
    {error && <Alert status="error" borderRadius="14px"><AlertIcon />{error}</Alert>}
    <Box borderWidth="1px" borderColor={t.borderColor} borderRadius="18px" bg={t.surfaceBg} boxShadow={t.cardShadow} overflow="hidden" minW={0} maxW="100%">
      <Flex px={{ base: 3.5, md: 4 }} py={3} borderBottomWidth="1px" borderColor={t.borderColor} gap={3} wrap="wrap" align="flex-end" justify="space-between">
        <Flex gap={2.5} wrap="wrap" align="flex-end" flex={1} minW={0}>
          <FormControl w={{ base: "full", md: "260px" }}>
            <FormLabel fontSize="xs" fontWeight="700" color={t.mutedColor} mb={1} htmlFor="project-search">Search</FormLabel>
            <InputGroup size="sm">
              <InputLeftElement pointerEvents="none" h="34px" color={t.mutedColor}><FiSearch /></InputLeftElement>
              <Input id="project-search" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} placeholder="Project name or code" maxLength={100} value={search} onChange={(event) => setSearch(event.target.value)} />
            </InputGroup>
          </FormControl>
          {options && options.scopes.length > 1 ? (
            <FormControl w={{ base: "full", sm: "195px" }}>
              <FormLabel fontSize="xs" fontWeight="700" color={t.mutedColor} mb={1} htmlFor="project-scope">View</FormLabel>
              <Select id="project-scope" size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} value={scope} onChange={(event) => { setScope(event.target.value as "all" | "managed"); setPage(1); }}>
                {options.scopes.map((item) => <option key={item} value={item}>{{ managed: "Managed by me", all: "Company projects" }[item]}</option>)}
              </Select>
            </FormControl>
          ) : null}
          <FormControl w={{ base: "full", sm: "165px" }}>
            <FormLabel fontSize="xs" fontWeight="700" color={t.mutedColor} mb={1} htmlFor="project-status">Status</FormLabel>
            <Select id="project-status" size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
              <option value="all">All statuses</option>
            </Select>
          </FormControl>
        </Flex>
        <HStack display={{ base: "none", lg: "flex" }} p={1} bg={t.subtleSurfaceBg} borderRadius="full" borderWidth="1px" borderColor={t.borderColor} spacing={0.5} flexShrink={0}>
          <Button size="xs" borderRadius="full" leftIcon={<FiList />} variant="ghost" fontWeight={viewMode === "table" ? "700" : "600"} bg={viewMode === "table" ? t.pillBg : "transparent"} color={viewMode === "table" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "table" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("table")}>Table</Button>
          <Button size="xs" borderRadius="full" leftIcon={<FiLayers />} variant="ghost" fontWeight={viewMode === "compact" ? "700" : "600"} bg={viewMode === "compact" ? t.pillBg : "transparent"} color={viewMode === "compact" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "compact" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("compact")}>Compact</Button>
        </HStack>
      </Flex>
      {loading ? <Stack p={4} spacing={2.5}>{[0, 1, 2].map((value) => <Skeleton key={value} h="52px" borderRadius="12px" />)}</Stack> : <>
        {!rows.length ? (
          <Box p={{ base: 4, md: 6 }}>
            <Center borderWidth="1px" borderStyle="dashed" borderColor={t.borderColor} borderRadius="16px" py={12} bg={t.subtleSurfaceBg}>
              <Stack align="center" spacing={2}>
                <Icon as={FiBriefcase} boxSize={7} color={t.mutedColor} />
                <Text fontWeight="700" color={t.headingColor}>No projects found.</Text>
                <Text fontSize="xs" color={t.mutedColor}>Adjust filters or create a new project to get started.</Text>
              </Stack>
            </Center>
          </Box>
        ) : (
          <>
            {viewMode === "table" ? (
              <Box display={{ base: "none", lg: "block" }} minW={0}>
                <TableContainer w="full" maxW="100%" overflowX="auto">
                  <Table size="sm">
                    <Thead bg={t.tableHeadBg}><Tr><Th>Project</Th><Th>Managers</Th><Th>Project dates</Th><Th>Status</Th></Tr></Thead>
                    <Tbody>
                      {rows.map((project) => (
                        <Tr key={project._id} _hover={{ bg: t.hoverSurfaceBg }}>
                          <Td py={3.5} maxW="350px" whiteSpace="normal">
                            <Button variant="link" color={t.headingColor} fontWeight="700" textAlign="left" whiteSpace="normal" overflowWrap="anywhere" _hover={{ color: t.accentHex, textDecoration: "underline" }} onClick={() => setOpened({ id: project._id })}>
                              {project.name}
                            </Button>
                            <Text mt={0.5} color={t.mutedColor} fontSize="xs">{project.code}</Text>
                          </Td>
                          <Td whiteSpace="normal" maxW="260px" fontSize="sm">{project.managers.map((person) => person.name || person.code).join(", ") || "-"}</Td>
                          <Td fontSize="sm">{project.startDate} to {project.endDate || "Ongoing"}</Td>
                          <Td><Badge borderRadius="full" px={2.5} colorScheme={project.status === "active" ? "green" : "gray"}>{project.status}</Badge></Td>
                        </Tr>
                      ))}
                    </Tbody>
                  </Table>
                </TableContainer>
              </Box>
            ) : null}
            <Stack display={{ base: "flex", lg: viewMode === "compact" ? "flex" : "none" }} spacing={2.5} p={{ base: 3, md: 4 }} minW={0}>
              {rows.map((project) => (
                <Box
                  key={project._id}
                  bg={t.subtleSurfaceBg}
                  borderWidth="1px"
                  borderColor={t.borderColor}
                  borderLeftWidth="4px"
                  borderLeftColor={project.status === "active" ? "green.400" : "gray.400"}
                  borderRadius="14px"
                  p={3.5}
                  minW={0}
                  cursor="pointer"
                  _hover={{ borderColor: t.accentHex }}
                  onClick={() => setOpened({ id: project._id })}
                >
                  <Flex justify="space-between" align="start" gap={2} flexWrap="wrap">
                    <Box minW={0} flex={1}>
                      <Text fontWeight="700" fontSize="sm" color={t.headingColor} wordBreak="break-word">{project.name}</Text>
                      <Text fontSize="xs" color={t.mutedColor}>{project.code}</Text>
                    </Box>
                    <Badge borderRadius="full" px={2.5} colorScheme={project.status === "active" ? "green" : "gray"}>{project.status}</Badge>
                  </Flex>
                  <SimpleGrid mt={2.5} columns={{ base: 1, sm: 2 }} spacing={2}>
                    <Box minW={0}><Text fontSize="xs" color={t.mutedColor}>Managers</Text><Text fontSize="xs" fontWeight="600" wordBreak="break-word">{project.managers.map((person) => person.name || person.code).join(", ") || "-"}</Text></Box>
                    <Box minW={0}><Text fontSize="xs" color={t.mutedColor}>Project dates</Text><Text fontSize="xs" fontWeight="600">{project.startDate} to {project.endDate || "Ongoing"}</Text></Box>
                  </SimpleGrid>
                </Box>
              ))}
            </Stack>
          </>
        )}
        <ProjectPagination value={pagination} loading={loading} onPage={setPage} />
      </>}
    </Box>
    </>
    )}
  </Stack>
    {options && <ProjectDrawer open={Boolean(opened)} projectId={opened?.id} options={options} onClose={() => setOpened(null)} onCreated={(id) => setOpened({ id })} onChanged={() => setRevision((value) => value + 1)} />}
  </Box></PermissionGate>;
});
