"use client";

import axios from "axios";
import { format } from "date-fns";
import { useEffect, useState } from "react";
import {
  Alert, AlertIcon, Button, FormControl, FormLabel, HStack, Input, Select, Skeleton, Stack, Text, Textarea,
} from "@chakra-ui/react";
import { hours, Shift } from "./roster";

type Choices = {
  current: Shift;
  shifts: Shift[];
  peers: { id: string; name: string; code: string; shift: Shift }[];
  more: boolean;
};

export function describe(shift: Shift) {
  return [shift.name, hours(shift), shift.timezone].filter(Boolean).join(" | ");
}

type Props = {
  initialDate?: string;
  saving: boolean;
  onSubmit: (body: Record<string, string | undefined>) => void;
};

/** Options are date-specific. Never submit a selection left over from a previous lookup. */
export default function ShiftRequestForm({ initialDate, saving, onSubmit }: Props) {
  const [date, setDate] = useState(initialDate || format(new Date(), "yyyy-MM-dd"));
  const [kind, setKind] = useState("change");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState("");
  const [reason, setReason] = useState("");
  const [result, setResult] = useState<{ key: string; data?: Choices; error?: string }>();
  const swap = kind === "swap";
  const key = JSON.stringify([kind, date, page, search]);
  const choices = result?.key === key ? result.data : undefined;
  const error = result?.key === key ? result.error : "";
  const replacement = swap ? choices?.peers.find(peer => peer.id === selected)?.shift
    : choices?.shifts.find(shift => shift.scheduleId === selected);

  useEffect(() => {
    setSelected("");
    if (!date) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      axios.get("/roster/request-options", {
        params: { date, page, search: search.trim() }, signal: controller.signal,
      }).then(response => {
        if (!controller.signal.aborted) setResult({ key, data: response.data.data });
      }).catch(failure => {
        if (!controller.signal.aborted) setResult({ key, error: failure.response?.data?.message || "Could not load shifts." });
      });
    }, search ? 300 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [date, page, search, key]);

  return (
    <Stack spacing={4} as="fieldset" disabled={saving} minW={0}>
      <FormControl isRequired>
        <FormLabel>Shift date</FormLabel>
        <Input type="date" value={date} onChange={event => { setDate(event.target.value); setPage(1); }} />
      </FormControl>
      <FormControl>
        <FormLabel>Request</FormLabel>
        <Select value={kind} onChange={event => { setKind(event.target.value); setPage(1); setSearch(""); }}>
          <option value="change">Change my shift</option>
          <option value="swap">Swap with a coworker</option>
        </Select>
      </FormControl>
      {swap && (
        <FormControl>
          <FormLabel>Find coworker</FormLabel>
          <Input placeholder="Name or employee code" maxLength={100} value={search}
            onChange={event => { setSearch(event.target.value); setPage(1); }} />
        </FormControl>
      )}
      {error && <Alert status="warning"><AlertIcon />{error}</Alert>}
      {date && !choices && !error && <Skeleton height="100px" />}
      {choices && (
        <>
          <Text fontSize="sm"><strong>Current shift:</strong> {describe(choices.current)}</Text>
          {swap ? (
            <>
              {choices.peers.length ? (
                <FormControl isRequired>
                  <FormLabel>Coworker and shift</FormLabel>
                  <Select value={selected} placeholder="Choose a coworker" onChange={event => setSelected(event.target.value)}>
                    {choices.peers.map(peer => (
                      <option key={peer.id} value={peer.id}>
                        {peer.name} ({peer.code}) | {describe(peer.shift)}
                      </option>
                    ))}
                  </Select>
                </FormControl>
              ) : <Text>No eligible coworkers on this page with a different shift.</Text>}
              {(page > 1 || choices.more) && (
                <HStack>
                  <Button size="sm" isDisabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
                  <Text>Page {page}</Text>
                  <Button size="sm" isDisabled={!choices.more} onClick={() => setPage(page + 1)}>Next</Button>
                </HStack>
              )}
            </>
          ) : choices.shifts.length ? (
            <FormControl isRequired>
              <FormLabel>Requested shift</FormLabel>
              <Select value={selected} placeholder="Choose a shift" onChange={event => setSelected(event.target.value)}>
                {choices.shifts.map(shift => <option key={shift.scheduleId} value={shift.scheduleId}>{describe(shift)}</option>)}
              </Select>
            </FormControl>
          ) : <Text>No other published shifts are available on this date.</Text>}
        </>
      )}
      {replacement && <Text fontSize="sm"><strong>Requested shift:</strong> {describe(replacement)}</Text>}
      <FormControl isRequired>
        <FormLabel>Reason</FormLabel>
        <Textarea value={reason} rows={3} maxLength={500} placeholder="At least 3 characters"
          onChange={event => setReason(event.target.value)} />
      </FormControl>
      <Text fontSize="sm">{swap ? "Your coworker must accept before your shared manager can approve." :
        "Your reporting manager will review this request."}</Text>
      <Button colorScheme="blue" isLoading={saving} isDisabled={!replacement || reason.trim().length < 3}
        onClick={() => onSubmit({
          date, kind, reason: reason.trim(), fromVersionId: choices?.current.versionId, toVersionId: replacement?.versionId,
          ...(swap ? { peerId: selected } : { scheduleId: selected }),
        })}>
        {swap ? "Send swap request" : "Submit shift change"}
      </Button>
    </Stack>
  );
}
