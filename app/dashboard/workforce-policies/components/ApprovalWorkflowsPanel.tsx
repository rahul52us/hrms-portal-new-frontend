"use client";
import { formatPolicyDate } from "@/app/config/utils/policyDates";

import {
  Badge,
  Box,
  Button,
  Center,
  HStack,
  Skeleton,
  Stack,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
} from "@chakra-ui/react";
import { ApprovalWorkflowItem, ApprovalWorkflowVersion, workforcePolicyStore } from "@/app/store/workforcePolicyStore/workforcePolicyStore";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { formatApprovalRequestType } from "./approvalWorkflowLabels";

type Props = {
  canManage: boolean;
  borderColor: string;
  muted: string;
  tableHeadBg: string;
  viewMode?: "table" | "compact";
  onEdit: (
    mode: "create" | "edit_draft" | "new_version",
    workflow?: ApprovalWorkflowItem | null,
    version?: ApprovalWorkflowVersion | null
  ) => void;
  onHistory: (workflow: ApprovalWorkflowItem) => void;
};

export default function ApprovalWorkflowsPanel({ canManage, borderColor, muted, tableHeadBg, viewMode = "table", onEdit, onHistory }: Props) {
  const t = useWorkspaceV2Tokens();
  const items = workforcePolicyStore.approvalWorkflows;
  if (workforcePolicyStore.catalogIsLoading("approvalWorkflows")) {
    return <Stack p={4} spacing={3}><Skeleton h="56px" borderRadius="12px" /><Skeleton h="56px" borderRadius="12px" /><Skeleton h="56px" borderRadius="12px" /></Stack>;
  }
  if (!items.length) {
    return (
      <Box p={{ base: 4, md: 6 }}>
        <Center borderWidth="1px" borderStyle="dashed" borderColor={t.borderColor} borderRadius="16px" py={12} bg={t.subtleSurfaceBg}>
          <Stack align="center" spacing={3}>
            <Text color={t.mutedColor} fontWeight="600">No approval workflows found.</Text>
            {canManage ? <Button size="sm" borderRadius="full" px={5} bg={t.accentHex} color="white" onClick={() => onEdit("create")}>Create first workflow</Button> : null}
          </Stack>
        </Center>
      </Box>
    );
  }

  return (
    <>
      {viewMode === "table" && (
        <TableContainer display={{ base: "none", lg: "block" }} overflowX="auto">
          <Table size="sm">
            <Thead bg={t.tableHeadBg}><Tr><Th>Workflow</Th><Th>Request types</Th><Th>Published flow</Th><Th>Status</Th><Th textAlign="right">Actions</Th></Tr></Thead>
            <Tbody>
              {items.map((item) => {
                const published = item.effectivePublishedVersion || item.latestPublishedVersion;
                return (
                  <Tr key={item._id} _hover={{ bg: t.hoverSurfaceBg }}>
                    <Td><Text fontWeight="700" color={t.headingColor}>{item.name}</Text><Text fontSize="xs" color={t.mutedColor}>{item.code}</Text></Td>
                    <Td><HStack spacing={1} flexWrap="wrap">{item.applicableTo.map((type) => <Badge key={type} borderRadius="full" px={2} colorScheme="blue" textTransform="none">{formatApprovalRequestType(type)}</Badge>)}</HStack></Td>
                    <Td>
                      {published ? (
                        <><Text fontWeight="600" fontSize="sm">v{published.versionNumber}</Text><Text fontSize="xs" color={t.mutedColor}>{published.autoApprove ? "Automatic approval" : `${published.steps.length} approval level${published.steps.length === 1 ? "" : "s"}`}</Text><Text fontSize="xs" color={t.mutedColor}>{published.effectiveFrom ? `Effective ${formatPolicyDate(published.effectiveFrom)}` : "Effective from publication"}</Text></>
                      ) : <Badge borderRadius="full" px={2} colorScheme="orange">Draft only</Badge>}
                      {item.draftVersion ? <Badge ml={2} borderRadius="full" px={2} colorScheme="yellow">Draft v{item.draftVersion.versionNumber}</Badge> : null}
                    </Td>
                    <Td><Badge borderRadius="full" px={2.5} colorScheme={item.status === "active" ? "green" : "gray"}>{item.status}</Badge></Td>
                    <Td><HStack justify="flex-end" spacing={1.5}>
                      <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} onClick={() => onHistory(item)}>History</Button>
                      {canManage && item.status === "active" ? item.draftVersion ? (
                        <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} onClick={() => onEdit("edit_draft", item, item.draftVersion)}>Edit draft</Button>
                      ) : (
                        <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} onClick={() => onEdit("new_version", item, item.latestPublishedVersion || published || null)}>New version</Button>
                      ) : null}
                    </HStack></Td>
                  </Tr>
                );
              })}
            </Tbody>
          </Table>
        </TableContainer>
      )}
      <Stack display={{ base: "flex", lg: viewMode === "compact" ? "flex" : "none" }} spacing={2.5} p={{ base: 3, md: 4 }}>
        {items.map((item) => (
          <Box key={item._id} bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.borderColor} borderLeftWidth="4px" borderLeftColor={item.status === "active" ? "green.400" : "gray.400"} borderRadius="14px" p={3.5}>
            <HStack justify="space-between" align="start"><Box><Text fontWeight="700" fontSize="sm" color={t.headingColor}>{item.name}</Text><Text fontSize="xs" color={t.mutedColor}>{item.code}</Text></Box><Badge borderRadius="full" px={2.5} colorScheme={item.status === "active" ? "green" : "gray"}>{item.status}</Badge></HStack>
            <HStack mt={2.5} spacing={1} flexWrap="wrap">{item.applicableTo.map((type) => <Badge key={type} borderRadius="full" px={2} colorScheme="blue" textTransform="none">{formatApprovalRequestType(type)}</Badge>)}</HStack>
            <Text mt={2.5} fontSize="xs" fontWeight="600" color={t.mutedColor}>{item.effectivePublishedVersion ? `Current v${item.effectivePublishedVersion.versionNumber}` : item.latestPublishedVersion ? `Next published v${item.latestPublishedVersion.versionNumber}` : "No published version"}</Text>
            <HStack mt={3} spacing={2}><Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} onClick={() => onHistory(item)}>History</Button>{canManage && item.status === "active" ? <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} onClick={() => item.draftVersion ? onEdit("edit_draft", item, item.draftVersion) : onEdit("new_version", item, item.latestPublishedVersion || null)}>{item.draftVersion ? "Edit draft" : "New version"}</Button> : null}</HStack>
          </Box>
        ))}
      </Stack>
    </>
  );
}
