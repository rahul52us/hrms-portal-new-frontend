"use client";

import axios from "axios";
import { useEffect, useState } from "react";
import {
  Alert, Box, Button, Drawer, DrawerBody, DrawerCloseButton, DrawerContent,
  DrawerHeader, DrawerOverlay, HStack, Skeleton, Stack, Text,
} from "@chakra-ui/react";
import { Cell, Shift, hours } from "./roster";

type Change = {
  action: "draft" | "publish" | "discard";
  actor: string;
  revision: number;
  reason: string;
  at: string;
  previous: Shift | null;
  next: Shift | null;
};

const labels = { draft: "Draft saved", publish: "Published", discard: "Draft discarded" };

function describe(shift: Shift) {
  return [shift.name, shift.versionNumber && `v${shift.versionNumber}`, hours(shift), shift.timezone]
    .filter(Boolean).join(" | ");
}

/** Load audit events only when a single employee date is inspected. */
export default function RosterHistory({ companyId, cell, onClose, onDiscard }: {
  companyId: string;
  cell: Cell;
  onClose: () => void;
  onDiscard?: () => void;
}) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: Change[]; more: boolean } | null>(null);
  const [error, setError] = useState("");
  const { employee, day } = cell;

  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError("");

    axios.get("/roster/history", {
      params: { companyId, employeeId: employee.id, date: day.date, page },
      signal: controller.signal,
    }).then(response => {
      if (!controller.signal.aborted) setData(response.data.data);
    }).catch(() => {
      if (!controller.signal.aborted) setError("Could not load roster history.");
    });

    return () => controller.abort();
  }, [companyId, employee.id, day.date, page]);

  return (
    <Drawer isOpen onClose={onClose} size="md">
      <DrawerOverlay />
      <DrawerContent>
        <DrawerCloseButton />
        <DrawerHeader>
          Roster history
          <Text fontWeight="normal" fontSize="sm">{employee.name} | {day.date}</Text>
        </DrawerHeader>
        <DrawerBody>
          {day.blocked && <Text mb={3}>Locked: {day.blocked}</Text>}
          {onDiscard && <Button size="sm" mb={3} colorScheme="red" variant="outline" onClick={onDiscard}>Discard draft</Button>}
          {error && <Alert status="error">{error}</Alert>}
          {!data && !error && <Skeleton height="120px" />}
          {data && (
            <Stack spacing={4}>
              {!data.items.length && <Text>No roster changes on this date.</Text>}
              {data.items.map(event => (
                <Box key={event.revision} borderBottomWidth="1px" pb={4} fontSize="sm">
                  <Text fontWeight="bold">{labels[event.action]} #{event.revision} by {event.actor}</Text>
                  <Text fontSize="xs" mb={2}>{new Date(event.at).toLocaleString()}</Text>
                  {event.previous && <Text>Before: {describe(event.previous)}</Text>}
                  {event.next && <Text>After: {describe(event.next)}</Text>}
                  {event.reason && <Text mt={2} overflowWrap="anywhere">{event.reason}</Text>}
                </Box>
              ))}
              {(page > 1 || data.more) && (
                <HStack>
                  <Button isDisabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
                  <Button isDisabled={!data.more} onClick={() => setPage(page + 1)}>Next</Button>
                </HStack>
              )}
            </Stack>
          )}
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
