"use client";

import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Grid,
  HStack,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  Skeleton,
  Stack,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import {
  PolicyCoverageItem,
  PolicyResourceType,
  ResolvedPolicyResource,
  workforcePolicyStore,
} from "@/app/store/workforcePolicyStore/workforcePolicyStore";
import { observer } from "mobx-react-lite";
import { FormEvent, useEffect, useState } from "react";
import { FiAlertCircle, FiCheckCircle, FiSettings, FiSearch, FiCalendar } from "react-icons/fi";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";

const POLICY_LABELS: Record<PolicyResourceType, string> = {
  attendance_policy: "Attendance policy",
  work_schedule: "Work schedule",
  holiday_calendar: "Holiday calendar",
  leave_policy: "Leave policy",
  remote_work_policy: "WFH policy",
  timesheet_policy: "Timesheet policy",
};

const getLocalDateValue = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const resolvedLabel = (resolved: ResolvedPolicyResource | null) => {
  if (!resolved) return null;
  const resource = typeof resolved.assignment.resource === "object"
    ? resolved.assignment.resource
    : null;
  const scopeName = resolved.assignment.scopeNameSnapshot;
  const scope = resolved.assignment.scopeType === "company"
    ? "Company wide"
    : scopeName || resolved.assignment.scopeType;

  return {
    name: resource?.name || "Policy configuration",
    version: resolved.version.versionNumber,
    scope,
    detail:
      resolved.version.rules && !Array.isArray(resolved.version.rules) && "defaultWorkMode" in resolved.version.rules
        ? (resolved.version.rules as any).defaultWorkMode === "remote"
          ? "Permanent WFH"
          : "Office"
        : "",
  };
};

const CoverageValue = ({
  label,
  resolved,
  muted,
}: {
  label: string;
  resolved: ResolvedPolicyResource | null;
  muted: string;
}) => {
  const value = resolvedLabel(resolved);
  const assignedIconBg = useColorModeValue("green.50", "green.900");
  const assignedIconColor = useColorModeValue("green.600", "green.200");
  const missingIconBg = useColorModeValue("red.100", "red.900");
  const missingIconColor = useColorModeValue("red.600", "red.200");
  const missingTextColor = useColorModeValue("red.700", "red.200");

  return (
    <Box minW={0}>
      <Text
        display={{ base: "block", lg: "none" }}
        mb={2}
        fontSize="xs"
        fontWeight="700"
        color={muted}
        textTransform="uppercase"
      >
        {label}
      </Text>
      {value ? (
        <HStack align="start" spacing={2.5}>
          <Flex
            align="center"
            justify="center"
            flexShrink={0}
            boxSize="28px"
            borderRadius="full"
            bg={assignedIconBg}
            color={assignedIconColor}
          >
            <Icon as={FiCheckCircle} boxSize={4} />
          </Flex>
          <Box minW={0}>
            <Text fontSize="sm" fontWeight="700" noOfLines={2}>{value.name}</Text>
            <Text mt={0.5} fontSize="xs" color={muted}>
              Version {value.version} | {value.scope}
            </Text>
            {value.detail ? <Text mt={0.5} fontSize="xs" color={muted}>{value.detail}</Text> : null}
          </Box>
        </HStack>
      ) : (
        <HStack align="start" spacing={2.5}>
          <Flex
            align="center"
            justify="center"
            flexShrink={0}
            boxSize="28px"
            borderRadius="full"
            bg={missingIconBg}
            color={missingIconColor}
          >
            <Icon as={FiAlertCircle} boxSize={4} />
          </Flex>
          <Box>
            <Text fontSize="sm" fontWeight="700" color={missingTextColor}>Not assigned</Text>
            <Text mt={0.5} fontSize="xs" color={muted}>{label} is missing</Text>
          </Box>
        </HStack>
      )}
    </Box>
  );
};

const missingLabel = (missing: PolicyResourceType[]) =>
  missing.map((type) => POLICY_LABELS[type]).join(", ");

const EmployeeCoverageRow = ({
  item,
  borderColor,
  muted,
  timesheetOnly = false,
}: {
  item: PolicyCoverageItem;
  borderColor: string;
  muted: string;
  timesheetOnly?: boolean;
}) => {
  const missingCount = item.missing.length;
  const employeeMeta = [item.employee.code, item.employee.username].filter(Boolean).join(" | ");
  const missingBg = useColorModeValue("red.50", "rgba(229, 62, 62, 0.1)");
  const warningBg = useColorModeValue("orange.50", "rgba(221, 107, 32, 0.1)");

  return (
    <Grid
      minW={{ base: 0, lg: timesheetOnly ? "0" : "1050px" }}
      templateColumns={{
        base: "minmax(0, 1fr)",
        lg: timesheetOnly ? "minmax(190px, 1fr) minmax(165px, 1fr) minmax(135px, 0.75fr)" : "minmax(190px, 1.1fr) repeat(5, minmax(165px, 1fr)) minmax(135px, 0.75fr)",
      }}
      borderTopWidth="1px"
      borderColor={borderColor}
      _hover={{ bg: useColorModeValue("gray.50", "whiteAlpha.50") }}
      transition="background 0.2s"
    >
      <Flex p={4} minW={0} align="start" justify="space-between" gap={3}>
        <Box minW={0}>
          <Text fontWeight="800" noOfLines={1}>{item.employee.name || item.employee.username}</Text>
          <Text mt={0.5} fontSize="xs" color={muted} noOfLines={1}>{employeeMeta || "No employee code"}</Text>
        </Box>
        <Badge
          display={{ base: "inline-flex", lg: "none" }}
          flexShrink={0}
          colorScheme={item.complete ? "green" : "orange"}
          borderRadius="full"
          px={2.5}
          py={1}
          textTransform="none"
        >
          {item.complete ? "Ready" : `${missingCount} missing`}
        </Badge>
      </Flex>

      {(timesheetOnly ? [{ label: POLICY_LABELS.timesheet_policy, resolved: item.timesheetPolicy }] : [
        { label: POLICY_LABELS.attendance_policy, resolved: item.attendancePolicy },
        { label: POLICY_LABELS.work_schedule, resolved: item.workSchedule },
        { label: POLICY_LABELS.holiday_calendar, resolved: item.holidayCalendar },
        { label: POLICY_LABELS.leave_policy, resolved: item.leavePolicy },
        { label: POLICY_LABELS.remote_work_policy, resolved: item.remoteWorkPolicy },
      ]).map(({ label, resolved }) => (
        <Box
          key={label}
          p={4}
          minW={0}
          borderTopWidth={{ base: "1px", lg: "0" }}
          borderLeftWidth={{ base: "0", lg: "1px" }}
          borderColor={borderColor}
          bg={!resolved ? missingBg : "transparent"}
          transition="background 0.2s"
        >
          <CoverageValue label={label} resolved={resolved} muted={muted} />
        </Box>
      ))}

      <Flex
        display={{ base: "none", lg: "flex" }}
        p={4}
        minW={0}
        direction="column"
        align="start"
        borderLeftWidth="1px"
        borderColor={borderColor}
        bg={item.complete ? "transparent" : warningBg}
      >
        <Badge
          colorScheme={item.complete ? "green" : "orange"}
          borderRadius="full"
          px={2.5}
          py={1}
          textTransform="none"
        >
          {item.complete ? "Ready" : `${missingCount} ${missingCount === 1 ? "policy" : "policies"} missing`}
        </Badge>
        <Text mt={2} fontSize="xs" color={muted} noOfLines={2}>
          {item.complete ? "All policies assigned" : missingLabel(item.missing)}
        </Text>
      </Flex>
    </Grid>
  );
};

const PolicyCoveragePanel = observer(({
  companyId,
  borderColor,
  muted,
  onManageAssignments,
  timesheetOnly = false,
}: {
  companyId: string;
  borderColor: string;
  muted: string;
  onManageAssignments: () => void;
  timesheetOnly?: boolean;
}) => {
  const [asOfDate, setAsOfDate] = useState(getLocalDateValue());
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!companyId || !asOfDate) return;
    workforcePolicyStore
      .fetchCoverage(companyId, { at: asOfDate, page, limit: 20, search: appliedSearch, ...(timesheetOnly ? { resourceType: "timesheet_policy" as const } : {}) })
      .catch(() => undefined);
  }, [appliedSearch, asOfDate, companyId, page, timesheetOnly]);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(search.trim());
  };
  const t = useWorkspaceV2Tokens();
  const pagination = workforcePolicyStore.coveragePagination;
  const summary = workforcePolicyStore.coverageSummary;
  const tableHeadBg = t.tableHeadBg;
  const surface = t.subtleSurfaceBg;

  return (
    <Stack spacing={4}>
      <Flex justify="space-between" align={{ base: "start", lg: "end" }} direction={{ base: "column", lg: "row" }} gap={3}>
        <Box>
          <Text fontWeight="800" fontSize="md" color={t.headingColor}>Coverage result</Text>
          <Text mt={0.5} fontSize="xs" color={t.mutedColor}>
            {timesheetOnly ? "Timesheet policies effective on the selected date." : "Checks attendance, schedule, holiday, leave, and WFH policies effective on the selected date."}
          </Text>
        </Box>
        <Flex as="form" onSubmit={submitSearch} align="center" gap={2} w={{ base: "full", lg: "auto" }} flexWrap="wrap">
          <Input
            type="date"
            size="sm"
            h="34px"
            w={{ base: "full", sm: "155px" }}
            value={asOfDate}
            onChange={(e) => { setAsOfDate(e.target.value); setPage(1); }}
            borderRadius="full"
            borderColor={t.borderColor}
            bg={surface}
          />
          <InputGroup size="sm" w={{ base: "full", sm: "240px" }}>
            <InputLeftElement pointerEvents="none" h="34px" color={t.mutedColor}><FiSearch /></InputLeftElement>
            <Input h="34px" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search employee..." borderRadius="full" borderColor={t.borderColor} bg={surface} />
          </InputGroup>
          <Button size="sm" h="34px" type="submit" borderRadius="full" bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} px={5}>Search</Button>
        </Flex>
      </Flex>

      <Flex justify="space-between" align="center" direction={{ base: "column", sm: "row" }} gap={3}>
         <HStack spacing={2} flexWrap="wrap">
            <Badge borderRadius="full" px={3} py={1} colorScheme="gray" textTransform="none">{summary.employeesOnPage} checked</Badge>
            <Badge borderRadius="full" px={3} py={1} colorScheme="green" textTransform="none">{summary.completeOnPage} ready</Badge>
            <Badge borderRadius="full" px={3} py={1} colorScheme="orange" textTransform="none">{summary.incompleteOnPage} need setup</Badge>
         </HStack>
         <Button size="xs" h="32px" variant="outline" borderColor={t.borderColor} leftIcon={<FiSettings />} onClick={onManageAssignments} borderRadius="full" px={4}>
           Manage assignments
         </Button>
      </Flex>

      {workforcePolicyStore.coverageError ? (
        <Alert status="error" borderRadius="12px"><AlertIcon /><AlertDescription>{workforcePolicyStore.coverageError}</AlertDescription></Alert>
      ) : null}

      {workforcePolicyStore.coverageLoading ? (
        <Stack spacing={2.5}><Skeleton h="84px" borderRadius="14px" /><Skeleton h="84px" borderRadius="14px" /></Stack>
      ) : workforcePolicyStore.coverageError ? null : workforcePolicyStore.coverageItems.length === 0 ? (
        <Box borderWidth="1px" borderStyle="dashed" borderColor={t.borderColor} bg={t.subtleSurfaceBg} borderRadius="16px" py={12} textAlign="center">
          <Text color={t.mutedColor} fontWeight="600">No employees match this search.</Text>
        </Box>
      ) : (
        <Box borderWidth="1px" borderColor={t.borderColor} borderRadius="16px" overflowX="auto">
          <Grid
            display={{ base: "none", lg: "grid" }}
            minW={timesheetOnly ? "0" : "1050px"}
            templateColumns={timesheetOnly ? "minmax(190px, 1fr) minmax(165px, 1fr) minmax(135px, 0.75fr)" : "minmax(190px, 1.1fr) repeat(5, minmax(165px, 1fr)) minmax(135px, 0.75fr)"}
            bg={tableHeadBg}
          >
            {(timesheetOnly ? ["Employee", "Timesheet policy", "Status"] : ["Employee", "Attendance policy", "Work schedule", "Holiday calendar", "Leave policy", "WFH policy", "Status"]).map((label, index) => (
              <Box key={label} px={4} py={3} borderLeftWidth={index === 0 ? "0" : "1px"} borderColor={t.borderColor}>
                <Text fontSize="xs" fontWeight="800" color={t.mutedColor} textTransform="uppercase">{label}</Text>
              </Box>
            ))}
          </Grid>
          {workforcePolicyStore.coverageItems.map((item) => (
            <EmployeeCoverageRow key={item.employee._id} item={item} borderColor={t.borderColor} muted={t.mutedColor} timesheetOnly={timesheetOnly} />
          ))}
        </Box>
      )}

      <Flex justify="space-between" align="center" gap={3} pt={2} borderTopWidth="1px" borderColor={t.borderColor}>
        <Text fontSize="xs" fontWeight="600" color={t.mutedColor}>{pagination.total} employees</Text>
        <HStack spacing={2}>
          <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} isDisabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</Button>
          <Text fontSize="xs" fontWeight="700" color={t.mutedColor}>{page} / {pagination.totalPages}</Text>
          <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} isDisabled={page >= pagination.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button>
        </HStack>
      </Flex>
    </Stack>
  );
});

export default PolicyCoveragePanel;
