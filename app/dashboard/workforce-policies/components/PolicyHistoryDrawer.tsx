"use client";

import DashboardDrawer from "@/app/component/common/Drawer/DashboardDrawer";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { formatPolicyDate } from "@/app/config/utils/policyDates";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  HStack,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import {
  AttendanceRules,
  LeavePolicyRule,
  PolicyResourceType,
  RemoteWorkRules,
  TimesheetRules,
  WorkforcePolicyItem,
  WorkScheduleRules,
  workforcePolicyStore,
} from "@/app/store/workforcePolicyStore/workforcePolicyStore";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  resourceType: PolicyResourceType;
  resource?: WorkforcePolicyItem | null;
};

function formatDate(value?: string | null) {
  return formatPolicyDate(value, "Open ended");
}

function formatCredit(value: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 4 }).format(Number(value || 0));
}

function leaveRuleSummary(rule: LeavePolicyRule) {
  if (rule.balanceTracked === false) return "No balance";
  if (rule.entitlementMode === "earned") {
    return `Earned comp-off / ${rule.compOffHalfDayMinutes} min = 0.5 day / ${rule.compOffFullDayMinutes} min = 1 day / valid ${rule.compOffValidityDays} days`;
  }
  if (rule.entitlementMode === "manual") return "Credited manually by HR";
  const components = Array.isArray(rule.creditComponents) ? rule.creditComponents : [];
  if (!components.length) {
    return `${formatCredit(rule.annualEntitlement)}/year / ${rule.accrualFrequency === "none" ? "manual credits" : rule.accrualFrequency}`;
  }
  const schedule = components.map((component) => {
    if (component.frequency === "monthly") return `${formatCredit(component.amount)}/month`;
    if (component.frequency === "quarterly") return `${formatCredit(component.amount)}/quarter`;
    return component.upfrontTiming === "first_eligibility"
      ? `${formatCredit(component.amount)} once when first eligible`
      : `${formatCredit(component.amount)} at leave-year start`;
  }).join(" + ");
  return `${formatCredit(rule.annualEntitlement)}/year / ${schedule}`;
}

const PolicyHistoryDrawer = observer(function PolicyHistoryDrawer({
  isOpen,
  onClose,
  resourceType,
  resource,
}: Props) {
  const t = useWorkspaceV2Tokens();
  const detail = workforcePolicyStore.selectedResource;
  const detailResource =
    resourceType === "attendance_policy"
      ? detail?.policy
      : resourceType === "work_schedule"
        ? detail?.schedule
        : resourceType === "holiday_calendar"
          ? detail?.calendar
          : detail?.policy;
  const versions = detailResource?._id === resource?._id ? detail?.versions || [] : [];

  return (
    <DashboardDrawer
      isOpen={isOpen}
      onClose={onClose}
      titlePrefix=""
      titleSuffix={resource?.name || "Version history"}
      subtitle={`${resource?.code} / complete effective-dated history`}
      maxW={{ base: "100%", md: "50%" }}
    >
      {workforcePolicyStore.detailLoading ? (
        <Stack spacing={4}>
          <Skeleton h="120px" /><Skeleton h="120px" />
        </Stack>
      ) : workforcePolicyStore.detailError ? (
        <Alert status="error" borderRadius="md">
          <AlertIcon />
          <AlertDescription>{workforcePolicyStore.detailError}</AlertDescription>
        </Alert>
      ) : (
        <Stack spacing={2.5}>
          {versions.length === 0 ? (
            <Box p={6} textAlign="center" borderRadius="14px" borderWidth="1px" borderColor={t.borderColor} bg={t.subtleSurfaceBg}><Text color={t.mutedColor}>No versions found.</Text></Box>
          ) : null}
          {versions.map((version) => (
            <Box key={version._id} p={3.5} borderRadius="14px" borderWidth="1px" borderColor={t.borderColor} bg={t.subtleSurfaceBg}>
              <HStack justify="space-between" align="start">
                <Box>
                  <HStack spacing={2}>
                    <Text fontWeight="800">Version {version.versionNumber}</Text>
                    <Badge colorScheme={version.status === "published" ? "green" : version.status === "draft" ? "orange" : "gray"}>
                      {version.status}
                    </Badge>
                  </HStack>
                  <Text mt={1} fontSize="sm" color="gray.600">
                    {version.status === "cancelled"
                      ? `Planned from ${formatDate(version.effectiveFrom)} / never published`
                      : `${formatDate(version.effectiveFrom)} to ${formatDate(version.effectiveTo)}`}
                  </Text>
                </Box>
                <Text fontSize="xs" color="gray.500">
                  {version.status === "published"
                    ? "Immutable"
                    : version.status === "draft"
                      ? "Editable draft"
                      : "Cancelled"}
                </Text>
              </HStack>
              <Text mt={3} fontSize="sm">{version.changeReason || "No change reason recorded"}</Text>
              {version.status === "cancelled" && version.cancellationReason ? (
                <Text mt={1} fontSize="xs" color="red.600">Discarded: {version.cancellationReason}</Text>
              ) : null}
              {resourceType === "attendance_policy" && version.rules ? (
                <HStack mt={3} spacing={4} wrap="wrap" color="gray.600">
                  <Text fontSize="xs">{(version.rules as AttendanceRules).minimumFullDayMinutes} full-day minutes</Text>
                  <Text fontSize="xs">Late grace: {(version.rules as AttendanceRules).gracePeriodMinutesLate} min</Text>
                  <Text fontSize="xs">Status: {(version.rules as AttendanceRules).statusCalculationBasis === "scheduled_window" ? "inside assigned shift" : "total worked time"}</Text>
                  <Text fontSize="xs">Missing punch: {(version.rules as AttendanceRules).missingPunchTreatment.replaceAll("_", " ")}</Text>
                  <Text fontSize="xs">
                    Overtime: {(version.rules as AttendanceRules).overtimeEnabled
                      ? `after ${(version.rules as AttendanceRules).overtimeStartsAfterMinutes} min${(version.rules as AttendanceRules).overtimeApproval?.required ? ", approval required" : ""}`
                      : "off"}
                  </Text>
                  <Text fontSize="xs">
                    Auto-finalize: {(version.rules as AttendanceRules).autoFinalize?.enabled
                      ? `${(version.rules as AttendanceRules).autoFinalize.mode.replaceAll("_", " ")} after ${Number((version.rules as AttendanceRules).autoFinalize.graceMinutes || 0) / 60}h`
                      : "off"}
                  </Text>
                </HStack>
              ) : null}
              {resourceType === "work_schedule" && version.rules ? (
                <HStack mt={3} spacing={4} wrap="wrap" color="gray.600">
                  <Text fontSize="xs">{(version.rules as WorkScheduleRules).startTime}-{(version.rules as WorkScheduleRules).endTime}</Text>
                  <Text fontSize="xs">
                    Work mode: {(version.rules as WorkScheduleRules).defaultWorkMode === "remote" ? "Permanent WFH" : "Office"}
                  </Text>
                  <Text fontSize="xs">{(version.rules as WorkScheduleRules).workingDays.join(", ")}</Text>
                  <Text fontSize="xs">Saturday: {(version.rules as WorkScheduleRules).saturdayRule.replaceAll("_", " ")}</Text>
                  <Text fontSize="xs">{(version.rules as WorkScheduleRules).timezone}</Text>
                </HStack>
              ) : null}
              {resourceType === "timesheet_policy" && version.rules ? (
                <Stack mt={3} spacing={1}>
                  <Text fontSize="sm">Timesheets: {(version.rules as TimesheetRules).required ? "Required on working days" : "Optional"}</Text>
                  {(version.rules as TimesheetRules).deadlineMode !== "payroll_cycle" ? <><Text fontSize="sm">Deadline: {(version.rules as TimesheetRules).deadlineDaysAfterShift} day(s) after shift end, at {(version.rules as TimesheetRules).deadlineTime}</Text><Text fontSize="sm">Edit window: {(version.rules as TimesheetRules).maxBackdateDays} days</Text></> : null}
                  {(version.rules as TimesheetRules).deadlineMode === "payroll_cycle" || (version.rules as TimesheetRules).payrollCutoffEnabled ? <><Text fontSize="sm">Payroll submission cutoff: {(version.rules as TimesheetRules).payrollSubmissionDaysAfterCycleEnd} day(s) after cycle end, at {(version.rules as TimesheetRules).payrollSubmissionTime}</Text><Text fontSize="sm">Approval due: {(version.rules as TimesheetRules).payrollApprovalDaysAfterCycleEnd} day(s) after cycle end, at {(version.rules as TimesheetRules).payrollApprovalTime}</Text></> : null}
                  <Text fontSize="sm">Approval: {(version.rules as TimesheetRules).approvalWorkflowId ? workforcePolicyStore.approvalWorkflows.find((workflow) => workflow._id === (version.rules as TimesheetRules).approvalWorkflowId)?.name || "Configured workflow" : "Reporting manager"}</Text>
                  <Text fontSize="sm">Entry duration: minimum {(version.rules as TimesheetRules).minimumEntryMinutes} minute(s), recorded to the minute</Text>
                  <Text fontSize="sm">Payroll mode: {(version.rules as TimesheetRules).payrollMode.replaceAll("_", " ")}</Text>
                  <Text fontSize="sm">Reminders: {(version.rules as TimesheetRules).remindersEnabled === false ? "Disabled" : `Every ${(version.rules as TimesheetRules).reminderEveryDays || 1} day(s); approval follow-up after ${(version.rules as TimesheetRules).approverEscalationDays || 2} day(s)`}</Text>
                </Stack>
              ) : null}
              {resourceType === "holiday_calendar" ? (
                <Text mt={3} fontSize="xs" color="gray.600">
                  {version.holidays?.length || 0} holidays / {version.timezone || "Timezone not set"}
                </Text>
              ) : null}
              {resourceType === "leave_policy" && Array.isArray(version.rules) ? (
                <Stack mt={3} spacing={1}>
                  <Text fontSize="xs" color="gray.600">
                    Leave year starts {version.leaveYearStartDay || 1}/{version.leaveYearStartMonth || 1}
                  </Text>
                  {(version.rules as LeavePolicyRule[]).map((rule) => (
                    <Text key={String(rule.leaveType)} fontSize="xs" color="gray.600">
                      {rule.leaveTypeCodeSnapshot || rule.leaveTypeNameSnapshot}: {leaveRuleSummary(rule)}
                    </Text>
                  ))}
                </Stack>
              ) : null}
              {resourceType === "remote_work_policy" && version.rules && !Array.isArray(version.rules) ? (
                <HStack mt={3} spacing={4} wrap="wrap" color="gray.600">
                  <Text fontSize="xs">Approval: {(version.rules as RemoteWorkRules).approvalMode.replaceAll("_", " ")}</Text>
                  <Text fontSize="xs">Weekly limit: {(version.rules as RemoteWorkRules).maxDaysPerWeek || "No limit"}</Text>
                  <Text fontSize="xs">Monthly limit: {(version.rules as RemoteWorkRules).maxDaysPerMonth || "No limit"}</Text>
                  <Text fontSize="xs">Notice: {(version.rules as RemoteWorkRules).minimumNoticeDays} days</Text>
                </HStack>
              ) : null}
            </Box>
          ))}
        </Stack>
      )}
    </DashboardDrawer>
  );
});

export default PolicyHistoryDrawer;
