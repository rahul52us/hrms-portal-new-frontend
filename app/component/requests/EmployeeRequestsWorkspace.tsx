"use client";

import { getApiErrorMessage } from "@/app/config/utils/apiError";
import DocumentDownloadButton from "@/app/component/common/DocumentDownloadButton";
import ShiftRequestsDrawer, { ShiftView } from "@/app/dashboard/shifts/ShiftRequestsDrawer";
import { useWorkspaceV2Tokens, V2PageHeader } from "@/app/component/common/WorkspaceV2Primitives";
import { MobileSheetHandle, useMobileBottomSheet } from "@/app/component/common/MobileBottomSheet";
import {
  MobileCard,
  MobileChip,
  MobileEmptyState,
  MobileFab,
  MobileSectionHeader,
  MobileSegmentedControl,
  useMobileAppTokens,
} from "@/app/component/superadmin/mobile/MobilePrimitives";
import { HrMobileKpiStrip } from "@/app/component/hradmin/mobile/HrModuleMobilePrimitives";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";
import { useLeaveRequestSetup } from "@/app/component/leave/useLeaveRequestSetup";
import {
  EligibleLeaveItem,
  LeaveAttachment,
  LeaveEncashmentEligibilityItem,
  addLeaveRequestDocuments,
  actOnLeaveEncashmentRequest,
  actOnLeaveCancellationRequest,
  actOnLeaveRequest,
  fetchEligibleLeave,
  fetchLeaveEncashmentEligibility,
  fetchLeaveEncashmentRequests,
  fetchLeaveRequests,
  fetchLeaveTransactions,
  previewLeaveRequest,
  submitLeaveRequest,
  submitLeaveCancellationRequest,
  submitLeaveEncashmentRequest,
  uploadLeaveAttachment,
} from "@/app/component/leave/leaveApi";
import {
  actOnRemoteWorkRequest,
  fetchRemoteWorkEligibility,
  fetchRemoteWorkRequests,
  previewRemoteWorkRequest,
  submitRemoteWorkRequest,
} from "@/app/component/remote-work/remoteWorkApi";
import {
  CompOffEligibility,
  actOnCompOffClaim,
  fetchCompOffClaims,
  fetchCompOffEligibility,
  submitCompOffClaim,
} from "@/app/component/comp-off/compOffApi";
import {
  AttendanceRegularizationEligibility,
  AttendanceRegularizationType,
  actOnAttendanceRegularizationRequest,
  fetchAttendanceRegularizationEligibility,
  fetchAttendanceRegularizationRequests,
  submitAttendanceRegularizationRequest,
} from "@/app/component/attendance/attendanceRegularizationApi";
import {
  Alert,
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Checkbox,
  Divider,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Heading,
  HStack,
  Icon,
  Input,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Text,
  Textarea,
  useColorModeValue,
  useDisclosure,
  useToast,
} from "@chakra-ui/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiCalendar,
  FiClock,
  FiDollarSign,
  FiFile,
  FiFileText,
  FiPlus,
  FiRefreshCw,
  FiTrash2,
  FiWifi,
} from "react-icons/fi";

const WFH_OPTION = "__work_from_home__";
const COMP_OFF_CLAIM_OPTION = "__comp_off_claim__";
const ATTENDANCE_CORRECTION_OPTION = "__attendance_correction__";

const REGULARIZATION_LABELS: Record<AttendanceRegularizationType, string> = {
  missing_punch_in: "Missing punch-in",
  missing_punch_out: "Missing punch-out",
  time_correction: "Correct punch times",
  work_mode_correction: "Correct work mode",
  full_day_correction: "Add full-day attendance",
};

const localToday = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
};

const initialForm = () => ({
  leaveTypeId: "",
  compOffLeaveTypeId: "",
  fromDate: localToday(),
  toDate: localToday(),
  startPortion: "full",
  endPortion: "full",
  requestedHours: "",
  correctionType: "missing_punch_out" as AttendanceRegularizationType,
  punchInTime: "",
  punchOutTime: "",
  punchOutNextDay: false,
  workMode: "office",
  reason: "",
});

const statusColor = (status: string) => ({
  submitted: "orange",
  manager_approved: "purple",
  approved: "green",
  rejected: "red",
  withdrawn: "gray",
  cancelled: "gray",
  revoked: "gray",
}[status] || "gray");

const formatStatus = (value: string) =>
  String(value || "").replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatDate = (value: string) => new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
}).format(new Date(`${value.slice(0, 10)}T00:00:00Z`));

type RequestKind = "leave" | "wfh" | "comp_off" | "encashment" | "attendance_regularization";
type UnifiedRequest = { kind: RequestKind; request: any; submittedAt: string };

function requestTitle(item: UnifiedRequest) {
  if (item.kind === "wfh") return "Work from home";
  if (item.kind === "comp_off") return `${item.request.leaveType?.name || "Comp-off"} claim`;
  if (item.kind === "encashment") return `${item.request.leaveTypeNameSnapshot || "Leave"} encashment`;
  if (item.kind === "attendance_regularization") return REGULARIZATION_LABELS[item.request.correctionType as AttendanceRegularizationType] || "Attendance correction";
  return item.request.leaveTypeNameSnapshot || "Leave";
}

function requestDateText(item: UnifiedRequest) {
  if (item.kind === "comp_off") return `Worked ${formatDate(item.request.attendanceDate)}`;
  if (item.kind === "encashment") return `Requested ${formatDate(item.request.requestedAt)}`;
  if (item.kind === "attendance_regularization") return formatDate(item.request.attendanceDate);
  const from = formatDate(item.request.fromDate);
  return item.request.fromDate === item.request.toDate
    ? from
    : `${from} to ${formatDate(item.request.toDate)}`;
}

function requestDetail(item: UnifiedRequest) {
  const approver = item.request.approver?.name || item.request.approverNameSnapshot || "Awaiting next level";
  if (item.kind === "wfh") {
    return `${item.request.requestedUnits} remote-work ${item.request.requestedUnits === 1 ? "day" : "days"} | Approver: ${approver}`;
  }
  if (item.kind === "comp_off") {
    return `${item.request.requestedUnits} ${item.request.requestedUnits === 1 ? "day" : "days"} credit | Approver: ${approver}`;
  }
  if (item.kind === "encashment") {
    if (item.request.payoutStatus === "paid") {
      return `${item.request.requestedUnits} ${item.request.leaveUnit} | Paid ${item.request.payoutCurrency || ""} ${item.request.payoutAmount || 0}`;
    }
    return item.request.status === "approved"
      ? `${item.request.requestedUnits} ${item.request.leaveUnit} | Awaiting HR payout`
      : `${item.request.requestedUnits} ${item.request.leaveUnit} | Approver: ${approver}`;
  }
  if (item.kind === "attendance_regularization") {
    return `Attendance correction | Approver: ${approver}`;
  }
  return `${item.request.chargedUnits} ${item.request.leaveUnit} charged | Approver: ${approver}`;
}

export default function EmployeeRequestsWorkspace() {
  const [shiftView, setShiftView] = useState<{ view: ShiftView; date?: string }>();

  // Calendar selects a day; approval notifications open the appropriate inbox.
  useEffect(() => {
    const url = new URL(window.location.href);
    const view = url.searchParams.get("shifts");
    if (view !== "mine" && view !== "new" && view !== "approvals") return;
    const date = url.searchParams.get("shiftDate") || "";
    setShiftView({ view, date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined });
    url.searchParams.delete("shifts");
    url.searchParams.delete("shiftDate");
    window.history.replaceState(window.history.state, "", url);
  }, []);

  const toast = useToast();
  const {
    isOpen: isRequestDrawerOpen,
    onOpen: openRequestDrawer,
    onClose: closeRequestDrawer,
  } = useDisclosure();
  const encashmentDrawer = useDisclosure();
  const cancellationDialog = useDisclosure();
  const cancellationCancelRef = useRef<HTMLButtonElement>(null);
  const t = useWorkspaceV2Tokens();
  const m = useMobileAppTokens();
  const isMobileApp = useIsHrAdminMobile();
  const [mobileTab, setMobileTab] = useState<"requests" | "history">("requests");
  const [mobileStatusFilter, setMobileStatusFilter] = useState<string>("all");
  const pageBg = t.subtleSurfaceBg;
  const surface = t.surfaceBg;
  const border = t.borderColor;
  const muted = t.mutedColor;
  const [eligible, setEligible] = useState<EligibleLeaveItem[]>([]);
  const [encashmentEligibility, setEncashmentEligibility] = useState<LeaveEncashmentEligibilityItem[]>([]);
  const [requestEligible, setRequestEligible] = useState<EligibleLeaveItem[]>([]);
  const [eligibleError, setEligibleError] = useState("");
  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);
  const [remoteWorkRequests, setRemoteWorkRequests] = useState<any[]>([]);
  const [compOffClaims, setCompOffClaims] = useState<any[]>([]);
  const [encashmentRequests, setEncashmentRequests] = useState<any[]>([]);
  const [regularizationRequests, setRegularizationRequests] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [form, setForm] = useState(initialForm);
  const [attachments, setAttachments] = useState<LeaveAttachment[]>([]);
  const [remoteEligibility, setRemoteEligibility] = useState<any>(null);
  const [compOffEligibility, setCompOffEligibility] = useState<CompOffEligibility | null>(null);
  const [regularizationEligibility, setRegularizationEligibility] = useState<AttendanceRegularizationEligibility | null>(null);
  const [eligibilityErrorMessage, setEligibilityErrorMessage] = useState("");
  const [preview, setPreview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [balancesLoading, setBalancesLoading] = useState(true);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const { drawerPlacement, drawerContentProps, sheetFooterProps, sheetBodyProps } =
    useMobileBottomSheet();
  const [transactionsLoading, setTransactionsLoading] = useState(true);
  const [readErrors, setReadErrors] = useState<Record<string, string>>({});
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [postUploadingRequestId, setPostUploadingRequestId] = useState("");
  const [cancellationTarget, setCancellationTarget] = useState<any>(null);
  const [cancellationReason, setCancellationReason] = useState("");
  const [cancellationSubmitting, setCancellationSubmitting] = useState(false);
  const [encashmentTarget, setEncashmentTarget] = useState<LeaveEncashmentEligibilityItem | null>(null);
  const [encashmentUnits, setEncashmentUnits] = useState("");
  const [encashmentReason, setEncashmentReason] = useState("");
  const [encashmentSubmitting, setEncashmentSubmitting] = useState(false);
  const calendarApplyHandled = useRef(false);
  const loadSequence = useRef(0);
  const loadInFlight = useRef(false);

  const isWfh = form.leaveTypeId === WFH_OPTION;
  const isCompOffClaim = form.leaveTypeId === COMP_OFF_CLAIM_OPTION;
  const isRegularization = form.leaveTypeId === ATTENDANCE_CORRECTION_OPTION;
  const isLeave = !isWfh && !isCompOffClaim && !isRegularization;
  const leaveSetup = useLeaveRequestSetup(isRequestDrawerOpen && isLeave, form.fromDate, form.toDate);

  const selectedLeave = useMemo(
    () => requestEligible.find((item) => item.leaveType._id === form.leaveTypeId) || null,
    [form.leaveTypeId, requestEligible]
  );
  const selectedCompOff = useMemo(
    () => compOffEligibility?.items?.find(
      (item) => String(item.leaveType?._id) === form.compOffLeaveTypeId
    ) || null,
    [compOffEligibility, form.compOffLeaveTypeId]
  );
  const requests = useMemo<UnifiedRequest[]>(() => [
    ...leaveRequests.map((request) => ({ kind: "leave" as const, request, submittedAt: request.submittedAt })),
    ...remoteWorkRequests.map((request) => ({ kind: "wfh" as const, request, submittedAt: request.submittedAt })),
    ...compOffClaims.map((request) => ({ kind: "comp_off" as const, request, submittedAt: request.submittedAt })),
    ...encashmentRequests.map((request) => ({ kind: "encashment" as const, request, submittedAt: request.requestedAt })),
    ...regularizationRequests.map((request) => ({ kind: "attendance_regularization" as const, request, submittedAt: request.submittedAt })),
  ].sort(
    (left, right) => new Date(right.submittedAt).getTime() - new Date(left.submittedAt).getTime()
  ), [compOffClaims, encashmentRequests, leaveRequests, regularizationRequests, remoteWorkRequests]);

  const load = useCallback(async (background = false) => {
    if (background && loadInFlight.current) return;
    const sequence = ++loadSequence.current;
    loadInFlight.current = true;
    if (!background) {
      setLoading(true);
      setBalancesLoading(true);
      setRequestsLoading(true);
      setTransactionsLoading(true);
    }
    let remainingRequestReads = 5;
    let errorReported = false;
    const isCurrent = () => sequence === loadSequence.current;
    const finishRequest = () => { if (--remainingRequestReads === 0) setRequestsLoading(false); };
    // Publish each completed section without waiting for unrelated request categories.
    const read = async (key: string, fetchData: () => Promise<any>, apply: (value: any) => void, finish?: () => void) => {
      try {
        const data = await fetchData();
        if (!isCurrent()) return;
        apply(data);
        setReadErrors((previous) => { const next = { ...previous }; delete next[key]; return next; });
      } catch (error: any) {
        if (!isCurrent() || background) return;
        const message = getApiErrorMessage(error?.response?.data || error, `Could not load ${key}`);
        const isMissingPolicy =
          (key === "leave balances" || key === "encashment eligibility") &&
          /no\s+(effective\s+)?leave\s+policy/i.test(message);
        if (isMissingPolicy) {
          if (key === "leave balances") {
            setEligible([]);
            setEligibleError("Leave policy not assigned yet. Contact HR.");
          } else {
            setEncashmentEligibility([]);
          }
          setReadErrors((previous) => {
            const next = { ...previous };
            delete next[key];
            return next;
          });
          return;
        }
        setReadErrors((previous) => ({ ...previous, [key]: message }));
        if (key === "leave balances") setEligibleError(message);
        if (!errorReported) { toast({ title: message, status: "error" }); errorReported = true; }
      } finally { if (isCurrent()) finish?.(); }
    };
    try {
      await Promise.all([
        read("leave balances", () => fetchEligibleLeave({ at: localToday() }), (data) => { setEligible(data.items || []); setEligibleError(""); }, () => setBalancesLoading(false)),
        read("encashment eligibility", () => fetchLeaveEncashmentEligibility({ at: localToday() }), (data) => setEncashmentEligibility(data.items || [])),
        read("leave requests", () => fetchLeaveRequests({ scope: "mine", page: 1, limit: 50 }), (data) => setLeaveRequests(data.items || []), finishRequest),
        read("balance history", () => fetchLeaveTransactions({ page: 1, limit: 50 }), (data) => setTransactions(data.items || []), () => setTransactionsLoading(false)),
        read("WFH requests", () => fetchRemoteWorkRequests({ scope: "mine", page: 1, limit: 50 }), (data) => setRemoteWorkRequests(data.items || []), finishRequest),
        read("comp-off claims", () => fetchCompOffClaims({ scope: "self", page: 1, limit: 50 }), (data) => setCompOffClaims(data.items || []), finishRequest),
        read("encashment requests", () => fetchLeaveEncashmentRequests({ scope: "mine", page: 1, limit: 50 }), (data) => setEncashmentRequests(data.items || []), finishRequest),
        read("attendance corrections", () => fetchAttendanceRegularizationRequests({ scope: "mine", page: 1, limit: 50 }), (data) => setRegularizationRequests(data.items || []), finishRequest),
      ]);
    } finally {
      if (sequence === loadSequence.current) {
        loadInFlight.current = false;
        setLoading(false);
      }
    }
  }, [toast]);

  useEffect(() => {
    void load();
    // Approvals happen in another session; refresh only this visible, online page.
    const refresh = () => {
      if (document.visibilityState === "visible" && navigator.onLine !== false) {
        void load(true);
      }
    };
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
      // Ignore responses that finish after navigation or an effect restart.
      loadSequence.current += 1;
      loadInFlight.current = false;
    };
  }, [load]);

  const loadRemoteEligibility = useCallback(async (date: string) => {
    setChecking(true);
    setRemoteEligibility(null);
    setEligibilityErrorMessage("");
    try {
      setRemoteEligibility(await fetchRemoteWorkEligibility({ date }));
    } catch (error: any) {
      setEligibilityErrorMessage(getApiErrorMessage(error?.response?.data || error, "No WFH policy is assigned"));
    } finally {
      setChecking(false);
    }
  }, []);

  const checkCompOffEligibility = async () => {
    setChecking(true);
    setCompOffEligibility(null);
    setEligibilityErrorMessage("");
    try {
      const result = await fetchCompOffEligibility({ attendanceDate: form.fromDate });
      setCompOffEligibility(result);
      setForm((current) => ({ ...current, compOffLeaveTypeId: String(result.items?.[0]?.leaveType?._id || "") }));
    } catch (error: any) {
      setEligibilityErrorMessage(getApiErrorMessage(error?.response?.data || error, "This date is not eligible for comp-off"));
    } finally {
      setChecking(false);
    }
  };

  const loadRegularizationEligibility = useCallback(async (date: string) => {
    setChecking(true);
    setRegularizationEligibility(null);
    setEligibilityErrorMessage("");
    try {
      const result = await fetchAttendanceRegularizationEligibility(date);
      setRegularizationEligibility(result);
      setForm((current) => ({
        ...current,
        correctionType: result.allowedTypes.includes(current.correctionType)
          ? current.correctionType
          : result.allowedTypes[0] || "missing_punch_out",
      }));
      return result;
    } catch (error: any) {
      setEligibilityErrorMessage(getApiErrorMessage(error?.response?.data || error, "Attendance correction is not available for this date"));
      return null;
    } finally {
      setChecking(false);
    }
  }, []);

  const refreshLeaveEligibility = useCallback(async (date: string) => {
    try {
      const data = await fetchEligibleLeave({ at: date });
      setRequestEligible(data.items || []);
      setForm((current) => {
        if ([WFH_OPTION, COMP_OFF_CLAIM_OPTION, ATTENDANCE_CORRECTION_OPTION].includes(current.leaveTypeId)) return current;
        const stillEligible = (data.items || []).some((item: EligibleLeaveItem) => item.leaveType._id === current.leaveTypeId);
        return { ...current, leaveTypeId: stillEligible ? current.leaveTypeId : data.items?.[0]?.leaveType._id || "" };
      });
    } catch (error: any) {
      toast({ title: getApiErrorMessage(error?.response?.data || error), status: "error" });
    }
  }, [toast]);

  const openRequest = useCallback((applyDate?: string, initialRequestOption?: string) => {
    const next = initialForm();
    if (applyDate) { next.fromDate = applyDate; next.toDate = applyDate; }
    next.leaveTypeId = initialRequestOption === ATTENDANCE_CORRECTION_OPTION
      ? ATTENDANCE_CORRECTION_OPTION
      : eligible[0]?.leaveType._id || WFH_OPTION;
    setRequestEligible(eligible);
    setForm(next);
    setAttachments([]);
    setRemoteEligibility(null);
    setCompOffEligibility(null);
    setRegularizationEligibility(null);
    setEligibilityErrorMessage("");
    setPreview(null);
    openRequestDrawer();
    if (next.leaveTypeId === ATTENDANCE_CORRECTION_OPTION) {
      void loadRegularizationEligibility(next.fromDate);
    } else if (next.leaveTypeId === WFH_OPTION) {
      void loadRemoteEligibility(next.fromDate);
    } else if (applyDate) {
      void refreshLeaveEligibility(applyDate);
    }
  }, [eligible, loadRegularizationEligibility, loadRemoteEligibility, openRequestDrawer, refreshLeaveEligibility]);

  useEffect(() => {
    if (balancesLoading || calendarApplyHandled.current) return;
    const url = new URL(window.location.href);
    const applyDate = url.searchParams.get("applyDate");
    const requestType = url.searchParams.get("requestType");
    if (!applyDate || !/^\d{4}-\d{2}-\d{2}$/.test(applyDate)) return;
    const parsed = new Date(`${applyDate}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== applyDate) return;
    calendarApplyHandled.current = true;
    openRequest(
      applyDate,
      requestType === "attendance_correction" ? ATTENDANCE_CORRECTION_OPTION : undefined
    );
    url.searchParams.delete("applyDate");
    url.searchParams.delete("requestType");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [balancesLoading, openRequest]);

  const selectRequestOption = (value: string) => {
    setForm((current) => ({
      ...current,
      leaveTypeId: value,
      compOffLeaveTypeId: "",
      startPortion: "full",
      endPortion: "full",
      requestedHours: "",
      punchInTime: "",
      punchOutTime: "",
      punchOutNextDay: false,
    }));
    setPreview(null);
    setRemoteEligibility(null);
    setCompOffEligibility(null);
    setRegularizationEligibility(null);
    setEligibilityErrorMessage("");
    setAttachments([]);
    if (value !== WFH_OPTION && value !== COMP_OFF_CLAIM_OPTION && value !== ATTENDANCE_CORRECTION_OPTION) return;
    if (value === WFH_OPTION) void loadRemoteEligibility(form.fromDate);
    if (value === ATTENDANCE_CORRECTION_OPTION) void loadRegularizationEligibility(form.fromDate);
  };

  const updateFromDate = (value: string) => {
    setForm((current) => ({
      ...current,
      fromDate: value,
      toDate: current.toDate < value ? value : current.toDate,
      startPortion: "full",
      endPortion: "full",
    }));
    setPreview(null);
    setCompOffEligibility(null);
    setRegularizationEligibility(null);
    setEligibilityErrorMessage("");
    if (isLeave) void refreshLeaveEligibility(value);
    if (isWfh) void loadRemoteEligibility(value);
    if (isRegularization) void loadRegularizationEligibility(value);
  };

  const leavePayload = () => ({
    leaveTypeId: form.leaveTypeId,
    fromDate: form.fromDate,
    toDate: form.toDate,
    startPortion: selectedLeave?.leaveType.unit === "hours" ? "full" : form.startPortion,
    endPortion: selectedLeave?.leaveType.unit === "hours" ? "full" : form.endPortion,
    requestedHours: selectedLeave?.leaveType.unit === "hours" && form.requestedHours !== "" ? Number(form.requestedHours) : undefined,
    reason: form.reason.trim(),
    attachments,
  });

  const wfhPayload = () => ({
    fromDate: form.fromDate,
    toDate: form.toDate,
    portion: form.fromDate === form.toDate ? form.startPortion : "full",
    reason: form.reason.trim(),
  });

  const regularizationPayload = () => ({
    attendanceDate: form.fromDate,
    correctionType: form.correctionType,
    punchInTime: form.punchInTime || undefined,
    punchOutTime: form.punchOutTime || undefined,
    punchOutNextDay: form.punchOutNextDay,
    workMode: ["work_mode_correction", "full_day_correction"].includes(form.correctionType)
      ? form.workMode
      : undefined,
    reason: form.reason.trim(),
    attachments,
  });

  const review = async () => {
    if (isLeave && !leaveSetup.ready) return;
    if (isCompOffClaim) {
      await checkCompOffEligibility();
      return;
    }
    if (isRegularization) {
      const result = await loadRegularizationEligibility(form.fromDate);
      if (result) setPreview(result);
      return;
    }
    setSubmitting(true);
    try {
      setPreview(isWfh ? await previewRemoteWorkRequest(wfhPayload()) : await previewLeaveRequest(leavePayload()));
    } catch (error: any) {
      setPreview(null);
      if (isLeave) leaveSetup.recheck();
      toast({
        title: getApiErrorMessage(error?.response?.data || error, isWfh ? "Could not validate WFH request" : "Could not calculate leave"),
        status: "error",
        duration: 5000,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const submit = async () => {
    if (isLeave && !leaveSetup.ready) return;
    setSubmitting(true);
    try {
      if (isWfh) {
        await submitRemoteWorkRequest(wfhPayload());
        toast({ title: "WFH request submitted", status: "success" });
      } else if (isCompOffClaim) {
        if (!selectedCompOff) return;
        await submitCompOffClaim({
          attendanceDate: form.fromDate,
          leaveTypeId: form.compOffLeaveTypeId,
          requestedUnits: selectedCompOff.eligibleUnits,
          reason: form.reason.trim(),
        });
        toast({ title: "Comp-off claim submitted", status: "success" });
      } else if (isRegularization) {
        await submitAttendanceRegularizationRequest(regularizationPayload());
        toast({ title: "Attendance correction submitted", status: "success" });
      } else {
        await submitLeaveRequest(leavePayload());
        toast({ title: "Leave request submitted", status: "success" });
      }
      closeRequestDrawer();
      await load();
    } catch (error: any) {
      if (isLeave) { setPreview(null); leaveSetup.recheck(); }
      toast({ title: getApiErrorMessage(error?.response?.data || error, "Could not submit request"), status: "error", duration: 5000 });
    } finally {
      setSubmitting(false);
    }
  };

  const upload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const attachment = await uploadLeaveAttachment(file);
      setAttachments((current) => [...current, attachment]);
    } catch (error: any) {
      toast({ title: getApiErrorMessage(error?.response?.data || error, "Could not upload document"), status: "error" });
    } finally {
      setUploading(false);
    }
  };

  const uploadForRequest = async (request: any, file?: File) => {
    if (!file) return;
    setPostUploadingRequestId(request._id);
    try {
      const attachment = await uploadLeaveAttachment(file);
      await addLeaveRequestDocuments(request._id, [attachment]);
      toast({ title: "Supporting document added", status: "success" });
      await load();
    } catch (error: any) {
      toast({
        title: getApiErrorMessage(error?.response?.data || error, "Could not add supporting document"),
        status: "error",
      });
    } finally {
      setPostUploadingRequestId("");
    }
  };

  const withdraw = async (item: UnifiedRequest) => {
    try {
      if (item.kind === "wfh") {
        await actOnRemoteWorkRequest(item.request._id, "withdraw", { comment: "Withdrawn by employee" });
      } else if (item.kind === "comp_off") {
        await actOnCompOffClaim(item.request._id, "withdraw", { comment: "Withdrawn by employee" });
      } else if (item.kind === "encashment") {
        await actOnLeaveEncashmentRequest(item.request._id, "withdraw", { comment: "Withdrawn by employee" });
      } else if (item.kind === "attendance_regularization") {
        await actOnAttendanceRegularizationRequest(item.request._id, "withdraw", { comment: "Withdrawn by employee" });
      } else {
        await actOnLeaveRequest(item.request._id, "withdraw", { comment: "Withdrawn by employee" });
      }
      toast({ title: "Request withdrawn", status: "success" });
      await load();
    } catch (error: any) {
      toast({ title: getApiErrorMessage(error?.response?.data || error), status: "error" });
    }
  };

  const openCancellationRequest = (request: any) => {
    setCancellationTarget(request);
    setCancellationReason("");
    cancellationDialog.onOpen();
  };

  const submitCancellationRequest = async () => {
    if (!cancellationTarget || cancellationReason.trim().length < 3) return;
    setCancellationSubmitting(true);
    try {
      const created = await submitLeaveCancellationRequest(cancellationTarget._id, {
        reason: cancellationReason.trim(),
      });
      toast({
        title: created.status === "approved"
          ? "Leave cancellation approved"
          : "Leave cancellation request submitted",
        status: "success",
      });
      cancellationDialog.onClose();
      setCancellationTarget(null);
      await load();
    } catch (error: any) {
      toast({
        title: getApiErrorMessage(error?.response?.data || error, "Could not request leave cancellation"),
        status: "error",
        duration: 5000,
      });
    } finally {
      setCancellationSubmitting(false);
    }
  };

  const withdrawCancellationRequest = async (request: any) => {
    const cancellation = request.cancellationRequest;
    if (!cancellation?._id) return;
    setCancellationSubmitting(true);
    try {
      await actOnLeaveCancellationRequest(cancellation._id, "withdraw", {
        comment: "Cancellation request withdrawn by employee",
      });
      toast({ title: "Cancellation request withdrawn", status: "success" });
      await load();
    } catch (error: any) {
      toast({ title: getApiErrorMessage(error?.response?.data || error), status: "error" });
    } finally {
      setCancellationSubmitting(false);
    }
  };

  const openEncashment = (item: LeaveEncashmentEligibilityItem) => {
    setEncashmentTarget(item);
    setEncashmentUnits("");
    setEncashmentReason("");
    encashmentDrawer.onOpen();
  };

  const submitEncashment = async () => {
    if (!encashmentTarget) return;
    setEncashmentSubmitting(true);
    try {
      const created = await submitLeaveEncashmentRequest({
        leaveTypeId: encashmentTarget.leaveType._id,
        requestedUnits: Number(encashmentUnits),
        reason: encashmentReason.trim(),
      });
      toast({
        title: created.status === "approved"
          ? "Encashment approved and sent for payout"
          : "Leave encashment request submitted",
        status: "success",
      });
      encashmentDrawer.onClose();
      setEncashmentTarget(null);
      await load();
    } catch (error: any) {
      toast({
        title: getApiErrorMessage(error?.response?.data || error, "Could not submit leave encashment"),
        status: "error",
        duration: 5000,
      });
    } finally {
      setEncashmentSubmitting(false);
    }
  };

  const wfhRules = remoteEligibility?.policy?.version?.rules;
  const wfhMinimumReason = Number(wfhRules?.minimumReasonLength || 0);
  const wfhReasonValid = wfhRules?.requireReason === false || form.reason.trim().length >= wfhMinimumReason;
  const regularizationNeedsPunchIn = ["missing_punch_in", "time_correction", "full_day_correction"].includes(form.correctionType);
  const regularizationNeedsPunchOut = ["missing_punch_out", "time_correction", "full_day_correction"].includes(form.correctionType);
  const regularizationReasonValid = Boolean(
    regularizationEligibility &&
    form.reason.trim().length >= Number(regularizationEligibility.rules.minimumReasonLength || 10)
  );
  const regularizationFieldsValid = Boolean(
    regularizationEligibility?.allowedTypes.includes(form.correctionType) &&
    (!regularizationNeedsPunchIn || form.punchInTime) &&
    (!regularizationNeedsPunchOut || form.punchOutTime) &&
    (form.correctionType !== "work_mode_correction" || form.workMode)
  );
  const canReview = isWfh
    ? Boolean(form.fromDate && form.toDate && remoteEligibility?.eligible && wfhReasonValid)
    : isCompOffClaim
      ? Boolean(form.fromDate)
      : isRegularization
        ? Boolean(form.fromDate && regularizationEligibility && regularizationFieldsValid && regularizationReasonValid)
        : Boolean(selectedLeave && form.reason.trim() && leaveSetup.ready);
  const canSubmitCompOff = Boolean(
    selectedCompOff && selectedCompOff.eligibleUnits > 0 && !selectedCompOff.existingClaim && form.reason.trim().length >= 3
  );
  const documentRequirement = isLeave ? preview?.documentRequirement : null;
  const documentRequiredAtSubmission = Boolean(
    (documentRequirement?.required && documentRequirement.submissionMode === "with_request" && attachments.length === 0) ||
    (isRegularization && regularizationEligibility?.rules.documentMode === "required" && attachments.length === 0)
  );
  const encashmentUnitsNumber = Number(encashmentUnits);
  const canSubmitEncashment = Boolean(
    encashmentTarget &&
    encashmentUnits !== "" &&
    Number.isFinite(encashmentUnitsNumber) &&
    encashmentUnitsNumber > 0 &&
    encashmentUnitsNumber <= encashmentTarget.maximumRequestableUnits + 0.000001 &&
    Number.isInteger(Math.round((encashmentUnitsNumber / encashmentTarget.increment) * 1000000) / 1000000) &&
    encashmentReason.trim().length >= 3
  );

  const pendingCount = useMemo(
    () => requests.filter((item) => ["submitted", "manager_approved", "pending"].includes(item.request.status)).length,
    [requests]
  );
  const approvedCount = useMemo(
    () => requests.filter((item) => item.request.status === "approved").length,
    [requests]
  );
  const filteredMobileRequests = useMemo(() => {
    if (mobileStatusFilter === "all") return requests;
    if (mobileStatusFilter === "pending") {
      return requests.filter((item) => ["submitted", "manager_approved", "pending"].includes(item.request.status));
    }
    return requests.filter((item) => item.request.status === mobileStatusFilter);
  }, [mobileStatusFilter, requests]);

  const tabStyle = {
    borderRadius: "12px",
    fontSize: "xs",
    fontWeight: "600",
    px: { base: 3, md: 4 },
    py: 2,
    whiteSpace: "nowrap" as const,
    color: t.mutedColor,
    _selected: {
      bg: t.pillBg,
      color: t.pillColor,
      fontWeight: "700",
      boxShadow: "xs",
    },
  };

  return (
    <Box w="full" minW={0}>
      {isMobileApp ? (
        <Stack w="full" minW={0} spacing={3.5} pb="82px">
          <HrMobileKpiStrip
            items={[
              { label: "Total", value: requests.length },
              { label: "Pending", value: pendingCount, color: "orange.500" },
              { label: "Approved", value: approvedCount, color: "green.500" },
            ]}
          />

          <Flex gap={2} align="center">
            <Button
              flex="1"
              h="42px"
              borderRadius="14px"
              bg={m.cardBg}
              borderWidth="1px"
              borderColor={m.border}
              boxShadow={m.cardShadow}
              fontSize="13px"
              fontWeight="700"
              color={m.heading}
              leftIcon={<FiClock size={15} />}
              onClick={() => setShiftView({ view: "mine" })}
            >
              Shift Requests
            </Button>
            <Button
              h="42px"
              px={4}
              borderRadius="14px"
              bg={m.cardBg}
              borderWidth="1px"
              borderColor={m.border}
              boxShadow={m.cardShadow}
              fontSize="13px"
              fontWeight="700"
              color={m.heading}
              leftIcon={<FiRefreshCw size={14} />}
              isLoading={loading}
              onClick={() => { void load(); }}
            >
              Refresh
            </Button>
          </Flex>

          {Object.keys(readErrors).length ? (
            <Alert status="warning" borderRadius="16px" fontSize="12px">
              <AlertIcon />
              <AlertDescription>
                Unavailable: {Object.keys(readErrors).join(", ")}. Tap Refresh to retry.
              </AlertDescription>
            </Alert>
          ) : null}

          {/* Swipeable Leave Balances Carousel */}
          <Box>
            <MobileSectionHeader title="Leave Balances" count={eligible.length || undefined} />
            {balancesLoading && !eligible.length ? (
              <Flex gap={2.5} overflowX="hidden">
                <Skeleton h="110px" flex="0 0 156px" borderRadius="20px" />
                <Skeleton h="110px" flex="0 0 156px" borderRadius="20px" />
              </Flex>
            ) : eligible.length === 0 ? (
              <MobileCard p={4}>
                <Text fontSize="12.5px" color={m.muted} fontWeight="600" textAlign="center">
                  {eligibleError || "Leave policy not assigned yet. Contact HR."}
                </Text>
              </MobileCard>
            ) : (
              <Flex
                w="full"
                gap={2.5}
                overflowX="auto"
                pb={1}
                pr={1}
                sx={{
                  scrollSnapType: "x proximity",
                  WebkitOverflowScrolling: "touch",
                  scrollbarWidth: "none",
                  "&::-webkit-scrollbar": { display: "none" },
                }}
              >
                {eligible.map((item) => {
                  const encashment = encashmentEligibility.find(
                    (candidate) => candidate.leaveType._id === item.leaveType._id
                  );
                  return (
                    <Box
                      key={item.leaveType._id}
                      flex="0 0 162px"
                      scrollSnapAlign="start"
                      bg={m.cardBg}
                      borderWidth="1px"
                      borderColor={m.border}
                      borderRadius="20px"
                      p={3.5}
                      boxShadow={m.cardShadow}
                    >
                      <Flex justify="space-between" align="center" gap={1.5}>
                        <Flex align="center" gap={1.5} minW={0}>
                          <Box boxSize="8px" borderRadius="full" bg={item.leaveType.color || m.accent} flexShrink={0} />
                          <Text fontSize="12px" fontWeight="800" color={m.heading} noOfLines={1}>
                            {item.leaveType.name}
                          </Text>
                        </Flex>
                        <Badge borderRadius="full" px={1.5} py="1px" fontSize="9px" fontWeight="800" flexShrink={0}>
                          {item.leaveType.code}
                        </Badge>
                      </Flex>
                      <Text mt={2.5} fontSize="24px" fontWeight="800" color={m.heading} lineHeight="1" sx={{ fontVariantNumeric: "tabular-nums" }}>
                        {Number(item.balance.availableUnits || 0).toFixed(2).replace(/\.00$/, "")}
                      </Text>
                      <Text fontSize="10.5px" color={m.muted} fontWeight="600" mt={1}>
                        Available {item.leaveType.unit} · {item.balance.pendingUnits || 0} pending
                      </Text>
                      {encashment ? (
                        <Button
                          mt={2.5}
                          w="full"
                          size="xs"
                          h="28px"
                          borderRadius="full"
                          variant="outline"
                          borderColor={m.border}
                          leftIcon={<FiDollarSign size={11} />}
                          onClick={() => openEncashment(encashment)}
                          isDisabled={!encashment.canRequest}
                        >
                          {encashment.pendingRequest ? "Pending" : "Encash"}
                        </Button>
                      ) : null}
                    </Box>
                  );
                })}
              </Flex>
            )}
          </Box>

          <MobileSegmentedControl<"requests" | "history">
            layoutId="emp-req-seg"
            value={mobileTab}
            onChange={setMobileTab}
            options={[
              { value: "requests", label: "Requests", count: requests.length },
              { value: "history", label: "History", count: transactions.length },
            ]}
          />

          {mobileTab === "requests" ? (
            <Stack spacing={3}>
              <Flex
                w="full"
                gap={2}
                overflowX="auto"
                pb={0.5}
                sx={{
                  WebkitOverflowScrolling: "touch",
                  scrollbarWidth: "none",
                  "&::-webkit-scrollbar": { display: "none" },
                }}
              >
                {[
                  { key: "all", label: "All", count: requests.length },
                  { key: "pending", label: "Pending", count: pendingCount },
                  { key: "approved", label: "Approved", count: approvedCount },
                  { key: "rejected", label: "Rejected" },
                ].map((chip) => (
                  <MobileChip
                    key={chip.key}
                    label={chip.label}
                    count={chip.count}
                    active={mobileStatusFilter === chip.key}
                    onClick={() => setMobileStatusFilter(chip.key)}
                  />
                ))}
              </Flex>

              {requestsLoading && !requests.length ? (
                <Stack spacing={2.5}>
                  <Skeleton h="108px" borderRadius="20px" />
                  <Skeleton h="108px" borderRadius="20px" />
                </Stack>
              ) : filteredMobileRequests.length === 0 ? (
                <MobileEmptyState
                  icon={FiFileText}
                  title="No requests found"
                  description={
                    mobileStatusFilter !== "all"
                      ? "No requests match the selected status filter."
                      : "Tap + New Request below to apply for leave, WFH, comp-off or corrections."
                  }
                  actionLabel={mobileStatusFilter !== "all" ? "Show All" : undefined}
                  onAction={mobileStatusFilter !== "all" ? () => setMobileStatusFilter("all") : undefined}
                />
              ) : (
                <Stack spacing={2.5}>
                  {filteredMobileRequests.map((item) => {
                    const canWithdraw = item.kind === "wfh"
                      ? ["submitted", "manager_approved"].includes(item.request.status)
                      : item.request.status === "submitted";
                    const hasActions =
                      canWithdraw ||
                      (item.kind === "leave" &&
                        item.request.documentRequirementSnapshot?.required &&
                        ["pending", "submitted"].includes(item.request.documentStatus || "pending") &&
                        !["rejected", "withdrawn", "cancelled"].includes(item.request.status) &&
                        (item.request.attachments?.length || 0) < 5) ||
                      (item.kind === "leave" && item.request.status === "approved");
                    return (
                      <MobileCard key={`${item.kind}-${item.request._id}`} p={3.5}>
                        <Flex align="flex-start" justify="space-between" gap={2}>
                          <Box minW={0} flex="1">
                            <Text fontSize="14.5px" fontWeight="800" color={m.heading} noOfLines={1}>
                              {requestTitle(item)}
                            </Text>
                            <Flex align="center" gap={1.5} mt={1} flexWrap="wrap">
                              <Badge borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="800" bg={m.accentSoftBg} color={m.accentSoftText}>
                                {item.kind === "wfh" ? "WFH" : item.kind === "comp_off" ? "COMP-OFF" : item.kind === "encashment" ? "ENCASH" : item.kind === "attendance_regularization" ? "ATTENDANCE" : item.request.leaveTypeCodeSnapshot}
                              </Badge>
                              <Badge borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="800" colorScheme={statusColor(item.request.status)} variant="subtle">
                                {formatStatus(item.request.status)}
                              </Badge>
                            </Flex>
                          </Box>
                          <Text fontSize="11px" fontWeight="700" color={m.muted} flexShrink={0}>
                            {requestDateText(item)}
                          </Text>
                        </Flex>

                        <Text mt={2.5} pt={2.5} borderTopWidth="1px" borderColor={m.divider} fontSize="11.5px" color={m.muted}>
                          {requestDetail(item)}
                        </Text>

                        {(item.kind === "leave" || item.kind === "attendance_regularization") && item.request.attachments?.length ? (
                          <Flex mt={2} gap={2} wrap="wrap">
                            {item.request.attachments.map((file: any) => (
                              <DocumentDownloadButton key={file.attachment || file.url} url={file.url} name={file.name} size="xs" variant="outline" />
                            ))}
                          </Flex>
                        ) : null}

                        {hasActions && (
                          <Flex mt={2.5} gap={2} flexWrap="wrap">
                            {item.kind === "leave" &&
                            item.request.documentRequirementSnapshot?.required &&
                            ["pending", "submitted"].includes(item.request.documentStatus || "pending") &&
                            !["rejected", "withdrawn", "cancelled"].includes(item.request.status) &&
                            (item.request.attachments?.length || 0) < 5 ? (
                              <Button
                                as="label"
                                size="xs"
                                h="32px"
                                borderRadius="full"
                                variant="outline"
                                borderColor={m.border}
                                leftIcon={<FiFile size={12} />}
                                cursor="pointer"
                                isLoading={postUploadingRequestId === item.request._id}
                              >
                                {item.request.documentStatus === "pending" ? "Upload doc" : "Add doc"}
                                <Input
                                  type="file"
                                  accept="application/pdf,image/jpeg,image/png"
                                  display="none"
                                  onChange={(event) => {
                                    void uploadForRequest(item.request, event.target.files?.[0]);
                                    event.target.value = "";
                                  }}
                                />
                              </Button>
                            ) : null}
                            {canWithdraw ? (
                              <Button size="xs" h="32px" borderRadius="full" variant="outline" colorScheme="red" onClick={() => withdraw(item)}>
                                Withdraw
                              </Button>
                            ) : null}
                            {item.kind === "leave" && item.request.status === "approved" && item.request.cancellationStatus === "submitted" ? (
                              <Button size="xs" h="32px" borderRadius="full" variant="outline" colorScheme="red" isLoading={cancellationSubmitting} onClick={() => withdrawCancellationRequest(item.request)}>
                                Withdraw cancel
                              </Button>
                            ) : null}
                            {item.kind === "leave" && item.request.status === "approved" && item.request.cancellationStatus !== "submitted" ? (
                              <Button size="xs" h="32px" borderRadius="full" variant="outline" colorScheme="red" onClick={() => openCancellationRequest(item.request)}>
                                Request cancel
                              </Button>
                            ) : null}
                          </Flex>
                        )}
                      </MobileCard>
                    );
                  })}
                </Stack>
              )}
            </Stack>
          ) : (
            <Stack spacing={2.5}>
              {transactions.length === 0 ? (
                transactionsLoading ? (
                  <Skeleton h="96px" borderRadius="20px" />
                ) : (
                  <MobileEmptyState
                    icon={FiCalendar}
                    title="No balance history"
                    description={
                      readErrors["balance history"]
                        ? "Balance history is unavailable. Refresh to retry."
                        : "Posted leave balance transactions will appear here."
                    }
                  />
                )
              ) : (
                transactions.map((transaction) => (
                  <MobileCard key={transaction._id} p={3.5}>
                    <Flex justify="space-between" align="center" gap={3}>
                      <Box minW={0}>
                        <Text fontWeight="800" fontSize="14px" color={m.heading} noOfLines={1}>
                          {transaction.leaveType?.name || "Leave"}
                        </Text>
                        <Text fontSize="11.5px" color={m.muted} mt={0.5} noOfLines={2}>
                          {transaction.reason} · {formatDate(transaction.effectiveDate)}
                        </Text>
                      </Box>
                      <Badge
                        borderRadius="full"
                        px={2.5}
                        py="3px"
                        fontSize="11px"
                        colorScheme={transaction.units > 0 ? "green" : "red"}
                        fontWeight="800"
                        flexShrink={0}
                      >
                        {transaction.units > 0 ? "+" : ""}
                        {transaction.units}
                      </Badge>
                    </Flex>
                  </MobileCard>
                ))
              )}
            </Stack>
          )}

          <MobileFab icon={FiPlus} label="New Request" onClick={() => openRequest()} />
        </Stack>
      ) : (
      <Stack w="full" minW={0} maxW="1520px" mx="auto" spacing={{ base: 3, md: 3.5 }}>
        <V2PageHeader
          icon={FiFileText}
          eyebrow="SELF-SERVICE REQUESTS"
          titlePrefix="My"
          titleHighlight="Requests"
          subtitle="Track leave, work-from-home, comp-off, attendance, shift and encashment requests."
          actions={
            <Flex gap={2} wrap="wrap" w={{ base: "full", sm: "auto" }} minW={0}>
              <Button size="sm" h="38px" borderRadius="full" variant="outline" borderColor={border} bg={surface} px={3.5} whiteSpace="nowrap" flex={{ base: "1 1 auto", sm: "0 0 auto" }}
                onClick={() => setShiftView({ view: "mine" })}>Shift requests</Button>
              <Button size="sm" h="38px" variant="outline" borderRadius="full" borderColor={border} bg={surface} px={3.5} whiteSpace="nowrap" leftIcon={<FiRefreshCw />} onClick={() => { void load(); }} isLoading={loading} flex={{ base: "0 0 auto", sm: "0 0 auto" }}>Refresh</Button>
              <Button size="sm" h="38px" borderRadius="full" px={4} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} whiteSpace="nowrap" leftIcon={<FiPlus />} onClick={() => openRequest()} isDisabled={balancesLoading} flex={{ base: "1 1 100%", sm: "0 0 auto" }}>New request</Button>
            </Flex>
          }
        />

        {Object.keys(readErrors).length ? <Alert status="warning" borderRadius="14px"><AlertIcon /><AlertDescription>Some data could not be loaded: {Object.keys(readErrors).join(", ")}. Other sections remain available. Use Refresh to retry.</AlertDescription></Alert> : null}

        <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" p={{ base: 3.5, md: 4 }} boxShadow={t.cardShadow}>
          <Text mb={3} fontSize="xs" fontWeight="800" color={muted} textTransform="uppercase" letterSpacing="0.06em">Leave balances</Text>
          {balancesLoading && !eligible.length ? (
            <SimpleGrid columns={{ base: 1, md: 3 }} spacing={3}><Skeleton h="112px" borderRadius="14px" /><Skeleton h="112px" borderRadius="14px" /><Skeleton h="112px" borderRadius="14px" /></SimpleGrid>
          ) : eligible.length === 0 ? (
            <Alert status="info" borderRadius="12px" variant="subtle">
              <AlertIcon />
              <AlertDescription fontSize="sm">
                {eligibleError || "Leave policy not assigned yet. Contact HR."}
              </AlertDescription>
            </Alert>
          ) : (
            <SimpleGrid columns={{ base: 2, xl: 4 }} spacing={{ base: 2.5, md: 3 }}>
              {eligible.map((item) => {
                const encashment = encashmentEligibility.find(
                  (candidate) => candidate.leaveType._id === item.leaveType._id
                );
                return (
                  <Box key={item.leaveType._id} bg={pageBg} borderWidth="1px" borderColor={border} borderLeftWidth="4px" borderLeftColor={item.leaveType.color || t.accentHex} borderRadius="14px" p={{ base: 3, md: 3.5 }} minW={0}>
                    <Flex justify="space-between" gap={2} align="center">
                      <HStack spacing={1.5} minW={0}><Box boxSize="8px" borderRadius="full" bg={item.leaveType.color} flexShrink={0} /><Text fontWeight="800" fontSize={{ base: "xs", md: "sm" }} color={t.headingColor} noOfLines={1}>{item.leaveType.name}</Text></HStack>
                      <Badge borderRadius="full" px={2} fontSize="10px" flexShrink={0}>{item.leaveType.code}</Badge>
                    </Flex>
                    <Text mt={2.5} fontSize={{ base: "xl", md: "2xl" }} fontWeight="800" color={t.headingColor} sx={{ fontVariantNumeric: "tabular-nums" }}>{Number(item.balance.availableUnits || 0).toFixed(2).replace(/\.00$/, "")}</Text>
                    <Text fontSize="xs" color={muted}>Available {item.leaveType.unit}</Text>
                    <Flex mt={2} pt={2} borderTopWidth="1px" borderColor={border} fontSize="11px" color={muted} justify="space-between" flexWrap="wrap" gap={1}><Text>{item.balance.pendingUnits || 0} pending</Text><Text>{item.balance.balanceUnits || 0} posted</Text></Flex>
                    {encashment ? (
                      <Button
                        mt={3}
                        size="xs"
                        borderRadius="full"
                        borderColor={border}
                        variant="outline"
                        leftIcon={<FiDollarSign />}
                        onClick={() => openEncashment(encashment)}
                        isDisabled={!encashment.canRequest}
                      >
                        {encashment.pendingRequest ? "Encashment pending" : "Encash balance"}
                      </Button>
                    ) : null}
                  </Box>
                );
              })}
            </SimpleGrid>
          )}
        </Box>

        <Tabs variant="unstyled" isLazy minW={0} maxW="100%">
          <TabList
            bg={surface}
            p={1.5}
            borderRadius="16px"
            borderWidth="1px"
            borderColor={border}
            boxShadow={t.cardShadow}
            display="flex"
            w={{ base: "full", md: "fit-content" }}
            flexWrap={{ base: "nowrap", md: "wrap" }}
            overflowX={{ base: "auto", md: "visible" }}
            gap={1}
            maxW="100%"
            sx={{ scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}
          >
            <Tab {...tabStyle}>Requests</Tab>
            <Tab {...tabStyle}>Balance history</Tab>
          </TabList>
          <TabPanels mt={3} minW={0}>
            <TabPanel p={0} minW={0}>
              <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" p={{ base: 3.5, md: 4 }} boxShadow={t.cardShadow}>
                {requestsLoading ? <Text mb={3} fontSize="sm" color={muted}>Loading requests...</Text> : null}
                <Stack spacing={2.5}>
                  {requests.length === 0 ? requestsLoading ? <Skeleton h="92px" borderRadius="14px" /> : <Box py={12} textAlign="center" borderWidth="1px" borderStyle="dashed" borderColor={border} borderRadius="14px" bg={pageBg}><Text color={muted} fontWeight="600">{Object.keys(readErrors).some((key) => key !== "leave balances" && key !== "encashment eligibility" && key !== "balance history") ? "Request data is unavailable. Refresh to retry." : "No requests yet."}</Text></Box> : requests.map((item) => {
                    const canWithdraw = item.kind === "wfh"
                      ? ["submitted", "manager_approved"].includes(item.request.status)
                      : item.request.status === "submitted";
                    return (
                      <Flex key={`${item.kind}-${item.request._id}`} direction={{ base: "column", lg: "row" }} justify="space-between" gap={3} p={3.5} borderRadius="14px" bg={pageBg} borderWidth="1px" borderColor={border} borderLeftWidth="4px" borderLeftColor={`${statusColor(item.request.status)}.400`}>
                        <Box minW={0}>
                          <HStack flexWrap="wrap" spacing={2}>
                            <Text fontWeight="700" fontSize="sm" color={t.headingColor}>{requestTitle(item)}</Text>
                            <Badge borderRadius="full" px={2} variant="outline">{item.kind === "wfh" ? "WFH" : item.kind === "comp_off" ? "Comp-off claim" : item.kind === "encashment" ? "Encashment" : item.kind === "attendance_regularization" ? "Attendance" : item.request.leaveTypeCodeSnapshot}</Badge>
                            <Badge borderRadius="full" px={2} colorScheme={statusColor(item.request.status)}>{formatStatus(item.request.status)}</Badge>
                            {item.kind === "encashment" && item.request.status === "approved" ? (
                              <Badge borderRadius="full" px={2} colorScheme={item.request.payoutStatus === "paid" ? "green" : "orange"}>
                                Payout {formatStatus(item.request.payoutStatus)}
                              </Badge>
                            ) : null}
                            {item.kind === "leave" && item.request.documentRequirementSnapshot?.required ? (
                              <Badge borderRadius="full" px={2} colorScheme={item.request.documentStatus === "pending" ? "red" : item.request.documentStatus === "submitted" ? "orange" : "green"}>
                                Document {formatStatus(item.request.documentStatus || "pending")}
                              </Badge>
                            ) : null}
                            {item.kind === "leave" && item.request.cancellationStatus && item.request.cancellationStatus !== "none" ? (
                              <Badge borderRadius="full" px={2} colorScheme={item.request.cancellationStatus === "submitted" ? "orange" : item.request.cancellationStatus === "rejected" ? "red" : "gray"}>
                                Cancellation {formatStatus(item.request.cancellationStatus)}
                              </Badge>
                            ) : null}
                          </HStack>
                          <Text mt={1} fontSize="sm" fontWeight="600">{requestDateText(item)}</Text>
                          <Text mt={0.5} fontSize="xs" color={muted}>{requestDetail(item)}</Text>
                          {(item.kind === "leave" || item.kind === "attendance_regularization") && item.request.attachments?.length ? <Flex mt={2} gap={2} wrap="wrap">{item.request.attachments.map((file: any) => <DocumentDownloadButton key={file.attachment || file.url} url={file.url} name={file.name} size="xs" variant="outline" />)}</Flex> : null}
                        </Box>
                        <HStack alignSelf={{ lg: "center" }} flexWrap="wrap" spacing={2}>
                          {item.kind === "leave" &&
                          item.request.documentRequirementSnapshot?.required &&
                          ["pending", "submitted"].includes(item.request.documentStatus || "pending") &&
                          !["rejected", "withdrawn", "cancelled"].includes(item.request.status) &&
                          (item.request.attachments?.length || 0) < 5 ? (
                            <Button
                              as="label"
                              size="xs"
                              borderRadius="full"
                              borderColor={border}
                              variant="outline"
                              leftIcon={<FiFile />}
                              cursor="pointer"
                              isLoading={postUploadingRequestId === item.request._id}
                            >
                              {item.request.documentStatus === "pending" ? "Upload document" : "Add document"}
                              <Input
                                type="file"
                                accept="application/pdf,image/jpeg,image/png"
                                display="none"
                                onChange={(event) => {
                                  void uploadForRequest(item.request, event.target.files?.[0]);
                                  event.target.value = "";
                                }}
                              />
                            </Button>
                          ) : null}
                          {canWithdraw ? <Button size="xs" borderRadius="full" variant="outline" colorScheme="red" onClick={() => withdraw(item)}>Withdraw</Button> : null}
                          {item.kind === "leave" && item.request.status === "approved" && item.request.cancellationStatus === "submitted" ? (
                            <Button size="xs" borderRadius="full" variant="outline" colorScheme="red" isLoading={cancellationSubmitting} onClick={() => withdrawCancellationRequest(item.request)}>Withdraw cancellation</Button>
                          ) : null}
                          {item.kind === "leave" && item.request.status === "approved" && item.request.cancellationStatus !== "submitted" ? (
                            <Button size="xs" borderRadius="full" variant="outline" colorScheme="red" onClick={() => openCancellationRequest(item.request)}>Request cancellation</Button>
                          ) : null}
                        </HStack>
                      </Flex>
                    );
                  })}
                </Stack>
              </Box>
            </TabPanel>
            <TabPanel p={0}>
              <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" p={{ base: 3.5, md: 4 }} boxShadow={t.cardShadow}>
                <Stack spacing={2.5}>
                  {transactions.length === 0 ? transactionsLoading ? <Skeleton h="92px" borderRadius="14px" /> : <Box py={12} textAlign="center" borderWidth="1px" borderStyle="dashed" borderColor={border} borderRadius="14px" bg={pageBg}><Text color={muted} fontWeight="600">{readErrors["balance history"] ? "Balance history is unavailable. Refresh to retry." : "No posted balance transactions yet."}</Text></Box> : transactions.map((transaction) => (
                    <Flex key={transaction._id} justify="space-between" align="center" gap={3} p={3.5} borderRadius="14px" bg={pageBg} borderWidth="1px" borderColor={border}>
                      <Box><Text fontWeight="700" fontSize="sm" color={t.headingColor}>{transaction.leaveType?.name || "Leave"}</Text><Text fontSize="xs" color={muted}>{transaction.reason} · {formatDate(transaction.effectiveDate)}</Text></Box>
                      <Badge borderRadius="full" px={2.5} py={0.5} colorScheme={transaction.units > 0 ? "green" : "red"} fontWeight="800">{transaction.units > 0 ? "+" : ""}{transaction.units}</Badge>
                    </Flex>
                  ))}
                </Stack>
              </Box>
            </TabPanel>
          </TabPanels>
        </Tabs>
      </Stack>
      )}

      {shiftView && <ShiftRequestsDrawer initialView={shiftView.view} date={shiftView.date} onClose={() => setShiftView(undefined)} />}
      <Drawer isOpen={isRequestDrawerOpen} placement={drawerPlacement} size="lg" autoFocus={false} onClose={closeRequestDrawer}>
        <DrawerOverlay backdropFilter="blur(4px)" bg="blackAlpha.600" />
        <DrawerContent {...drawerContentProps}>
          <MobileSheetHandle />
          <DrawerCloseButton top={{ base: 3.5, md: 3 }} right={{ base: 3.5, md: 3 }} />
          <DrawerHeader borderBottomWidth="1px" pt={{ base: 2, md: 4 }} pb={{ base: 3, md: 4 }} flexShrink={0}>New request</DrawerHeader>
          <DrawerBody py={{ base: 4, md: 5 }} {...sheetBodyProps}>
            <Stack spacing={{ base: 3.5, md: 5 }}>
              <FormControl isRequired>
                <FormLabel>Leave type</FormLabel>
                <Select value={form.leaveTypeId} onChange={(event) => selectRequestOption(event.target.value)}>
                  {requestEligible.length ? (
                    <optgroup label="Leave types">
                      {requestEligible.map((item) => (
                        <option key={item.leaveType._id} value={item.leaveType._id}>{item.leaveType.name} ({item.leaveType.code}) | {item.balance.availableUnits || 0} available</option>
                      ))}
                    </optgroup>
                  ) : null}
                  <optgroup label="Other requests">
                    <option value={WFH_OPTION}>Work from home</option>
                    <option value={COMP_OFF_CLAIM_OPTION}>Comp-off claim (earn credit)</option>
                    <option value={ATTENDANCE_CORRECTION_OPTION}>Attendance correction</option>
                  </optgroup>
                </Select>
                <FormHelperText>An available Comp Off leave type uses earned credit. Comp-off claim earns that credit from off-day work.</FormHelperText>
              </FormControl>

              {(isWfh || isRegularization) && eligibilityErrorMessage ? <Alert status="error" borderRadius="md"><AlertIcon /><AlertDescription>{eligibilityErrorMessage}</AlertDescription></Alert> : null}
              {isWfh && remoteEligibility && !remoteEligibility.eligible ? (
                <Alert status="warning" borderRadius="md">
                  <AlertIcon /><AlertDescription>{remoteEligibility.reason || "WFH is not available for the selected date."}</AlertDescription>
                </Alert>
              ) : null}

              {isCompOffClaim || isRegularization ? (
                <FormControl isRequired>
                  <FormLabel>{isRegularization ? "Attendance date" : "Worked on"}</FormLabel>
                  <Input type="date" max={localToday()} value={form.fromDate} onChange={(event) => updateFromDate(event.target.value)} />
                  <FormHelperText>{isRegularization ? "Select the attendance day that needs correction." : "Select the weekly off or mandatory holiday on which you worked."}</FormHelperText>
                </FormControl>
              ) : (
                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                  <FormControl isRequired><FormLabel>From date</FormLabel><Input type="date" min={isWfh ? localToday() : undefined} value={form.fromDate} onChange={(event) => updateFromDate(event.target.value)} /></FormControl>
                  <FormControl isRequired><FormLabel>To date</FormLabel><Input type="date" min={form.fromDate} value={form.toDate} onChange={(event) => { setForm((current) => ({ ...current, toDate: event.target.value, startPortion: event.target.value === current.fromDate ? current.startPortion : "full" })); setPreview(null); }} /></FormControl>
                </SimpleGrid>
              )}

              {isLeave && leaveSetup.loading ? <Text role="status" fontSize="sm" color={muted}>Checking your work schedule...</Text> : null}
              {isLeave && (leaveSetup.error || leaveSetup.issues.length > 0) ? (
                <Alert status={leaveSetup.error ? "error" : "warning"} borderRadius="md" alignItems="flex-start">
                  <AlertIcon />
                  <Box minW={0}>
                    <AlertDescription>
                      {leaveSetup.error || `A work schedule is not assigned for ${leaveSetup.issues.slice(0, 3).map((issue) => formatDate(issue.date)).join(", ")}${leaveSetup.issues.length > 3 ? ` and ${leaveSetup.issues.length - 3} more date(s)` : ""}. Contact HR to assign an effective work schedule before requesting leave.`}
                    </AlertDescription>
                    <Button mt={2} size="sm" variant="outline" onClick={leaveSetup.recheck}>Check again</Button>
                  </Box>
                </Alert>
              ) : null}

              {isLeave && selectedLeave?.leaveType.unit === "hours" ? (
                <FormControl isRequired><FormLabel>Hours requested</FormLabel><Input type="number" min="0.25" step="0.25" value={form.requestedHours} placeholder="For example, 2.5" onChange={(event) => { setForm((current) => ({ ...current, requestedHours: event.target.value })); setPreview(null); }} /></FormControl>
              ) : isLeave && selectedLeave?.rule?.allowHalfDay ? (
                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                  <FormControl><FormLabel>{form.fromDate === form.toDate ? "Day duration" : "First day"}</FormLabel><Select value={form.startPortion} onChange={(event) => { setForm((current) => ({ ...current, startPortion: event.target.value })); setPreview(null); }}><option value="full">Full day</option><option value="first_half">First half</option><option value="second_half">Second half</option></Select></FormControl>
                  {form.fromDate !== form.toDate ? <FormControl><FormLabel>Last day</FormLabel><Select value={form.endPortion} onChange={(event) => { setForm((current) => ({ ...current, endPortion: event.target.value })); setPreview(null); }}><option value="full">Full day</option><option value="first_half">First half</option><option value="second_half">Second half</option></Select></FormControl> : null}
                </SimpleGrid>
              ) : isWfh && form.fromDate === form.toDate && wfhRules?.allowHalfDay !== false ? (
                <FormControl><FormLabel>Day duration</FormLabel><Select value={form.startPortion} onChange={(event) => { setForm((current) => ({ ...current, startPortion: event.target.value })); setPreview(null); }}><option value="full">Full day</option><option value="first_half">First half</option><option value="second_half">Second half</option></Select></FormControl>
              ) : null}

              {isRegularization && regularizationEligibility ? (
                <Stack spacing={4}>
                  <Alert status="info" borderRadius="md">
                    <AlertIcon />
                    <AlertDescription>
                      {regularizationEligibility.record
                        ? `${formatStatus(regularizationEligibility.record.status)} record found`
                        : "No attendance record exists; only full-day correction can create one"}
                      {regularizationEligibility.remainingThisMonth !== null
                        ? ` | ${regularizationEligibility.remainingThisMonth} request(s) remaining this month`
                        : ""}
                    </AlertDescription>
                  </Alert>
                  <FormControl isRequired>
                    <FormLabel>Correction needed</FormLabel>
                    <Select
                      value={form.correctionType}
                      onChange={(event) => {
                        setForm((current) => ({ ...current, correctionType: event.target.value as AttendanceRegularizationType }));
                        setPreview(null);
                      }}
                    >
                      {regularizationEligibility.allowedTypes.map((type) => (
                        <option key={type} value={type}>{REGULARIZATION_LABELS[type]}</option>
                      ))}
                    </Select>
                  </FormControl>
                  {regularizationNeedsPunchIn || regularizationNeedsPunchOut ? (
                    <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                      {regularizationNeedsPunchIn ? (
                        <FormControl isRequired><FormLabel>Correct punch-in</FormLabel><Input type="time" value={form.punchInTime} onChange={(event) => { setForm((current) => ({ ...current, punchInTime: event.target.value })); setPreview(null); }} /></FormControl>
                      ) : null}
                      {regularizationNeedsPunchOut ? (
                        <FormControl isRequired><FormLabel>Correct punch-out</FormLabel><Input type="time" value={form.punchOutTime} onChange={(event) => { setForm((current) => ({ ...current, punchOutTime: event.target.value })); setPreview(null); }} /></FormControl>
                      ) : null}
                    </SimpleGrid>
                  ) : null}
                  {regularizationNeedsPunchOut ? (
                    <Checkbox
                      isChecked={form.punchOutNextDay}
                      onChange={(event) => { setForm((current) => ({ ...current, punchOutNextDay: event.target.checked })); setPreview(null); }}
                    >
                      Punch-out was on the next calendar day
                    </Checkbox>
                  ) : null}
                  {form.correctionType === "work_mode_correction" || form.correctionType === "full_day_correction" ? (
                    <FormControl isRequired={form.correctionType === "work_mode_correction"}>
                      <FormLabel>Correct work mode</FormLabel>
                      <Select value={form.workMode} onChange={(event) => { setForm((current) => ({ ...current, workMode: event.target.value })); setPreview(null); }}>
                        <option value="office">Office</option>
                        <option value="remote">Remote</option>
                        <option value="hybrid">Hybrid</option>
                        <option value="field">Field</option>
                      </Select>
                    </FormControl>
                  ) : null}
                </Stack>
              ) : null}

              {isCompOffClaim && compOffEligibility ? (
                <Stack spacing={4}>
                  <Alert status={selectedCompOff && selectedCompOff.eligibleUnits > 0 && !selectedCompOff.existingClaim ? "success" : "warning"} borderRadius="md">
                    <AlertIcon /><AlertDescription>{formatStatus(compOffEligibility.dayType)} | {compOffEligibility.workedMinutes} worked minutes{selectedCompOff ? ` | ${selectedCompOff.eligibleUnits} day eligible` : ""}</AlertDescription>
                  </Alert>
                  {compOffEligibility.items.length > 1 ? (
                    <FormControl isRequired><FormLabel>Comp-off credit type</FormLabel><Select value={form.compOffLeaveTypeId} onChange={(event) => setForm((current) => ({ ...current, compOffLeaveTypeId: event.target.value }))}>{compOffEligibility.items.map((item) => <option key={item.leaveType._id} value={item.leaveType._id}>{item.leaveType.name} ({item.leaveType.code})</option>)}</Select></FormControl>
                  ) : selectedCompOff ? <Text fontSize="sm"><strong>Credit type:</strong> {selectedCompOff.leaveType.name} ({selectedCompOff.leaveType.code})</Text> : null}
                  {selectedCompOff?.existingClaim ? <Alert status="info" borderRadius="md"><AlertIcon /><AlertDescription>A {selectedCompOff.existingClaim.status} claim already exists for this date.</AlertDescription></Alert> : null}
                </Stack>
              ) : null}
              {isCompOffClaim && eligibilityErrorMessage ? <Alert status="warning" borderRadius="md"><AlertIcon /><AlertDescription>{eligibilityErrorMessage}</AlertDescription></Alert> : null}

              <FormControl isRequired={isLeave || isCompOffClaim || isRegularization || wfhRules?.requireReason !== false}>
                <FormLabel>Reason</FormLabel>
                <Textarea resize={{ base: "none", md: "vertical" }} value={form.reason} placeholder={isWfh ? "Why do you need to work remotely?" : isCompOffClaim ? "Describe the off-day work completed" : isRegularization ? "Explain why this attendance needs correction" : "Enter the reason for leave"} onChange={(event) => { setForm((current) => ({ ...current, reason: event.target.value })); setPreview(null); }} />
                {isWfh ? <FormHelperText>{wfhMinimumReason ? `At least ${wfhMinimumReason} characters.` : "Provide enough context for the approver."}</FormHelperText> : null}
                {isRegularization && regularizationEligibility ? <FormHelperText>At least {regularizationEligibility.rules.minimumReasonLength} characters.</FormHelperText> : null}
              </FormControl>

              {isRegularization && regularizationEligibility && regularizationEligibility.rules.documentMode !== "none" ? (
                <Box borderWidth="1px" borderColor={border} borderRadius="md" p={4}>
                  <FormLabel>{regularizationEligibility.rules.documentMode === "required" ? "Supporting document" : "Supporting document (optional)"}</FormLabel>
                  <Input type="file" accept="application/pdf,image/jpeg,image/png" p={1} isDisabled={uploading || attachments.length >= 5} onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ""; }} />
                  <Text mt={1} fontSize="xs" color={muted}>PDF, JPG or PNG, up to 5 MB each.</Text>
                  {attachments.map((attachment, index) => (
                    <Flex key={`${attachment.url}-${index}`} mt={2} p={2} borderWidth="1px" borderColor={border} borderRadius="md" justify="space-between" align="center">
                      <HStack minW={0}><FiFile /><Text fontSize="sm" noOfLines={1}>{attachment.name}</Text></HStack>
                      <Button size="xs" variant="ghost" colorScheme="red" leftIcon={<FiTrash2 />} onClick={() => setAttachments((items) => items.filter((_, itemIndex) => itemIndex !== index))}>Remove</Button>
                    </Flex>
                  ))}
                </Box>
              ) : null}

              {isLeave && documentRequirement?.required ? (
                <Box borderWidth="1px" borderColor={border} borderRadius="md" p={4}>
                  <Alert status={documentRequirement.submissionMode === "with_request" ? "warning" : "info"} mb={4} borderRadius="md">
                    <AlertIcon />
                    <AlertDescription>
                      {documentRequirement.submissionMode === "with_request"
                        ? `A supporting document is required for ${preview.chargedUnits} ${selectedLeave?.leaveType.unit} of this leave.`
                        : `A supporting document is required by ${formatDate(documentRequirement.dueDate)}. You can submit now and upload it later.`}
                    </AlertDescription>
                  </Alert>
                  <FormLabel>{documentRequirement.submissionMode === "with_request" ? "Supporting document" : "Upload now (optional)"}</FormLabel>
                  <Input type="file" accept="application/pdf,image/jpeg,image/png" p={1} isDisabled={uploading || attachments.length >= 5} onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ""; }} />
                  <Text mt={1} fontSize="xs" color={muted}>PDF, JPG or PNG, up to 5 MB each.</Text>
                  {attachments.map((attachment, index) => (
                    <Flex key={`${attachment.url}-${index}`} mt={2} p={2} borderWidth="1px" borderColor={border} borderRadius="md" justify="space-between" align="center">
                      <HStack minW={0}><FiFile /><Text fontSize="sm" noOfLines={1}>{attachment.name}</Text></HStack>
                      <Button size="xs" variant="ghost" colorScheme="red" aria-label="Remove attachment" leftIcon={<FiTrash2 />} onClick={() => setAttachments((items) => items.filter((_, itemIndex) => itemIndex !== index))}>Remove</Button>
                    </Flex>
                  ))}
                </Box>
              ) : null}

              {preview && isLeave ? (
                <Box borderWidth="1px" borderColor={border} borderRadius="md" overflow="hidden">
                  <Flex p={4} justify="space-between" bg={pageBg}><Box><Text fontSize="xs" color={muted}>Policy calculation</Text><Text fontWeight="800">{preview.chargedUnits} {selectedLeave?.leaveType.unit} will be charged</Text></Box><Icon as={selectedLeave?.leaveType.unit === "hours" ? FiClock : FiCalendar} color="blue.500" boxSize={5} /></Flex>
                  <Divider /><Stack spacing={0}>{(preview.dayBreakdown || []).map((day: any) => <Flex key={day.attendanceDate} px={4} py={2.5} justify="space-between" borderBottomWidth="1px" _last={{ borderBottomWidth: 0 }}><Box><Text fontSize="sm" fontWeight="600">{formatDate(day.attendanceDate)}</Text><Text fontSize="xs" color={muted}>{formatStatus(day.chargeReason)}</Text></Box><Text fontWeight="700">{day.chargedUnits}</Text></Flex>)}</Stack>
                </Box>
              ) : null}

              {preview && isWfh ? (
                <Box borderWidth="1px" borderColor={border} borderRadius="md" overflow="hidden">
                  <Flex p={4} bg={pageBg} justify="space-between"><Box><Text fontSize="xs" color={muted}>Request calculation</Text><Text fontWeight="800">{preview.requestedUnits} remote-work days</Text><Text fontSize="xs" color={muted}>{preview.policy?.name || "WFH policy"} via {preview.policy?.scopeName || "assigned scope"}</Text></Box><FiWifi /></Flex>
                  <Divider />{(preview.dates || []).map((day: any) => <Flex key={day.attendanceDate} px={4} py={2.5} justify="space-between" borderBottomWidth="1px" _last={{ borderBottomWidth: 0 }}><Text fontSize="sm" fontWeight="600">{formatDate(day.attendanceDate)}</Text><Text fontSize="sm">{formatStatus(day.portion)} ({day.units})</Text></Flex>)}
                </Box>
              ) : null}
              {preview && isRegularization ? (
                <Box borderWidth="1px" borderColor={border} borderRadius="md" p={4}>
                  <Text fontSize="xs" color={muted}>Correction summary</Text>
                  <Text mt={1} fontWeight="800">{REGULARIZATION_LABELS[form.correctionType]} for {formatDate(form.fromDate)}</Text>
                  <Text mt={1} fontSize="sm" color={muted}>The attendance record changes only after the final approval.</Text>
                </Box>
              ) : null}
            </Stack>
          </DrawerBody>
          <DrawerFooter borderTopWidth="1px" borderColor={border} gap={2.5} {...sheetFooterProps}>
            <Button variant="outline" borderColor={border} borderRadius="full" h={{ base: "42px", md: "40px" }} flex={{ base: 1, sm: "0 0 auto" }} px={{ base: 4, md: 5 }} onClick={closeRequestDrawer}>Cancel</Button>
            {isCompOffClaim && compOffEligibility ? (
              <Button borderRadius="full" h={{ base: "42px", md: "40px" }} flex={{ base: 1.4, sm: "0 0 auto" }} px={5} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} onClick={submit} isLoading={submitting} isDisabled={!canSubmitCompOff}>Submit request</Button>
            ) : preview ? (
              <Button borderRadius="full" h={{ base: "42px", md: "40px" }} flex={{ base: 1.4, sm: "0 0 auto" }} px={5} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} onClick={submit} isLoading={submitting} isDisabled={documentRequiredAtSubmission || (isLeave && !leaveSetup.ready)}>Submit request</Button>
            ) : (
              <Button borderRadius="full" h={{ base: "42px", md: "40px" }} flex={{ base: 1.4, sm: "0 0 auto" }} px={5} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} onClick={review} isLoading={submitting || checking || uploading} isDisabled={!canReview}>{isCompOffClaim ? "Check eligibility" : "Review request"}</Button>
            )}
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
      <Drawer isOpen={encashmentDrawer.isOpen} placement={drawerPlacement} size="md" autoFocus={false} onClose={encashmentDrawer.onClose}>
        <DrawerOverlay backdropFilter="blur(4px)" bg="blackAlpha.600" />
        <DrawerContent {...drawerContentProps}>
          <MobileSheetHandle />
          <DrawerCloseButton top={{ base: 3.5, md: 3 }} right={{ base: 3.5, md: 3 }} />
          <DrawerHeader borderBottomWidth="1px" pt={{ base: 2, md: 4 }} flexShrink={0}>Encash leave balance</DrawerHeader>
          <DrawerBody py={{ base: 4, md: 5 }} {...sheetBodyProps}>
            {encashmentTarget ? (
              <Stack spacing={5}>
                <Box borderWidth="1px" borderColor={border} borderRadius="md" p={4}>
                  <HStack justify="space-between" align="start">
                    <Box>
                      <Text fontWeight="800">{encashmentTarget.leaveType.name}</Text>
                      <Text mt={1} fontSize="sm" color={muted}>{encashmentTarget.leaveType.code}</Text>
                    </Box>
                    <Badge colorScheme="blue">{encashmentTarget.leaveYear.leaveYearStart.slice(0, 4)} leave year</Badge>
                  </HStack>
                  <SimpleGrid mt={4} columns={2} spacing={4}>
                    <Box>
                      <Text fontSize="xs" color={muted}>Available balance</Text>
                      <Text fontWeight="800">{encashmentTarget.balance.availableUnits} {encashmentTarget.leaveType.unit}</Text>
                    </Box>
                    <Box>
                      <Text fontSize="xs" color={muted}>Can encash now</Text>
                      <Text fontWeight="800">{encashmentTarget.maximumRequestableUnits} {encashmentTarget.leaveType.unit}</Text>
                    </Box>
                    <Box>
                      <Text fontSize="xs" color={muted}>Annual limit</Text>
                      <Text fontWeight="700">{encashmentTarget.rule.maxEncashmentPerYear} {encashmentTarget.leaveType.unit}</Text>
                    </Box>
                    <Box>
                      <Text fontSize="xs" color={muted}>Already requested</Text>
                      <Text fontWeight="700">{encashmentTarget.usedUnits} {encashmentTarget.leaveType.unit}</Text>
                    </Box>
                  </SimpleGrid>
                </Box>
                <FormControl isRequired>
                  <FormLabel>Units to encash</FormLabel>
                  <Input
                    type="number"
                    min={encashmentTarget.increment}
                    max={encashmentTarget.maximumRequestableUnits}
                    step={encashmentTarget.increment}
                    value={encashmentUnits}
                    placeholder={`Up to ${encashmentTarget.maximumRequestableUnits}`}
                    onChange={(event) => setEncashmentUnits(event.target.value)}
                  />
                  <FormHelperText>Use increments of {encashmentTarget.increment} {encashmentTarget.leaveType.unit}.</FormHelperText>
                </FormControl>
                <FormControl isRequired>
                  <FormLabel>Reason</FormLabel>
                  <Textarea
                    value={encashmentReason}
                    onChange={(event) => setEncashmentReason(event.target.value)}
                    placeholder="Enter the reason for encashing this balance"
                  />
                </FormControl>
                <Alert status="info" borderRadius="md">
                  <AlertIcon />
                  <AlertDescription>
                    Requested units are reserved during approval. After final approval, HR records the payout amount and payment reference.
                  </AlertDescription>
                </Alert>
              </Stack>
            ) : null}
          </DrawerBody>
          <DrawerFooter borderTopWidth="1px" borderColor={border} gap={3} {...sheetFooterProps}>
            <Button variant="ghost" borderRadius="full" onClick={encashmentDrawer.onClose}>Cancel</Button>
            <Button
              borderRadius="full"
              px={5}
              bg={t.accentHex}
              color="white"
              _hover={{ opacity: 0.92 }}
              onClick={submitEncashment}
              isLoading={encashmentSubmitting}
              isDisabled={!canSubmitEncashment}
            >
              Submit encashment
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
      <AlertDialog
        isOpen={cancellationDialog.isOpen}
        leastDestructiveRef={cancellationCancelRef}
        onClose={cancellationDialog.onClose}
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="800">Request leave cancellation</AlertDialogHeader>
            <AlertDialogBody>
              <Text fontSize="sm" color={muted}>
                The approved leave remains active until the cancellation request receives final approval.
              </Text>
              <FormControl mt={4} isRequired>
                <FormLabel>Cancellation reason</FormLabel>
                <Textarea
                  value={cancellationReason}
                  onChange={(event) => setCancellationReason(event.target.value)}
                  placeholder="Explain why this approved leave should be cancelled"
                />
              </FormControl>
            </AlertDialogBody>
            <AlertDialogFooter gap={3}>
              <Button ref={cancellationCancelRef} variant="ghost" onClick={cancellationDialog.onClose}>Close</Button>
              <Button
                colorScheme="red"
                onClick={submitCancellationRequest}
                isLoading={cancellationSubmitting}
                isDisabled={cancellationReason.trim().length < 3}
              >
                Submit cancellation
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
}
