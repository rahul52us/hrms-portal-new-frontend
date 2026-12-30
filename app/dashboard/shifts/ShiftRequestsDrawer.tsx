"use client";

import axios from "axios";
import { format, parseISO } from "date-fns";
import { useEffect, useState } from "react";
import {
  Alert, AlertIcon, Badge, Box, Button, Drawer, DrawerBody, DrawerCloseButton, DrawerContent,
  DrawerHeader, DrawerOverlay, Flex, HStack, Skeleton, Stack, Text, Textarea, useToast,
} from "@chakra-ui/react";
import { Shift } from "./roster";
import ShiftRequestForm, { describe } from "./ShiftRequestForm";

const statusLabels = {
  awaiting_peer: "Waiting for coworker", pending: "Waiting for manager", approved: "Approved",
  rejected: "Rejected", declined: "Declined", withdrawn: "Withdrawn",
};
type Row = {
  id: string;
  kind: "change" | "swap";
  status: keyof typeof statusLabels;
  date: string;
  requester: string;
  peer?: string;
  mine: boolean;
  revision: number;
  from: Shift;
  to: Shift;
  reason: string;
  comment?: string;
};
type Results = { items: Row[]; pages: number; total: number };
export type ShiftView = "new" | "mine" | "approvals";
type Props = { initialView: ShiftView; date?: string; onClose: () => void; onChanged?: () => void };

export async function fetchShiftRequests(scope: "mine" | "approvals", page: number, signal?: AbortSignal): Promise<Results> {
  const response = await axios.get("/roster/requests", { params: { scope, page }, signal });
  return response.data.data;
}

/** A peer accepts the exchange, but only manager approval changes either person's roster. */
function actions(row: Row, manager: boolean) {
  if (manager) return ["approve", "reject"];
  if (row.mine && ["pending", "awaiting_peer"].includes(row.status)) return ["withdraw"];
  return row.status === "awaiting_peer" ? ["accept", "decline"] : [];
}

export default function ShiftRequestsDrawer({ initialView, date, onClose, onChanged }: Props) {
  const toast = useToast();
  const [view, setView] = useState(initialView);
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [data, setData] = useState<Results>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [decision, setDecision] = useState<{ row: Row; action: string }>();
  const [comment, setComment] = useState("");
  const manager = view === "approvals";

  useEffect(() => {
    if (view === "new") return;
    const controller = new AbortController();
    setData(undefined);
    fetchShiftRequests(view, page, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      if (page > result.pages) setPage(result.pages);
      else setData(result);
    }).catch(failure => {
      if (!controller.signal.aborted) setError(failure.response?.data?.message || "Could not load shift requests.");
    });
    return () => controller.abort();
  }, [view, page, reload]);

  function refresh(next: ShiftView) {
    setError("");
    setDecision(undefined);
    setView(next);
    setPage(1);
    setReload(current => current + 1);
  }

  async function submit(body: object, endpoint = "/roster/requests") {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await axios.post(endpoint, body);
      toast({ status: "success", title: view === "new" ? "Shift request sent" : "Decision saved", duration: 3000 });
      refresh(manager ? "approvals" : "mine");
      onChanged?.();
    } catch (failure) {
      const message = axios.isAxiosError(failure) && failure.response?.data?.message;
      setError(message || "Could not update the request. Refresh before retrying.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Drawer isOpen onClose={() => !saving && onClose()} placement="right" size="md">
      <DrawerOverlay />
      <DrawerContent>
        <DrawerCloseButton isDisabled={saving} />
        <DrawerHeader borderBottomWidth="1px">{manager ? "Shift approvals" : "Shift requests"}</DrawerHeader>
        <DrawerBody py={5}>
          <Stack spacing={4}>
            <Flex gap={2} wrap="wrap">
              {!manager && (
                <Button size="sm" variant={view === "mine" ? "solid" : "outline"} colorScheme="blue"
                  isDisabled={saving} onClick={() => refresh("mine")}>My requests</Button>
              )}
              {!manager && (
                <Button size="sm" variant={view === "new" ? "solid" : "outline"} colorScheme="blue"
                  isDisabled={saving} onClick={() => refresh("new")}>New shift request</Button>
              )}
              {view !== "new" && <Button ml="auto" size="sm" variant="outline" isDisabled={saving}
                onClick={() => refresh(view)}>Refresh</Button>}
            </Flex>
            {error && !decision && <Alert status="error"><AlertIcon />{error}</Alert>}
            {view === "new" ? <ShiftRequestForm initialDate={date} saving={saving} onSubmit={submit} /> : (
              <>
                {!data && !error && <Skeleton height="120px" />}
                {data && !data.items.length &&
                  <Text>{manager ? "No shifts waiting for approval." : "No shift requests yet."}</Text>}
                {data?.items.map(row => (
                  <Box key={row.id} borderBottomWidth="1px" pb={4} overflowWrap="anywhere">
                    <Stack fontSize="sm" spacing={2}>
                      <Flex align="center" justify="space-between" gap={2} wrap="wrap">
                        <Text fontWeight="bold">{row.kind === "swap" ? "Swap" : "Change"} | {format(parseISO(row.date), "d MMM yyyy")}</Text>
                        <Badge colorScheme={row.status === "approved" ? "green" : row.status === "pending" ||
                          row.status === "awaiting_peer" ? "orange" : "gray"}>{statusLabels[row.status]}</Badge>
                      </Flex>
                      <Text><strong>{row.requester}:</strong> {describe(row.from)} to {describe(row.to)}</Text>
                      {row.peer && <Text><strong>{row.peer}:</strong> {describe(row.to)} to {describe(row.from)}</Text>}
                      <Text>Reason: {row.reason}</Text>
                      {row.comment && <Text>Decision: {row.comment}</Text>}
                      {decision?.row.id === row.id ? (
                        <>
                          {error && <Alert status="error"><AlertIcon />{error}</Alert>}
                          {["decline", "reject"].includes(decision.action) && (
                            <Textarea rows={2} aria-label="Decision reason" placeholder="Reason (at least 3 characters)"
                              value={comment} maxLength={500} onChange={event => setComment(event.target.value)} />
                          )}
                          <HStack>
                            <Button size="sm" isDisabled={saving} onClick={() => { setError(""); setDecision(undefined); }}>Cancel</Button>
                            <Button size="sm" colorScheme="blue" isLoading={saving}
                              isDisabled={["decline", "reject"].includes(decision.action) && comment.trim().length < 3}
                              onClick={() => submit({ revision: row.revision, comment: comment.trim() },
                                "/roster/requests/" + row.id + "/" + decision.action)}>
                              Confirm {decision.action}
                            </Button>
                          </HStack>
                        </>
                      ) : (
                        <HStack>
                          {actions(row, manager).map(action => (
                            <Button size="sm" key={action} isDisabled={saving}
                              colorScheme={["accept", "approve"].includes(action) ? "blue" : "gray"}
                              onClick={() => { setError(""); setDecision({ row, action }); setComment(""); }}>
                              {action[0].toUpperCase() + action.slice(1)}
                            </Button>
                          ))}
                        </HStack>
                      )}
                    </Stack>
                  </Box>
                ))}
                {data && data.pages > 1 && (
                  <HStack>
                    <Button size="sm" isDisabled={saving || page <= 1} onClick={() => { setDecision(undefined); setError(""); setPage(page - 1); }}>Previous</Button>
                    <Text>{page} / {data.pages}</Text>
                    <Button size="sm" isDisabled={saving || page >= data.pages} onClick={() => { setDecision(undefined); setError(""); setPage(page + 1); }}>Next</Button>
                  </HStack>
                )}
              </>
            )}
          </Stack>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
