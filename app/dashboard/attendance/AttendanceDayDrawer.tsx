"use client";

import DashboardDrawer from "@/app/component/common/Drawer/DashboardDrawer";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import stores from "@/app/store/stores";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Divider,
  Flex,
  HStack,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import { PrivateAvatar as Avatar } from "@/app/component/common/PrivateImage";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  AttendanceOverviewRow,
  fetchAttendanceEmployeeDay,
} from "./attendanceAdminApi";
import type { AttendanceOperation } from "./attendanceAdminApi";
import AttendanceAdjustmentDrawer from "./AttendanceAdjustmentDrawer";
import AttendanceBulkActionDrawer from "./AttendanceBulkActionDrawer";
import AttendanceRevisionDrawer from "./AttendanceRevisionDrawer";

const titleCase = (value: string) =>
  String(value || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const displayDate = (value: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));

const formatMinutes = (value: number | null | undefined) => {
  const minutes = Math.max(0, Number(value || 0));
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return hours ? `${hours}h${remainder ? ` ${remainder}m` : ""}` : `${remainder}m`;
};

const formatTime = (value: string | null | undefined, timezone: string) =>
  value
    ? new Intl.DateTimeFormat("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
        timeZone: timezone || "Asia/Kolkata",
      }).format(new Date(value))
    : "Not recorded";

const formatLocationVerification = (value: any) => {
  if (!value) return "Not captured";
  const status = titleCase(value.verificationStatus);
  const distance = Number.isFinite(Number(value.distanceMeters)) ? ` (${value.distanceMeters} m)` : "";
  return `${status}${distance}${value.officeLocationNameSnapshot ? ` - ${value.officeLocationNameSnapshot}` : ""}`;
};

const formatAccessVerification = (value: any) => {
  if (!value) return "Not captured";
  const network = `Network ${titleCase(value.networkStatus)}${value.clientIp ? ` (${value.clientIp})` : ""}`;
  const device = `Browser ${titleCase(value.deviceStatus)}${value.deviceIdSuffix ? ` (...${value.deviceIdSuffix})` : ""}`;
  return `${network} | ${device}`;
};

const statusColor = (status: string) =>
  ({
    present: "green",
    half_day: "orange",
    absent: "red",
    incomplete: "red",
    pending: "blue",
    holiday: "purple",
    weekly_off: "gray",
    leave: "cyan",
    not_marked: "yellow",
  })[status] || "gray";

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Box minW={0}>
      <Text fontSize="xs" color="gray.500" mb={1}>
        {label}
      </Text>
      <Text fontSize="sm" fontWeight="650" overflowWrap="anywhere">
        {value || "Not available"}
      </Text>
    </Box>
  );
}

function PolicyRow({ label, value }: { label: string; value: any }) {
  return (
    <Flex gap={4} justify="space-between" py={3} align="flex-start">
      <Text fontSize="sm" color="gray.500">
        {label}
      </Text>
      <Box textAlign="right" minW={0}>
        <Text fontSize="sm" fontWeight="700" overflowWrap="anywhere">
          {value ? `${value.name} (${value.code})` : "Not configured"}
        </Text>
        {value ? (
          <Text fontSize="xs" color="gray.500">
            Version {value.versionNumber || "-"}
            {value.rosterRevision
              ? ` via roster #${value.rosterRevision}${value.rosterKind === "off" ? " (weekly off)" : ""}`
              : value.scopeType ? ` via ${titleCase(value.scopeType)}` : ""}
          </Text>
        ) : null}
      </Box>
    </Flex>
  );
}

export default function AttendanceDayDrawer({
  row,
  periodLocked,
  onClose,
  onChanged,
}: {
  row: AttendanceOverviewRow | null;
  periodLocked?: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [detailRevision, setDetailRevision] = useState(0);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [actionOperation, setActionOperation] = useState<AttendanceOperation | null>(null);
  const canAdjust = hasPermission(stores.auth.user, PERMISSION_KEYS.ADJUST_ATTENDANCE);
  const canFinalize = hasPermission(stores.auth.user, PERMISSION_KEYS.FINALIZE_ATTENDANCE);
  const canReopen = hasPermission(stores.auth.user, PERMISSION_KEYS.REOPEN_ATTENDANCE);
  const panel = useColorModeValue("gray.50", "gray.900");
  const border = useColorModeValue("gray.200", "gray.700");

  useEffect(() => {
    if (!row) {
      setData(null);
      setError("");
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetchAttendanceEmployeeDay(row.employee.id, row.attendanceDate, controller.signal)
      .then(setData)
      .catch((requestError: any) => {
        if (!controller.signal.aborted) {
          setError(
            getApiErrorMessage(
              requestError?.response?.data || requestError,
              "Could not load attendance details"
            )
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [detailRevision, row]);

  useEffect(() => {
    if (row) return;
    setAdjustOpen(false);
    setHistoryOpen(false);
    setActionOperation(null);
  }, [row]);

  const changed = () => {
    setDetailRevision((value) => value + 1);
    onChanged();
  };

  const record = data?.record || null;
  const timezone = record?.timezone || data?.context?.timezone || row?.timezone || "Asia/Kolkata";
  const currentRow = row && record
    ? {
        ...row,
        recordId: String(record._id || row.recordId || ""),
        state: record.state,
        status: record.status,
        workMode: record.workMode,
        firstIn: (record.punchSessions || [])
          .map((session: any) => session.punchIn)
          .filter(Boolean)
          .sort((left: string, right: string) => new Date(left).getTime() - new Date(right).getTime())[0] || null,
        lastOut: (record.punchSessions || [])
          .map((session: any) => session.punchOut)
          .filter(Boolean)
          .sort((left: string, right: string) => new Date(right).getTime() - new Date(left).getTime())[0] || null,
      }
    : row;

  return (
    <>
    <DashboardDrawer
      isOpen={Boolean(row)}
      onClose={onClose}
      titlePrefix="Attendance"
      titleSuffix={row ? displayDate(row.attendanceDate) : ""}
      subtitle={row ? `${row.employee.name} | ${row.employee.code}` : ""}
      maxW={{ base: "100%", lg: "720px" }}
      badgeContent={
        row ? (
          <Badge colorScheme={statusColor(row.status)} px={3} py={1.5} borderRadius="md">
            {titleCase(record?.status || row.status)}
          </Badge>
        ) : undefined
      }
    >
      {loading ? (
        <Stack spacing={4}>
          <Skeleton h="90px" />
          <Skeleton h="180px" />
          <Skeleton h="160px" />
        </Stack>
      ) : error ? (
        <Alert status="error" borderRadius="md">
          <AlertIcon />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : data && row ? (
        <Stack spacing={6}>
          <HStack align="flex-start" spacing={4}>
            <Avatar name={data.employee.name} src={data.employee.picture || undefined} />
            <Box minW={0}>
              <Text fontWeight="800" fontSize="lg" overflowWrap="anywhere">
                {data.employee.name}
              </Text>
              <Text fontSize="sm" color="gray.500">
                {[data.employee.code, data.employee.designation].filter(Boolean).join(" | ")}
              </Text>
              <Text fontSize="xs" color="gray.500" mt={1}>
                {[data.organization.department, data.organization.team, data.organization.officeLocation]
                  .filter(Boolean)
                  .join(" | ") || "Organization assignment unavailable"}
              </Text>
            </Box>
          </HStack>

          {periodLocked ? (
            <Alert status="warning" borderRadius="md">
              <AlertIcon />
              <AlertDescription>This date is inside a locked attendance cycle. Reopen the cycle before changing this record.</AlertDescription>
            </Alert>
          ) : null}

          {(canAdjust || canFinalize || canReopen) && !periodLocked ? (
            <Flex gap={2} flexWrap="wrap">
              {canAdjust && record?.state !== "finalized" && !data.leaveRequest ? (
                <Button size="sm" colorScheme="blue" onClick={() => setAdjustOpen(true)}>Adjust attendance</Button>
              ) : null}
              {canAdjust && record?.state !== "finalized" && !data.leaveRequest ? (
                <Button size="sm" variant="outline" onClick={() => setActionOperation("refresh_policies_recalculate")}>
                  Refresh effective policies
                </Button>
              ) : null}
              {canFinalize && record && record.state !== "finalized" ? (
                <Button size="sm" variant="outline" onClick={() => setActionOperation("finalize")}>Finalize</Button>
              ) : null}
              {canReopen && record?.state === "finalized" ? (
                <Button size="sm" variant="outline" onClick={() => setActionOperation("reopen")}>Reopen</Button>
              ) : null}
            </Flex>
          ) : null}

          {data.context?.missingPolicies?.length ? (
            <Alert status="warning" borderRadius="md">
              <AlertIcon />
              <AlertDescription>
                Missing setup: {data.context.missingPolicies.map(titleCase).join(", ")}.
              </AlertDescription>
            </Alert>
          ) : null}

          <Box borderWidth="1px" borderColor={border} borderRadius="md" p={4}>
            <Text fontSize="sm" fontWeight="800" mb={4}>
              Day and schedule
            </Text>
            <SimpleGrid columns={{ base: 2, md: 3 }} spacing={4}>
              <Field label="Day type" value={titleCase(data.context.dayType)} />
              <Field
                label="Shift"
                value={
                  data.context.schedule?.startTime && data.context.schedule?.endTime
                    ? `${data.context.schedule.startTime} - ${data.context.schedule.endTime}`
                    : "Not configured"
                }
              />
              <Field label="Expected" value={formatMinutes(data.context.expectedWorkMinutes)} />
              <Field label="Timezone" value={timezone} />
              <Field label="Manager" value={data.organization.manager} />
              <Field
                label="Work mode"
                value={titleCase(record?.workMode || row.workMode)}
              />
            </SimpleGrid>
            {data.context.holiday ? (
              <Alert status="info" borderRadius="md" mt={4}>
                <AlertIcon />
                <AlertDescription>
                  {data.context.holiday.name}
                  {data.context.holiday.isHalfDay ? " (half day)" : ""}
                </AlertDescription>
              </Alert>
            ) : null}
          </Box>

          <Box borderWidth="1px" borderColor={border} borderRadius="md" p={4}>
            <Text fontSize="sm" fontWeight="800" mb={4}>
              Punches and calculation
            </Text>
            {record ? (
              <Stack spacing={4}>
                {(record.punchSessions || []).length ? (
                  (record.punchSessions || []).map((session: any, index: number) => (
                    <Flex
                      key={session._id || index}
                      bg={panel}
                      borderRadius="md"
                      px={3}
                      py={3}
                      justify="space-between"
                      gap={4}
                      flexWrap="wrap"
                    >
                      <Field label="Punch in" value={formatTime(session.punchIn, timezone)} />
                      <Field label="Final punch out" value={formatTime(session.punchOut, timezone)} />
                      <Field label="Source" value={titleCase(session.source)} />
                      <Field label="Punch-in location" value={formatLocationVerification(session.punchInLocation)} />
                      <Field label="Punch-out location" value={formatLocationVerification(session.punchOutLocation)} />
                      <Field label="Punch-in access" value={formatAccessVerification(session.punchInAccess)} />
                      <Field label="Punch-out access" value={formatAccessVerification(session.punchOutAccess)} />
                    </Flex>
                  ))
                ) : (
                  <Text fontSize="sm" color="gray.500">
                    This attendance record has no punches.
                  </Text>
                )}
                <SimpleGrid columns={{ base: 2, md: 3 }} spacing={4}>
                  <Field label="Worked" value={formatMinutes(record.workedMinutes)} />
                  <Field label="Break" value={formatMinutes(record.breakMinutes)} />
                  <Field label="Late" value={formatMinutes(record.lateMinutes)} />
                  <Field label="Early exit" value={formatMinutes(record.earlyExitMinutes)} />
                  <Field label="Overtime" value={formatMinutes(record.overtimeMinutes)} />
                  <Field label="Overtime approval" value={record.overtimeApprovalRequiredSnapshot ? titleCase(record.overtimeApprovalStatus) : "Not required"} />
                  <Field label="Approved overtime" value={formatMinutes(record.approvedOvertimeMinutes)} />
                  <Field label="Record state" value={titleCase(record.state)} />
                </SimpleGrid>
              </Stack>
            ) : (
              <Alert status="info" borderRadius="md">
                <AlertIcon />
                <AlertDescription>
                  {row.status === "holiday"
                    ? "No punch record is required for this mandatory holiday."
                    : row.status === "weekly_off"
                      ? "No punch record is required for this weekly off."
                      : row.status === "leave"
                        ? "No punch record is expected because approved leave applies."
                        : "No attendance record exists. The day remains Not marked until attendance is processed or recorded."}
                </AlertDescription>
              </Alert>
            )}
          </Box>

          {data.overtimeReview || data.compOffClaim || data.compOffCredit ? (
            <Box borderWidth="1px" borderColor={border} borderRadius="md" p={4}>
              <Text fontSize="sm" fontWeight="800" mb={3}>Overtime and comp-off</Text>
              <Stack spacing={4}>
                {data.overtimeReview ? (
                  <Flex justify="space-between" align="flex-start" gap={4} flexWrap="wrap">
                    <Box>
                      <Text fontWeight="700">Overtime review</Text>
                      <Text fontSize="sm" color="gray.500">
                        {formatMinutes(data.overtimeReview.overtimeMinutesSnapshot)} from attendance revision {data.overtimeReview.attendanceRevisionNumber}
                      </Text>
                    </Box>
                    <Badge colorScheme={data.overtimeReview.status === "approved" ? "green" : data.overtimeReview.status === "rejected" ? "red" : data.overtimeReview.status === "superseded" ? "gray" : "orange"}>
                      {titleCase(data.overtimeReview.status)}
                    </Badge>
                  </Flex>
                ) : null}
                {data.compOffClaim ? (
                  <Flex justify="space-between" align="flex-start" gap={4} flexWrap="wrap">
                    <Box>
                      <Text fontWeight="700">Comp-off earning claim</Text>
                      <Text fontSize="sm" color="gray.500">
                        {data.compOffClaim.requestedUnits} day{Number(data.compOffClaim.requestedUnits) === 1 ? "" : "s"} | {data.compOffClaim.leaveType?.name || data.compOffClaim.leaveType?.code || "Comp-off"}
                      </Text>
                    </Box>
                    <Badge colorScheme={data.compOffClaim.status === "approved" ? "green" : data.compOffClaim.status === "rejected" || data.compOffClaim.status === "revoked" ? "red" : "orange"}>
                      {titleCase(data.compOffClaim.status)}
                    </Badge>
                  </Flex>
                ) : null}
                {data.compOffCredit ? (
                  <Flex justify="space-between" align="flex-start" gap={4} flexWrap="wrap">
                    <Box>
                      <Text fontWeight="700">Earned comp-off credit</Text>
                      <Text fontSize="sm" color="gray.500">
                        {data.compOffCredit.availableUnits} available of {data.compOffCredit.originalUnits} | expires {data.compOffCredit.expiresOn}
                      </Text>
                    </Box>
                    <Badge colorScheme={data.compOffCredit.status === "active" ? "green" : "gray"}>
                      {titleCase(data.compOffCredit.status)}
                    </Badge>
                  </Flex>
                ) : null}
              </Stack>
            </Box>
          ) : null}

          {data.leaveRequest || data.remoteWorkRequest ? (
            <Box borderWidth="1px" borderColor={border} borderRadius="md" p={4}>
              <Text fontSize="sm" fontWeight="800" mb={3}>
                Authorized request
              </Text>
              {data.leaveRequest ? (
                <Stack spacing={1}>
                  <Text fontWeight="700">
                    {data.leaveRequest.leaveTypeNameSnapshot || "Leave"}
                    {data.leaveRequest.leaveTypeCodeSnapshot
                      ? ` (${data.leaveRequest.leaveTypeCodeSnapshot})`
                      : ""}
                  </Text>
                  <Text fontSize="sm" color="gray.500">
                    Approved leave | {data.leaveRequest.fromDate} to {data.leaveRequest.toDate}
                  </Text>
                  {data.leaveRequest.reason ? (
                    <Text fontSize="sm" mt={2}>
                      {data.leaveRequest.reason}
                    </Text>
                  ) : null}
                </Stack>
              ) : null}
              {data.remoteWorkRequest ? (
                <Stack spacing={1} mt={data.leaveRequest ? 4 : 0}>
                  <Text fontWeight="700">Work from home</Text>
                  <Text fontSize="sm" color="gray.500">
                    Approved | {data.remoteWorkRequest.fromDate} to {data.remoteWorkRequest.toDate}
                  </Text>
                  {data.remoteWorkRequest.reason ? (
                    <Text fontSize="sm" mt={2}>
                      {data.remoteWorkRequest.reason}
                    </Text>
                  ) : null}
                </Stack>
              ) : null}
            </Box>
          ) : null}

          <Box borderWidth="1px" borderColor={border} borderRadius="md" px={4}>
            <Text fontSize="sm" fontWeight="800" pt={4} pb={2}>
              Configuration used
            </Text>
            <Stack spacing={0} divider={<Divider />}>
              <PolicyRow label="Attendance policy" value={data.policies.attendancePolicy} />
              <PolicyRow label="Work schedule" value={data.policies.workSchedule} />
              <PolicyRow label="Holiday calendar" value={data.policies.holidayCalendar} />
            </Stack>
          </Box>

          <Flex borderWidth="1px" borderColor={border} borderRadius="md" p={4} justify="space-between" align="center" gap={4}>
            <Box>
              <Text fontSize="sm" fontWeight="800">Revision history</Text>
              <Text fontSize="sm" color="gray.500">{data.revisions?.length || 0} recorded change(s)</Text>
            </Box>
            <Button size="sm" variant="outline" onClick={() => setHistoryOpen(true)}>View history</Button>
          </Flex>
        </Stack>
      ) : null}
    </DashboardDrawer>
    <AttendanceAdjustmentDrawer
      row={currentRow}
      isOpen={adjustOpen}
      onClose={() => setAdjustOpen(false)}
      onSaved={changed}
    />
    <AttendanceBulkActionDrawer
      isOpen={Boolean(actionOperation)}
      rows={currentRow ? [currentRow] : []}
      attendanceDate={row?.attendanceDate || ""}
      canAdjust={false}
      canFinalize={actionOperation === "finalize"}
      canReopen={actionOperation === "reopen"}
      initialOperation={actionOperation || undefined}
      onClose={() => setActionOperation(null)}
      onSaved={() => {
        setActionOperation(null);
        changed();
      }}
    />
    <AttendanceRevisionDrawer
      isOpen={historyOpen}
      onClose={() => setHistoryOpen(false)}
      employeeName={row?.employee.name || ""}
      attendanceDate={row?.attendanceDate || ""}
      revisions={data?.revisions || []}
    />
    </>
  );
}
