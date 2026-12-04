"use client";
import axios from "axios";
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
  Input,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Textarea,
  Th,
  Thead,
  Tr,
  useColorModeValue,
} from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import AppSelect from "@/app/component/common/AppSelect/AppSelect";
import DashboardDrawer from "@/app/component/common/Drawer/DashboardDrawer";
import ConfirmationModal from "@/app/component/common/ConfirmationModal/ConfirmationModal";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { formatMinutes } from "../calendar/timesheetUi.utils";

function ConfirmAction({ label, description, disabled, busy, onConfirm }: { label: string; description: string; disabled?: boolean; busy?: boolean; onConfirm: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  return <><Button colorScheme="blue" isDisabled={disabled || busy} onClick={() => setOpen(true)}>{label}</Button><ConfirmationModal isOpen={open} onClose={() => { if (!busy) setOpen(false); }} title={label} description={description} confirmText="Confirm change" isLoading={busy} onConfirm={async () => { await onConfirm(); setOpen(false); }} /></>;
}

const errorMessage = (error: any) => getApiErrorMessage(error?.response?.data || error, "Could not update Timesheets");
export function TimesheetAutomationPanel() {
  const cardBg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const subtleBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const headBg = useColorModeValue("gray.50", "gray.900");
  const mutedColor = useColorModeValue("gray.600", "gray.400");
  const [result, setResult] = useState<any>(null),
    [page, setPage] = useState(1),
    [refresh, setRefresh] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    axios
      .get("/timesheets/automation", { params: { page, limit: 20 }, signal: controller.signal })
      .then((r) => setResult(r.data))
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorMessage(e));
      });
    const timer = setInterval(() => setRefresh((r) => r + 1), 5000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [page, refresh]);
  async function run(retryId?: string) {
    setBusy(true);
    setError("");
    try {
      await axios.post("/timesheets/automation", retryId ? { retryId } : {});
      setRefresh((r) => r + 1);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Box
      bg={cardBg}
      borderWidth="1px"
      borderColor={borderColor}
      borderRadius="2xl"
      p={{ base: 4, md: 6 }}
      boxShadow="sm"
    >
      <Stack spacing={4}>
        <Flex
          justify="space-between"
          align={{ base: "stretch", sm: "center" }}
          direction={{ base: "column", sm: "row" }}
          gap={3}
        >
          <Box>
            <Text fontSize="lg" fontWeight="700">
              Reminders and reconciliation
            </Text>
            <Text fontSize="xs" color={mutedColor}>
              Automated reminder notifications and missing work reconciliations
            </Text>
          </Box>
          <Button
            colorScheme="blue"
            borderRadius="xl"
            w={{ base: "full", sm: "auto" }}
            onClick={() => run()}
            isLoading={busy}
          >
            Run check
          </Button>
        </Flex>
        {error ? (
          <Alert status="error" borderRadius="xl" justifyContent="space-between" gap={3} flexWrap="wrap">
            <HStack minW={0}>
              <AlertIcon />
              <Text fontSize="sm">{error}</Text>
            </HStack>
            {!result ? (
              <Button size="sm" variant="outline" onClick={() => setRefresh((r) => r + 1)}>
                Retry
              </Button>
            ) : null}
          </Alert>
        ) : null}
        {!result && !error ? (
          <Skeleton h="200px" borderRadius="xl" />
        ) : result ? (
          <>
            <TableContainer
              display={{ base: "none", md: "block" }}
              borderWidth="1px"
              borderColor={borderColor}
              borderRadius="xl"
              overflowX="auto"
            >
              <Table size="sm">
                <Thead bg={headBg}>
                  <Tr>
                    <Th py={3}>Started</Th>
                    <Th py={3}>Status</Th>
                    <Th py={3} isNumeric>Employees checked</Th>
                    <Th py={3} isNumeric>Reminder alerts</Th>
                    <Th py={3} isNumeric>Context reviews</Th>
                    <Th py={3} />
                  </Tr>
                </Thead>
                <Tbody>
                  {result.data.map((job: any) => (
                    <Tr key={job._id} _hover={{ bg: subtleBg }}>
                      <Td fontSize="sm">{new Date(job.createdAt).toLocaleString()}</Td>
                      <Td>
                        <Badge
                          borderRadius="full"
                          px={2.5}
                          py={0.5}
                          colorScheme={
                            job.status === "completed" || job.status === "succeeded"
                              ? "green"
                              : job.status === "failed"
                                ? "red"
                                : "blue"
                          }
                        >
                          {job.status}
                        </Badge>
                        {job.error ? (
                          <Text mt={1.5} fontSize="xs" color="red.500" maxW="350px" whiteSpace="normal">
                            {job.error}
                          </Text>
                        ) : null}
                      </Td>
                      <Td isNumeric fontWeight="600">{job.metrics.employees || 0}</Td>
                      <Td isNumeric fontWeight="600">{job.metrics.notifications || 0}</Td>
                      <Td isNumeric fontWeight="600">{job.metrics.reconciliations || 0}</Td>
                      <Td textAlign="right">
                        {job.status === "failed" ? (
                          <Button size="sm" variant="outline" borderRadius="lg" onClick={() => run(job._id)} isDisabled={busy}>
                            Retry job
                          </Button>
                        ) : null}
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>

            <Stack display={{ base: "flex", md: "none" }} spacing={3}>
              {result.data.map((job: any) => (
                <Box
                  key={job._id}
                  bg={subtleBg}
                  borderWidth="1px"
                  borderColor={borderColor}
                  borderRadius="xl"
                  p={3.5}
                >
                  <Flex justify="space-between" align="flex-start" gap={2} mb={2.5}>
                    <Text fontSize="xs" fontWeight="700">
                      {new Date(job.createdAt).toLocaleString()}
                    </Text>
                    <Badge
                      borderRadius="full"
                      px={2}
                      py={0.5}
                      colorScheme={
                        job.status === "completed" || job.status === "succeeded"
                          ? "green"
                          : job.status === "failed"
                            ? "red"
                            : "blue"
                      }
                    >
                      {job.status}
                    </Badge>
                  </Flex>
                  {job.error ? (
                    <Text mb={2.5} fontSize="xs" color="red.500">
                      {job.error}
                    </Text>
                  ) : null}
                  <SimpleGrid columns={3} spacing={2}>
                    <Box>
                      <Text fontSize="10px" color={mutedColor}>Checked</Text>
                      <Text fontSize="xs" fontWeight="700">{job.metrics.employees || 0}</Text>
                    </Box>
                    <Box>
                      <Text fontSize="10px" color={mutedColor}>Alerts</Text>
                      <Text fontSize="xs" fontWeight="700">{job.metrics.notifications || 0}</Text>
                    </Box>
                    <Box>
                      <Text fontSize="10px" color={mutedColor}>Reviews</Text>
                      <Text fontSize="xs" fontWeight="700">{job.metrics.reconciliations || 0}</Text>
                    </Box>
                  </SimpleGrid>
                  {job.status === "failed" ? (
                    <Button mt={3} size="sm" w="full" variant="outline" borderRadius="lg" onClick={() => run(job._id)} isDisabled={busy}>
                      Retry job
                    </Button>
                  ) : null}
                </Box>
              ))}
            </Stack>

            {!result.data.length ? (
              <Box bg={subtleBg} borderWidth="1px" borderColor={borderColor} borderRadius="xl" p={5} textAlign="center">
                <Text color={mutedColor} fontSize="sm">
                  No checks have run yet.
                </Text>
              </Box>
            ) : null}
            <Divider borderColor={borderColor} />
            <Flex justify="space-between" align="center" gap={3} wrap="wrap">
              <Text fontSize="xs" color={mutedColor} fontWeight="600">
                Page {page} of {result.pagination.totalPages}
              </Text>
              <HStack spacing={2}>
                <Button
                  size="sm"
                  variant="outline"
                  borderRadius="lg"
                  isDisabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  borderRadius="lg"
                  isDisabled={page >= result.pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </HStack>
            </Flex>
          </>
        ) : null}
      </Stack>
    </Box>
  );
}

export function TimesheetPayrollPanel() {
  const cardBg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const subtleBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const headBg = useColorModeValue("gray.50", "gray.900");
  const mutedColor = useColorModeValue("gray.600", "gray.400");
  const [cycles, setCycles] = useState<any[]>([]),
    [period, setPeriod] = useState(""),
    [result, setResult] = useState<any>(null),
    [page, setPage] = useState(1),
    [refresh, setRefresh] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [reason, setReason] = useState(""),
    [selected, setSelected] = useState<any>(null),
    [date, setDate] = useState("");
  const retry = useRef<{ period: string; reason: string; id: string } | null>(null);
  const correctionRetry = useRef<{ signature: string; id: string } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    axios
      .get("/timesheets/payroll/cycles", { params: { limit: 50 }, signal: controller.signal })
      .then((r) => {
        setCycles(r.data.data);
        setPeriod((old) => old || r.data.data[0]?.periodKey || "");
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorMessage(e));
      });
    return () => controller.abort();
  }, [refresh]);
  useEffect(() => {
    if (!period) return;
    const controller = new AbortController();
    setError("");
    axios
      .get(`/timesheets/payroll/cycles/${period}`, { params: { page, limit: 10 }, signal: controller.signal })
      .then((r) => setResult(r.data))
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorMessage(e));
      });
    return () => controller.abort();
  }, [period, page, refresh]);
  useEffect(() => {
    if (!result?.input || !["locking", "cancelling"].includes(result.input.status)) return;
    const timer = setInterval(() => setRefresh((r) => r + 1), 3000);
    return () => clearInterval(timer);
  }, [result?.input?.status]);
  async function act(action: "lock" | "resume" | "cancel") {
    setBusy(true);
    setError("");
    try {
      if (action === "lock") {
        if (!retry.current || retry.current.period !== period || retry.current.reason !== reason.trim())
          retry.current = { period, reason: reason.trim(), id: crypto.randomUUID() };
        await axios.post(`/timesheets/payroll/cycles/${period}/lock`, {
          reason: reason.trim(),
          requestId: retry.current.id,
        });
      } else {
        await axios.post(`/timesheets/payroll/inputs/${result.input._id}/state`, {
          action,
          reason,
          revision: result.input.revision,
        });
        if (action === "cancel") retry.current = null;
      }
      setRefresh((r) => r + 1);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function correct() {
    setBusy(true);
    setError("");
    try {
      await axios.post(`/timesheets/payroll/inputs/${result.input._id}/corrections`, {
        employeeId: selected.employee,
        date,
        reason,
        requestId: (() => {
          const signature = JSON.stringify([result.input._id, selected.employee, date, reason.trim()]);
          if (correctionRetry.current?.signature !== signature)
            correctionRetry.current = { signature, id: crypto.randomUUID() };
          return correctionRetry.current.id;
        })(),
      });
      correctionRetry.current = null;
      setSelected(null);
      setRefresh((r) => r + 1);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Box
      bg={cardBg}
      borderWidth="1px"
      borderColor={borderColor}
      borderRadius="2xl"
      p={{ base: 4, md: 6 }}
      boxShadow="sm"
    >
      <Stack spacing={4}>
        <Box>
          <Text fontSize="lg" fontWeight="700">
            Timesheet payroll cycles
          </Text>
          <Text fontSize="xs" color={mutedColor}>
            Review and lock attendance cycle timesheet inputs before payroll processing
          </Text>
        </Box>
        <FormControl maxW={{ base: "full", sm: "280px" }}>
          <FormLabel fontSize="xs" fontWeight="700">
            Locked attendance cycle
          </FormLabel>
          <Input
            aria-label="Timesheet payroll cycle"
            type="month"
            borderRadius="xl"
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              setPage(1);
              setResult(null);
              retry.current = null;
            }}
          />
          {!cycles.length ? (
            <Text mt={2} fontSize="sm" color={mutedColor}>
              Lock an attendance cycle before reviewing its timesheets.
            </Text>
          ) : null}
        </FormControl>
        {error ? (
          <Alert status="error" borderRadius="xl">
            <AlertIcon />
            {error}
          </Alert>
        ) : null}
        {period && !result ? (
          error ? (
            <Button variant="outline" borderRadius="xl" w={{ base: "full", sm: "fit-content" }} onClick={() => setRefresh((r) => r + 1)}>
              Retry cycle
            </Button>
          ) : (
            <Skeleton h="200px" borderRadius="xl" />
          )
        ) : result ? (
          <>
            <Flex
              bg={subtleBg}
              borderWidth="1px"
              borderColor={borderColor}
              borderRadius="xl"
              px={4}
              py={3}
              gap={3}
              wrap="wrap"
              align="center"
            >
              <Badge
                borderRadius="full"
                px={2.5}
                py={0.5}
                colorScheme={result.input?.status === "locked" ? "green" : "orange"}
              >
                {result.input?.status || "Preview"}
              </Badge>
              <Text fontSize="sm" fontWeight="600">
                {result.source.cycleStartDate} to {result.source.cycleEndDate}
              </Text>
              {result.input ? (
                <Text fontSize="sm" color={mutedColor}>
                  {result.input.employeeCount}/{result.source.summaryCount} employees processed
                </Text>
              ) : null}
              {result.input?.additionalLopDays ? (
                <Badge colorScheme="red" variant="subtle" borderRadius="full" px={2.5} py={0.5}>
                  Additional Timesheet LOP: {result.input.additionalLopDays} days
                </Badge>
              ) : null}
            </Flex>
            {result.input?.error ? (
              <Alert status="error" borderRadius="xl">
                <AlertIcon />
                {result.input.error}
              </Alert>
            ) : null}
            <TableContainer
              display={{ base: "none", md: "block" }}
              borderWidth="1px"
              borderColor={borderColor}
              borderRadius="xl"
              overflowX="auto"
            >
              <Table size="sm">
                <Thead bg={headBg}>
                  <Tr>
                    <Th py={3}>Employee</Th>
                    <Th py={3}>Additional LOP</Th>
                    <Th py={3}>Review</Th>
                    <Th py={3} />
                  </Tr>
                </Thead>
                <Tbody>
                  {result.data.map((employee: any) => (
                    <Tr key={employee._id || employee.employee} _hover={{ bg: subtleBg }}>
                      <Td>
                        <Text fontWeight="600" fontSize="sm">{employee.employeeNameSnapshot}</Text>
                        <Text fontSize="xs" color={mutedColor}>{employee.employeeCodeSnapshot}</Text>
                      </Td>
                      <Td fontWeight="600">{employee.additionalLopDays} days</Td>
                      <Td maxW="400px" whiteSpace="normal" fontSize="xs">
                        {employee.blockers?.length ? employee.blockers.slice(0, 2).join("; ") : "Ready"}
                      </Td>
                      <Td textAlign="right">
                        <Button
                          size="sm"
                          variant="outline"
                          borderRadius="lg"
                          onClick={() => {
                            setSelected(employee);
                            setDate(employee.daily.find((day: any) => day.financial)?.attendanceDate || "");
                          }}
                        >
                          Review days
                        </Button>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>

            <Stack display={{ base: "flex", md: "none" }} spacing={3}>
              {result.data.map((employee: any) => (
                <Box
                  key={employee._id || employee.employee}
                  bg={subtleBg}
                  borderWidth="1px"
                  borderColor={borderColor}
                  borderRadius="xl"
                  p={3.5}
                >
                  <Flex justify="space-between" align="flex-start" gap={2} mb={2}>
                    <Box minW={0}>
                      <Text fontWeight="700" fontSize="sm" noOfLines={1}>
                        {employee.employeeNameSnapshot}
                      </Text>
                      <Text fontSize="xs" color={mutedColor}>
                        {employee.employeeCodeSnapshot}
                      </Text>
                    </Box>
                    <Badge borderRadius="full" colorScheme={employee.additionalLopDays ? "red" : "green"}>
                      {employee.additionalLopDays} LOP days
                    </Badge>
                  </Flex>
                  <Text fontSize="xs" color={employee.blockers?.length ? "orange.500" : mutedColor} mb={3}>
                    {employee.blockers?.length ? employee.blockers.slice(0, 2).join("; ") : "Ready"}
                  </Text>
                  <Button
                    size="sm"
                    w="full"
                    variant="outline"
                    borderRadius="lg"
                    onClick={() => {
                      setSelected(employee);
                      setDate(employee.daily.find((day: any) => day.financial)?.attendanceDate || "");
                    }}
                  >
                    Review days
                  </Button>
                </Box>
              ))}
            </Stack>

            <Divider borderColor={borderColor} />
            <Flex justify="space-between" align="center" gap={3} wrap="wrap">
              <Text fontSize="xs" color={mutedColor} fontWeight="600">
                Page {page} of {result.pagination.totalPages}
              </Text>
              <HStack spacing={2}>
                <Button
                  size="sm"
                  variant="outline"
                  borderRadius="lg"
                  isDisabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  borderRadius="lg"
                  isDisabled={page >= result.pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </HStack>
            </Flex>
            <FormControl>
              <FormLabel fontSize="xs" fontWeight="700">
                Reason for locking or rebuilding
              </FormLabel>
              <Textarea
                aria-label="Timesheet payroll reason"
                borderRadius="xl"
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </FormControl>
            <Flex gap={3} wrap="wrap">
              {!result.input ? (
                <ConfirmAction
                  label="Lock Timesheet inputs"
                  description="Freeze this cycle for payroll. Approved shortfalls or missing work may add loss of pay under the effective policy. Pending approvals and setup problems must be resolved first."
                  disabled={reason.trim().length < 3}
                  busy={busy}
                  onConfirm={() => act("lock")}
                />
              ) : (
                <>
                  {result.input.status === "failed" ? (
                    <Button borderRadius="xl" onClick={() => act("resume")} isLoading={busy}>
                      Resume locking
                    </Button>
                  ) : null}
                  <ConfirmAction
                    label="Cancel and rebuild handoff"
                    description="Unlock these timesheet days and invalidate the current Draft payroll calculation. This is unavailable after payroll review or finalization."
                    disabled={
                      reason.trim().length < 3 ||
                      ["locking", "cancelling"].includes(result.input.status) ||
                      Boolean(result.input.consumedBy && result.input.consumedPayrollStatus !== "draft")
                    }
                    busy={busy}
                    onConfirm={() => act("cancel")}
                  />
                </>
              )}
              <Button variant="outline" borderRadius="xl" onClick={() => setRefresh((r) => r + 1)}>
                Reload cycle
              </Button>
            </Flex>
          </>
        ) : null}
        {selected ? (
          <DashboardDrawer
            isOpen
            onClose={() => setSelected(null)}
            titlePrefix={selected.employeeNameSnapshot}
            titleSuffix={period}
            maxW={{ base: "100%", md: "860px" }}
          >
            <Stack spacing={4}>
              {selected.daily.map((day: any) => (
                <Box key={day.attendanceDate} borderBottomWidth="1px" borderColor={borderColor} pb={3}>
                  <Flex gap={3} wrap="wrap" align="center">
                    <Text fontWeight="700">{day.attendanceDate}</Text>
                    <Badge borderRadius="full" px={2}>{day.status}</Badge>
                    <Text fontSize="sm" color={mutedColor}>{day.mode.replaceAll("_", " ")}</Text>
                  </Flex>
                  <Text mt={2} fontSize="sm">
                    Required {formatMinutes(day.requiredMinutes)} | Approved{" "}
                    {formatMinutes(day.creditedMinutes)} | Attendance LOP {day.baseAttendanceLop} |
                    Additional Timesheet LOP {day.additionalLopDays}
                  </Text>
                  {day.blockers.map((blocker: string) => (
                    <Text key={blocker} fontSize="sm" color="red.500" mt={1}>
                      {blocker}
                    </Text>
                  ))}
                </Box>
              ))}
              {result.input?.consumedPayrollStatus === "finalized" &&
              selected.daily.some((day: any) => day.financial) ? (
                <>
                  <FormControl>
                    <FormLabel>Correction work date</FormLabel>
                    <AppSelect
                      aria-label="Historical correction date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    >
                      {selected.daily
                        .filter((d: any) => d.financial)
                        .map((d: any) => (
                          <option key={d.attendanceDate} value={d.attendanceDate}>
                            {d.attendanceDate}
                          </option>
                        ))}
                    </AppSelect>
                  </FormControl>
                  <FormControl>
                    <FormLabel>Correction reason</FormLabel>
                    <Textarea
                      aria-label="Historical correction reason"
                      borderRadius="xl"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      maxLength={500}
                    />
                  </FormControl>
                  <ConfirmAction
                    label="Open historical correction"
                    description="Reopen this work date for seven days and require fresh approval. Finalized payroll stays unchanged; any refund or recovery must be routed to a later Draft payroll run."
                    disabled={!date || reason.trim().length < 3}
                    busy={busy}
                    onConfirm={correct}
                  />
                </>
              ) : null}
            </Stack>
          </DashboardDrawer>
        ) : null}
      </Stack>
    </Box>
  );
}

export function TimesheetCorrectionsPanel() {
  const cardBg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const subtleBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const headBg = useColorModeValue("gray.50", "gray.900");
  const mutedColor = useColorModeValue("gray.600", "gray.400");
  const [componentSearch, setComponentSearch] = useState("");
  const [rows, setRows] = useState<any>(null),
    [page, setPage] = useState(1),
    [refresh, setRefresh] = useState(0),
    [selected, setSelected] = useState<any>(null),
    [preview, setPreview] = useState<any>(null),
    [run, setRun] = useState(""),
    [component, setComponent] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    setComponentSearch("");
  }, [selected?._id]);
  useEffect(() => {
    const controller = new AbortController();
    axios
      .get("/timesheets/payroll/corrections", { params: { page, limit: 20 }, signal: controller.signal })
      .then((r) => setRows(r.data))
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorMessage(e));
      });
    return () => controller.abort();
  }, [page, refresh]);
  useEffect(() => {
    if (!selected) {
      setPreview(null);
      return;
    }
    const controller = new AbortController();
    setPreview(null);
    setRun("");
    setComponent("");
    axios
      .get(`/timesheets/payroll/corrections/${selected._id}`, { signal: controller.signal })
      .then((r) => setPreview(r.data.data))
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorMessage(e));
      });
    return () => controller.abort();
  }, [selected]);
  async function findComponents() {
    setBusy(true);
    setError("");
    try {
      const response = await axios.get(`/timesheets/payroll/corrections/${selected._id}`, {
        params: { componentSearch: componentSearch.trim() || undefined },
      });
      setPreview(response.data.data);
      if (!response.data.data.components.some((item: any) => item._id === component)) setComponent("");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function settle() {
    if (!preview) return;
    setBusy(true);
    setError("");
    try {
      await axios.post(`/timesheets/payroll/corrections/${selected._id}/settle`, {
        runId: run || undefined,
        componentId: component || undefined,
        expectedVersion: preview.runs.find((r: any) => r._id === run)?.version,
      });
      setSelected(null);
      setRefresh((r) => r + 1);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Box
      bg={cardBg}
      borderWidth="1px"
      borderColor={borderColor}
      borderRadius="2xl"
      p={{ base: 4, md: 6 }}
      boxShadow="sm"
    >
      <Stack spacing={4}>
        <Box>
          <Text fontSize="lg" fontWeight="700">
            Historical Timesheet corrections
          </Text>
          <Text fontSize="xs" color={mutedColor}>
            Inspect reopened work dates and settle payroll adjustments
          </Text>
        </Box>
        {error ? (
          <Alert status="error" borderRadius="xl" justifyContent="space-between" gap={3} flexWrap="wrap">
            <HStack minW={0}>
              <AlertIcon />
              <Text fontSize="sm">{error}</Text>
            </HStack>
            {!rows ? (
              <Button size="sm" variant="outline" onClick={() => setRefresh((r) => r + 1)}>
                Retry
              </Button>
            ) : null}
          </Alert>
        ) : null}
        {!rows && !error ? (
          <Skeleton h="200px" borderRadius="xl" />
        ) : rows ? (
          <>
            <TableContainer
              display={{ base: "none", md: "block" }}
              borderWidth="1px"
              borderColor={borderColor}
              borderRadius="xl"
              overflowX="auto"
            >
              <Table size="sm">
                <Thead bg={headBg}>
                  <Tr>
                    <Th py={3}>Employee</Th>
                    <Th py={3}>Work date</Th>
                    <Th py={3}>Status</Th>
                    <Th py={3}>Reason</Th>
                    <Th py={3} />
                  </Tr>
                </Thead>
                <Tbody>
                  {rows.data.map((row: any) => (
                    <Tr key={row._id} _hover={{ bg: subtleBg }}>
                      <Td>
                        <Text fontWeight="600" fontSize="sm">{row.employee?.name}</Text>
                        <Text fontSize="xs" color={mutedColor}>{row.employee?.code}</Text>
                      </Td>
                      <Td fontWeight="500">{row.attendanceDate}</Td>
                      <Td>
                        <Badge borderRadius="full" px={2.5} py={0.5} colorScheme={row.status === "open" ? "orange" : "green"}>
                          {row.status}
                        </Badge>
                      </Td>
                      <Td maxW="350px" whiteSpace="normal" fontSize="xs">
                        {row.reason}
                      </Td>
                      <Td textAlign="right">
                        <Button size="sm" variant="outline" borderRadius="lg" onClick={() => setSelected(row)}>
                          Review correction
                        </Button>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>

            <Stack display={{ base: "flex", md: "none" }} spacing={3}>
              {rows.data.map((row: any) => (
                <Box
                  key={row._id}
                  bg={subtleBg}
                  borderWidth="1px"
                  borderColor={borderColor}
                  borderRadius="xl"
                  p={3.5}
                >
                  <Flex justify="space-between" align="flex-start" gap={2} mb={1.5}>
                    <Box minW={0}>
                      <Text fontWeight="700" fontSize="sm" noOfLines={1}>{row.employee?.name}</Text>
                      <Text fontSize="xs" color={mutedColor}>{row.employee?.code} · {row.attendanceDate}</Text>
                    </Box>
                    <Badge borderRadius="full" px={2} colorScheme={row.status === "open" ? "orange" : "green"}>
                      {row.status}
                    </Badge>
                  </Flex>
                  <Text fontSize="xs" color={mutedColor} mb={3}>
                    {row.reason}
                  </Text>
                  <Button size="sm" w="full" variant="outline" borderRadius="lg" onClick={() => setSelected(row)}>
                    Review correction
                  </Button>
                </Box>
              ))}
            </Stack>

            {!rows.data.length ? (
              <Box bg={subtleBg} borderWidth="1px" borderColor={borderColor} borderRadius="xl" p={5} textAlign="center">
                <Text color={mutedColor} fontSize="sm">
                  No historical corrections.
                </Text>
              </Box>
            ) : null}
            <Divider borderColor={borderColor} />
            <Flex justify="space-between" align="center" gap={3} wrap="wrap">
              <Text fontSize="xs" color={mutedColor} fontWeight="600">
                Page {page} of {rows.pagination.totalPages}
              </Text>
              <HStack spacing={2}>
                <Button
                  size="sm"
                  variant="outline"
                  borderRadius="lg"
                  isDisabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  borderRadius="lg"
                  isDisabled={page >= rows.pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </HStack>
            </Flex>
          </>
        ) : null}
        {selected ? (
          <DashboardDrawer
            isOpen
            onClose={() => {
              if (!busy) setSelected(null);
            }}
            titlePrefix="Correction"
            titleSuffix={selected.attendanceDate}
            maxW={{ base: "100%", md: "760px" }}
          >
            <Stack spacing={4}>
              {error ? (
                <Alert status="error" borderRadius="xl">
                  <AlertIcon />
                  {error}
                </Alert>
              ) : null}
              {!preview ? (
                <Skeleton h="200px" borderRadius="xl" />
              ) : (
                <>
                  <Text fontWeight="700">{selected.employee?.name}</Text>
                  <Text fontSize="sm">Original additional LOP: {selected.original.additionalLopDays} days</Text>
                  <Text fontSize="sm">Revised additional LOP: {preview.revised.additionalLopDays} days</Text>
                  <Text fontSize="sm" fontWeight="600">
                    Salary adjustment: {preview.netDeltaMinor >= 0 ? "Credit" : "Recovery"}{" "}
                    {preview.currency}{" "}
                    {(Math.abs(preview.netDeltaMinor) / 10 ** preview.currencyMinorUnits).toFixed(
                      preview.currencyMinorUnits
                    )}
                  </Text>
                  {preview.revised.blockers.map((message: string) => (
                    <Alert key={message} status="warning" borderRadius="xl">
                      <AlertIcon />
                      {message}
                    </Alert>
                  ))}
                  {selected.status === "open" ? (
                    <>
                      {preview.netDeltaMinor !== 0 ? (
                        <>
                          <FormControl>
                            <FormLabel>Later payroll run</FormLabel>
                            <AppSelect
                              aria-label="Correction target payroll"
                              value={run}
                              onChange={(e) => setRun(e.target.value)}
                            >
                              <option value="">Select payroll run</option>
                              {preview.runs.map((r: any) => (
                                <option key={r._id} value={r._id}>
                                  {r.periodKey}
                                </option>
                              ))}
                            </AppSelect>
                          </FormControl>
                          <FormControl>
                            <FormLabel>Find salary component</FormLabel>
                            <Flex gap={2} direction={{ base: "column", sm: "row" }}>
                              <Input
                                aria-label="Salary component search"
                                borderRadius="xl"
                                value={componentSearch}
                                maxLength={100}
                                placeholder="Name or code"
                                onChange={(e) => setComponentSearch(e.target.value)}
                              />
                              <Button size="sm" variant="outline" borderRadius="xl" isDisabled={busy} onClick={findComponents}>
                                Search components
                              </Button>
                            </Flex>
                          </FormControl>
                          <FormControl>
                            <FormLabel>Settlement salary component</FormLabel>
                            <AppSelect
                              aria-label="Correction salary component"
                              value={component}
                              onChange={(e) => setComponent(e.target.value)}
                            >
                              <option value="">Select component</option>
                              {preview.components.map((c: any) => (
                                <option key={c._id} value={c._id}>
                                  {c.name} ({c.code})
                                </option>
                              ))}
                            </AppSelect>
                          </FormControl>
                        </>
                      ) : null}
                      <Text fontSize="sm" color={mutedColor}>
                        The adjustment covers proratable salary earnings and deductions. Tax and
                        statutory treatment follows the selected component in the target run;
                        historical filings are not amended automatically.
                      </Text>
                      <ConfirmAction
                        label="Settle correction"
                        description="Lock the corrected work and add the shown refund or recovery once to the selected Draft payroll. Original salary and payslip snapshots will not change."
                        busy={busy}
                        disabled={
                          Boolean(preview.revised.blockers.length) ||
                          (preview.netDeltaMinor !== 0 && (!run || !component))
                        }
                        onConfirm={settle}
                      />
                    </>
                  ) : (
                    <Text fontSize="sm">
                      Settled {selected.settledAt ? new Date(selected.settledAt).toLocaleString() : ""}
                    </Text>
                  )}
                </>
              )}
            </Stack>
          </DashboardDrawer>
        ) : null}
      </Stack>
    </Box>
  );
}
