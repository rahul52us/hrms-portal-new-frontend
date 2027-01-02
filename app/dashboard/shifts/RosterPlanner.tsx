"use client";

import axios from "axios";
import { addMonths, addWeeks, format, parseISO } from "date-fns";
import { useEffect, useMemo, useState } from "react";
import {
  Alert, AlertIcon, Box, Button, ButtonGroup, Flex, FormControl, FormLabel, HStack, IconButton,
  Input, Modal, ModalBody, ModalContent, ModalFooter, ModalHeader, ModalOverlay, Select,
  Skeleton, Stack, Text, Textarea, Tooltip, useToast,
} from "@chakra-ui/react";
import { FiChevronLeft, FiChevronRight, FiRefreshCw } from "react-icons/fi";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { Cell, Employee, Entry, Period, Roster, canAssign, cellKey, copyWeek, hours, periodDays, preview, target } from "./roster";
import RosterGrid from "./RosterGrid";
import RosterHistory from "./RosterHistory";
import RosterRotations from "./RosterRotations";

type Action = "draft" | "validate" | "publish" | "discard";
type Review = { action: "publish" | "discard" | "draft"; entries: Entry[]; title: string };
const success = { draft: "Draft saved", publish: "Roster published", discard: "Drafts discarded", validate: "Drafts validated" };

export default function RosterPlanner({ companyId }: { companyId: string }) {
  const t = useWorkspaceV2Tokens();
  const toast = useToast();
  const [period, setPeriod] = useState<Period>("week");
  const [anchor, setAnchor] = useState(() => new Date());
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<{ key: string; page: Roster } | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [selection, setSelection] = useState(new Set<string>());
  const [choice, setChoice] = useState("");
  const [copied, setCopied] = useState<Employee | null>(null);
  const [history, setHistory] = useState<Cell | null>(null);
  const [rotationsOpen, setRotationsOpen] = useState(false);
  const [rotationId, setRotationId] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const [reason, setReason] = useState("");

  const dates = useMemo(() => periodDays(anchor, period), [anchor, period]);
  const fromDate = dates[0];
  const toDate = dates[dates.length - 1];
  const weekly = period === "week";
  // Never render last week's cells under the new month headers, even for a single render.
  const requestKey = JSON.stringify([companyId, fromDate, toDate, query, page, reload]);
  const data = result?.key === requestKey ? result.page : null;
  const cells = useMemo(() => data?.employees.flatMap(employee =>
    employee.days.map(day => ({ employee, day }))
  ) || [], [data]);
  const available = cells.filter(cell => canAssign(cell.day));
  const drafts = available.filter(cell => cell.day.draft);
  const selected = available.filter(cell => selection.has(cellKey(cell)));
  const editable = selected.length > 0;
  const draftsOnly = selected.length > 0 && selected.every(cell => cell.day.draft);
  const single = selected.length === 1 ? selected[0] : null;

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // A new page always gets a fresh selection and fresh concurrency tokens.
  useEffect(() => {
    const controller = new AbortController();
    setSelection(new Set());
    setChoice("");
    setResult(null);
    setError("");

    axios.get("/roster", {
      params: { companyId, fromDate, toDate, search: query, page },
      signal: controller.signal,
    }).then(response => {
      if (controller.signal.aborted) return;
      const roster: Roster = response.data.data;
      if (page > roster.pages) setPage(roster.pages);
      else setResult({ key: requestKey, page: roster });
    }).catch(failure => {
      if (!controller.signal.aborted) setError(failure.response?.data?.message || "Could not load roster.");
    });

    return () => controller.abort();
  }, [companyId, fromDate, toDate, query, page, requestKey]);

  /** A second click deselects a group only when all its cells were selected. */
  function toggle(group: Cell[]) {
    if (saving || !group.length) return;
    const keys = group.map(cellKey);
    const remove = keys.every(key => selection.has(key));
    const next = new Set(data?.canManage ? selection : []);
    for (const key of keys) {
      if (remove) next.delete(key);
      else next.add(key);
    }
    setSelection(next);
  }

  /** Validation is a dry run. Publication repeats those checks in its own transaction. */
  async function submit(action: Action, entries: Entry[]) {
    if (saving || !entries.length) return;
    setSaving(true);
    setError("");

    try {
      await axios.post(`/roster/${action}`, {
        entries,
        reason: action === "publish" ? reason.trim() : undefined,
      }, { params: { companyId } });

      if (action === "validate") {
        setReason("");
        setReview({ action: "publish", entries, title: "Publish roster changes?" });
      } else {
        setReview(null);
        setReload(value => value + 1);
        toast({ status: "success", title: success[action], duration: 3000 });
      }
    } catch (failure) {
      const message = axios.isAxiosError(failure) && failure.response?.data?.message;
      setError(message || "Could not update the roster. Reload before retrying.");
      setReview(null);
    } finally {
      setSaving(false);
    }
  }

  function saveDraft() {
    const kind = choice === "off" || choice === "default" ? choice : "shift";
    const entries: Entry[] = selected.map(cell => ({
      ...target(cell),
      kind,
      scheduleId: kind === "shift" ? choice : undefined,
    }));
    void submit("draft", entries);
  }

  function pasteWeek(destination: Employee) {
    if (!copied) return;
    const entries = copyWeek(copied, destination);
    if (!entries.length) {
      setError("No shifts can be copied to editable dates in this week.");
      return;
    }
    setReview({ action: "draft", entries, title: `Copy ${copied.name}'s week to ${destination.name}?` });
  }

  function move(direction: number) {
    setAnchor(weekly ? addWeeks(anchor, direction) : addMonths(anchor, direction));
  }

  return (
    <Stack spacing={3} minW={0}>
      <Flex wrap="wrap" align="center" gap={3} justify="space-between">
        <HStack>
          <Tooltip label="Previous period">
            <IconButton size="sm" aria-label="Previous period" icon={<FiChevronLeft />} onClick={() => move(-1)} />
          </Tooltip>
          <Button size="sm" variant="outline" onClick={() => setAnchor(new Date())}>Today</Button>
          <Tooltip label="Next period">
            <IconButton size="sm" aria-label="Next period" icon={<FiChevronRight />} onClick={() => move(1)} />
          </Tooltip>
          <Input
            type="date" aria-label="Roster date" size="sm" w="150px"
            value={format(anchor, "yyyy-MM-dd")}
            onChange={event => {
              if (event.target.value) setAnchor(parseISO(event.target.value));
            }}
          />
        </HStack>
        <Text fontWeight="bold">
          {weekly
            ? `${format(parseISO(fromDate), "d MMM")} - ${format(parseISO(toDate), "d MMM yyyy")}`
            : format(anchor, "MMMM yyyy")}
        </Text>
        <Flex wrap="wrap" gap={2}>
          <Input
            size="sm" maxW="240px" aria-label="Search roster" placeholder="Employee name or code"
            value={search} onChange={event => setSearch(event.target.value)}
          />
          <ButtonGroup isAttached size="sm">
            {(["week", "month"] as const).map(mode => (
              <Button
                key={mode} aria-pressed={period === mode} colorScheme={period === mode ? "blue" : "gray"}
                onClick={() => setPeriod(mode)}
              >
                {mode === "week" ? "Week" : "Month"}
              </Button>
            ))}
          </ButtonGroup>
          <Tooltip label="Reload roster">
            <IconButton size="sm" aria-label="Reload roster" icon={<FiRefreshCw />} onClick={() => setReload(value => value + 1)} />
          </Tooltip>
        </Flex>
      </Flex>

      {error && <Alert status="error"><AlertIcon />{error}</Alert>}
      {!data && !error && <Skeleton height="330px" />}
      {data && (
        <Box minW={0} bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor} borderRadius="14px" overflow="hidden">
          <Flex wrap="wrap" gap={3} p={3} align="center">
            <Text fontSize="sm" fontWeight="bold">{selected.length} selected</Text>
            {data.canManage && (
              <>
                <Select
                  size="sm" maxW="260px" aria-label="Roster shift" placeholder="Choose shift or weekly off"
                  value={choice} onChange={event => setChoice(event.target.value)}
                >
                  <option value="off">Weekly off</option>
                  <option value="default">Restore default</option>
                  {data.options.map(item => <option key={item.id} value={item.id}>{item.name} ({item.code})</option>)}
                </Select>
                <Button size="sm" colorScheme="blue" variant="outline" onClick={saveDraft}
                  isDisabled={saving || !editable || !choice}>
                  Save draft
                </Button>
                <Button size="sm" variant="outline" isDisabled={saving} onClick={() => setRotationsOpen(true)}>
                  Rotations
                </Button>
                <Button size="sm" variant="outline" isDisabled={!drafts.length || saving}
                  onClick={() => setSelection(new Set(drafts.map(cellKey)))}>
                  Select drafts ({drafts.length})
                </Button>
                <Button size="sm" colorScheme="blue" isDisabled={saving || !editable || !draftsOnly}
                  onClick={() => submit("validate", selected.map(target))}>
                  Review and publish
                </Button>
                {draftsOnly && (
                  <Button size="sm" variant="ghost" colorScheme="red" isDisabled={saving}
                    onClick={() => setReview({ action: "discard", entries: selected.map(target), title: "Discard selected drafts?" })}>
                    Discard
                  </Button>
                )}
              </>
            )}
            {single && (
              <Button size="sm" variant="outline" onClick={() => setHistory(single)}>History</Button>
            )}
            {!!selected.length && (
              <Button size="sm" variant="ghost" onClick={() => setSelection(new Set())}>Clear</Button>
            )}
          </Flex>
          {single && (
            <Text fontSize="sm" px={3} pb={3} color={t.mutedColor}>
              {[single.employee.name, single.day.date, "Live: " + ((single.day.published || single.day.fallback)?.name || "Unassigned"),
                hours(single.day.published || single.day.fallback), preview(single.day)?.timezone,
                single.day.blocked].filter(Boolean).join(" | ")}
            </Text>
          )}
          {weekly && copied && (
            <Flex px={3} pb={3} gap={2} align="center" wrap="wrap">
              <Text fontSize="sm">Copied: {copied.name}, week of {copied.days[0].date}</Text>
              <Button size="xs" onClick={() => setCopied(null)}>Clear copy</Button>
            </Flex>
          )}
          {data.employees.length ? (
            <RosterGrid
              dates={dates} people={data.employees} editable={data.canManage} selection={selection}
              copied={copied} onCopy={setCopied} onPaste={pasteWeek} onToggle={toggle} onHistory={setHistory}
            />
          ) : <Text p={8} textAlign="center">No matching employees.</Text>}
          <Flex p={3} justify="space-between" align="center" gap={2} wrap="wrap" fontSize="sm">
            <Text>{data.total} employees</Text>
            <HStack>
              <Button size="sm" variant="outline" isDisabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
              <Text>{page} / {data.pages}</Text>
              <Button size="sm" variant="outline" isDisabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</Button>
            </HStack>
          </Flex>
        </Box>
      )}

      {history && (
        <RosterHistory
          companyId={companyId}
          cell={history}
          onClose={() => setHistory(null)}
          onDiscard={data?.canManage && history.day.blocked && history.day.draft && !saving ? () => {
            setHistory(null);
            setReview({ action: "discard", entries: [target(history)], title: "Discard this locked draft?" });
          } : undefined}
        />
      )}
      {rotationsOpen && data?.canManage && (
        <RosterRotations
          companyId={companyId} selected={selected} options={data.options} start={fromDate} end={toDate}
          initialRotationId={rotationId}
          onGoToStart={(id, date) => {
            setRotationId(id);
            setRotationsOpen(false);
            setAnchor(parseISO(date));
          }}
          onClose={() => setRotationsOpen(false)}
          onGenerated={() => { setRotationsOpen(false); setReload(value => value + 1); }}
        />
      )}
      {review && (
        <Modal isOpen onClose={() => !saving && setReview(null)} scrollBehavior="inside">
          <ModalOverlay />
          <ModalContent mx={3}>
            <ModalHeader>{review.title}</ModalHeader>
            <ModalBody>
              <Text mb={3} fontSize="sm">
                {review.entries.length} employee dates.
                {review.action === "publish" && " Employees will receive a notification."}
                {review.action === "publish" && !!data?.minimumRestMinutes &&
                  " Minimum rest: " + (data.minimumRestMinutes / 60) + " hours."}
                {review.action === "discard" && " Published shifts will not change."}
                {review.action === "draft" && " Only editable dates with a source shift are copied. Existing drafts on these dates will be replaced."}
              </Text>
              <Stack maxH="32vh" overflowY="auto" mb={4} fontSize="sm">
                {review.entries.map(entry => {
                  const cell = cells.find(c => c.employee.id === entry.employeeId && c.day.date === entry.date);
                  if (!cell) return null;
                  const name = entry.kind === "off" ? "Weekly off" : data?.options.find(o => o.id === entry.scheduleId)?.name;
                  return (
                    <Box key={cellKey(cell)} borderBottomWidth="1px" pb={2}>
                      <Text fontWeight="bold">{cell.employee.name} | {entry.date}</Text>
                      {review.action === "publish" && (
                        <Text color={t.mutedColor}>
                          Current: {(cell.day.published || cell.day.fallback)?.name || "Unassigned"} {hours(cell.day.published || cell.day.fallback)}
                        </Text>
                      )}
                      <Text>
                        {review.action === "publish" && (cell.day.draft?.kind === "default" ? "Restore default: " : "New: ")}
                        {name || preview(cell.day)?.name} {entry.kind ? "" : hours(preview(cell.day))}
                      </Text>
                    </Box>
                  );
                })}
              </Stack>
              {review.action === "publish" && (
                <FormControl isRequired>
                  <FormLabel>Reason for publishing</FormLabel>
                  <Textarea rows={2} value={reason} maxLength={500} placeholder="At least 3 characters"
                    onChange={event => setReason(event.target.value)} />
                </FormControl>
              )}
            </ModalBody>
            <ModalFooter gap={2}>
              <Button isDisabled={saving} onClick={() => setReview(null)}>Cancel</Button>
              <Button colorScheme={review.action === "discard" ? "red" : "blue"}
                isLoading={saving} isDisabled={review.action === "publish" && reason.trim().length < 3}
                onClick={() => submit(review.action, review.entries)}>
                {review.action === "publish" ? "Publish" : review.action === "draft" ? "Save draft" : "Discard"}
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      )}
    </Stack>
  );
}
