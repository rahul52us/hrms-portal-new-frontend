"use client";
import { formatPolicyDate } from "@/app/config/utils/policyDates";

import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react";
import {
  WorkforcePolicyAssignment,
  workforcePolicyStore,
} from "@/app/store/workforcePolicyStore/workforcePolicyStore";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";

const formatDate = (value?: string | null) => {
  return formatPolicyDate(value, "Open ended");
};

const getResourceName = (assignment: WorkforcePolicyAssignment) =>
  assignment.resource && typeof assignment.resource === "object"
    ? assignment.resource.name
    : assignment.resource ? "Policy configuration" : "Configuration unavailable";

const getResourceTypeLabel = (type: string) => {
  if (type === "attendance_policy") return "Attendance";
  if (type === "work_schedule") return "Schedule";
  if (type === "holiday_calendar") return "Holiday";
  if (type === "remote_work_policy") return "WFH";
  if (type === "timesheet_policy") return "Timesheet";
  return "Leave";
};

const PolicyAssignmentsPanel = observer(({
  companyId,
  canManage,
  borderColor,
  muted,
  onEndAssignment,
  lockedResourceType,
  refreshKey = 0,
}: {
  companyId: string;
  canManage: boolean;
  borderColor: string;
  muted: string;
  onEndAssignment: (assignment: WorkforcePolicyAssignment) => void;
  lockedResourceType?: string;
  refreshKey?: number;
}) => {
  const t = useWorkspaceV2Tokens();
  const [resourceType, setResourceType] = useState(lockedResourceType || "");
  const [scopeType, setScopeType] = useState("");
  const [state, setState] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!companyId) return;
    setError(null);
    workforcePolicyStore
      .fetchAssignments(companyId, {
        page,
        limit: 20,
        resourceType,
        scopeType,
        state,
      })
      .catch((requestError: any) => setError(requestError?.message || "Failed to load assignments"));
  }, [companyId, page, resourceType, scopeType, state, refreshKey]);

  useEffect(() => {
    setResourceType(lockedResourceType || "");
    setPage(1);
  }, [lockedResourceType]);

  const pagination = workforcePolicyStore.assignmentsPagination;

  return (
    <Stack spacing={4}>
      <SimpleGrid columns={{ base: 1, md: 3 }} spacing={3}>
        {lockedResourceType ? (
          <Box borderWidth="1px" borderColor={t.borderColor} bg={t.subtleSurfaceBg} borderRadius="full" px={3.5} py={1.5} fontSize="sm" fontWeight="600">
            {getResourceTypeLabel(lockedResourceType)} policies
          </Box>
        ) : (
          <Select
            size="sm"
            h="34px"
            borderRadius="full"
            bg={t.subtleSurfaceBg}
            borderColor={t.borderColor}
            value={resourceType}
            onChange={(event) => { setResourceType(event.target.value); setPage(1); }}
            aria-label="Filter assignment category"
          >
            <option value="">All categories</option>
            <option value="attendance_policy">Attendance policies</option>
            <option value="work_schedule">Work schedules</option>
            <option value="holiday_calendar">Holiday calendars</option>
            <option value="leave_policy">Leave policies</option>
            <option value="remote_work_policy">WFH policies</option>
            <option value="timesheet_policy">Timesheet policies</option>
          </Select>
        )}
        <Select
          size="sm"
          h="34px"
          borderRadius="full"
          bg={t.subtleSurfaceBg}
          borderColor={t.borderColor}
          value={scopeType}
          onChange={(event) => { setScopeType(event.target.value); setPage(1); }}
          aria-label="Filter assignment scope"
        >
          <option value="">All scopes</option>
          <option value="company">Company</option>
          <option value="location">Location</option>
          <option value="department">Department</option>
          <option value="team">Team</option>
          <option value="employee">Employee</option>
        </Select>
        <Select
          size="sm"
          h="34px"
          borderRadius="full"
          bg={t.subtleSurfaceBg}
          borderColor={t.borderColor}
          value={state}
          onChange={(event) => { setState(event.target.value); setPage(1); }}
          aria-label="Filter assignment status"
        >
          <option value="">All states</option>
          <option value="active">Active</option>
          <option value="scheduled">Scheduled</option>
          <option value="ended">Ended</option>
        </Select>
      </SimpleGrid>

      {error ? (
        <Alert status="error" borderRadius="12px"><AlertIcon /><AlertDescription>{error}</AlertDescription></Alert>
      ) : null}

      {workforcePolicyStore.assignmentsLoading ? (
        <Stack spacing={2.5}><Skeleton h="72px" borderRadius="14px" /><Skeleton h="72px" borderRadius="14px" /></Stack>
      ) : workforcePolicyStore.assignments.length === 0 ? (
        <Box borderWidth="1px" borderStyle="dashed" borderColor={t.borderColor} bg={t.subtleSurfaceBg} borderRadius="16px" py={12} textAlign="center">
          <Text color={t.mutedColor} fontWeight="600">No assignments match these filters.</Text>
        </Box>
      ) : (
        <Stack spacing={2.5}>
          {workforcePolicyStore.assignments.map((assignment) => {
            const createdBy = typeof assignment.createdBy === "object"
              ? assignment.createdBy?.name || assignment.createdBy?.username
              : "";
            const endedBy = typeof assignment.endedBy === "object"
              ? assignment.endedBy?.name || assignment.endedBy?.username
              : "";
            return (
              <Flex
                key={assignment._id}
                direction={{ base: "column", md: "row" }}
                justify="space-between"
                gap={3}
                p={3.5}
                borderRadius="14px"
                bg={t.subtleSurfaceBg}
                borderWidth="1px"
                borderColor={t.borderColor}
                borderLeftWidth="4px"
                borderLeftColor={assignment.state === "active" ? "green.400" : assignment.state === "scheduled" ? "orange.400" : "gray.400"}
              >
                <Box minW={0}>
                  <HStack flexWrap="wrap" spacing={2}>
                    <Text fontWeight="700" fontSize="sm" color={t.headingColor}>{getResourceName(assignment)}</Text>
                    <Badge borderRadius="full" px={2} colorScheme={assignment.resourceType === "attendance_policy" ? "blue" : assignment.resourceType === "work_schedule" ? "cyan" : assignment.resourceType === "holiday_calendar" ? "purple" : assignment.resourceType === "remote_work_policy" ? "orange" : "green"}>
                      {getResourceTypeLabel(assignment.resourceType)}
                    </Badge>
                    <Badge borderRadius="full" px={2} colorScheme={assignment.state === "active" ? "green" : assignment.state === "scheduled" ? "orange" : "gray"}>
                      {assignment.state}
                    </Badge>
                  </HStack>
                  <Text mt={1} fontSize="xs" color={t.mutedColor}>
                    {assignment.scopeType}: {assignment.scopeNameSnapshot}
                  </Text>
                  <Text mt={0.5} fontSize="xs" color={t.mutedColor}>
                    {formatDate(assignment.effectiveFrom)} to {formatDate(assignment.effectiveTo)}
                    {createdBy ? ` · Assigned by ${createdBy}` : ""}
                  </Text>
                  <Text mt={1.5} fontSize="xs" color={t.headingColor}>{assignment.changeReason}</Text>
                  {!assignment.resource ? <Text mt={1} fontSize="xs" color={t.mutedColor}>The linked configuration no longer exists. End this assignment and assign a published replacement.</Text> : null}
                  {assignment.endReason ? (
                    <Text mt={1} fontSize="xs" color={t.mutedColor}>
                      Ended{endedBy ? ` by ${endedBy}` : ""}: {assignment.endReason}
                    </Text>
                  ) : null}
                </Box>
                {canManage && assignment.state !== "ended" ? (
                  <Button
                    size="xs"
                    variant="outline"
                    borderRadius="full"
                    colorScheme="orange"
                    flexShrink={0}
                    alignSelf={{ base: "stretch", md: "center" }}
                    onClick={() => onEndAssignment(assignment)}
                  >
                    End assignment
                  </Button>
                ) : null}
              </Flex>
            );
          })}
        </Stack>
      )}

      <Flex justify="space-between" align="center" gap={3} pt={2} borderTopWidth="1px" borderColor={t.borderColor}>
        <Text fontSize="xs" fontWeight="600" color={t.mutedColor}>
          {pagination.total} assignment{pagination.total === 1 ? "" : "s"}
        </Text>
        <HStack spacing={2}>
          <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} isDisabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</Button>
          <Text fontSize="xs" fontWeight="700" color={t.mutedColor}>{page} / {pagination.totalPages}</Text>
          <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} isDisabled={page >= pagination.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button>
        </HStack>
      </Flex>
    </Stack>
  );
});

export default PolicyAssignmentsPanel;
