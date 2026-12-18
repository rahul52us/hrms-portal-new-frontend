"use client";
import { formatPolicyDate, todayPolicyDate as localDateValue } from "@/app/config/utils/policyDates";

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
  InputGroup,
  InputLeftElement,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { FormEvent, useEffect, useState } from "react";
import { FiSearch, FiSettings } from "react-icons/fi";
import { workforcePolicyStore } from "@/app/store/workforcePolicyStore/workforcePolicyStore";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";

const formatDate = (value?: string | null) => {
  return formatPolicyDate(value, "Open ended");
};

const LeaveCoveragePanel = observer(function LeaveCoveragePanel({
  companyId,
  borderColor,
  muted,
  onManageAssignments,
}: {
  companyId: string;
  borderColor: string;
  muted: string;
  onManageAssignments: () => void;
}) {
  const t = useWorkspaceV2Tokens();
  const [date, setDate] = useState(localDateValue());
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!companyId || !date) return;
    workforcePolicyStore
      .fetchCoverage(companyId, {
        at: date,
        page,
        limit: 20,
        search,
        resourceType: "leave_policy",
      })
      .catch(() => undefined);
  }, [companyId, date, page, search]);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };
  const pagination = workforcePolicyStore.coveragePagination;
  const summary = workforcePolicyStore.coverageSummary;

  return (
    <Stack spacing={4}>
      <Flex direction={{ base: "column", md: "row" }} gap={3} align={{ md: "end" }}>
        <FormControl maxW={{ md: "220px" }}>
          <FormLabel fontSize="xs" fontWeight="700" color={muted} mb={1}>Coverage date</FormLabel>
          <Input size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={borderColor} type="date" value={date} onChange={(event) => { setDate(event.target.value); setPage(1); }} />
        </FormControl>
        <Box as="form" onSubmit={submitSearch} flex="1">
          <FormLabel fontSize="xs" fontWeight="700" color={muted} mb={1}>Find employee</FormLabel>
          <HStack>
            <InputGroup size="sm">
              <InputLeftElement pointerEvents="none" h="34px" color={muted}><FiSearch /></InputLeftElement>
              <Input h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={borderColor} value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Name, username or employee code" />
            </InputGroup>
            <Button type="submit" size="sm" h="34px" borderRadius="full" px={4} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }}>Search</Button>
          </HStack>
        </Box>
      </Flex>

      <Flex p={4} borderWidth="1px" borderColor={borderColor} borderRadius="14px" bg={t.subtleSurfaceBg} direction={{ base: "column", md: "row" }} justify="space-between" gap={3}>
        <Box>
          <Text fontWeight="800" fontSize="sm" color={t.headingColor}>Leave policy coverage</Text>
          <Text mt={0.5} fontSize="xs" color={muted}>Resolves the policy effective for each employee on the selected date.</Text>
        </Box>
        <HStack flexWrap="wrap" spacing={2}>
          <Badge colorScheme="gray" borderRadius="full" px={3} py={1}>{summary.employeesOnPage} checked</Badge>
          <Badge colorScheme="green" borderRadius="full" px={3} py={1}>{summary.completeOnPage} covered</Badge>
          <Badge colorScheme="orange" borderRadius="full" px={3} py={1}>{summary.incompleteOnPage} missing</Badge>
          <Button size="xs" h="30px" borderRadius="full" borderColor={borderColor} bg={t.surfaceBg} variant="outline" leftIcon={<FiSettings />} onClick={onManageAssignments}>Manage assignments</Button>
        </HStack>
      </Flex>

      {workforcePolicyStore.coverageError ? (
        <Alert status="error" borderRadius="12px"><AlertIcon /><AlertDescription>{workforcePolicyStore.coverageError}</AlertDescription></Alert>
      ) : null}

      {workforcePolicyStore.coverageLoading ? (
        <Stack spacing={2.5}><Skeleton h="88px" borderRadius="14px" /><Skeleton h="88px" borderRadius="14px" /></Stack>
      ) : workforcePolicyStore.coverageItems.length === 0 ? (
        <Box borderWidth="1px" borderStyle="dashed" borderColor={borderColor} borderRadius="16px" bg={t.subtleSurfaceBg} py={12} textAlign="center">
          <Text fontWeight="600" color={muted}>No employees match this search.</Text>
        </Box>
      ) : (
        <Stack spacing={2.5}>
          {workforcePolicyStore.coverageItems.map((item) => {
            const resolved = item.leavePolicy;
            const resource = resolved && typeof resolved.assignment.resource === "object"
              ? resolved.assignment.resource
              : null;
            return (
              <Flex key={item.employee._id} p={4} gap={4} borderWidth="1px" borderColor={borderColor} borderLeftWidth="4px" borderLeftColor={resolved ? "green.400" : "orange.400"} borderRadius="14px" bg={t.subtleSurfaceBg} direction={{ base: "column", md: "row" }} justify="space-between">
                <Box minW={0}>
                  <Text fontWeight="800" fontSize="sm" color={t.headingColor}>{item.employee.name || item.employee.username}</Text>
                  <Text fontSize="xs" color={muted}>{[item.employee.code, item.employee.username].filter(Boolean).join(" | ")}</Text>
                </Box>
                {resolved ? (
                  <Flex flex="1" justify={{ md: "space-between" }} direction={{ base: "column", md: "row" }} gap={2} maxW={{ md: "680px" }}>
                    <Box>
                      <Text fontWeight="700" fontSize="sm" color={t.headingColor}>{resource?.name || "Leave policy"}</Text>
                      <Text fontSize="xs" color={muted}>{resource?.code} / version {resolved.version.versionNumber}</Text>
                    </Box>
                    <Box>
                      <Text fontSize="xs" fontWeight="600">Via {resolved.assignment.scopeType}: {resolved.assignment.scopeNameSnapshot}</Text>
                      <Text fontSize="xs" color={muted}>{formatDate(resolved.assignment.effectiveFrom)} to {formatDate(resolved.assignment.effectiveTo)}</Text>
                    </Box>
                    <Badge borderRadius="full" px={2.5} colorScheme="green" alignSelf="start">Covered</Badge>
                  </Flex>
                ) : (
                  <HStack><Text fontSize="xs" color={muted}>No published leave policy assignment applies.</Text><Badge borderRadius="full" px={2.5} colorScheme="orange">Missing</Badge></HStack>
                )}
              </Flex>
            );
          })}
        </Stack>
      )}

      <Flex justify="space-between" align="center" gap={3} pt={1}>
        <Text fontSize="xs" fontWeight="600" color={muted}>{pagination.total} employees</Text>
        <HStack spacing={2}>
          <Button size="xs" borderRadius="full" borderColor={borderColor} variant="outline" isDisabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</Button>
          <Badge borderRadius="full" px={2.5} py={0.5} bg={t.subtleSurfaceBg} color={t.headingColor} borderWidth="1px" borderColor={borderColor}>{page} / {pagination.totalPages}</Badge>
          <Button size="xs" borderRadius="full" borderColor={borderColor} variant="outline" isDisabled={page >= pagination.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button>
        </HStack>
      </Flex>
    </Stack>
  );
});

export default LeaveCoveragePanel;
