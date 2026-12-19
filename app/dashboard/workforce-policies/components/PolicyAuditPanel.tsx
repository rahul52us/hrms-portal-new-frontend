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
  HStack,
  Input,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react";
import { workforcePolicyStore } from "@/app/store/workforcePolicyStore/workforcePolicyStore";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";

const formatLabel = (value: string) =>
  String(value || "activity")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatDateTime = (value?: string) => {
  if (!value) return "--";
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const PolicyAuditPanel = observer(({
  companyId,
  borderColor,
  muted,
}: {
  companyId: string;
  borderColor: string;
  muted: string;
}) => {
  const t = useWorkspaceV2Tokens();
  const [entityType, setEntityType] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [reload, setReload] = useState(0);
  const [page, setPage] = useState(1);
  const dateError = fromDate && toDate && fromDate > toDate ? "From date must be on or before To date." : "";
  const searchPending = searchInput.trim() !== search;
  const hasFilters = Boolean(entityType || searchInput.trim() || fromDate || toDate);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!companyId || dateError || searchPending) return;
    workforcePolicyStore
      .fetchAudit(companyId, { page, limit: 20, entityType, search: search || undefined, fromDate: fromDate || undefined, toDate: toDate || undefined, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" })
      .catch(() => undefined);
  }, [companyId, entityType, page, search, fromDate, toDate, dateError, searchPending, reload]);

  const clearFilters = () => {
    setEntityType(""); setSearchInput(""); setSearch(""); setFromDate(""); setToDate(""); setPage(1);
  };

  const pagination = workforcePolicyStore.auditPagination;

  return (
    <Stack spacing={4}>
      <SimpleGrid columns={{ base: 1, md: 2, xl: 4 }} spacing={3}>
        <FormControl minW={0}>
          <FormLabel fontSize="xs" fontWeight="700" color={t.mutedColor} htmlFor="policy-audit-search">Search</FormLabel>
          <Input id="policy-audit-search" size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} type="search" placeholder="Person or reason" maxLength={100} value={searchInput} onChange={(event) => { setSearchInput(event.target.value); setPage(1); }} />
        </FormControl>
        <FormControl minW={0}>
          <FormLabel fontSize="xs" fontWeight="700" color={t.mutedColor} htmlFor="policy-audit-entity">Entity type</FormLabel>
          <Select
            id="policy-audit-entity"
            size="sm"
            h="34px"
            borderRadius="full"
            bg={t.subtleSurfaceBg}
            borderColor={t.borderColor}
            value={entityType}
            onChange={(event) => { setEntityType(event.target.value); setPage(1); }}
            aria-label="Filter audit entity"
          >
            <option value="">All activity</option>
            <option value="attendance_policy">Attendance policies</option>
            <option value="attendance_version">Attendance versions</option>
            <option value="work_schedule">Work schedules</option>
            <option value="work_schedule_version">Schedule versions</option>
            <option value="holiday_calendar">Holiday calendars</option>
            <option value="holiday_version">Holiday versions</option>
            <option value="leave_type">Leave types</option>
            <option value="leave_policy">Leave policies</option>
            <option value="remote_work_policy">WFH policies</option>
            <option value="timesheet_policy">Timesheet policies</option>
            <option value="timesheet_version">Timesheet policy versions</option>
            <option value="remote_work_version">WFH policy versions</option>
            <option value="leave_version">Leave versions</option>
            <option value="approval_workflow">Approval workflows</option>
            <option value="approval_workflow_version">Approval workflow versions</option>
            <option value="assignment">Assignments</option>
          </Select>
        </FormControl>
        <FormControl minW={0}>
          <FormLabel fontSize="xs" fontWeight="700" color={t.mutedColor} htmlFor="policy-audit-from">From date</FormLabel>
          <Input id="policy-audit-from" size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} type="date" max={toDate || undefined} value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(1); }} />
        </FormControl>
        <FormControl minW={0} isInvalid={Boolean(dateError)}>
          <FormLabel fontSize="xs" fontWeight="700" color={t.mutedColor} htmlFor="policy-audit-to">To date</FormLabel>
          <Input id="policy-audit-to" size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} type="date" min={fromDate || undefined} value={toDate} onChange={(event) => { setToDate(event.target.value); setPage(1); }} />
        </FormControl>
      </SimpleGrid>
      <Flex justify="flex-end"><Button size="xs" variant="ghost" borderRadius="full" isDisabled={!hasFilters} onClick={clearFilters}>Clear filters</Button></Flex>

      {dateError ? <Alert status="error" borderRadius="12px"><AlertIcon /><AlertDescription>{dateError}</AlertDescription></Alert> : null}

      {!dateError && !searchPending && workforcePolicyStore.auditError ? (
        <Alert status="error" borderRadius="12px"><AlertIcon /><AlertDescription flex="1">{workforcePolicyStore.auditError}</AlertDescription><Button size="sm" borderRadius="full" onClick={() => setReload((value) => value + 1)}>Retry</Button></Alert>
      ) : null}

      {dateError ? null : workforcePolicyStore.auditLoading || searchPending ? (
        <Stack spacing={2.5}><Skeleton h="68px" borderRadius="14px" /><Skeleton h="68px" borderRadius="14px" /><Skeleton h="68px" borderRadius="14px" /></Stack>
      ) : workforcePolicyStore.auditError ? null : workforcePolicyStore.auditLogs.length === 0 ? (
        <Box borderWidth="1px" borderStyle="dashed" borderColor={t.borderColor} bg={t.subtleSurfaceBg} borderRadius="16px" py={12} textAlign="center">
          <Text color={t.mutedColor} fontWeight="600">{hasFilters ? "No activity matches your filters." : "No policy activity has been recorded."}</Text>
        </Box>
      ) : (
        <Stack spacing={2.5}>
          {workforcePolicyStore.auditLogs.map((log) => {
            const actor = log.actor?.name || log.actor?.username || "System";
            const detailText = [
              log.details?.scopeType ? `Scope: ${log.details.scopeType}` : "",
              log.details?.versionNumber ? `Version: ${log.details.versionNumber}` : "",
              log.details?.reason || log.details?.cancellationReason || log.details?.endReason || log.details?.archiveReason || log.details?.after?.cancellationReason || log.details?.changeReason || log.details?.after?.changeReason || "",
            ].filter(Boolean).join(" | ");
            return (
              <Flex
                key={log._id}
                direction={{ base: "column", md: "row" }}
                justify="space-between"
                gap={3}
                p={3.5}
                borderRadius="14px"
                bg={t.subtleSurfaceBg}
                borderWidth="1px"
                borderColor={t.borderColor}
              >
                <Box minW={0} overflowWrap="anywhere">
                  <HStack flexWrap="wrap" spacing={2}>
                    <Text fontWeight="700" fontSize="sm" color={t.headingColor}>{formatLabel(log.action)}</Text>
                    <Badge borderRadius="full" px={2} colorScheme="blue">{formatLabel(log.entityType)}</Badge>
                  </HStack>
                  <Text mt={1} fontSize="xs" color={t.mutedColor}>{actor}{log.actor?.code ? ` (${log.actor.code})` : ""}</Text>
                  {detailText ? <Text mt={1.5} fontSize="xs" color={t.headingColor}>{detailText}</Text> : null}
                </Box>
                <Text fontSize="xs" color={t.mutedColor} whiteSpace="nowrap">{formatDateTime(log.createdAt)}</Text>
              </Flex>
            );
          })}
        </Stack>
      )}

      <Flex justify="space-between" align="center" gap={3} wrap="wrap" pt={2} borderTopWidth="1px" borderColor={t.borderColor}>
        <Text fontSize="xs" fontWeight="600" color={t.mutedColor}>{dateError ? "--" : workforcePolicyStore.auditLoading || searchPending ? "Loading events..." : `${pagination.total} events`}</Text>
        <HStack spacing={2}>
          <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} isDisabled={page <= 1 || Boolean(dateError) || searchPending || workforcePolicyStore.auditLoading} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</Button>
          <Text fontSize="xs" fontWeight="700" color={t.mutedColor}>{page} / {pagination.totalPages}</Text>
          <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} isDisabled={page >= pagination.totalPages || Boolean(dateError) || searchPending || workforcePolicyStore.auditLoading} onClick={() => setPage((value) => value + 1)}>Next</Button>
        </HStack>
      </Flex>
    </Stack>
  );
});

export default PolicyAuditPanel;
