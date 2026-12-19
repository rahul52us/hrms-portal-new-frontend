"use client";

import {
  Alert,
  AlertIcon,
  Badge,
  Box,
  Button,
  Divider,
  Flex,
  HStack,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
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
  VStack,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import {
  FiArrowRight,
  FiList,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTable,
} from "react-icons/fi";
import stores from "@/app/store/stores";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import PermissionGate from "@/app/component/common/PermissionGate";
import Pagination from "@/app/component/common/pagination/Pagination";
import {
  V2PageHeader,
  useWorkspaceV2Tokens,
} from "@/app/component/common/WorkspaceV2Primitives";
import { emptyPage, onboardingGet, Page, Template } from "./onboardingApi";
import TemplateDrawer from "./TemplateDrawer";

export default observer(function ChecklistTemplatesWorkspace({ embedded = false }: { embedded?: boolean }) {
  const t = useWorkspaceV2Tokens();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<"table" | "compact">("table");
  const [rows, setRows] = useState<Template[]>([]);
  const [pagination, setPagination] = useState(emptyPage);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [opened, setOpened] = useState<{ id?: string } | null>(null);

  const user = stores.auth.user;
  const ready = stores.auth.sessionReady && Boolean(user);
  const accountKey = `${user?._id || ""}:${user?.company?._id || user?.company || ""}`;
  const canView =
    String(user?.role || "").toLowerCase() !== "superadmin" &&
    hasPermission(user, PERMISSION_KEYS.VIEW_ONBOARDING_TEMPLATES);
  const canManage = hasPermission(user, PERMISSION_KEYS.MANAGE_ONBOARDING_TEMPLATES);

  useEffect(() => {
    setOpened(null);
    setRows([]);
    setPagination(emptyPage);
    setPage(1);
  }, [accountKey]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!ready || !canView) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    onboardingGet<Page<Template>>(
      "/templates",
      { search: query || undefined, status, page, limit: 20 },
      controller.signal
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setRows(result.data);
          setPagination(result.pagination);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(getApiErrorMessage(err?.response?.data || err, "Unable to load checklist templates"));
          setRows([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [ready, canView, accountKey, query, status, page, refresh]);

  if (!ready) {
    return (
      <Stack spacing={3.5}>
        <Skeleton h="60px" borderRadius="16px" />
        <Skeleton h="200px" borderRadius="18px" />
      </Stack>
    );
  }

  return (
    <PermissionGate
      allowed={canView}
      title="Onboarding access required"
      description="Contact your company administrator for checklist template access."
    >
      <Box minW={0}>
        <Stack maxW="1520px" mx="auto" spacing={3.5}>
          {!embedded && (
            <V2PageHeader
              eyebrow="Templates"
              titlePrefix="Checklist"
              titleHighlight="Templates"
              subtitle="Build reusable onboarding task templates with policy and asset requirements."
              icon={FiList}
            />
          )}

          {error && (
            <Alert status="error" borderRadius="16px" boxShadow={t.cardShadow}>
              <AlertIcon />
              {error}
            </Alert>
          )}

          <Box
            bg={t.surfaceBg}
            borderWidth="1px"
            borderColor={t.borderColor}
            borderRadius="18px"
            overflow="hidden"
            boxShadow={t.cardShadow}
            minW={0}
          >
            <Box px={{ base: 3.5, md: 5 }} py={3.5} borderBottomWidth="1px" borderColor={t.borderColor}>
              <Flex
                justify="space-between"
                align={{ base: "stretch", xl: "center" }}
                gap={3}
                direction={{ base: "column", xl: "row" }}
              >
                <Flex gap={2.5} direction={{ base: "column", sm: "row" }} align={{ base: "stretch", sm: "center" }} flex="1" minW={0} wrap="wrap">
                  <InputGroup size="sm" maxW={{ base: "100%", sm: "260px" }}>
                    <InputLeftElement pointerEvents="none" h="36px">
                      <Icon as={FiSearch} color={t.mutedColor} />
                    </InputLeftElement>
                    <Input
                      id="onboarding-search"
                      h="36px"
                      placeholder="Search template name..."
                      maxLength={100}
                      value={search}
                      borderRadius="full"
                      bg={t.subtleSurfaceBg}
                      borderColor={t.borderColor}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </InputGroup>

                  <HStack
                    spacing={1}
                    bg={t.subtleSurfaceBg}
                    p={1}
                    borderRadius="full"
                    borderWidth="1px"
                    borderColor={t.borderColor}
                    w="max-content"
                  >
                    {(["all", "draft", "published", "archived"] as const).map((st) => (
                      <Button
                        key={st}
                        size="xs"
                        h="26px"
                        borderRadius="full"
                        px={3}
                        textTransform="capitalize"
                        variant={status === st ? "solid" : "ghost"}
                        colorScheme={status === st ? "blue" : "gray"}
                        onClick={() => {
                          setStatus(st);
                          setPage(1);
                        }}
                      >
                        {st === "all" ? "All" : st}
                      </Button>
                    ))}
                  </HStack>
                </Flex>

                <HStack spacing={2.5} justify={{ base: "space-between", xl: "flex-end" }} flexShrink={0} wrap="wrap">
                  <Text fontSize="xs" color={t.mutedColor} fontWeight="700">
                    {pagination.total} {pagination.total === 1 ? "template" : "templates"}
                  </Text>

                  <HStack
                    display={{ base: "none", lg: "flex" }}
                    spacing={1}
                    bg={t.subtleSurfaceBg}
                    p={1}
                    borderRadius="full"
                    borderWidth="1px"
                    borderColor={t.borderColor}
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

                  <Tooltip label="Refresh templates">
                    <IconButton
                      aria-label="Refresh templates"
                      size="sm"
                      h="34px"
                      w="34px"
                      borderRadius="full"
                      borderColor={t.borderColor}
                      variant="outline"
                      icon={<FiRefreshCw />}
                      onClick={() => setRefresh((n) => n + 1)}
                    />
                  </Tooltip>

                  {canManage && (
                    <Button
                      size="sm"
                      h="34px"
                      borderRadius="full"
                      px={4}
                      colorScheme="blue"
                      bgGradient={`linear(to-r, ${t.accentHex}, #7C3AED)`}
                      leftIcon={<FiPlus />}
                      onClick={() => setOpened({})}
                    >
                      New checklist template
                    </Button>
                  )}
                </HStack>
              </Flex>
            </Box>

            {loading ? (
              <Stack p={5} spacing={3}>
                <Skeleton h="52px" borderRadius="12px" />
                <Skeleton h="52px" borderRadius="12px" />
              </Stack>
            ) : !rows.length ? (
              <Text p={10} textAlign="center" color={t.mutedColor} fontWeight="600">
                {query || status !== "all" ? "No matching checklist templates." : "No checklist templates yet."}
              </Text>
            ) : (
              <>
                {viewMode === "table" && (
                  <Box display={{ base: "none", lg: "block" }}>
                    <TableContainer>
                      <Table size="md">
                        <Thead bg={t.tableHeadBg}>
                          <Tr>
                            <Th fontSize="11px" color={t.mutedColor} py={3.5}>Template</Th>
                            <Th fontSize="11px" color={t.mutedColor} py={3.5}>Tasks</Th>
                            <Th fontSize="11px" color={t.mutedColor} py={3.5}>Status</Th>
                            <Th fontSize="11px" color={t.mutedColor} py={3.5}>Published version</Th>
                            <Th fontSize="11px" color={t.mutedColor} py={3.5}>Last updated</Th>
                          </Tr>
                        </Thead>
                        <Tbody>
                          {rows.map((row) => (
                            <Tr
                              key={row._id}
                              _hover={{ bg: t.hoverSurfaceBg }}
                              cursor="pointer"
                              onClick={() => setOpened({ id: row._id })}
                            >
                              <Td py={3.5} borderColor={t.subtleBorderColor} whiteSpace="normal" maxW="420px">
                                <Button
                                  variant="link"
                                  color={t.headingColor}
                                  fontWeight="700"
                                  fontSize="sm"
                                  textAlign="left"
                                  whiteSpace="normal"
                                  overflowWrap="anywhere"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpened({ id: row._id });
                                  }}
                                >
                                  {row.name}
                                </Button>
                                {row.description && (
                                  <Text mt={0.5} fontSize="xs" color={t.mutedColor} noOfLines={2}>
                                    {row.description}
                                  </Text>
                                )}
                              </Td>
                              <Td py={3.5} borderColor={t.subtleBorderColor} fontSize="xs" fontWeight="700">
                                {row.taskCount || 0}
                              </Td>
                              <Td py={3.5} borderColor={t.subtleBorderColor}>
                                <HStack wrap="wrap">
                                  <Badge
                                    colorScheme={row.status === "published" ? "green" : row.status === "draft" ? "yellow" : "gray"}
                                    variant="subtle"
                                    borderRadius="full"
                                    px={2.5}
                                    textTransform="capitalize"
                                  >
                                    {row.status}
                                  </Badge>
                                  {row.publishedVersion > 0 && row.hasDraft && (
                                    <Badge colorScheme="yellow" borderRadius="full" px={2}>
                                      Unpublished changes
                                    </Badge>
                                  )}
                                </HStack>
                              </Td>
                              <Td py={3.5} borderColor={t.subtleBorderColor} fontSize="xs" color={t.bodyColor}>
                                {row.publishedVersion ? `v${row.publishedVersion}` : "Not published"}
                              </Td>
                              <Td py={3.5} borderColor={t.subtleBorderColor} fontSize="xs" color={t.mutedColor}>
                                {new Date(row.updatedAt).toLocaleDateString("en-GB")}
                              </Td>
                            </Tr>
                          ))}
                        </Tbody>
                      </Table>
                    </TableContainer>
                  </Box>
                )}

                <VStack
                  display={viewMode === "compact" ? "flex" : { base: "flex", lg: "none" }}
                  spacing={0}
                  align="stretch"
                  divider={<Divider borderColor={t.subtleBorderColor} />}
                >
                  {rows.map((row) => (
                    <Flex
                      key={row._id}
                      px={{ base: 3.5, md: 5 }}
                      py={3.5}
                      align={{ base: "flex-start", sm: "center" }}
                      justify="space-between"
                      direction={{ base: "column", sm: "row" }}
                      gap={3}
                      borderLeftWidth="4px"
                      borderLeftColor={t.accentHex}
                      _hover={{ bg: t.hoverSurfaceBg }}
                      cursor="pointer"
                      onClick={() => setOpened({ id: row._id })}
                    >
                      <Box minW={0} flex="1">
                        <HStack spacing={2} wrap="wrap">
                          <Text fontWeight="800" fontSize="sm" color={t.headingColor}>
                            {row.name}
                          </Text>
                          <Badge
                            colorScheme={row.status === "published" ? "green" : row.status === "draft" ? "yellow" : "gray"}
                            variant="subtle"
                            borderRadius="full"
                            px={2.5}
                            fontSize="10px"
                            textTransform="capitalize"
                          >
                            {row.status}
                          </Badge>
                          {row.publishedVersion > 0 && row.hasDraft && (
                            <Badge colorScheme="yellow" borderRadius="full" px={2} fontSize="10px">
                              Draft changes
                            </Badge>
                          )}
                        </HStack>
                        {row.description && (
                          <Text fontSize="xs" color={t.mutedColor} mt={1} noOfLines={2}>
                            {row.description}
                          </Text>
                        )}
                        <Text fontSize="xs" color={t.mutedColor} mt={1}>
                          {row.taskCount || 0} tasks • {row.publishedVersion ? `Published v${row.publishedVersion}` : "Not published"} • Updated {new Date(row.updatedAt).toLocaleDateString("en-GB")}
                        </Text>
                      </Box>
                      <Button
                        size="xs"
                        h="30px"
                        borderRadius="full"
                        px={3.5}
                        variant="outline"
                        borderColor={t.borderColor}
                        rightIcon={<FiArrowRight />}
                        flexShrink={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpened({ id: row._id });
                        }}
                      >
                        Open
                      </Button>
                    </Flex>
                  ))}
                </VStack>

                <Flex
                  px={{ base: 4, md: 5 }}
                  py={3}
                  borderTopWidth="1px"
                  borderColor={t.subtleBorderColor}
                  gap={3}
                  justify="space-between"
                  align="center"
                  wrap="wrap"
                >
                  <Text fontSize="xs" color={t.mutedColor} fontWeight="600">
                    {pagination.total} {pagination.total === 1 ? "template" : "templates"}
                  </Text>
                  {pagination.totalPages > 1 && (
                    <Pagination currentPage={page} totalPages={pagination.totalPages} onPageChange={setPage} />
                  )}
                </Flex>
              </>
            )}
          </Box>

          {opened && (
            <TemplateDrawer
              templateId={opened.id}
              canManage={canManage}
              onClose={() => setOpened(null)}
              onChanged={() => setRefresh((n) => n + 1)}
            />
          )}
        </Stack>
      </Box>
    </PermissionGate>
  );
});
