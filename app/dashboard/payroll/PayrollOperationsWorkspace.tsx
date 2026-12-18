"use client";

import axios from "axios";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Flex,
  SimpleGrid,
  Skeleton,
  Stack,
  Stat,
  StatLabel,
  StatNumber,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  useColorModeValue,
  useToast,
} from "@chakra-ui/react";
import { useCallback, useEffect, useState } from "react";
import { FiBell, FiCheckCircle, FiLayers, FiPlay, FiRefreshCw, FiRotateCcw } from "react-icons/fi";
import { useWorkspaceV2Tokens, V2StatCard } from "@/app/component/common/WorkspaceV2Primitives";

type Props = { companyId: string };

function errorMessage(error: any) {
  return error?.response?.data?.message || error?.response?.data?.error || "Request failed";
}

function statusColor(status: string) {
  if (status === "succeeded") return "green";
  if (status === "running" || status === "queued") return "blue";
  if (status === "failed" || status === "exhausted") return "red";
  return "gray";
}

export default function PayrollOperationsWorkspace({ companyId }: Props) {
  const toast = useToast();
  const [metrics, setMetrics] = useState<any>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [accessLogs, setAccessLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [retrying, setRetrying] = useState("");
  const t = useWorkspaceV2Tokens();
  const surface = t.surfaceBg;
  const border = t.borderColor;
  const muted = t.mutedColor;

  const load = useCallback(async () => {
    if (!companyId) return;
    setLoading(true);
    try {
      const [metricsResponse, jobsResponse, accessResponse] = await Promise.all([
        axios.get("/payroll/operations/metrics", { params: { companyId } }),
        axios.get("/payroll/operations/jobs", { params: { companyId, page: 1, limit: 20 } }),
        axios.get("/payroll/operations/access-logs", { params: { companyId, page: 1, limit: 20 } }),
      ]);
      setMetrics(metricsResponse.data.data);
      setJobs(jobsResponse.data.data || []);
      setAccessLogs(accessResponse.data.data || []);
    } catch (error) {
      toast({ title: "Unable to load payroll operations", description: errorMessage(error), status: "error" });
    } finally {
      setLoading(false);
    }
  }, [companyId, toast]);

  useEffect(() => { void load(); }, [load]);

  const runReminders = async () => {
    const referenceDate = new Date().toISOString().slice(0, 10);
    setRunning(true);
    try {
      const { data } = await axios.post("/payroll/operations/reminders/run", { companyId, referenceDate }, {
        headers: { "Idempotency-Key": `manual-reminders:${referenceDate}` },
      });
      toast({ title: "Payroll reminder check completed", description: `${data.data?.metrics?.notificationsCreated || 0} new notification(s) created.`, status: "success" });
      await load();
    } catch (error) {
      toast({ title: "Payroll reminder check failed", description: errorMessage(error), status: "error" });
    } finally {
      setRunning(false);
    }
  };

  const retry = async (jobId: string) => {
    setRetrying(jobId);
    try {
      await axios.post(`/payroll/operations/jobs/${jobId}/retry`, { companyId, referenceDate: new Date().toISOString().slice(0, 10) });
      toast({ title: "Payroll job retried", status: "success" });
      await load();
    } catch (error) {
      toast({ title: "Unable to retry payroll job", description: errorMessage(error), status: "error" });
    } finally {
      setRetrying("");
    }
  };

  if (loading && !metrics) return <Skeleton h="380px" borderRadius="18px" />;

  return <Stack spacing={{ base: 3, md: 3.5 }}>
    <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" p={{ base: 4, md: 5 }} boxShadow={t.cardShadow}>
      <Flex justify="space-between" align={{ base: "stretch", md: "center" }} gap={4} direction={{ base: "column", md: "row" }}>
        <Box><Text fontSize="md" fontWeight="800" color={t.headingColor}>Payroll operations</Text><Text mt={0.5} fontSize="xs" color={muted}>Daily reminders are idempotent. Failed jobs use bounded retries and expiring worker locks.</Text></Box>
        <Flex gap={2.5} flexWrap="wrap"><Button size="sm" h="34px" borderRadius="full" borderColor={border} leftIcon={<FiRefreshCw />} variant="outline" isLoading={loading} onClick={() => void load()}>Refresh</Button><Button size="sm" h="34px" borderRadius="full" px={4} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} leftIcon={<FiPlay />} isLoading={running} onClick={() => void runReminders()}>Run reminder check</Button></Flex>
      </Flex>
    </Box>

    <SimpleGrid columns={{ base: 2, xl: 4 }} spacing={{ base: 2.5, md: 3.5 }}>
      <V2StatCard label="Jobs (30d)" value={metrics?.totalJobs || 0} detail="Reminder runs" icon={FiLayers} accent="blue" />
      <V2StatCard label="Success Rate" value={`${metrics?.successRatePercent ?? 100}%`} detail="Job health" icon={FiCheckCircle} accent="green" />
      <V2StatCard label="Retries" value={metrics?.retryCount || 0} detail="Recovered runs" icon={FiRotateCcw} accent="orange" />
      <V2StatCard label="Notifications" value={metrics?.notificationsCreated || 0} detail="Created alerts" icon={FiBell} accent="purple" />
    </SimpleGrid>

    {metrics?.staleLocks ? <Alert status="warning" borderRadius="14px"><AlertIcon /><AlertDescription>{metrics.staleLocks} expired payroll worker lock(s) need recovery.</AlertDescription></Alert> : null}

    <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden">
      <Box p={{ base: 3.5, md: 4 }} borderBottomWidth="1px" borderColor={border}><Text fontWeight="800" color={t.headingColor}>Recent reminder jobs</Text><Text fontSize="xs" color={muted}>Idempotency keys prevent duplicate processing; notification keys prevent duplicate employee alerts.</Text></Box>
      <Box display={{ base: "none", lg: "block" }}>
        <TableContainer overflowX="auto"><Table size="sm"><Thead bg={t.tableHeadBg}><Tr><Th>Created</Th><Th>Status</Th><Th>Trigger</Th><Th>Attempts</Th><Th>Result</Th><Th></Th></Tr></Thead><Tbody>
          {jobs.map((job) => <Tr key={job._id} _hover={{ bg: t.hoverSurfaceBg }}><Td fontSize="xs">{job.createdAt ? new Date(job.createdAt).toLocaleString() : "-"}</Td><Td><Badge borderRadius="full" px={2.5} colorScheme={statusColor(job.status)}>{job.status}</Badge></Td><Td fontSize="sm">{job.trigger}</Td><Td fontSize="sm">{job.attempts} / {job.maxAttempts}</Td><Td><Text fontSize="xs">{job.metrics?.notificationsCreated ?? 0} notification(s)</Text>{job.lastError?.message ? <Text fontSize="xs" color="red.500">{job.lastError.message}</Text> : null}</Td><Td>{["failed", "exhausted"].includes(job.status) ? <Button size="xs" borderRadius="full" variant="outline" borderColor={border} leftIcon={<FiRotateCcw />} isLoading={retrying === job._id} onClick={() => void retry(job._id)}>Retry</Button> : null}</Td></Tr>)}
          {!jobs.length ? <Tr><Td colSpan={6}><Text py={8} textAlign="center" color={muted}>No payroll operations jobs yet.</Text></Td></Tr> : null}
        </Tbody></Table></TableContainer>
      </Box>
      <Stack display={{ base: "flex", lg: "none" }} spacing={2.5} p={3.5}>
        {!jobs.length ? <Text py={6} textAlign="center" fontSize="sm" color={muted}>No payroll operations jobs yet.</Text> : jobs.map((job) => (
          <Box key={job._id} p={3.5} borderWidth="1px" borderColor={border} borderLeftWidth="4px" borderLeftColor={`${statusColor(job.status)}.400`} borderRadius="14px" bg={t.subtleSurfaceBg}>
            <Flex justify="space-between" align="start" gap={2}>
              <Box minW={0}><Text fontWeight="700" fontSize="xs" color={t.headingColor}>{job.trigger} · {job.attempts}/{job.maxAttempts} attempts</Text><Text fontSize="xs" color={muted}>{job.createdAt ? new Date(job.createdAt).toLocaleString() : "-"}</Text></Box>
              <Badge borderRadius="full" px={2} fontSize="10px" colorScheme={statusColor(job.status)}>{job.status}</Badge>
            </Flex>
            <Flex mt={2} pt={2} borderTopWidth="1px" borderColor={border} justify="space-between" align="center">
              <Text fontSize="xs">{job.metrics?.notificationsCreated ?? 0} notification(s)</Text>
              {["failed", "exhausted"].includes(job.status) ? <Button size="xs" h="28px" borderRadius="full" variant="outline" leftIcon={<FiRotateCcw />} isLoading={retrying === job._id} onClick={() => void retry(job._id)}>Retry</Button> : null}
            </Flex>
          </Box>
        ))}
      </Stack>
    </Box>

    <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden">
      <Box p={{ base: 3.5, md: 4 }} borderBottomWidth="1px" borderColor={border}><Text fontWeight="800" color={t.headingColor}>Sensitive access history</Text><Text fontSize="xs" color={muted}>Report views, exports, operations access, and payslip downloads. Network details are stored only as a non-reversible fingerprint.</Text></Box>
      <Box display={{ base: "none", lg: "block" }}>
        <TableContainer overflowX="auto"><Table size="sm"><Thead bg={t.tableHeadBg}><Tr><Th>Time</Th><Th>User</Th><Th>Action</Th><Th>Resource</Th><Th>Purpose</Th></Tr></Thead><Tbody>
          {accessLogs.map((log) => <Tr key={log._id} _hover={{ bg: t.hoverSurfaceBg }}><Td fontSize="xs">{log.createdAt ? new Date(log.createdAt).toLocaleString() : "-"}</Td><Td><Text fontWeight="700" color={t.headingColor}>{log.actor?.name || "User"}</Text><Text fontSize="xs" color={muted}>{log.actor?.code || log.actor?.username || "-"}</Text></Td><Td><Badge borderRadius="full" px={2.5}>{String(log.action || "").replaceAll("_", " ")}</Badge></Td><Td fontSize="sm">{log.resourceType}<Text fontSize="xs" color={muted}>{log.resourceId}</Text></Td><Td fontSize="xs">{log.purpose || "-"}</Td></Tr>)}
          {!accessLogs.length ? <Tr><Td colSpan={5}><Text py={8} textAlign="center" color={muted}>No sensitive payroll access events yet.</Text></Td></Tr> : null}
        </Tbody></Table></TableContainer>
      </Box>
      <Stack display={{ base: "flex", lg: "none" }} spacing={2.5} p={3.5}>
        {!accessLogs.length ? <Text py={6} textAlign="center" fontSize="sm" color={muted}>No sensitive payroll access events yet.</Text> : accessLogs.map((log) => (
          <Box key={log._id} p={3.5} borderWidth="1px" borderColor={border} borderRadius="14px" bg={t.subtleSurfaceBg}>
            <Flex justify="space-between" align="start" gap={2}>
              <Box minW={0}><Text fontWeight="700" fontSize="xs" color={t.headingColor}>{log.actor?.name || "User"}</Text><Text fontSize="xs" color={muted}>{log.createdAt ? new Date(log.createdAt).toLocaleString() : "-"}</Text></Box>
              <Badge borderRadius="full" px={2} fontSize="10px">{String(log.action || "").replaceAll("_", " ")}</Badge>
            </Flex>
            <Text mt={1.5} fontSize="xs" color={muted}>{log.resourceType} · {log.purpose || "-"}</Text>
          </Box>
        ))}
      </Stack>
    </Box>
  </Stack>;
}
