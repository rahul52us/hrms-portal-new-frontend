"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import {
  Alert, AlertIcon, Box, Button, Flex, FormControl, FormLabel, HStack, IconButton, Input,
  Modal, ModalBody, ModalContent, ModalFooter, ModalHeader, ModalOverlay, Select, Skeleton,
  Stack, Text, Tooltip, useToast,
} from "@chakra-ui/react";
import { FiTrash2 } from "react-icons/fi";
import { Cell, Roster, target } from "./roster";

type Step = { days: number; kind: "shift" | "off"; scheduleId?: string };
type Pattern = { _id: string; name: string; effectiveFrom: string; steps: Step[] };
type Props = {
  companyId: string;
  selected: Cell[];
  start: string;
  end: string;
  initialRotationId: string;
  onGoToStart: (id: string, date: string) => void;
  options: Roster["options"];
  onClose: () => void;
  onGenerated: () => void;
};

/** Count each skipped cell once, using the same checks that determine the draft payload. */
function rotationSelection(pattern: Pattern | undefined, selected: Cell[]) {
  const ready: Cell[] = [];
  const skipped = new Map<string, number>();
  if (!pattern) return { ready, skipped };

  const start = format(parseISO(pattern.effectiveFrom), "d MMM yyyy");
  for (const cell of selected) {
    const { date, draft, blocked } = cell.day;
    let reason = "";
    if (date < pattern.effectiveFrom) reason = "Before the rotation starts on " + start;
    else if (draft) reason = "Already has a draft";
    else if (blocked) reason = blocked;

    if (reason) skipped.set(reason, (skipped.get(reason) || 0) + 1);
    else ready.push(cell);
  }
  return { ready, skipped };
}

/** Mirror the server's calendar-day offset for the preview, never send calculated shifts. */
function previewCycle(pattern: Pattern, selected: Cell[]) {
  const cycle = pattern.steps.flatMap(step => Array<Step>(step.days).fill(step));
  const dates = Array.from(new Set(selected.map(cell => cell.day.date))).sort();
  return dates.map(date => {
    const offset = differenceInCalendarDays(parseISO(date), parseISO(pattern.effectiveFrom));
    return { date, step: cycle[offset % cycle.length] };
  });
}

export default function RosterRotations({
  companyId, selected, start, end, initialRotationId, onGoToStart, options, onClose, onGenerated,
}: Props) {
  const toast = useToast();
  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [id, setId] = useState("");
  const [creating, setCreating] = useState(false);
  const [archive, setArchive] = useState(false);
  const [name, setName] = useState("");
  const [anchor, setAnchor] = useState(selected[0]?.day.date || start);
  const [steps, setSteps] = useState<Step[]>([
    { days: 5, kind: "shift", scheduleId: options[0]?.id }, { days: 2, kind: "off" },
  ]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const pattern = patterns.find(item => item._id === id);
  const length = steps.reduce((total, step) => total + step.days, 0);
  const valid = name.trim() && anchor && length <= 56 && steps.some(step => step.kind === "shift") &&
    steps.every(step => Number.isInteger(step.days) && step.days > 0 && (step.kind === "off" || step.scheduleId));
  const { ready, skipped } = rotationSelection(pattern, selected);

  useEffect(() => {
    const controller = new AbortController();
    axios.get("/roster/rotations", { params: { companyId }, signal: controller.signal }).then(response => {
      if (controller.signal.aborted) return;
      const items: Pattern[] = response.data.data.items;
      setPatterns(items);
      setId(items.find(item => item._id === initialRotationId)?._id || items[0]?._id || "");
      setCreating(!items.length);
    }).catch(failure => {
      if (!controller.signal.aborted) setError(failure.response?.data?.message || "Could not load rotations.");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [companyId, initialRotationId]);

  function update(index: number, changes: Partial<Step>) {
    setSteps(current => current.map((step, i) => i === index ? { ...step, ...changes } : step));
  }

  function label(step: Step) {
    if (step.kind === "off") return "Weekly off";
    return options.find(option => option.id === step.scheduleId)?.name || "Unavailable shift";
  }

  /** Archiving never updates dates. Generation only sends the selected, untouched cells. */
  async function save() {
    if (saving) return;
    setSaving(true);
    setError("");
    const config = { params: { companyId } };
    try {
      if (creating) {
        const body = { name: name.trim(), effectiveFrom: anchor, steps };
        const result = await axios.post("/roster/rotations", body, config);
        const created = { ...body, _id: result.data.data._id };
        setPatterns([...patterns, created]);
        setId(created._id);
        setCreating(false);
        setName("");
      } else if (archive) {
        await axios.post("/roster/rotations/" + id + "/archive", {}, config);
        const remaining = patterns.filter(item => item._id !== id);
        setPatterns(remaining);
        setId(remaining[0]?._id || "");
        setArchive(false);
        setCreating(!remaining.length);
      } else {
        await axios.post("/roster/draft", { rotationId: id, entries: ready.map(target) }, config);
        toast({ status: "success", title: "Rotation drafts saved", duration: 3000 });
        onGenerated();
      }
    } catch (failure) {
      const message = axios.isAxiosError(failure) && failure.response?.data?.message;
      setError(message || "Could not save rotation changes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal isOpen onClose={() => !saving && onClose()} scrollBehavior="inside" size="lg">
      <ModalOverlay />
      <ModalContent mx={3}>
        <ModalHeader>{creating ? "New rotation" : archive ? "Archive rotation?" : "Shift rotations"}</ModalHeader>
        <ModalBody>
          <Stack spacing={4} fontSize="sm">
            {error && <Alert status="error"><AlertIcon />{error}</Alert>}
            {loading ? <Skeleton height="120px" /> : creating ? (
              <>
                <FormControl isRequired>
                  <FormLabel>Rotation name</FormLabel>
                  <Input value={name} maxLength={80} onChange={event => setName(event.target.value)} />
                </FormControl>
                <FormControl isRequired>
                  <FormLabel>First day of cycle</FormLabel>
                  <Input type="date" value={anchor} onChange={event => setAnchor(event.target.value)} />
                </FormControl>
                <Text fontWeight="bold">Cycle length: {length} / 56 days</Text>
                {steps.map((step, index) => (
                  <HStack key={index}>
                    <Select aria-label={"Shift " + (index + 1)} placeholder="Choose shift"
                      value={step.kind === "off" ? "off" : step.scheduleId || ""}
                      onChange={event => {
                        const value = event.target.value;
                        update(index, value === "off" ? { kind: "off", scheduleId: undefined } :
                          { kind: "shift", scheduleId: value });
                      }}>
                      {options.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                      <option value="off">Weekly off</option>
                    </Select>
                    <Input w="76px" flexShrink={0} type="number" min={1} max={56}
                      aria-label={"Days " + (index + 1)} value={step.days || ""}
                      onChange={event => update(index, { days: Number(event.target.value) })} />
                    <Text>days</Text>
                    <Tooltip label="Remove step">
                      <IconButton aria-label="Remove step" icon={<FiTrash2 />} size="sm" variant="ghost"
                        isDisabled={steps.length === 1} onClick={() => setSteps(steps.filter((_, i) => i !== index))} />
                    </Tooltip>
                  </HStack>
                ))}
                <Button size="sm" alignSelf="start" variant="outline" isDisabled={steps.length >= 56}
                  onClick={() => setSteps([...steps, { kind: "shift", days: 1, scheduleId: options[0]?.id }])}>
                  Add step
                </Button>
                {!steps.some(step => step.kind === "shift" && step.scheduleId) &&
                  <Text color="orange.600">Include at least one published working shift.</Text>}
              </>
            ) : archive ? (
              <Text>Archive {pattern?.name}? Existing drafts and published shifts will stay unchanged.</Text>
            ) : (
              <>
                <Flex align="center" gap={2}>
                  <Select aria-label="Rotation" value={id} onChange={event => setId(event.target.value)}>
                    {patterns.map(item => <option key={item._id} value={item._id}>{item.name}</option>)}
                  </Select>
                  <Button flexShrink={0} size="sm" variant="outline" onClick={() => setCreating(true)}>New rotation</Button>
                </Flex>
                {pattern && (
                  <>
                    <Box>
                      <Text fontWeight="bold">Repeats from {format(parseISO(pattern.effectiveFrom), "d MMM yyyy")}</Text>
                      <Text>{pattern.steps.map(step => label(step) + " (" + step.days + "d)").join(" / ")}</Text>
                    </Box>
                    {selected.length > 0 && (
                      <Text fontWeight="bold">{ready.length} of {selected.length} selected employee dates</Text>
                    )}
                    {(!selected.length || skipped.size > 0) && (
                      <Alert status={selected.length ? "warning" : "info"} alignItems="start" borderRadius="md">
                        <AlertIcon />
                        <Stack spacing={2} align="start">
                          {end < pattern.effectiveFrom ? (
                            <>
                              <Text>
                                {selected.length ? "All selected dates are" : "This period is"} before the rotation starts.
                                {" "}Select dates on or after {format(parseISO(pattern.effectiveFrom), "d MMM yyyy")}.
                              </Text>
                              <Button size="sm" variant="outline" isDisabled={saving}
                                onClick={() => onGoToStart(id, pattern.effectiveFrom)}>
                                Go to {format(parseISO(pattern.effectiveFrom), "d MMM yyyy")}
                              </Button>
                            </>
                          ) : (
                            <>
                              {!selected.length && <Text>Select roster dates to generate drafts.</Text>}
                              {Array.from(skipped, ([reason, count]) => (
                                <Text key={reason}>{reason}: {count}</Text>
                              ))}
                            </>
                          )}
                        </Stack>
                      </Alert>
                    )}
                    {previewCycle(pattern, ready).map(({ date, step }) => (
                      <Flex key={date} justify="space-between" gap={2} borderBottomWidth="1px" pb={1}>
                        <Text>{format(parseISO(date), "EEE, d MMM")}</Text><Text>{label(step)}</Text>
                      </Flex>
                    ))}
                  </>
                )}
              </>
            )}
          </Stack>
        </ModalBody>
        <ModalFooter flexWrap="wrap" gap={2}>
          {!creating && !archive && pattern && <Button size="sm" mr="auto" colorScheme="red" variant="ghost"
            isDisabled={saving} onClick={() => setArchive(true)}>Archive</Button>}
          <Button size="sm" isDisabled={saving} onClick={() => {
            setError("");
            if (archive) setArchive(false);
            else if (creating && patterns.length) setCreating(false);
            else onClose();
          }}>Cancel</Button>
          <Button size="sm" isLoading={saving} colorScheme={archive ? "red" : "blue"} onClick={save}
            isDisabled={loading || (creating ? !valid : !archive && !ready.length)}>
            {creating ? "Save rotation" : archive ? "Confirm archive" : "Generate drafts"}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
