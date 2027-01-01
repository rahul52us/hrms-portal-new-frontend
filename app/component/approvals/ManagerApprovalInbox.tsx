"use client";

import { getApiErrorMessage } from "@/app/config/utils/apiError";
import DocumentDownloadButton from "@/app/component/common/DocumentDownloadButton";
import {
  LeaveCancellationRequest,
  LeaveEncashmentRequest,
  LeaveRequest,
  actOnLeaveCancellationRequest,
  actOnLeaveEncashmentRequest,
  actOnLeaveRequest,
  fetchLeaveCancellationRequests,
  fetchLeaveEncashmentRequests,
  fetchLeaveRequests,
} from "@/app/component/leave/leaveApi";
import {
  RemoteWorkRequest,
  actOnRemoteWorkRequest,
  fetchRemoteWorkRequests,
} from "@/app/component/remote-work/remoteWorkApi";
import {
  CompOffClaim,
  actOnCompOffClaim,
  fetchCompOffClaims,
} from "@/app/component/comp-off/compOffApi";
import {
  AttendanceRegularizationRequest,
  actOnAttendanceRegularizationRequest,
  fetchAttendanceRegularizationRequests,
} from "@/app/component/attendance/attendanceRegularizationApi";
import {
  AttendanceOvertimeReview,
  actOnAttendanceOvertimeReview,
  fetchAttendanceOvertimeReviews,
} from "@/app/component/attendance/attendanceOvertimeApi";
import {
  Badge,
  Box,
  Button,
  Divider,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  Heading,
  HStack,
  Skeleton,
  Stack,
  Text,
  Textarea,
  useColorModeValue,
  useDisclosure,
  useToast,
} from "@chakra-ui/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FiCheck, FiClock, FiEye, FiRefreshCw, FiX } from "react-icons/fi";
import { listTimesheetSubmissions, TimesheetSubmission } from "@/app/dashboard/calendar/timesheetApi";
import { formatMinutes } from "@/app/dashboard/calendar/timesheetUi.utils";
import TimesheetReviewDrawer from "@/app/dashboard/calendar/TimesheetReviewDrawer";
import TimesheetApprovalQueue from "@/app/dashboard/calendar/TimesheetApprovalQueue";
import ShiftRequestsDrawer, { fetchShiftRequests } from "@/app/dashboard/shifts/ShiftRequestsDrawer";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { MobileSheetHandle, useMobileBottomSheet } from "@/app/component/common/MobileBottomSheet";
import {
  MobileCard,
  MobileSectionHeader,
  useMobileAppTokens,
} from "@/app/component/superadmin/mobile/MobilePrimitives";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";

type ApprovalItem =
  | { kind: "leave"; request: LeaveRequest }
  | { kind: "leave_cancellation"; request: LeaveCancellationRequest }
  | { kind: "leave_encashment"; request: LeaveEncashmentRequest }
  | { kind: "remote_work"; request: RemoteWorkRequest }
  | { kind: "comp_off"; request: CompOffClaim }
  | { kind: "attendance_regularization"; request: AttendanceRegularizationRequest }
  | { kind: "attendance_overtime"; request: AttendanceOvertimeReview }
  | { kind: "timesheet"; request: TimesheetSubmission };

const formatDate = (value: string) => new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
}).format(new Date(`${value.slice(0, 10)}T00:00:00Z`));

function requestEmployee(item: ApprovalItem) {
  const employee = item.request.employee;
  return {
    name: employee?.name || (item.kind === "remote_work" ? item.request.employeeNameSnapshot : "Employee"),
    code: employee?.code || employee?.username || (item.kind === "remote_work" ? item.request.employeeCodeSnapshot : ""),
  };
}

function requestTitle(item: ApprovalItem) {
  if (item.kind === "timesheet") return "Daily timesheet";
  if (item.kind === "leave_cancellation") {
    return `Cancel ${item.request.leaveRequest?.leaveTypeNameSnapshot || "approved leave"}`;
  }
  if (item.kind === "leave_encashment") {
    return `${item.request.leaveTypeNameSnapshot} (${item.request.leaveTypeCodeSnapshot}) encashment`;
  }
  if (item.kind === "leave") {
    return `${item.request.leaveTypeNameSnapshot} (${item.request.leaveTypeCodeSnapshot})`;
  }
  if (item.kind === "comp_off") {
    return `${item.request.leaveType?.name || "Comp-off"} (${item.request.leaveType?.code || "CO"})`;
  }
  if (item.kind === "attendance_regularization") {
    return item.request.correctionType.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
  }
  if (item.kind === "attendance_overtime") return "Overtime review";
  return "Work from home";
}

function requestUnits(item: ApprovalItem) {
  if (item.kind === "timesheet") return `${formatMinutes(item.request.loggedMinutes)} logged | ${formatMinutes(item.request.shortfallMinutes)} short`;
  if (item.kind === "leave_cancellation") {
    const leave = item.request.leaveRequest;
    const unit = Number(leave?.chargedUnits) === 1
      ? String(leave?.leaveUnit || "days").replace(/s$/, "")
      : leave?.leaveUnit || "days";
    return `${leave?.chargedUnits || 0} ${unit}`;
  }
  if (item.kind === "leave_encashment") {
    const unit = item.request.requestedUnits === 1
      ? item.request.leaveUnit.replace(/s$/, "")
      : item.request.leaveUnit;
    return `${item.request.requestedUnits} ${unit}`;
  }
  if (item.kind === "leave") {
    const unit = item.request.chargedUnits === 1
      ? item.request.leaveUnit.replace(/s$/, "")
      : item.request.leaveUnit;
    return `${item.request.chargedUnits} ${unit}`;
  }
  if (item.kind === "comp_off") {
    return `${item.request.requestedUnits} ${item.request.requestedUnits === 1 ? "day" : "days"} credit`;
  }
  if (item.kind === "attendance_regularization") return "Attendance record correction";
  if (item.kind === "attendance_overtime") return `${item.request.overtimeMinutesSnapshot} overtime minutes`;
  return `${item.request.requestedUnits} ${item.request.requestedUnits === 1 ? "day" : "days"}`;
}

function requestDates(item: ApprovalItem) {
  if (item.kind === "timesheet") return { from: item.request.attendanceDate, to: item.request.attendanceDate };
  if (item.kind === "leave_cancellation") {
    return {
      from: item.request.leaveRequest?.fromDate,
      to: item.request.leaveRequest?.toDate,
    };
  }
  if (item.kind === "leave_encashment") {
    const requestedDate = item.request.requestedAt.slice(0, 10);
    return { from: requestedDate, to: requestedDate };
  }
  if (item.kind === "comp_off") {
    return { from: item.request.attendanceDate, to: item.request.attendanceDate };
  }
  if (item.kind === "attendance_regularization") {
    return { from: item.request.attendanceDate, to: item.request.attendanceDate };
  }
  if (item.kind === "attendance_overtime") {
    return { from: item.request.attendanceDate, to: item.request.attendanceDate };
  }
  return { from: item.request.fromDate, to: item.request.toDate };
}

function approvalStage(item: ApprovalItem) {
  const instance = item.request.approvalInstance;
  if (!instance?.steps?.length) return "";
  return instance.steps.find((step: any) => step.order === instance.currentStepOrder)?.nameSnapshot || "";
}

const kindLabel = (kind: ApprovalItem["kind"]) =>
  kind === "timesheet" ? "Timesheet" :
  kind === "leave"
    ? "Leave"
    : kind === "leave_cancellation"
      ? "Leave cancellation"
      : kind === "leave_encashment"
        ? "Leave encashment"
        : kind === "remote_work"
          ? "WFH"
          : kind === "attendance_regularization"
            ? "Attendance correction"
            : kind === "attendance_overtime"
              ? "Overtime"
            : "Comp-off";

const kindColor = (kind: ApprovalItem["kind"]) =>
  kind === "timesheet" ? "cyan" :
  kind === "leave"
    ? "blue"
    : kind === "leave_cancellation"
      ? "red"
      : kind === "leave_encashment"
        ? "cyan"
        : kind === "remote_work"
          ? "purple"
          : kind === "attendance_regularization"
            ? "orange"
            : kind === "attendance_overtime"
              ? "green"
            : "teal";

const requestSubmittedAt = (item: ApprovalItem) =>
  item.kind === "leave_cancellation" || item.kind === "leave_encashment"
    ? item.request.requestedAt
    : item.request.submittedAt;

export default function ManagerApprovalInbox() {
  const toast = useToast();
  const details = useDisclosure();
  const { isMobile, drawerPlacement, drawerContentProps, sheetFooterProps, sheetBodyProps } =
    useMobileBottomSheet();
  const t = useWorkspaceV2Tokens();
  const m = useMobileAppTokens();
  const isMobileApp = useIsHrAdminMobile();
  const surface = t.surfaceBg;
  const border = t.borderColor;
  const muted = t.mutedColor;
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [leaveCancellations, setLeaveCancellations] = useState<LeaveCancellationRequest[]>([]);
  const [leaveEncashments, setLeaveEncashments] = useState<LeaveEncashmentRequest[]>([]);
  const [remoteWorkRequests, setRemoteWorkRequests] = useState<RemoteWorkRequest[]>([]);
  const [compOffClaims, setCompOffClaims] = useState<CompOffClaim[]>([]);
  const [regularizationRequests, setRegularizationRequests] = useState<AttendanceRegularizationRequest[]>([]);
  const [overtimeReviews, setOvertimeReviews] = useState<AttendanceOvertimeReview[]>([]);
  const [timesheets, setTimesheets] = useState<TimesheetSubmission[]>([]), [timesheetTotal, setTimesheetTotal] = useState(0);
  const [timesheetReview, setTimesheetReview] = useState(""), [timesheetQueue, setTimesheetQueue] = useState(false);
  const [total, setTotal] = useState(0);
  const [shiftTotal, setShiftTotal] = useState(0);
  const [shiftQueue, setShiftQueue] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selected, setSelected] = useState<ApprovalItem | null>(null);
  const [comment, setComment] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [leaveResult, cancellationResult, encashmentResult, remoteWorkResult, compOffResult, regularizationResult, overtimeResult, timesheetResult, shiftResult] = await Promise.all([
        fetchLeaveRequests({ scope: "approvals", status: "submitted", page: 1, limit: 20 }),
        fetchLeaveCancellationRequests({ scope: "approvals", status: "submitted", page: 1, limit: 20 }),
        fetchLeaveEncashmentRequests({ scope: "approvals", status: "submitted", page: 1, limit: 20 }),
        fetchRemoteWorkRequests({ scope: "approvals", page: 1, limit: 20 }),
        fetchCompOffClaims({ scope: "approvals", status: "submitted", page: 1, limit: 20 }),
        fetchAttendanceRegularizationRequests({ scope: "approvals", status: "submitted", page: 1, limit: 20 }),
        fetchAttendanceOvertimeReviews({ scope: "approvals", status: "pending", page: 1, limit: 20 }),
        listTimesheetSubmissions({ scope: "approvals", page: 1, limit: 20 }),
        fetchShiftRequests("approvals", 1).catch(() => null),
      ]);
      setLeaveRequests(leaveResult.items || []);
      setLeaveCancellations(cancellationResult.items || []);
      setLeaveEncashments(encashmentResult.items || []);
      setRemoteWorkRequests(remoteWorkResult.items || []);
      setCompOffClaims(compOffResult.items || []);
      setRegularizationRequests(regularizationResult.items || []);
      setOvertimeReviews(overtimeResult.items || []);
      setTimesheets(timesheetResult.data); setTimesheetTotal(timesheetResult.pagination.total);
      if (shiftResult) setShiftTotal(shiftResult.total);
      setTotal(
        Number(leaveResult.pagination?.total || 0) +
        Number(cancellationResult.pagination?.total || 0) +
        Number(encashmentResult.pagination?.total || 0) +
        Number(remoteWorkResult.pagination?.total || 0) +
        Number(compOffResult.pagination?.total || 0) +
        Number(regularizationResult.pagination?.total || 0) +
        Number(overtimeResult.pagination?.total || 0) + timesheetResult.pagination.total
      );
    } catch (error: any) {
      toast({
        title: getApiErrorMessage(error?.response?.data || error, "Could not load assigned approvals"),
        status: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const items = useMemo<ApprovalItem[]>(() => [
    ...leaveRequests.map((request) => ({ kind: "leave" as const, request })),
    ...leaveCancellations.map((request) => ({ kind: "leave_cancellation" as const, request })),
    ...leaveEncashments.map((request) => ({ kind: "leave_encashment" as const, request })),
    ...remoteWorkRequests.map((request) => ({ kind: "remote_work" as const, request })),
    ...compOffClaims.map((request) => ({ kind: "comp_off" as const, request })),
    ...regularizationRequests.map((request) => ({ kind: "attendance_regularization" as const, request })),
    ...overtimeReviews.map((request) => ({ kind: "attendance_overtime" as const, request })),
    ...timesheets.map((request) => ({ kind: "timesheet" as const, request })),
  ].sort((left, right) => (
    new Date(requestSubmittedAt(right)).getTime() - new Date(requestSubmittedAt(left)).getTime()
  )), [compOffClaims, leaveCancellations, leaveEncashments, leaveRequests, overtimeReviews, regularizationRequests, remoteWorkRequests, timesheets]);

  const open = (item: ApprovalItem) => {
    if (item.kind === "timesheet") { setTimesheetReview(item.request._id); return; }
    setSelected(item);
    setComment("");
    details.onOpen();
  };

  const decide = async (action: "approve" | "reject") => {
    if (!selected) return;
    if (action === "reject" && comment.trim().length < 3) {
      toast({ title: "Add a rejection reason of at least 3 characters", status: "warning" });
      return;
    }
    setSubmitting(true);
    try {
      let updated: LeaveRequest | LeaveCancellationRequest | LeaveEncashmentRequest | RemoteWorkRequest | CompOffClaim | AttendanceRegularizationRequest | AttendanceOvertimeReview;
      if (selected.kind === "leave") {
        updated = await actOnLeaveRequest(selected.request._id, action, { comment: comment.trim() || undefined });
      } else if (selected.kind === "leave_cancellation") {
        updated = await actOnLeaveCancellationRequest(selected.request._id, action, { comment: comment.trim() || undefined });
      } else if (selected.kind === "leave_encashment") {
        updated = await actOnLeaveEncashmentRequest(selected.request._id, action, { comment: comment.trim() || undefined });
      } else if (selected.kind === "remote_work") {
        updated = await actOnRemoteWorkRequest(selected.request._id, action, { comment: comment.trim() || undefined });
      } else if (selected.kind === "attendance_regularization") {
        updated = await actOnAttendanceRegularizationRequest(selected.request._id, action, { comment: comment.trim() || undefined });
      } else if (selected.kind === "attendance_overtime") {
        updated = await actOnAttendanceOvertimeReview(selected.request._id, action, { comment: comment.trim() || undefined });
      } else {
        updated = await actOnCompOffClaim(selected.request._id, action, { comment: comment.trim() || undefined });
      }
      const movedToNextLevel = action === "approve" && ["submitted", "manager_approved", "pending"].includes(updated.status);
      toast({
        title: action === "reject"
          ? "Request rejected"
          : movedToNextLevel
            ? "Approval recorded; request moved to the next level"
            : "Request approved",
        status: "success",
      });
      details.onClose();
      setSelected(null);
      await load();
    } catch (error: any) {
      toast({ title: getApiErrorMessage(error?.response?.data || error, `Could not ${action} request`), status: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !timesheetReview && !timesheetQueue && !shiftQueue) {
    return null;
  }

  if (!items.length && !timesheetReview && !timesheetQueue && !shiftTotal && !shiftQueue) {
    return null;
  }

  return (
    <>
      {isMobileApp ? (
        <Box w="full" minW={0}>
          <MobileSectionHeader
            title="Needs your approval"
            count={total + shiftTotal}
            actionLabel="Refresh"
            onAction={() => { void load(); }}
          />
          {(shiftTotal > 0 || timesheetTotal > 0) && (
            <Flex gap={2} mb={2.5} overflowX="auto" sx={{ scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}>
              {shiftTotal > 0 && (
                <Button size="xs" h="32px" px={3.5} borderRadius="full" bg={m.cardBg} borderWidth="1px" borderColor={m.border} color={m.heading} fontWeight="700" flexShrink={0} onClick={() => setShiftQueue(true)}>
                  Shift approvals ({shiftTotal})
                </Button>
              )}
              {timesheetTotal > 0 && (
                <Button size="xs" h="32px" px={3.5} borderRadius="full" bg={m.cardBg} borderWidth="1px" borderColor={m.border} color={m.heading} fontWeight="700" flexShrink={0} onClick={() => setTimesheetQueue(true)}>
                  Timesheet approvals ({timesheetTotal})
                </Button>
              )}
            </Flex>
          )}
          <MobileCard p={0}>
            <Stack spacing={0}>
              {items.slice(0, 6).map((item, index) => {
                const employee = requestEmployee(item);
                const last = index === Math.min(items.length, 6) - 1;
                return (
                  <Flex
                    key={`${item.kind}-${item.request._id}`}
                    px={4}
                    py={3.5}
                    gap={3}
                    align="center"
                    justify="space-between"
                    borderBottomWidth={last ? 0 : "1px"}
                    borderColor={m.divider}
                    cursor="pointer"
                    _active={{ bg: m.pressedBg }}
                    onClick={() => open(item)}
                  >
                    <Box minW={0} flex="1">
                      <Flex align="center" gap={1.5} flexWrap="wrap">
                        <Text fontWeight="800" fontSize="13.5px" color={m.heading} noOfLines={1}>
                          {employee.name}
                        </Text>
                        <Badge colorScheme={kindColor(item.kind)} variant="subtle" borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="800" textTransform="none">
                          {kindLabel(item.kind)}
                        </Badge>
                      </Flex>
                      <Text mt={0.5} fontSize="12px" fontWeight="600" color={m.body} noOfLines={1}>
                        {requestTitle(item)}
                      </Text>
                      <Flex mt={1} align="center" gap={1.5} color={m.muted} fontSize="11px" flexWrap="wrap">
                        <FiClock size={11} />
                        <Text>
                          {formatDate(requestDates(item).from)}
                          {requestDates(item).from !== requestDates(item).to ? ` – ${formatDate(requestDates(item).to)}` : ""}
                        </Text>
                        <Text>·</Text>
                        <Text>{requestUnits(item)}</Text>
                      </Flex>
                    </Box>
                    <Button
                      size="xs"
                      h="32px"
                      px={3}
                      borderRadius="full"
                      bg={m.accentSoftBg}
                      color={m.accentSoftText}
                      fontWeight="800"
                      flexShrink={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        open(item);
                      }}
                    >
                      Review
                    </Button>
                  </Flex>
                );
              })}
            </Stack>
            {items.length > 6 ? (
              <Text px={4} py={2.5} borderTopWidth="1px" borderColor={m.divider} fontSize="11px" fontWeight="600" color={m.muted} textAlign="center">
                Showing 6 most recent of {total} pending requests
              </Text>
            ) : null}
          </MobileCard>
        </Box>
      ) : (
      <Box
        bg={surface}
        borderWidth="1px"
        borderColor={border}
        borderRadius="18px"
        boxShadow={t.cardShadow}
        overflow="hidden"
      >
        <Flex px={{ base: 4, md: 5 }} py={3.5} justify="space-between" align={{ base: "flex-start", md: "center" }} gap={3} direction={{ base: "column", md: "row" }}>
          <Box>
            <HStack>
              <Heading size="sm" color={t.headingColor}>Needs your approval</Heading>
              <Badge colorScheme="orange" borderRadius="full" px={2.5} fontSize="11px">{total + shiftTotal}</Badge>
            </HStack>
            <Text mt={0.5} fontSize="xs" color={muted}>Leave, WFH, comp-off, attendance, shifts, overtime and timesheets assigned to you.</Text>
          </Box>
          <HStack flexWrap="wrap" spacing={2}>
            {shiftTotal > 0 && (
              <Button size="xs" h="32px" borderRadius="full" variant="outline" borderColor={border} onClick={() => setShiftQueue(true)}>
                Shift approvals ({shiftTotal})
              </Button>
            )}
            {timesheetTotal ? (
              <Button size="xs" h="32px" borderRadius="full" variant="outline" borderColor={border} onClick={() => setTimesheetQueue(true)}>
                Timesheet approvals ({timesheetTotal})
              </Button>
            ) : null}
            <Button size="xs" h="32px" borderRadius="full" variant="outline" borderColor={border} leftIcon={<FiRefreshCw />} onClick={load}>
              Refresh
            </Button>
          </HStack>
        </Flex>
        <Divider borderColor={t.subtleBorderColor} />
        <Stack spacing={0}>
          {items.slice(0, 6).map((item, index) => {
            const employee = requestEmployee(item);
            return (
              <Flex
                key={`${item.kind}-${item.request._id}`}
                px={{ base: 4, md: 5 }}
                py={3}
                gap={3}
                justify="space-between"
                align={{ base: "flex-start", md: "center" }}
                direction={{ base: "column", md: "row" }}
                borderBottomWidth={index === Math.min(items.length, 6) - 1 ? 0 : "1px"}
                borderColor={t.subtleBorderColor}
                _hover={{ bg: t.hoverSurfaceBg }}
                transition="background 0.15s ease"
              >
                <Box minW={0}>
                  <HStack flexWrap="wrap" spacing={1.5}>
                    <Text fontWeight="800" fontSize="sm" color={t.headingColor}>{employee.name}</Text>
                    {employee.code ? <Text fontSize="xs" color={muted}>{employee.code}</Text> : null}
                    <Badge colorScheme={kindColor(item.kind)} textTransform="none" borderRadius="full" px={2}>
                      {kindLabel(item.kind)}
                    </Badge>
                    {approvalStage(item) ? <Badge colorScheme="orange" textTransform="none" borderRadius="full" px={2}>{approvalStage(item)}</Badge> : null}
                  </HStack>
                  <Text mt={0.5} fontSize="xs" fontWeight="700" color={t.bodyColor}>{requestTitle(item)}</Text>
                  <HStack mt={0.5} color={muted} fontSize="xs" flexWrap="wrap">
                    <FiClock />
                    <Text>{formatDate(requestDates(item).from)}{requestDates(item).from !== requestDates(item).to ? ` to ${formatDate(requestDates(item).to)}` : ""}</Text>
                    <Text>•</Text>
                    <Text>{requestUnits(item)}</Text>
                  </HStack>
                </Box>
                <Button size="xs" h="32px" px={3.5} borderRadius="full" variant="outline" borderColor={border} alignSelf={{ base: "flex-end", md: "center" }} flexShrink={0} leftIcon={<FiEye />} onClick={() => open(item)}>Review</Button>
              </Flex>
            );
          })}
        </Stack>
        {items.length > 6 ? <Text px={5} py={2.5} borderTopWidth="1px" borderColor={t.subtleBorderColor} fontSize="xs" color={muted}>Showing the 6 most recent of {total} pending requests.</Text> : null}
      </Box>
      )}

      <Drawer isOpen={details.isOpen} placement={drawerPlacement} size={isMobile ? "md" : "md"} onClose={details.onClose}>
        <DrawerOverlay backdropFilter="blur(4px)" bg="blackAlpha.600" />
        <DrawerContent bg={surface} {...drawerContentProps}>
          <MobileSheetHandle />
          <DrawerCloseButton top={{ base: 3.5, md: 3 }} right={{ base: 3.5, md: 3 }} />
          <DrawerHeader borderBottomWidth="1px" borderColor={t.subtleBorderColor} pt={{ base: 2, md: 4 }}>Review request</DrawerHeader>
          <DrawerBody py={5} {...sheetBodyProps}>
            {selected ? (
              <Stack spacing={5}>
                <Box>
                  <HStack flexWrap="wrap">
                    <Heading size="md">{requestEmployee(selected).name}</Heading>
                    <Badge colorScheme={kindColor(selected.kind)}>{kindLabel(selected.kind)}</Badge>
                  </HStack>
                  <Text mt={1} color={muted} fontSize="sm">{requestEmployee(selected).code}</Text>
                </Box>
                <Box borderWidth="1px" borderColor={border} borderRadius="md" p={4}>
                  <Text fontWeight="800">{requestTitle(selected)}</Text>
                  <Text mt={1}>{formatDate(requestDates(selected).from)}{requestDates(selected).from !== requestDates(selected).to ? ` to ${formatDate(requestDates(selected).to)}` : ""}</Text>
                  <Text mt={1} color={muted} fontSize="sm">{requestUnits(selected)}</Text>
                  {approvalStage(selected) ? <Text mt={2} fontSize="xs" fontWeight="700" color="orange.600">Current level: {approvalStage(selected)}</Text> : null}
                  {selected.kind === "comp_off" ? <Text mt={1} color={muted} fontSize="sm">{selected.request.workedMinutesSnapshot} worked minutes on {selected.request.dayTypeSnapshot.replace(/_/g, " ")}</Text> : null}
                  {selected.kind === "attendance_regularization" ? (
                    <Stack mt={3} spacing={1} fontSize="sm">
                      <Text color={muted}>Requested correction: {requestTitle(selected)}</Text>
                      {selected.request.requestedChanges?.punchIn ? <Text>New punch-in: {new Date(selected.request.requestedChanges.punchIn).toLocaleString()}</Text> : null}
                      {selected.request.requestedChanges?.punchOut ? <Text>New punch-out: {new Date(selected.request.requestedChanges.punchOut).toLocaleString()}</Text> : null}
                      {selected.request.requestedChanges?.workMode ? <Text>New work mode: {selected.request.requestedChanges.workMode}</Text> : null}
                    </Stack>
                  ) : null}
                  {selected.kind === "attendance_overtime" ? (
                    <Stack mt={3} spacing={1} fontSize="sm">
                      <Text color={muted}>Finalized attendance revision {selected.request.attendanceRevisionNumber}</Text>
                      <Text>{selected.request.workedMinutesSnapshot} worked minutes on {selected.request.dayTypeSnapshot.replace(/_/g, " ")}</Text>
                    </Stack>
                  ) : null}
                </Box>
                <Box>
                  <Text fontSize="xs" color={muted}>Reason</Text>
                  <Text mt={1}>{selected.request.reason || "No reason provided"}</Text>
                </Box>
                {(selected.kind === "leave" || selected.kind === "attendance_regularization") && selected.request.attachments?.length ? <Box><Text fontWeight="600" mb={2}>Supporting documents</Text><Stack align="start">{selected.request.attachments.map((file: any) => <DocumentDownloadButton key={file.attachment || file.url} url={file.url} name={file.name} size="sm" variant="outline" />)}</Stack></Box> : null}
                <Box>
                  <Text fontSize="sm" fontWeight="700" mb={2}>Decision comment</Text>
                  <Textarea value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Required when rejecting" />
                </Box>
              </Stack>
            ) : null}
          </DrawerBody>
          <DrawerFooter borderTopWidth="1px" gap={2} {...sheetFooterProps}>
            <Button variant="outline" onClick={details.onClose}>Close</Button>
            <Button colorScheme="red" variant="outline" leftIcon={<FiX />} onClick={() => decide("reject")} isLoading={submitting}>Reject</Button>
            <Button colorScheme="green" leftIcon={<FiCheck />} onClick={() => decide("approve")} isLoading={submitting}>Approve</Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
      {timesheetReview ? <TimesheetReviewDrawer submissionId={timesheetReview} onClose={() => setTimesheetReview("")} onChanged={() => { void load(); }} /> : null}
      {shiftQueue && <ShiftRequestsDrawer initialView="approvals" onClose={() => setShiftQueue(false)} onChanged={() => { void load(); }} />}
      {timesheetQueue ? <TimesheetApprovalQueue onClose={() => setTimesheetQueue(false)} onChanged={() => { void load(); }} /> : null}
    </>
  );
}
