"use client";

import {
  Alert,
  AlertIcon,
  Badge,
  Box,
  Button,
  Checkbox,
  Divider,
  Flex,
  HStack,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  Progress,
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
import { useEffect, useState } from "react";
import {
  FiArrowRight,
  FiCalendar,
  FiCheckCircle,
  FiList,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTable,
  FiX,
} from "react-icons/fi";
import Pagination from "@/app/component/common/pagination/Pagination";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { emptyPage, onboardingGet, Page } from "./onboardingApi";
import { EmployeeOnboarding } from "./employeeOnboardingApi";
import AssignOnboardingDrawer from "./AssignOnboardingDrawer";
import EmployeeOnboardingDrawer from "./EmployeeOnboardingDrawer";

export default function EmployeeOnboardingList({
  scope,
  canManage,
  employeeId,
  initialInstanceId,
}: {
  scope: string;
  canManage: boolean;
  employeeId?: string;
  initialInstanceId?: string;
}) {
  const t = useWorkspaceV2Tokens();
  const canFilterEmployees = scope !== "mine";
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [overdue, setOverdue] = useState(false);
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<"table" | "compact">("table");
  const [rows, setRows] = useState<EmployeeOnboarding[]>([]);
  const [pagination, setPagination] = useState(emptyPage);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [assigning, setAssigning] = useState(false);
  const [opened, setOpened] = useState(initialInstanceId || "");
  const [employee, setEmployee] = useState(employeeId);

  useEffect(() => {
    setOpened(initialInstanceId || "");
    setEmployee(employeeId);
  }, [initialInstanceId, employeeId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    onboardingGet<Page<EmployeeOnboarding>>(
      "/instances",
      {
        scope,
        page,
        limit: 20,
        search: canFilterEmployees ? query || undefined : undefined,
        status,
        overdue: String(overdue),
        employeeId: canFilterEmployees ? employee : undefined,
      },
      controller.signal
    )
      .then((data) => {
        if (!controller.signal.aborted) {
          setRows(data.data);
          setPagination(data.pagination);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(getApiErrorMessage(err?.response?.data || err, "Unable to load employee onboarding"));
          setRows([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [scope, page, query, status, overdue, employee, reload, canFilterEmployees]);

  return (
    <Stack spacing={3.5} minW={0}>
      {error && (
        <Alert status="error" borderRadius="16px" boxShadow={t.cardShadow}>
          <AlertIcon />
          {error}
          <Button ml="auto" size="sm" borderRadius="full" onClick={() => setReload((n) => n + 1)}>
            Retry
          </Button>
        </Alert>
      )}

      {/* Unified Super-Admin Style Directory Card */}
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
            <Flex
              gap={2.5}
              direction={{ base: "column", md: "row" }}
              align={{ base: "stretch", md: "center" }}
              flex="1"
              minW={0}
              wrap="wrap"
            >
              {canFilterEmployees && (
                <InputGroup size="sm" maxW={{ base: "100%", md: "260px" }}>
                  <InputLeftElement pointerEvents="none" h="36px">
                    <Icon as={FiSearch} color={t.mutedColor} />
                  </InputLeftElement>
                  <Input
                    id={`onboarding-employee-search-${scope}`}
                    aria-label="Employee name or code"
                    h="36px"
                    value={search}
                    maxLength={100}
                    placeholder="Search employee name or code..."
                    borderRadius="full"
                    bg={t.subtleSurfaceBg}
                    borderColor={t.borderColor}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </InputGroup>
              )}

              <Box overflowX="auto" maxW="100%" css={{ "&::-webkit-scrollbar": { display: "none" } }}>
                <HStack
                  spacing={1}
                  bg={t.subtleSurfaceBg}
                  p={1}
                  borderRadius="full"
                  borderWidth="1px"
                  borderColor={t.borderColor}
                  w="max-content"
                >
                  {(["all", "active", "completed", "cancelled"] as const).map((statusKey) => (
                    <Button
                      key={statusKey}
                      size="xs"
                      h="26px"
                      borderRadius="full"
                      px={3}
                      textTransform="capitalize"
                      variant={status === statusKey ? "solid" : "ghost"}
                      colorScheme={status === statusKey ? "blue" : "gray"}
                      onClick={() => {
                        setStatus(statusKey);
                        setPage(1);
                      }}
                    >
                      {statusKey === "all" ? "All" : statusKey}
                    </Button>
                  ))}
                </HStack>
              </Box>

              <Checkbox
                size="sm"
                colorScheme="blue"
                isChecked={overdue}
                onChange={(e) => {
                  setOverdue(e.target.checked);
                  setPage(1);
                }}
              >
                <Text fontSize="xs" fontWeight="600" color={t.bodyColor} whiteSpace="nowrap">
                  Overdue tasks only
                </Text>
              </Checkbox>

              {canFilterEmployees && employee && (
                <Button
                  size="xs"
                  h="28px"
                  variant="outline"
                  borderRadius="full"
                  rightIcon={<FiX />}
                  onClick={() => {
                    setEmployee(undefined);
                    setPage(1);
                  }}
                >
                  Clear employee filter
                </Button>
              )}
            </Flex>

            <HStack spacing={2.5} justify={{ base: "space-between", xl: "flex-end" }} flexShrink={0} wrap="wrap">
              <Text fontSize="xs" color={t.mutedColor} fontWeight="700" whiteSpace="nowrap">
                {pagination.total} {pagination.total === 1 ? "checklist" : "checklists"}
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

              <Tooltip label="Refresh onboarding">
                <IconButton
                  aria-label="Refresh onboarding"
                  size="sm"
                  h="34px"
                  w="34px"
                  borderRadius="full"
                  borderColor={t.borderColor}
                  variant="outline"
                  icon={<FiRefreshCw />}
                  onClick={() => setReload((n) => n + 1)}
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
                  onClick={() => setAssigning(true)}
                >
                  Assign checklist
                </Button>
              )}
            </HStack>
          </Flex>
        </Box>

        {loading ? (
          <Stack p={5} spacing={3}>
            <Skeleton h="52px" borderRadius="12px" />
            <Skeleton h="52px" borderRadius="12px" />
            <Skeleton h="52px" borderRadius="12px" />
          </Stack>
        ) : !rows.length ? (
          <Box p={10} textAlign="center">
            <Text fontWeight="700" color={t.headingColor}>
              {scope === "tasks" ? "No onboarding tasks assigned to you." : "No onboarding checklists found."}
            </Text>
          </Box>
        ) : (
          <>
            {viewMode === "table" && (
              <Box display={{ base: "none", lg: "block" }}>
                <TableContainer>
                  <Table size="md">
                    <Thead bg={t.tableHeadBg}>
                      <Tr>
                        <Th fontSize="11px" color={t.mutedColor} py={3.5}>Employee</Th>
                        <Th fontSize="11px" color={t.mutedColor} py={3.5}>Checklist</Th>
                        <Th fontSize="11px" color={t.mutedColor} py={3.5}>Joining date</Th>
                        <Th fontSize="11px" color={t.mutedColor} py={3.5}>Required tasks</Th>
                        <Th fontSize="11px" color={t.mutedColor} py={3.5}>Status</Th>
                        <Th fontSize="11px" color={t.mutedColor} py={3.5}>Issues</Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {rows.map((row) => (
                        <Tr
                          key={row._id}
                          _hover={{ bg: t.hoverSurfaceBg }}
                          cursor="pointer"
                          onClick={() => setOpened(row._id)}
                          transition="background 0.15s ease"
                        >
                          <Td py={3.5} borderColor={t.subtleBorderColor} whiteSpace="normal">
                            <Text fontWeight="700" fontSize="sm" color={t.headingColor}>
                              {row.employee.name}
                            </Text>
                            <Text fontSize="xs" color={t.mutedColor}>
                              {row.employee.code}
                            </Text>
                          </Td>
                          <Td py={3.5} borderColor={t.subtleBorderColor} whiteSpace="normal" maxW="300px">
                            <Button
                              variant="link"
                              color={t.pillColor}
                              fontWeight="700"
                              fontSize="sm"
                              textAlign="left"
                              whiteSpace="normal"
                              overflowWrap="anywhere"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpened(row._id);
                              }}
                            >
                              {row.templateName}
                            </Button>
                            <Text fontSize="xs" color={t.mutedColor}>
                              v{row.versionNumber}
                            </Text>
                          </Td>
                          <Td py={3.5} borderColor={t.subtleBorderColor} fontSize="xs" fontWeight="600" color={t.bodyColor}>
                            {row.joiningDate}
                          </Td>
                          <Td py={3.5} borderColor={t.subtleBorderColor}>
                            <Text fontSize="xs" fontWeight="700" color={t.headingColor}>
                              {row.progress.requiredDone} / {row.progress.required}
                            </Text>
                            <Text fontSize="11px" color={t.mutedColor}>
                              {row.progress.done} / {row.progress.total} total
                            </Text>
                          </Td>
                          <Td py={3.5} borderColor={t.subtleBorderColor}>
                            <Badge
                              colorScheme={row.status === "completed" ? "green" : row.status === "active" ? "blue" : "gray"}
                              variant="subtle"
                              borderRadius="full"
                              px={2.5}
                              py={0.5}
                              fontSize="xs"
                              textTransform="capitalize"
                            >
                              {row.status}
                            </Badge>
                          </Td>
                          <Td py={3.5} borderColor={t.subtleBorderColor}>
                            <HStack flexWrap="wrap" spacing={1.5}>
                              {row.status !== "cancelled" && row.progress.blocked > 0 && (
                                <Badge colorScheme="red" borderRadius="full" px={2}>{row.progress.blocked} blocked</Badge>
                              )}
                              {row.status !== "cancelled" && row.progress.overdue > 0 && (
                                <Badge colorScheme="yellow" borderRadius="full" px={2}>{row.progress.overdue} overdue</Badge>
                              )}
                              {row.joiningDateChanged && (
                                <Badge colorScheme="yellow" borderRadius="full" px={2}>Joining date changed</Badge>
                              )}
                            </HStack>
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
              {rows.map((row) => {
                const reqPct = row.progress.required > 0 ? Math.round((row.progress.requiredDone / row.progress.required) * 100) : 0;
                return (
                  <Flex
                    key={row._id}
                    px={{ base: 3.5, md: 5 }}
                    py={3.5}
                    align={{ base: "flex-start", md: "center" }}
                    justify="space-between"
                    direction={{ base: "column", md: "row" }}
                    gap={3}
                    borderLeftWidth="4px"
                    borderLeftColor={t.accentHex}
                    _hover={{ bg: t.hoverSurfaceBg }}
                    cursor="pointer"
                    onClick={() => setOpened(row._id)}
                  >
                    <Box minW={0} flex="1" w="full">
                      <HStack spacing={2} wrap="wrap">
                        <Text fontWeight="800" fontSize="sm" color={t.headingColor}>
                          {row.employee.name}
                        </Text>
                        <Text fontSize="xs" color={t.mutedColor} fontFamily="mono">
                          #{row.employee.code}
                        </Text>
                        <Badge
                          colorScheme={row.status === "completed" ? "green" : row.status === "active" ? "blue" : "gray"}
                          variant="subtle"
                          borderRadius="full"
                          px={2.5}
                          fontSize="10px"
                          textTransform="capitalize"
                        >
                          {row.status}
                        </Badge>
                      </HStack>
                      <Text fontSize="xs" fontWeight="700" color={t.pillColor} mt={1}>
                        {row.templateName} (v{row.versionNumber})
                      </Text>
                      <HStack spacing={3} mt={1} fontSize="xs" color={t.mutedColor} wrap="wrap">
                        <HStack spacing={1}>
                          <Icon as={FiCalendar} boxSize="11px" />
                          <Text>Joining {row.joiningDate}</Text>
                        </HStack>
                        <HStack spacing={1}>
                          <Icon as={FiCheckCircle} boxSize="11px" />
                          <Text>{row.progress.requiredDone}/{row.progress.required} required • {row.progress.done}/{row.progress.total} total</Text>
                        </HStack>
                      </HStack>
                      <Box maxW="240px" mt={2}>
                        <Progress value={reqPct} size="xs" colorScheme="blue" borderRadius="full" />
                      </Box>
                    </Box>

                    <HStack spacing={2} flexShrink={0} wrap="wrap">
                      {row.status !== "cancelled" && row.progress.blocked > 0 && (
                        <Badge colorScheme="red" borderRadius="full" px={2}>{row.progress.blocked} blocked</Badge>
                      )}
                      {row.status !== "cancelled" && row.progress.overdue > 0 && (
                        <Badge colorScheme="yellow" borderRadius="full" px={2}>{row.progress.overdue} overdue</Badge>
                      )}
                      <Button
                        size="xs"
                        h="30px"
                        borderRadius="full"
                        px={3.5}
                        variant="outline"
                        borderColor={t.borderColor}
                        rightIcon={<FiArrowRight />}
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpened(row._id);
                        }}
                      >
                        Open
                      </Button>
                    </HStack>
                  </Flex>
                );
              })}
            </VStack>

            <Flex
              px={{ base: 4, md: 5 }}
              py={3}
              borderTopWidth="1px"
              borderColor={t.subtleBorderColor}
              align="center"
              justify="space-between"
              wrap="wrap"
              gap={3}
            >
              <Text fontSize="xs" color={t.mutedColor} fontWeight="600">
                {pagination.total} {pagination.total === 1 ? "checklist" : "checklists"}
              </Text>
              {pagination.totalPages > 1 && (
                <Pagination currentPage={page} totalPages={pagination.totalPages} onPageChange={setPage} />
              )}
            </Flex>
          </>
        )}
      </Box>

      {assigning && (
        <AssignOnboardingDrawer
          employeeId={employee}
          onClose={() => setAssigning(false)}
          onAssigned={(id) => {
            setAssigning(false);
            setOpened(id);
            setReload((n) => n + 1);
          }}
        />
      )}
      {opened && (
        <EmployeeOnboardingDrawer
          instanceId={opened}
          onClose={() => setOpened("")}
          onChanged={() => setReload((n) => n + 1)}
        />
      )}
    </Stack>
  );
}
