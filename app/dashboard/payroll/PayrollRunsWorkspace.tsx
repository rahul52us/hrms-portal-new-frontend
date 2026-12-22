"use client";

import DashboardDrawer from "@/app/component/common/Drawer/DashboardDrawer";
import { useWorkspaceV2Tokens, V2StatCard } from "@/app/component/common/WorkspaceV2Primitives";
import PayrollDraftResultsPanel from "./PayrollDraftResultsPanel";
import PayrollFinalizedResultsPanel from "./PayrollFinalizedResultsPanel";
import PayrollPayslipsPanel from "./PayrollPayslipsPanel";
import PayrollEmployeeSnapshotsPanel from "./PayrollEmployeeSnapshotsPanel";
import PayrollOneTimeInputsPanel from "./PayrollOneTimeInputsPanel";
import PayrollValidationPanel from "./PayrollValidationPanel";
import axios from "axios";
import Link from "next/link";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import stores from "@/app/store/stores";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  HStack,
  IconButton,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Select,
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
  useDisclosure,
  useToast,
} from "@chakra-ui/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FiCheck, FiEye, FiPlus, FiRefreshCw, FiRotateCcw, FiSend } from "react-icons/fi";

type PayrollActor = { _id?: string; name?: string; username?: string; code?: string; role?: string };

type PayrollRun = {
  _id: string;
  periodKey: string;
  cycleStartDate: string;
  cycleEndDate: string;
  attendancePayrollInputVersion: number;
  attendancePeriodVersion: number;
  attendanceSummaryCount: number;
  attendanceAdjustmentCount: number;
  attendanceTotals?: { payroll?: Record<string, number> };
  attendanceInputStatus?: "pending" | "prepared";
  employeeInputCount?: number;
  employeeInputIssueCount?: number;
  attendanceInputTotals?: Record<string, number>;
  attendanceInputsPreparedAt?: string;
  currency: string;
  currencyMinorUnits: number;
  oneTimeInputCount?: number;
  oneTimeInputTotals?: Record<string, number>;
  employeeSnapshotStatus?: "pending" | "prepared";
  employeeSnapshotVersion?: number;
  employeeSnapshotCount?: number;
  employeeSnapshotIssueCount?: number;
  employeeSnapshotErrorCount?: number;
  employeeSnapshotWarningCount?: number;
  employeeSnapshotCompensationTotals?: Record<string, number>;
  employeeSnapshotsPreparedAt?: string;
  calculationStatus?: "pending" | "calculated" | "stale";
  calculationVersion?: number;
  calculationEmployeeSnapshotVersion?: number;
  calculationOneTimeInputCount?: number;
  payrollResultCount?: number;
  payrollResultIssueCount?: number;
  payrollResultErrorCount?: number;
  payrollResultWarningCount?: number;
  payrollResultTotals?: Record<string, number>;
  calculatedAt?: string;
  status: string;
  version: number;
  preparationReason: string;
  createdBy?: PayrollActor;
  reviewSubmittedAt?: string;
  reviewSubmittedBy?: PayrollActor | string | null;
  reviewSubmissionReason?: string;
  reviewCalculationVersion?: number;
  reviewDecision?: "approved" | "returned" | null;
  reviewDecidedAt?: string;
  reviewDecidedBy?: PayrollActor | string | null;
  reviewDecisionReason?: string;
  finalizationVersion?: number;
  finalizedResultCount?: number;
  finalizedTotals?: Record<string, number>;
  finalizedAt?: string;
  finalizedBy?: PayrollActor | string | null;
  finalizationReason?: string;
  payoutStatus?: "not_started" | "processing" | "paid";
  reopenedAt?: string;
  reopenedBy?: PayrollActor | string | null;
  reopenReason?: string;
  reopenedFromFinalizationVersion?: number;
  statutoryProfileVersionNumber?: number;
  statutoryCountryCode?: string;
  statutoryProviderKey?: string;
  statutoryProviderImplementationVersion?: string;
  statutoryEnabledModules?: string[];
  createdAt?: string;
};

type PayrollEmployeeInput = {
  _id: string;
  employeeNameSnapshot: string;
  employeeCodeSnapshot: string;
  designationSnapshot?: string;
  departmentNameSnapshot?: string;
  teamNameSnapshot?: string;
  officeLocationNameSnapshot?: string;
  currentAttendance: Record<string, number>;
  attendanceAdjustments: Record<string, number>;
  payrollAttendance: Record<string, number>;
  adjustmentSourcePeriods?: string[];
  attendanceAdjustmentCount: number;
  inputIssues?: string[];
  hasIssues: boolean;
};

type PayrollSource = {
  periodKey: string;
  canCreate: boolean;
  blocker?: string | null;
  input?: {
    cycleStartDate: string;
    cycleEndDate: string;
    version: number;
    attendancePeriodVersion: number;
    summaryCount: number;
    adjustmentCount: number;
    totals?: { payroll?: Record<string, number> };
    lockedAt?: string;
    lockedBy?: { name?: string; username?: string; code?: string };
  } | null;
  existingRun?: { _id: string; status: string } | null;
};

type Props = { companyId: string; canManage: boolean; canApprove: boolean; canFinalize: boolean; canReopen: boolean; currentUserId: string };
type PayrollReviewAction = "submit" | "approve" | "return" | "finalize" | "reopen";

function currentPeriodKey() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const value = (type: string) => parts.find((part) => part.type === type)?.value || "";
  return `${value("year")}-${value("month")}`;
}

function message(error: any) {
  return error?.response?.data?.message || error?.response?.data?.error || "Request failed";
}

function formatNumber(value: unknown, maximumFractionDigits = 2) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits }).format(Number(value || 0));
}

function signedNumber(value: unknown) {
  const number = Number(value || 0);
  return `${number > 0 ? "+" : ""}${formatNumber(number)}`;
}

function creatorName(run: PayrollRun) {
  return run.createdBy?.name || run.createdBy?.code || run.createdBy?.username || "Unknown";
}

function actorId(actor: PayrollActor | string | null | undefined) {
  return typeof actor === "string" ? actor : String(actor?._id || "");
}

function actorName(actor: PayrollActor | string | null | undefined) {
  if (typeof actor === "string") return actor || "Unknown";
  if (!actor) return "Unknown";
  return actor.name || actor.code || actor.username || "Unknown";
}

function organization(input: PayrollEmployeeInput) {
  return [input.departmentNameSnapshot, input.teamNameSnapshot, input.officeLocationNameSnapshot]
    .filter(Boolean)
    .join(" | ") || "Not assigned";
}

export default function PayrollRunsWorkspace({ companyId, canManage, canApprove, canFinalize, canReopen, currentUserId }: Props) {
  const canManageAttendance = hasPermission(stores.auth.user, PERMISSION_KEYS.VIEW_ATTENDANCE) && hasPermission(stores.auth.user, PERMISSION_KEYS.MANAGE_ATTENDANCE_PAYROLL);
  const toast = useToast();
  const createDialog = useDisclosure();
  const inputDrawer = useDisclosure();
  const reviewDialog = useDisclosure();
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState("all");
  const [periodKey, setPeriodKey] = useState(currentPeriodKey());
  const attendanceUrl = `/dashboard/attendance?tab=payroll&periodKey=${encodeURIComponent(periodKey)}`;
  const [reason, setReason] = useState("");
  const [source, setSource] = useState<PayrollSource | null>(null);
  const [sourceLoading, setSourceLoading] = useState(false);
  const [selectedRun, setSelectedRun] = useState<PayrollRun | null>(null);
  const [employeeInputs, setEmployeeInputs] = useState<PayrollEmployeeInput[]>([]);
  const [inputsLoading, setInputsLoading] = useState(false);
  const [inputPage, setInputPage] = useState(1);
  const [inputTotal, setInputTotal] = useState(0);
  const [inputTotalPages, setInputTotalPages] = useState(1);
  const [inputSearch, setInputSearch] = useState("");
  const [issueFilter, setIssueFilter] = useState("all");
  const [runInputView, setRunInputView] = useState<"attendance" | "one_time" | "snapshots" | "results" | "validation" | "finalized" | "payslips">("attendance");
  const [reviewAction, setReviewAction] = useState<PayrollReviewAction>("submit");
  const [reviewReason, setReviewReason] = useState("");
  const t = useWorkspaceV2Tokens();
  const surface = t.surfaceBg;
  const border = t.borderColor;
  const muted = t.mutedColor;
  const subtle = t.tableHeadBg;

  const loadRuns = useCallback(async () => {
    if (!companyId || !canManage) return;
    setLoading(true);
    try {
      const { data } = await axios.get("/payroll/runs", {
        params: { companyId, page, limit: 20, status },
      });
      setRuns(data.data || []);
      setTotal(data.pagination?.total || 0);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (error) {
      toast({ title: "Unable to load payroll runs", description: message(error), status: "error" });
    } finally {
      setLoading(false);
    }
  }, [canManage, companyId, page, status, toast]);

  const loadEmployeeInputs = useCallback(async (runId: string) => {
    setInputsLoading(true);
    try {
      const { data } = await axios.get(`/payroll/runs/${runId}/employee-inputs`, {
        params: {
          companyId,
          page: inputPage,
          limit: 25,
          search: inputSearch.trim(),
          issues: issueFilter,
        },
      });
      setSelectedRun(data.data?.run || null);
      setEmployeeInputs(data.data?.items || []);
      setInputTotal(data.pagination?.total || 0);
      setInputTotalPages(data.pagination?.totalPages || 1);
    } catch (error) {
      toast({ title: "Unable to load payroll attendance inputs", description: message(error), status: "error" });
    } finally {
      setInputsLoading(false);
    }
  }, [companyId, inputPage, inputSearch, issueFilter, toast]);

  useEffect(() => {
    void loadRuns();
  }, [loadRuns]);

  useEffect(() => {
    if (!inputDrawer.isOpen || !selectedRun?._id) return;
    const timer = window.setTimeout(() => void loadEmployeeInputs(selectedRun._id), 250);
    return () => window.clearTimeout(timer);
  }, [inputDrawer.isOpen, selectedRun?._id, loadEmployeeInputs]);

  useEffect(() => {
    if (!createDialog.isOpen || !companyId || !/^\d{4}-\d{2}$/.test(periodKey)) {
      setSource(null);
      return;
    }
    let active = true;
    setSourceLoading(true);
    axios.get(`/payroll/runs/source/${periodKey}`, { params: { companyId } })
      .then(({ data }) => { if (active) setSource(data.data || null); })
      .catch((error) => {
        if (active) setSource({ periodKey, canCreate: false, blocker: message(error), input: null, existingRun: null });
      })
      .finally(() => { if (active) setSourceLoading(false); });
    return () => { active = false; };
  }, [companyId, createDialog.isOpen, periodKey]);

  const openCreate = () => {
    setPeriodKey(currentPeriodKey());
    setReason("");
    setSource(null);
    createDialog.onOpen();
  };

  const openInputs = (run: PayrollRun) => {
    setSelectedRun(run);
    setEmployeeInputs([]);
    setInputPage(1);
    setInputSearch("");
    setIssueFilter("all");
    setRunInputView("attendance");
    inputDrawer.onOpen();
  };

  const createRun = async () => {
    setSubmitting(true);
    try {
      const { data } = await axios.post("/payroll/runs", {
        companyId,
        periodKey,
        preparationReason: reason.trim(),
      });
      toast({ title: data.message || "Payroll run created", status: data.data?.status === "draft" ? "success" : "info" });
      createDialog.onClose();
      setPage(1);
      await loadRuns();
    } catch (error) {
      toast({ title: "Unable to create payroll run", description: message(error), status: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const prepareAttendanceInputs = async () => {
    if (!selectedRun) return;
    setSubmitting(true);
    try {
      const { data } = await axios.post(`/payroll/runs/${selectedRun._id}/prepare-attendance-inputs`, {
        companyId,
        expectedVersion: selectedRun.version,
      });
      setSelectedRun(data.data);
      toast({ title: data.message || "Attendance inputs imported", status: "success" });
      await Promise.all([loadRuns(), loadEmployeeInputs(selectedRun._id)]);
    } catch (error) {
      toast({ title: "Unable to import attendance inputs", description: message(error), status: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRunChanged = useCallback((run: PayrollRun) => {
    setSelectedRun(run);
    void loadRuns();
  }, [loadRuns]);

  const openReviewAction = (action: PayrollReviewAction) => {
    setReviewAction(action);
    setReviewReason("");
    reviewDialog.onOpen();
  };

  const applyReviewAction = async () => {
    if (!selectedRun) return;
    setSubmitting(true);
    try {
      const endpoint = reviewAction === "submit"
        ? `/payroll/runs/${selectedRun._id}/submit-review`
        : reviewAction === "finalize"
          ? `/payroll/runs/${selectedRun._id}/finalize`
          : reviewAction === "reopen"
            ? `/payroll/runs/${selectedRun._id}/reopen`
          : `/payroll/runs/${selectedRun._id}/review-decision`;
      const payload: Record<string, unknown> = {
        companyId,
        expectedVersion: selectedRun.version,
        reason: reviewReason.trim(),
      };
      if (reviewAction === "approve" || reviewAction === "return") payload.action = reviewAction;
      const { data } = await axios.post(endpoint, payload);
      setSelectedRun(data.data);
      if (reviewAction === "finalize") setRunInputView("finalized");
      if (reviewAction === "reopen") setRunInputView("results");
      reviewDialog.onClose();
      toast({ title: data.message || "Payroll review updated", status: "success" });
      await loadRuns();
    } catch (error) {
      toast({ title: "Unable to update payroll run", description: message(error), status: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const summary = useMemo(() => ({
    draft: runs.filter((run) => run.status === "draft").length,
    active: runs.filter((run) => ["calculating", "review", "approved"].includes(run.status)).length,
    finalized: runs.filter((run) => run.status === "finalized").length,
  }), [runs]);

  if (!canManage) {
    return <Alert status="warning" borderRadius="md"><AlertIcon /><AlertDescription>You do not have permission to manage payroll runs.</AlertDescription></Alert>;
  }

  return (
    <Stack spacing={{ base: 3, md: 3.5 }}>
      <Alert status="info" borderRadius="14px" alignItems="flex-start">
        <AlertIcon mt={1} />
        <AlertDescription fontSize="xs">Create a run only after the matching cycle is locked under Attendance &gt; Payroll. The run snapshots that immutable attendance handoff.{" "}{canManageAttendance ? <Button as={Link} href={attendanceUrl} variant="link" size="xs">Open attendance payroll</Button> : "Ask an attendance payroll administrator to lock the matching cycle."}</AlertDescription>
      </Alert>

      <Flex bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" p={{ base: 3.5, md: 4 }} boxShadow={t.cardShadow} gap={3} direction={{ base: "column", md: "row" }} justify="space-between" align={{ base: "stretch", md: "center" }}>
        <Box><Text fontSize="md" fontWeight="800" color={t.headingColor}>Payroll runs</Text><Text fontSize="xs" color={muted}>One auditable run per company payroll period.</Text></Box>
        <HStack flexWrap="wrap" spacing={2}>
          <Select size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} value={status} w={{ base: "full", sm: "190px" }} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="all">All statuses</option><option value="draft">Draft</option><option value="calculating">Calculating</option><option value="review">Review</option><option value="approved">Approved</option><option value="finalized">Finalized</option><option value="failed">Failed</option><option value="cancelled">Cancelled</option>
          </Select>
          <IconButton aria-label="Refresh payroll runs" size="sm" h="34px" w="34px" borderRadius="full" borderColor={border} icon={<FiRefreshCw />} variant="outline" isLoading={loading} onClick={() => void loadRuns()} />
          <Button size="sm" h="34px" borderRadius="full" px={4} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} leftIcon={<FiPlus />} onClick={openCreate}>New payroll run</Button>
        </HStack>
      </Flex>

      <SimpleGrid columns={{ base: 2, md: 3 }} spacing={{ base: 2.5, md: 3.5 }}>
        <V2StatCard label="Draft on Page" value={summary.draft} detail="Pending submission" icon={FiPlus} accent="orange" />
        <V2StatCard label="In Process" value={summary.active} detail="Review or approved" icon={FiSend} accent="blue" />
        <Box gridColumn={{ base: "span 2", md: "auto" }} minW={0}>
          <V2StatCard label="Finalized" value={summary.finalized} detail="Immutable payrolls" icon={FiCheck} accent="green" />
        </Box>
      </SimpleGrid>

      <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden">
        {loading ? <Stack p={4} spacing={2.5}>{[1, 2, 3].map((item) => <Skeleton key={item} h="62px" borderRadius="12px" />)}</Stack> : runs.length === 0 ? (
          <Box py={14} textAlign="center"><Text fontWeight="700" color={t.headingColor}>No payroll runs yet</Text><Text mt={1} fontSize="xs" color={muted}>Lock an attendance payroll input, then create the first draft run.</Text></Box>
        ) : (
          <>
            <Box display={{ base: "none", lg: "block" }}>
              <TableContainer overflowX="auto"><Table size="sm"><Thead bg={subtle}><Tr><Th>Period</Th><Th>Attendance source</Th><Th>Employees</Th><Th>Payroll units</Th><Th>Status</Th><Th>Created</Th><Th textAlign="right">Action</Th></Tr></Thead><Tbody>
                {runs.map((run) => {
                  const totals = run.attendanceTotals?.payroll || {};
                  return <Tr key={run._id} _hover={{ bg: t.hoverSurfaceBg }}>
                    <Td><Text fontWeight="800" color={t.headingColor}>{run.periodKey}</Text><Text fontSize="xs" color={muted}>Run v{run.version}</Text></Td>
                    <Td><Text fontSize="sm">{run.cycleStartDate} to {run.cycleEndDate}</Text><Text fontSize="xs" color={muted}>Input v{run.attendancePayrollInputVersion} | Attendance v{run.attendancePeriodVersion}</Text></Td>
                    <Td><Text fontWeight="700">{run.attendanceInputStatus === "prepared" ? run.employeeInputCount : run.attendanceSummaryCount}</Text><HStack mt={1}><Badge borderRadius="full" px={2} colorScheme={run.attendanceInputStatus === "prepared" ? "green" : "orange"}>{run.attendanceInputStatus === "prepared" ? "Imported" : "Import pending"}</Badge>{run.employeeInputIssueCount ? <Badge borderRadius="full" px={2} colorScheme="red">{run.employeeInputIssueCount} issue{run.employeeInputIssueCount === 1 ? "" : "s"}</Badge> : null}</HStack></Td>
                    <Td><Text fontSize="sm">{formatNumber(totals.paidDays)} paid | {formatNumber(totals.unpaidDays)} unpaid</Text><Text fontSize="xs" color={muted}>{formatNumber(totals.approvedOvertimeMinutes, 0)} approved OT minutes</Text></Td>
                    <Td><Badge borderRadius="full" px={2.5} colorScheme={run.status === "finalized" ? "green" : run.status === "failed" ? "red" : run.status === "draft" ? "orange" : "blue"}>{run.status}</Badge>{run.calculationVersion ? <Text mt={1} fontSize="xs" color={run.calculationStatus === "stale" ? "orange.500" : muted}>{run.calculationStatus === "stale" ? "Calculation stale" : `Calculated v${run.calculationVersion}`}</Text> : null}</Td>
                    <Td><Text fontSize="sm">{creatorName(run)}</Text><Text fontSize="xs" color={muted}>{run.createdAt ? new Date(run.createdAt).toLocaleString() : "-"}</Text></Td>
                    <Td textAlign="right"><IconButton aria-label={`Inspect ${run.periodKey} payroll attendance inputs`} title="Inspect attendance inputs" icon={<FiEye />} size="xs" borderRadius="full" borderColor={border} variant="outline" onClick={() => openInputs(run)} /></Td>
                  </Tr>;
                })}
              </Tbody></Table></TableContainer>
            </Box>
            <Stack display={{ base: "flex", lg: "none" }} spacing={2.5} p={3.5}>
              {runs.map((run) => {
                const totals = run.attendanceTotals?.payroll || {};
                const empCount = run.attendanceInputStatus === "prepared" ? run.employeeInputCount : run.attendanceSummaryCount;
                return (
                  <Box key={run._id} p={3.5} borderWidth="1px" borderColor={border} borderLeftWidth="4px" borderLeftColor={run.status === "finalized" ? "green.400" : run.status === "failed" ? "red.400" : "blue.400"} borderRadius="14px" bg={t.subtleSurfaceBg}>
                    <Flex justify="space-between" align="start" gap={2}>
                      <Box minW={0}>
                        <HStack spacing={2}><Text fontWeight="800" fontSize="sm" color={t.headingColor}>{run.periodKey}</Text><Text fontSize="xs" color={muted}>Run v{run.version}</Text></HStack>
                        <Text fontSize="xs" color={muted}>{run.cycleStartDate} to {run.cycleEndDate}</Text>
                      </Box>
                      <Badge borderRadius="full" px={2.5} colorScheme={run.status === "finalized" ? "green" : run.status === "failed" ? "red" : run.status === "draft" ? "orange" : "blue"}>{run.status}</Badge>
                    </Flex>
                    <SimpleGrid columns={2} spacing={2} mt={2.5} pt={2} borderTopWidth="1px" borderColor={border}>
                      <Box><Text fontSize="10px" fontWeight="700" color={muted}>EMPLOYEES</Text><Text fontSize="xs" fontWeight="700">{empCount} ({run.attendanceInputStatus === "prepared" ? "Imported" : "Pending"})</Text></Box>
                      <Box><Text fontSize="10px" fontWeight="700" color={muted}>PAYROLL UNITS</Text><Text fontSize="xs" fontWeight="700">{formatNumber(totals.paidDays)} paid | {formatNumber(totals.unpaidDays)} LOP</Text></Box>
                    </SimpleGrid>
                    <Flex mt={2.5} pt={2} borderTopWidth="1px" borderColor={border} justify="space-between" align="center" gap={2} flexWrap="wrap">
                      <Text fontSize="xs" color={muted}>Input v{run.attendancePayrollInputVersion} · {creatorName(run)}</Text>
                      <Button size="xs" h="28px" px={3} borderRadius="full" borderColor={border} bg={surface} variant="outline" leftIcon={<FiEye />} onClick={() => openInputs(run)}>Inspect run</Button>
                    </Flex>
                  </Box>
                );
              })}
            </Stack>
          </>
        )}
        <Flex px={{ base: 3.5, md: 4 }} py={3} borderTopWidth="1px" borderColor={border} justify="space-between" align="center" gap={2} flexWrap="wrap"><Text fontSize="xs" fontWeight="600" color={muted}>{total} payroll run{total === 1 ? "" : "s"}</Text><HStack spacing={1.5}><Button size="xs" borderRadius="full" borderColor={border} variant="outline" isDisabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Prev</Button><Badge borderRadius="full" px={2.5} py={0.5} bg={t.subtleSurfaceBg} color={t.headingColor} borderWidth="1px" borderColor={border}>{page} / {totalPages}</Badge><Button size="xs" borderRadius="full" borderColor={border} variant="outline" isDisabled={page >= totalPages || loading} onClick={() => setPage((value) => value + 1)}>Next</Button></HStack></Flex>
      </Box>

      <DashboardDrawer
        isOpen={inputDrawer.isOpen}
        onClose={inputDrawer.onClose}
        titlePrefix="Payroll"
        titleSuffix="run workspace"
        subtitle={selectedRun ? `${selectedRun.periodKey} | ${selectedRun.cycleStartDate} to ${selectedRun.cycleEndDate}` : "Attendance, one-time, and employee payroll inputs"}
        badgeLabel={selectedRun?.attendanceInputStatus === "prepared" ? "Imported" : "Pending"}
        maxW={{ base: "100%", md: "92%" }}
        footerContent={<Flex w="full" justify="flex-end"><Button variant="ghost" onClick={inputDrawer.onClose}>Close</Button></Flex>}
      >
        {!selectedRun ? <Skeleton h="120px" /> : <Stack spacing={5}>
          <Flex borderWidth="1px" borderColor={border} borderRadius="md" p={4} gap={4} direction={{ base: "column", lg: "row" }} align={{ base: "stretch", lg: "center" }} justify="space-between">
            <Box>
              <HStack><Text fontWeight="800">Review status</Text><Badge colorScheme={["approved", "finalized"].includes(selectedRun.status) ? "green" : selectedRun.status === "review" ? "blue" : "orange"}>{selectedRun.status}</Badge></HStack>
              {selectedRun.status === "review" ? <Text mt={1} fontSize="sm" color={muted}>Submitted by {actorName(selectedRun.reviewSubmittedBy)}{selectedRun.reviewSubmittedAt ? ` on ${new Date(selectedRun.reviewSubmittedAt).toLocaleString()}` : ""}. Inputs are locked while this run is under review.</Text> : selectedRun.status === "draft" && selectedRun.reopenedFromFinalizationVersion === selectedRun.finalizationVersion ? <Text mt={1} fontSize="sm" color={muted}>Reopened from finalization v{selectedRun.reopenedFromFinalizationVersion} by {actorName(selectedRun.reopenedBy)}{selectedRun.reopenedAt ? ` on ${new Date(selectedRun.reopenedAt).toLocaleString()}` : ""}. The old snapshot remains historical; submit and approve this draft again after corrections.</Text> : selectedRun.reviewDecision === "returned" && selectedRun.status === "draft" ? <Text mt={1} fontSize="sm" color={muted}>Returned by {actorName(selectedRun.reviewDecidedBy)}. Update the draft, recalculate if inputs change, and submit it again.</Text> : selectedRun.status === "approved" ? <Text mt={1} fontSize="sm" color={muted}>Independently approved by {actorName(selectedRun.reviewDecidedBy)}. Finalize to create the immutable payroll source for payslips and payouts.</Text> : selectedRun.status === "finalized" ? <Text mt={1} fontSize="sm" color={muted}>Finalization v{selectedRun.finalizationVersion} created by {actorName(selectedRun.finalizedBy)}{selectedRun.finalizedAt ? ` on ${new Date(selectedRun.finalizedAt).toLocaleString()}` : ""}. Payout: {(selectedRun.payoutStatus || "not_started").replaceAll("_", " ")}.</Text> : <Text mt={1} fontSize="sm" color={muted}>Complete calculation and validation before submitting this draft for independent review.</Text>}
            </Box>
            <HStack alignSelf={{ base: "flex-start", lg: "center" }}>
              {selectedRun.status === "draft" ? <Button leftIcon={<FiSend />} colorScheme="blue" isDisabled={selectedRun.calculationStatus !== "calculated"} onClick={() => openReviewAction("submit")}>Submit for review</Button> : null}
              {selectedRun.status === "review" && canApprove ? <>
                <Button leftIcon={<FiRotateCcw />} variant="outline" colorScheme="orange" isDisabled={actorId(selectedRun.reviewSubmittedBy) === currentUserId} onClick={() => openReviewAction("return")}>Return to draft</Button>
                <Button leftIcon={<FiCheck />} colorScheme="green" isDisabled={actorId(selectedRun.reviewSubmittedBy) === currentUserId} onClick={() => openReviewAction("approve")}>Approve payroll</Button>
              </> : null}
              {selectedRun.status === "approved" && canFinalize ? <Button leftIcon={<FiCheck />} colorScheme="green" onClick={() => openReviewAction("finalize")}>Finalize payroll</Button> : null}
              {selectedRun.status === "finalized" && canReopen && (selectedRun.payoutStatus || "not_started") === "not_started" ? <Button leftIcon={<FiRotateCcw />} variant="outline" colorScheme="orange" onClick={() => openReviewAction("reopen")}>Reopen payroll</Button> : null}
            </HStack>
          </Flex>
          {selectedRun.status === "review" && actorId(selectedRun.reviewSubmittedBy) === currentUserId ? <Alert status="info" borderRadius="md"><AlertIcon /><AlertDescription>Maker-checker control requires another payroll approver to approve or return this run.</AlertDescription></Alert> : null}
          <SimpleGrid columns={{ base: 1, md: 3, xl: 5 }} spacing={3}>
            <Box borderWidth="1px" borderColor={border} borderRadius="md" p={4}><Text fontSize="xs" color={muted}>LOCKED SOURCE</Text><Text fontWeight="800">Input v{selectedRun.attendancePayrollInputVersion}</Text><Text fontSize="xs" color={muted}>Attendance v{selectedRun.attendancePeriodVersion}</Text></Box>
            <Box borderWidth="1px" borderColor={border} borderRadius="md" p={4}><Text fontSize="xs" color={muted}>EMPLOYEE INPUTS</Text><Text fontWeight="800">{selectedRun.employeeInputCount || 0}</Text><Text fontSize="xs" color={muted}>{selectedRun.attendanceSummaryCount} current summaries</Text></Box>
            <Box borderWidth="1px" borderColor={border} borderRadius="md" p={4}><Text fontSize="xs" color={muted}>CARRIED ADJUSTMENTS</Text><Text fontWeight="800">{selectedRun.attendanceAdjustmentCount}</Text><Text fontSize="xs" color={muted}>From locked prior corrections</Text></Box>
            <Box borderWidth="1px" borderColor={border} borderRadius="md" p={4}><Text fontSize="xs" color={muted}>INPUT ISSUES</Text><Text fontWeight="800" color={selectedRun.employeeInputIssueCount ? "red.500" : undefined}>{selectedRun.employeeInputIssueCount || 0}</Text><Text fontSize="xs" color={muted}>Must be reviewed before calculation</Text></Box>
            <Box borderWidth="1px" borderColor={border} borderRadius="md" p={4}><Text fontSize="xs" color={muted}>STATUTORY PROFILE</Text><Text fontWeight="800">{selectedRun.statutoryProfileVersionNumber ? `${selectedRun.statutoryCountryCode} v${selectedRun.statutoryProfileVersionNumber}` : "Not snapshotted"}</Text><Text fontSize="xs" color={muted}>{selectedRun.statutoryProfileVersionNumber ? `${selectedRun.statutoryEnabledModules?.length || 0} enabled modules` : "Create and publish a profile for future runs"}</Text></Box>
          </SimpleGrid>

          {selectedRun.attendanceInputStatus !== "prepared" ? (
            <Alert status="warning" borderRadius="md" alignItems="flex-start">
              <AlertIcon mt={1} />
              <Box flex="1"><Text fontWeight="700">Employee inputs have not been imported</Text><AlertDescription display="block" mt={1}>Import the locked payable days, loss-of-pay days, approved overtime, and carried attendance corrections. This uses the run&apos;s immutable attendance handoff and does not read live attendance records.</AlertDescription></Box>
              <Button ml={4} colorScheme="blue" isLoading={submitting} isDisabled={selectedRun.status !== "draft"} onClick={() => void prepareAttendanceInputs()}>Import attendance inputs</Button>
            </Alert>
          ) : (
            <Stack spacing={4}>
              <HStack gap={1.5} flexWrap="wrap" p={1.5} bg={t.subtleSurfaceBg} borderRadius="14px" borderWidth="1px" borderColor={border}>
                {[
                  { key: "attendance" as const, label: "Attendance inputs" },
                  { key: "one_time" as const, label: `One-time inputs${selectedRun.oneTimeInputCount ? ` (${selectedRun.oneTimeInputCount})` : ""}` },
                  { key: "snapshots" as const, label: `Employee snapshots${selectedRun.employeeSnapshotStatus === "prepared" ? ` (v${selectedRun.employeeSnapshotVersion || 1})` : ""}` },
                  { key: "results" as const, label: `Draft results${selectedRun.calculationVersion ? ` (v${selectedRun.calculationVersion})` : ""}` },
                  { key: "validation" as const, label: "Validation" },
                  ...(selectedRun.finalizationVersion ? [{ key: "finalized" as const, label: `Finalized results (v${selectedRun.finalizationVersion})` }, { key: "payslips" as const, label: "Payslips" }] : []),
                ].map((subTab) => {
                  const active = runInputView === subTab.key;
                  return (
                    <Button
                      key={subTab.key}
                      size="xs"
                      borderRadius="10px"
                      variant="ghost"
                      fontWeight={active ? "700" : "600"}
                      bg={active ? t.pillBg : "transparent"}
                      color={active ? t.pillColor : muted}
                      _hover={{ bg: active ? t.pillBg : t.hoverSurfaceBg }}
                      _active={{ bg: t.pillBg }}
                      onClick={() => setRunInputView(subTab.key)}
                    >
                      {subTab.label}
                    </Button>
                  );
                })}
              </HStack>
              {runInputView === "attendance" ? <Stack spacing={3}>
              <Flex gap={3} direction={{ base: "column", md: "row" }} justify="space-between">
                <Input maxW={{ md: "340px" }} value={inputSearch} placeholder="Search employee name or code" onChange={(event) => { setInputSearch(event.target.value); setInputPage(1); }} />
                <HStack><Select value={issueFilter} maxW="190px" onChange={(event) => { setIssueFilter(event.target.value); setInputPage(1); }}><option value="all">All inputs</option><option value="with_issues">With issues</option><option value="clean">No issues</option></Select><IconButton aria-label="Refresh employee inputs" icon={<FiRefreshCw />} variant="outline" isLoading={inputsLoading} onClick={() => void loadEmployeeInputs(selectedRun._id)} /></HStack>
              </Flex>

              <Box borderWidth="1px" borderColor={border} borderRadius="md" overflow="hidden">
                {inputsLoading ? <Stack p={4}>{[1, 2, 3].map((item) => <Skeleton key={item} h="64px" />)}</Stack> : employeeInputs.length === 0 ? <Box py={12} textAlign="center"><Text fontWeight="700">No employee inputs match</Text><Text mt={1} fontSize="sm" color={muted}>Change the search or issue filter.</Text></Box> : (
                  <TableContainer><Table size="sm"><Thead bg={subtle}><Tr><Th>Employee</Th><Th>Department / team / location</Th><Th>Current attendance</Th><Th>Adjustments</Th><Th>Payroll input</Th><Th>Issues</Th></Tr></Thead><Tbody>{employeeInputs.map((input) => <Tr key={input._id}>
                    <Td><Text fontWeight="700">{input.employeeNameSnapshot}</Text><Text fontSize="xs" color={muted}>{input.employeeCodeSnapshot}{input.designationSnapshot ? ` | ${input.designationSnapshot}` : ""}</Text></Td>
                    <Td><Text maxW="260px" whiteSpace="normal">{organization(input)}</Text></Td>
                    <Td><Text>{formatNumber(input.currentAttendance.paidDays)} paid | {formatNumber(input.currentAttendance.unpaidDays)} LOP</Text><Text fontSize="xs" color={muted}>{formatNumber(input.currentAttendance.approvedOvertimeMinutes, 0)} approved OT minutes</Text></Td>
                    <Td><Text>{signedNumber(input.attendanceAdjustments.paidDays)} paid | {signedNumber(input.attendanceAdjustments.unpaidDays)} LOP</Text><Text fontSize="xs" color={muted}>{signedNumber(input.attendanceAdjustments.approvedOvertimeMinutes)} OT minutes{input.adjustmentSourcePeriods?.length ? ` | ${input.adjustmentSourcePeriods.join(", ")}` : ""}</Text></Td>
                    <Td><Text fontWeight="700">{formatNumber(input.payrollAttendance.paidDays)} paid | {formatNumber(input.payrollAttendance.unpaidDays)} LOP</Text><Text fontSize="xs" color={muted}>{formatNumber(input.payrollAttendance.approvedOvertimeMinutes, 0)} approved OT minutes</Text></Td>
                    <Td>{input.hasIssues ? <Stack align="start" spacing={1}>{input.inputIssues?.map((issue) => <Badge key={issue} colorScheme="red">{issue.replaceAll("_", " ")}</Badge>)}</Stack> : <Badge colorScheme="green">Ready</Badge>}</Td>
                  </Tr>)}</Tbody></Table></TableContainer>
                )}
                <Flex p={4} borderTopWidth="1px" borderColor={border} justify="space-between" align="center"><Text fontSize="sm" color={muted}>{inputTotal} employee input{inputTotal === 1 ? "" : "s"}</Text><HStack><Button size="sm" variant="outline" isDisabled={inputPage <= 1 || inputsLoading} onClick={() => setInputPage((value) => value - 1)}>Previous</Button><Text fontSize="sm">{inputPage} / {inputTotalPages}</Text><Button size="sm" variant="outline" isDisabled={inputPage >= inputTotalPages || inputsLoading} onClick={() => setInputPage((value) => value + 1)}>Next</Button></HStack></Flex>
              </Box>
              </Stack> : runInputView === "one_time" ? <PayrollOneTimeInputsPanel companyId={companyId} run={selectedRun} onRunChanged={handleRunChanged} /> : runInputView === "snapshots" ? <PayrollEmployeeSnapshotsPanel companyId={companyId} run={selectedRun} onRunChanged={handleRunChanged} /> : runInputView === "results" ? <PayrollDraftResultsPanel companyId={companyId} run={selectedRun} onRunChanged={handleRunChanged} /> : runInputView === "finalized" ? <PayrollFinalizedResultsPanel companyId={companyId} run={selectedRun} onRunChanged={handleRunChanged} /> : runInputView === "payslips" ? <PayrollPayslipsPanel companyId={companyId} run={selectedRun} /> : <PayrollValidationPanel companyId={companyId} run={selectedRun} onRunChanged={handleRunChanged} />}
            </Stack>
          )}
        </Stack>}
      </DashboardDrawer>

      <Modal isOpen={createDialog.isOpen} onClose={createDialog.onClose} isCentered motionPreset="slideInBottom" scrollBehavior="inside" size="lg">
        <ModalOverlay backdropFilter="blur(4px)" bg="blackAlpha.600" /><ModalContent className="apk-bottom-sheet" mx={{ base: 0, sm: "auto" }} borderRadius="18px"><ModalHeader fontSize="md" fontWeight="800">New payroll run</ModalHeader><ModalCloseButton />
          <ModalBody><Stack spacing={5}>
            <FormControl isRequired><FormLabel>Payroll period</FormLabel><Input type="month" value={periodKey} onChange={(event) => setPeriodKey(event.target.value)} /><FormHelperText>Select the payroll label whose attendance input has been locked.</FormHelperText></FormControl>
            {sourceLoading ? <Skeleton h="105px" borderRadius="md" /> : source?.input ? (
              <Box borderWidth="1px" borderColor={source.canCreate ? "green.300" : border} borderRadius="md" p={4}>
                <HStack justify="space-between"><Text fontWeight="800">Locked attendance input</Text><Badge colorScheme={source.canCreate ? "green" : "orange"}>v{source.input.version}</Badge></HStack>
                <Text mt={2} fontSize="sm">{source.input.cycleStartDate} to {source.input.cycleEndDate} | {source.input.summaryCount} employees</Text>
                <Text mt={1} fontSize="xs" color={muted}>Attendance version {source.input.attendancePeriodVersion} | {source.input.adjustmentCount} carried adjustments</Text>
                {source.blocker ? <Text mt={2} fontSize="sm" color="orange.500">{source.blocker}</Text> : null}
              </Box>
            ) : source?.blocker ? <Alert status="warning"><AlertIcon /><AlertDescription>{source.blocker}{" "}{canManageAttendance ? <Button as={Link} href={attendanceUrl} target="_blank" rel="noopener noreferrer" variant="link" size="sm">Open attendance payroll</Button> : "Ask an attendance payroll administrator to lock this cycle."}</AlertDescription></Alert> : null}
            <FormControl isRequired><FormLabel>Preparation reason</FormLabel><Textarea value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} placeholder="Example: Prepare the September 2026 monthly payroll" /><FormHelperText>Minimum 3 characters. Stored permanently in payroll audit history.</FormHelperText></FormControl>
          </Stack></ModalBody>
          <ModalFooter gap={3}><Button variant="ghost" onClick={createDialog.onClose}>Cancel</Button><Button colorScheme="blue" isLoading={submitting} isDisabled={!source?.canCreate || reason.trim().length < 3} onClick={() => void createRun()}>Create draft run</Button></ModalFooter>
        </ModalContent>
      </Modal>

      <Modal isOpen={reviewDialog.isOpen} onClose={reviewDialog.onClose} isCentered motionPreset="slideInBottom" scrollBehavior="inside" size="lg">
        <ModalOverlay backdropFilter="blur(4px)" bg="blackAlpha.600" /><ModalContent className="apk-bottom-sheet" borderRadius="18px">
          <ModalHeader>{reviewAction === "submit" ? "Submit payroll for review" : reviewAction === "approve" ? "Approve payroll" : reviewAction === "return" ? "Return payroll to draft" : reviewAction === "reopen" ? "Reopen finalized payroll" : "Finalize payroll"}</ModalHeader>
          <ModalCloseButton />
          <ModalBody><Stack spacing={4}>
            <Alert status={reviewAction === "approve" || reviewAction === "finalize" ? "success" : reviewAction === "return" || reviewAction === "reopen" ? "warning" : "info"} borderRadius="md"><AlertIcon /><AlertDescription>{reviewAction === "submit" ? "Submission locks payroll inputs and calculation changes until a different payroll approver approves or returns the run." : reviewAction === "approve" ? "This records the independent checker approval." : reviewAction === "return" ? "The run becomes editable again. Explain what the maker must correct before resubmission." : reviewAction === "reopen" ? "The run returns to draft and must pass review, approval, and finalization again. The previous finalized snapshot remains immutable and available for audit." : "Finalization atomically creates immutable employee payroll snapshots. Ordinary editing is not available after this action."}</AlertDescription></Alert>
            <FormControl isRequired><FormLabel>{reviewAction === "submit" ? "Submission reason" : reviewAction === "approve" ? "Approval reason" : reviewAction === "return" ? "Return reason" : reviewAction === "reopen" ? "Reopen reason" : "Finalization reason"}</FormLabel><Textarea value={reviewReason} maxLength={500} onChange={(event) => setReviewReason(event.target.value)} placeholder={reviewAction === "return" ? "Describe the correction required" : reviewAction === "reopen" ? "Describe why this finalized payroll must be corrected" : reviewAction === "finalize" ? "Record why this approved payroll is being finalized" : "Record why this payroll is ready to proceed"} /><FormHelperText>Minimum 3 characters. Stored in the immutable payroll audit history.</FormHelperText></FormControl>
          </Stack></ModalBody>
          <ModalFooter gap={3}><Button variant="ghost" onClick={reviewDialog.onClose}>Cancel</Button><Button colorScheme={reviewAction === "approve" || reviewAction === "finalize" ? "green" : reviewAction === "return" || reviewAction === "reopen" ? "orange" : "blue"} isLoading={submitting} isDisabled={reviewReason.trim().length < 3} onClick={() => void applyReviewAction()}>{reviewAction === "submit" ? "Submit for review" : reviewAction === "approve" ? "Approve payroll" : reviewAction === "return" ? "Return to draft" : reviewAction === "reopen" ? "Reopen payroll" : "Finalize payroll"}</Button></ModalFooter>
        </ModalContent>
      </Modal>
    </Stack>
  );
}
