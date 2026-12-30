"use client";

import { Alert, AlertIcon, Badge, Box, Button, Flex, SimpleGrid, Skeleton, Stack, Text } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import DashboardDrawer from "@/app/component/common/Drawer/DashboardDrawer";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import TimesheetReviewDrawer from "../calendar/TimesheetReviewDrawer";
import TimesheetControlsPanel from "../calendar/TimesheetControlsPanel";
import TimesheetContextHistory from "../calendar/TimesheetContextHistory";
import { formatMinutes } from "../calendar/timesheetUi.utils";
import { operationsDay, OperationsDay, Scope } from "./timesheetOperationsApi";

export default function OperationsDayDrawer({
  employeeId,
  date,
  scope,
  onClose,
  onChanged,
}: {
  employeeId: string;
  date: string;
  scope: Scope;
  onClose: () => void;
  onChanged: () => void;
}) {
  const t = useWorkspaceV2Tokens();
  const [data, setData] = useState<OperationsDay | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [submission, setSubmission] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setData(null);
    operationsDay(employeeId, date, scope, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(getApiErrorMessage(err?.response?.data || err, "Could not load employee day"));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [employeeId, date, scope, revision]);

  return (
    <>
      <DashboardDrawer isOpen={!submission} onClose={onClose} titlePrefix="Timesheet" titleSuffix={date} maxW={{ base: "100%", md: "840px" }}>
        {error ? (
          <Alert status="error" borderRadius="14px">
            <AlertIcon />
            {error}
            <Button ml="auto" size="sm" borderRadius="full" onClick={() => setRevision((r) => r + 1)}>
              Retry
            </Button>
          </Alert>
        ) : loading ? (
          <Skeleton h="280px" borderRadius="16px" />
        ) : data ? (
          <Stack spacing={4}>
            <Box
              bg={t.subtleSurfaceBg}
              borderWidth="1px"
              borderColor={t.borderColor}
              borderRadius="16px"
              p={4}
            >
              <Flex justify="space-between" gap={3} wrap="wrap" align="flex-start">
                <Box minW={0}>
                  <Text fontWeight="800" fontSize="lg" color={t.headingColor}>
                    {data.employee.name}
                  </Text>
                  <Text fontSize="xs" color={t.mutedColor} fontWeight="600">
                    {data.employee.code}
                  </Text>
                  <Text fontSize="xs" color={t.bodyColor} mt={1.5}>
                    {[
                      data.organization.departmentNameSnapshot,
                      data.organization.teamNameSnapshot,
                      data.organization.officeLocationNameSnapshot,
                    ]
                      .filter(Boolean)
                      .join(" • ") || "Organization details unavailable"}
                  </Text>
                </Box>
                <Badge bg={t.pillBg} color={t.pillColor} borderRadius="full" px={3} py={1} fontSize="11px" fontWeight="700">
                  {data.timesheet?.status || "No saved timesheet"}
                </Badge>
              </Flex>
            </Box>

            <SimpleGrid columns={{ base: 3, sm: 3 }} spacing={{ base: 2, sm: 3 }}>
              {[
                ["Required", data.requiredMinutes],
                ["Logged", data.loggedMinutes],
                ["Shortfall", data.shortfallMinutes],
              ].map(([label, minutes]) => (
                <Box
                  key={label as string}
                  bg={t.surfaceBg}
                  borderWidth="1px"
                  borderColor={t.borderColor}
                  borderRadius="14px"
                  p={{ base: 2.5, sm: 3.5 }}
                  boxShadow={t.cardShadow}
                  minW={0}
                >
                  <Text fontSize="10px" textTransform="uppercase" letterSpacing="0.05em" color={t.mutedColor} fontWeight="800" noOfLines={1}>
                    {label}
                  </Text>
                  <Text fontSize={{ base: "md", sm: "lg" }} fontWeight="800" color={t.headingColor} mt={0.5} sx={{ fontVariantNumeric: "tabular-nums" }}>
                    {formatMinutes(minutes as number | null)}
                  </Text>
                </Box>
              ))}
            </SimpleGrid>

            <Box
              bg={t.subtleSurfaceBg}
              borderWidth="1px"
              borderColor={t.subtleBorderColor}
              borderRadius="14px"
              p={3.5}
              fontSize="sm"
            >
              <Text fontWeight="600" color={t.headingColor}>
                Shift: {data.context.schedule.startTime || "Not configured"} - {data.context.schedule.endTime || "--:--"} • {data.context.timezone || "Timezone not configured"}
              </Text>
              {data.eligibility.payrollCycle ? (
                <Stack spacing={0.5} mt={2} fontSize="xs" color={t.mutedColor}>
                  <Text>
                    Payroll cycle: {data.eligibility.payrollCycle.startDate} to {data.eligibility.payrollCycle.endDate}
                  </Text>
                  <Text>
                    Submission cutoff: {new Intl.DateTimeFormat("en-GB", { timeZone: data.context.timezone || "UTC", dateStyle: "medium", timeStyle: "short" }).format(new Date(data.eligibility.payrollCycle.submissionAt))}
                  </Text>
                  <Text>
                    Approval due: {new Intl.DateTimeFormat("en-GB", { timeZone: data.context.timezone || "UTC", dateStyle: "medium", timeStyle: "short" }).format(new Date(data.eligibility.payrollCycle.approvalAt))}
                  </Text>
                </Stack>
              ) : null}
            </Box>

            <TimesheetControlsPanel
              date={date}
              timezone={data.context.timezone}
              target={{ employeeId, scope }}
              onChanged={() => {
                setRevision((r) => r + 1);
                onChanged();
              }}
            />

            {data.contextChanged ? (
              <Alert status="warning" borderRadius="14px">
                <AlertIcon />
                Attendance, leave or policy context differs from the saved timesheet.
              </Alert>
            ) : null}

            <TimesheetContextHistory date={date} target={{ employeeId, scope }} />

            {[...data.eligibility.setupIssues, ...data.eligibility.saveIssues, ...data.eligibility.submissionIssues].map((issue) => (
              <Text key={issue.code} fontSize="sm" color="orange.500" fontWeight="600">
                {issue.message}
              </Text>
            ))}

            <Stack spacing={2.5}>
              {data.timesheet?.entries.length ? (
                data.timesheet.entries.map((entry) => (
                  <Box
                    key={entry.entryId}
                    bg={t.subtleSurfaceBg}
                    borderWidth="1px"
                    borderColor={t.borderColor}
                    borderRadius="14px"
                    p={3.5}
                  >
                    <Flex justify="space-between" gap={2} wrap="wrap">
                      <Text fontWeight="700" fontSize="sm" color={t.headingColor}>
                        {entry.projectNameSnapshot} / {entry.workTypeNameSnapshot}
                      </Text>
                      <Badge bg={t.pillBg} color={t.pillColor} borderRadius="full" px={2.5} fontSize="11px">
                        {formatMinutes(entry.minutes)}
                      </Badge>
                    </Flex>
                    <Text mt={1} fontSize="xs" color={t.mutedColor}>
                      {entry.startDate} {entry.startTime} - {entry.endDate} {entry.endTime}
                    </Text>
                    {entry.notes ? (
                      <Text mt={2} fontSize="sm" color={t.bodyColor} whiteSpace="pre-wrap" overflowWrap="anywhere">
                        {entry.notes}
                      </Text>
                    ) : null}
                  </Box>
                ))
              ) : (
                <Box
                  bg={t.subtleSurfaceBg}
                  borderWidth="1px"
                  borderColor={t.subtleBorderColor}
                  borderRadius="14px"
                  p={4}
                  textAlign="center"
                >
                  <Text fontSize="sm" color={t.mutedColor}>
                    No work entries recorded for this date.
                  </Text>
                </Box>
              )}
            </Stack>

            {data.timesheet?.currentSubmission ? (
              <Button alignSelf="start" borderRadius="full" colorScheme="blue" onClick={() => setSubmission(true)}>
                Approval details
              </Button>
            ) : null}
          </Stack>
        ) : null}
      </DashboardDrawer>
      {submission && data?.timesheet?.currentSubmission ? (
        <TimesheetReviewDrawer
          submissionId={data.timesheet.currentSubmission}
          onClose={() => setSubmission(false)}
          onChanged={() => {
            setRevision((r) => r + 1);
            onChanged();
          }}
        />
      ) : null}
    </>
  );
}
