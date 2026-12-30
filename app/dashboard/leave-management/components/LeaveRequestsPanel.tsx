"use client";

import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import stores from "@/app/store/stores";
import DocumentDownloadButton from "@/app/component/common/DocumentDownloadButton";
import { MobileSheetHandle, useMobileBottomSheet } from "@/app/component/common/MobileBottomSheet";
import {
  LeaveRequest,
  actOnLeaveRequest,
  fetchLeaveRequests,
  manageLeaveRequestDocuments,
} from "@/app/component/leave/leaveApi";
import {
  Badge,
  Box,
  Button,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  FormControl,
  FormLabel,
  HStack,
  Select,
  Skeleton,
  Stack,
  Text,
  Textarea,
  useDisclosure,
  useToast,
} from "@chakra-ui/react";
import { useCallback, useEffect, useState } from "react";
import { FiCheck, FiEye, FiX } from "react-icons/fi";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";

const color = (status: string) => ({ submitted: "orange", approved: "green", rejected: "red", cancelled: "gray", withdrawn: "gray" }[status] || "gray");
const date = (value: string) => new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`));

export default function LeaveRequestsPanel({ companyId, borderColor, muted }: { companyId: string; borderColor: string; muted: string }) {
  const t = useWorkspaceV2Tokens();
  const toast = useToast();
  const details = useDisclosure();
  const { drawerPlacement, drawerContentProps, sheetBodyProps } = useMobileBottomSheet();
  const canApprove = hasPermission(stores.auth.user, PERMISSION_KEYS.APPROVE_LEAVE_REQUESTS);
  const actorRole = String(stores.auth.user?.role || "").toLowerCase();
  const canManageDocuments = canApprove && ["superadmin", "admin", "hradmin", "hr"].includes(actorRole);
  const actorId = String(stores.auth.user?._id || "");
  const [items, setItems] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState("submitted");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState<LeaveRequest | null>(null);
  const [comment, setComment] = useState("");
  const [documentComment, setDocumentComment] = useState("");
  const canDecideSelected = Boolean(
    selected && canApprove && (
      selected.approvalInstance
        ? (selected.currentApprovers || []).some((item) => String(item?._id || item) === actorId)
        : true
    )
  );
  const selectedCancellation = selected?.cancellationRequest && typeof selected.cancellationRequest === "object"
    ? selected.cancellationRequest
    : null;

  const load = useCallback(async () => {
    if (!companyId) return;
    setLoading(true);
    try {
      const result = await fetchLeaveRequests({ companyId, scope: "company", status: status || undefined, page, limit: 20 });
      setItems(result.items);
      setTotalPages(result.pagination.totalPages || 1);
    } catch (error: any) {
      toast({ title: getApiErrorMessage(error?.response?.data || error, "Could not load leave requests"), status: "error" });
    } finally {
      setLoading(false);
    }
  }, [companyId, page, status, toast]);

  useEffect(() => { load(); }, [load]);

  const open = (request: LeaveRequest) => {
    setSelected(request);
    setComment("");
    setDocumentComment("");
    details.onOpen();
  };

  const actOnDocuments = async (action: "verify" | "waive") => {
    if (!selected) return;
    if (action === "waive" && documentComment.trim().length < 3) {
      toast({ title: "A document waiver reason is required", status: "warning" });
      return;
    }
    setSubmitting(true);
    try {
      const updated = await manageLeaveRequestDocuments(selected._id, action, {
        companyId,
        comment: documentComment.trim() || undefined,
      });
      setSelected(updated);
      setDocumentComment("");
      toast({
        title: action === "verify" ? "Supporting documents verified" : "Document requirement waived",
        status: "success",
      });
      await load();
    } catch (error: any) {
      toast({ title: getApiErrorMessage(error?.response?.data || error), status: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const act = async (action: "approve" | "reject" | "cancel") => {
    if (!selected) return;
    if (["reject", "cancel"].includes(action) && comment.trim().length < 3) {
      toast({ title: `${action === "reject" ? "Rejection" : "Cancellation"} reason is required`, status: "warning" });
      return;
    }
    setSubmitting(true);
    try {
      const updated = await actOnLeaveRequest(selected._id, action, { companyId, comment: comment.trim() || undefined });
      const movedToNextLevel = action === "approve" && updated.status === "submitted";
      toast({ title: movedToNextLevel ? "Approval recorded; request moved to the next level" : `Leave request ${action === "approve" ? "approved" : action === "reject" ? "rejected" : "cancelled"}`, status: "success" });
      details.onClose();
      await load();
    } catch (error: any) {
      toast({ title: getApiErrorMessage(error?.response?.data || error), status: "error", duration: 5000 });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Stack spacing={4}>
      <Flex justify="space-between" direction={{ base: "column", md: "row" }} align={{ md: "center" }} gap={3}>
        <Box>
          <Text fontWeight="800" color={t.headingColor}>Employee leave requests</Text>
          <Text fontSize="xs" color={muted}>Requests are limited to your current company and HR scope.</Text>
        </Box>
        <Select
          size="sm"
          h="34px"
          borderRadius="full"
          bg={t.subtleSurfaceBg}
          borderColor={borderColor}
          w={{ base: "full", md: "210px" }}
          value={status}
          onChange={(event) => { setStatus(event.target.value); setPage(1); }}
        >
          <option value="submitted">Pending approval</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="withdrawn">Withdrawn</option>
          <option value="cancelled">Cancelled</option>
          <option value="">All statuses</option>
        </Select>
      </Flex>

      {loading ? (
        <Stack spacing={2.5}><Skeleton h="92px" borderRadius="14px" /><Skeleton h="92px" borderRadius="14px" /></Stack>
      ) : items.length === 0 ? (
        <Box py={12} textAlign="center" borderWidth="1px" borderStyle="dashed" borderColor={borderColor} borderRadius="16px" bg={t.subtleSurfaceBg}>
          <Text fontWeight="600" color={muted}>No requests match this filter.</Text>
        </Box>
      ) : (
        <Stack spacing={2.5}>
          {items.map((request) => (
            <Flex key={request._id} p={4} direction={{ base: "column", lg: "row" }} justify="space-between" gap={3} borderWidth="1px" borderColor={borderColor} borderLeftWidth="4px" borderLeftColor={`${color(request.status)}.400`} borderRadius="14px" bg={t.subtleSurfaceBg}>
              <Box minW={0}>
                <HStack flexWrap="wrap">
                  <Text fontWeight="800" fontSize="sm" color={t.headingColor}>{request.employee?.name || "Employee"}</Text>
                  <Text fontSize="xs" color={muted}>{request.employee?.code || request.employee?.username}</Text>
                  <Badge borderRadius="full" px={2.5} colorScheme={color(request.status)}>{request.status}</Badge>
                  {request.cancellationStatus && request.cancellationStatus !== "none" ? (
                    <Badge borderRadius="full" px={2} colorScheme={request.cancellationStatus === "submitted" ? "orange" : request.cancellationStatus === "rejected" ? "red" : "gray"}>
                      Cancellation {request.cancellationStatus}
                    </Badge>
                  ) : null}
                  {request.documentRequirementSnapshot?.required ? (
                    <Badge borderRadius="full" px={2} colorScheme={request.documentStatus === "pending" ? "red" : request.documentStatus === "submitted" ? "orange" : "green"}>
                      Document {String(request.documentStatus || "pending").replace(/_/g, " ")}
                    </Badge>
                  ) : null}
                </HStack>
                <Text mt={1} fontSize="sm" fontWeight="600">{request.leaveTypeNameSnapshot} | {date(request.fromDate)}{request.toDate !== request.fromDate ? ` to ${date(request.toDate)}` : ""}</Text>
                <Text mt={1} fontSize="xs" color={muted}>{request.chargedUnits} {request.leaveUnit} charged | {request.reason}</Text>
              </Box>
              <Button size="xs" h="30px" px={3.5} borderRadius="full" borderColor={borderColor} bg={t.surfaceBg} variant="outline" leftIcon={<FiEye />} alignSelf={{ lg: "center" }} onClick={() => open(request)}>Review</Button>
            </Flex>
          ))}
        </Stack>
      )}

      <HStack justify="end" spacing={2}>
        <Button size="xs" borderRadius="full" borderColor={borderColor} variant="outline" isDisabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</Button>
        <Badge borderRadius="full" px={2.5} py={0.5} bg={t.subtleSurfaceBg} color={t.headingColor} borderWidth="1px" borderColor={borderColor}>Page {page} of {totalPages}</Badge>
        <Button size="xs" borderRadius="full" borderColor={borderColor} variant="outline" isDisabled={page >= totalPages || loading} onClick={() => setPage((value) => value + 1)}>Next</Button>
      </HStack>

      <Drawer isOpen={details.isOpen} onClose={details.onClose} placement={drawerPlacement} size="lg">
        <DrawerOverlay backdropFilter="blur(4px)" bg="blackAlpha.600" />
        <DrawerContent {...drawerContentProps}>
          <MobileSheetHandle />
          <DrawerCloseButton top={{ base: 3.5, md: 3 }} right={{ base: 3.5, md: 3 }} />
          <DrawerHeader borderBottomWidth="1px" pt={{ base: 2, md: 4 }}>Leave request</DrawerHeader>
          <DrawerBody py={5} {...sheetBodyProps}>
            {selected ? (
              <Stack spacing={5}>
                <Box>
                  <HStack><Text fontSize="lg" fontWeight="800">{selected.employee?.name}</Text><Badge colorScheme={color(selected.status)}>{selected.status}</Badge></HStack>
                  <Text color={muted} fontSize="sm">{selected.employee?.code || selected.employee?.username}</Text>
                </Box>
                <Box borderWidth="1px" borderColor={borderColor} borderRadius="md" p={4}>
                  <Text fontWeight="800">{selected.leaveTypeNameSnapshot} ({selected.leaveTypeCodeSnapshot})</Text>
                  <Text mt={1}>{date(selected.fromDate)}{selected.toDate !== selected.fromDate ? ` to ${date(selected.toDate)}` : ""}</Text>
                  <Text mt={1} color={muted} fontSize="sm">{selected.chargedUnits} {selected.leaveUnit} charged</Text>
                </Box>
                <Box><Text fontSize="sm" color={muted}>Reason</Text><Text>{selected.reason}</Text></Box>
                {selected.cancellationStatus && selected.cancellationStatus !== "none" ? (
                  <Box borderWidth="1px" borderColor={borderColor} borderRadius="md" p={4}>
                    <HStack justify="space-between"><Text fontWeight="800">Cancellation request</Text><Badge colorScheme={selected.cancellationStatus === "submitted" ? "orange" : selected.cancellationStatus === "rejected" ? "red" : "gray"}>{selected.cancellationStatus}</Badge></HStack>
                    {selectedCancellation?.reason ? <Text mt={2}>{selectedCancellation.reason}</Text> : null}
                    {selectedCancellation?.currentApprovers?.length ? <Text mt={2} fontSize="xs" color={muted}>Awaiting {selectedCancellation.currentApprovers.map((item: any) => item.name || item.username).join(", ")}</Text> : null}
                    {selectedCancellation?.decisionComment ? <Text mt={2} fontSize="xs" color={muted}>Decision: {selectedCancellation.decisionComment}</Text> : null}
                  </Box>
                ) : null}
                <Box>
                  <Text fontSize="sm" fontWeight="700" mb={2}>Date calculation</Text>
                  <Stack spacing={0} borderWidth="1px" borderColor={borderColor} borderRadius="md" overflow="hidden">
                    {(selected.dayBreakdown || []).map((day) => (
                      <Flex key={day.attendanceDate} px={3} py={2} justify="space-between" borderBottomWidth="1px" _last={{ borderBottomWidth: 0 }}>
                        <Box><Text fontSize="sm" fontWeight="600">{date(day.attendanceDate)}</Text><Text fontSize="xs" color={muted}>{String(day.chargeReason).replace(/_/g, " ")}</Text></Box>
                        <Text fontWeight="700">{day.chargedUnits}</Text>
                      </Flex>
                    ))}
                  </Stack>
                </Box>

                {selected.documentRequirementSnapshot?.required ? (
                  <Box borderWidth="1px" borderColor={borderColor} borderRadius="md" p={4}>
                    <HStack justify="space-between" align="start">
                      <Box>
                        <Text fontWeight="800">Supporting documents</Text>
                        <Text fontSize="xs" color={muted}>
                          Required from {selected.documentRequirementSnapshot.thresholdUnits} {selected.leaveUnit}
                          {selected.documentRequirementSnapshot.dueDate ? ` | Due ${date(selected.documentRequirementSnapshot.dueDate)}` : ""}
                        </Text>
                      </Box>
                      <Badge colorScheme={selected.documentStatus === "pending" ? "red" : selected.documentStatus === "submitted" ? "orange" : "green"}>
                        {String(selected.documentStatus || "pending").replace(/_/g, " ")}
                      </Badge>
                    </HStack>
                    {selected.attachments?.length ? (
                      <Box mt={3}>
                        {selected.attachments.map((attachment) => (
                          <DocumentDownloadButton url={attachment.url} name={attachment.name} companyId={companyId} key={attachment.url} mr={2} mb={2} size="sm" variant="outline" />
                        ))}
                      </Box>
                    ) : <Text mt={3} fontSize="sm" color={muted}>The employee has not uploaded a document yet.</Text>}
                    {selected.documentDecisionComment ? <Text mt={2} fontSize="sm">HR note: {selected.documentDecisionComment}</Text> : null}
                    {canManageDocuments && ["pending", "submitted"].includes(selected.documentStatus || "pending") ? (
                      <FormControl mt={4}>
                        <FormLabel fontSize="sm">Document review note</FormLabel>
                        <Textarea value={documentComment} onChange={(event) => setDocumentComment(event.target.value)} placeholder="Required when waiving the document" />
                      </FormControl>
                    ) : null}
                  </Box>
                ) : null}

                {((selected.status === "submitted" && canDecideSelected) || (selected.status === "approved" && canApprove)) ? (
                  <FormControl>
                    <FormLabel>{selected.status === "approved" ? "Cancellation reason" : "Decision comment"}</FormLabel>
                    <Textarea value={comment} onChange={(event) => setComment(event.target.value)} placeholder={selected.status === "submitted" ? "Required when rejecting" : "Required when cancelling"} />
                  </FormControl>
                ) : null}
              </Stack>
            ) : null}
          </DrawerBody>
          <DrawerFooter borderTopWidth="1px" gap={3} flexWrap="wrap">
            <Button variant="outline" onClick={details.onClose}>Close</Button>
            {canManageDocuments && selected?.documentRequirementSnapshot?.required && selected.documentStatus === "submitted" ? (
              <Button colorScheme="blue" variant="outline" onClick={() => actOnDocuments("verify")} isLoading={submitting}>Verify documents</Button>
            ) : null}
            {canManageDocuments && selected?.documentRequirementSnapshot?.required && ["pending", "submitted"].includes(selected.documentStatus || "pending") ? (
              <Button colorScheme="orange" variant="outline" onClick={() => actOnDocuments("waive")} isLoading={submitting}>Waive document</Button>
            ) : null}
            {canDecideSelected && selected?.status === "submitted" ? (
              <>
                <Button colorScheme="red" variant="outline" leftIcon={<FiX />} onClick={() => act("reject")} isLoading={submitting}>Reject</Button>
                <Button colorScheme="green" leftIcon={<FiCheck />} onClick={() => act("approve")} isLoading={submitting}>Approve</Button>
              </>
            ) : null}
            {canApprove && selected?.status === "approved" && selected.cancellationStatus !== "submitted" ? <Button colorScheme="red" variant="outline" onClick={() => act("cancel")} isLoading={submitting}>Cancel immediately</Button> : null}
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </Stack>
  );
}
