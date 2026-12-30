"use client";
import { Alert, AlertIcon, Badge, Box, Button, Checkbox, FormControl, FormHelperText, FormLabel, Heading, HStack, IconButton, Input, SimpleGrid, Skeleton, Stack, Table, TableContainer, Tbody, Td, Text, Textarea, Th, Thead, Tr, useToast } from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight, FiPlay, FiRefreshCw } from "react-icons/fi";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { V2SectionCard, useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { emptyPage, onboardingGet, onboardingSave, Page } from "./onboardingApi";

type Settings = { revision: number; enabled: boolean; remindBeforeHours: number; reminderEveryDays: number; escalateAfterDays: number; escalationEveryDays: number; updatedAt: string | null };
type Job = { _id: string; status: string; active: boolean; source: string; createdAt: string; completedAt?: string; failures: number; error?: string; metrics: { checklists: number; tasks: number; notifications: number; escalations: number; ownerIssues: number; skipped: number } };
type Audit = { _id: string; actorName: string; reason: string; createdAt: string; after: Settings };
const numberFields = [
  { key: "remindBeforeHours", label: "Remind before deadline (hours)", min: 0, max: 168, hint: "0 = overdue reminders only." },
  { key: "reminderEveryDays", label: "Repeat owner/review reminders (days)", min: 1, max: 30 },
  { key: "escalateAfterDays", label: "Escalate after overdue days", min: 0, max: 30, hint: "0 = alert HR as soon as overdue." },
  { key: "escalationEveryDays", label: "Repeat HR alerts (days)", min: 1, max: 30 },
] as const;
const draftOf = (settings: Settings): Record<string, any> => ({ ...settings, ...Object.fromEntries(numberFields.map(({ key }) => [key, String(settings[key])])) });
const date = (value: string) => new Date(value).toLocaleString();
function Pager({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
  return <HStack justify="end"><IconButton aria-label="Previous page" title="Previous page" size="sm" icon={<FiChevronLeft />} isDisabled={page <= 1} onClick={() => onChange(page - 1)} /><Text fontSize="sm">{page}/{pages}</Text><IconButton aria-label="Next page" title="Next page" size="sm" icon={<FiChevronRight />} isDisabled={page >= pages} onClick={() => onChange(page + 1)} /></HStack>;
}
export default function OnboardingAutomationPanel({ accountKey }: { accountKey: string }) {
  const t = useWorkspaceV2Tokens();
  const toast = useToast();
  const [settings, setSettings] = useState<Settings | null>(null), [draft, setDraft] = useState<Record<string, any>>({});
  const [reason, setReason] = useState(""), [error, setError] = useState(""), [saving, setSaving] = useState(false), [running, setRunning] = useState(false), [retrying, setRetrying] = useState("");
  const [reload, setReload] = useState(0), [jobPage, setJobPage] = useState(1), [auditPage, setAuditPage] = useState(1), [jobReload, setJobReload] = useState(0), [auditReload, setAuditReload] = useState(0);
  const [jobs, setJobs] = useState<Page<Job>>({ data: [], pagination: emptyPage }), [audit, setAudit] = useState<Page<Audit>>({ data: [], pagination: emptyPage });
  const [jobsError, setJobsError] = useState(""), [auditError, setAuditError] = useState("");
  const [jobsLoading, setJobsLoading] = useState(true), [auditLoading, setAuditLoading] = useState(true);
  const attempt = useRef<{ signature: string; requestId: string } | null>(null), runAttempt = useRef<string | null>(null);
  useEffect(() => {
    const controller = new AbortController(); setSettings(null); setError(""); attempt.current = null; runAttempt.current = null;
    onboardingGet<{ data: Settings }>("/automation/settings", undefined, controller.signal).then(({ data }) => { if (!controller.signal.aborted) { setSettings(data); setDraft(draftOf(data)); setReason(""); } }).catch((err) => { if (!controller.signal.aborted) setError(getApiErrorMessage(err)); });
    return () => controller.abort();
  }, [accountKey, reload]);
  const activeJobs = jobs.data.some((job) => job.active && (job.status !== "failed" || job.failures < 5));
  const dirty = Boolean(settings && (draft.enabled !== settings.enabled || numberFields.some(({ key }) => String(draft[key]) !== String(settings[key]))));
  useEffect(() => {
    const controller = new AbortController(); setJobsLoading(true);
    const load = () => { void onboardingGet<Page<Job>>("/automation/jobs", { page: jobPage, limit: 20 }, controller.signal).then((data) => { if (!controller.signal.aborted) { setJobs(data); setJobsError(""); } }).catch((err) => { if (!controller.signal.aborted) setJobsError(getApiErrorMessage(err)); }).finally(() => { if (!controller.signal.aborted) setJobsLoading(false); }); };
    load(); const timer = activeJobs ? setInterval(load, 10000) : null;
    return () => { controller.abort(); if (timer) clearInterval(timer); };
  }, [accountKey, jobPage, jobReload, activeJobs]);
  useEffect(() => {
    const controller = new AbortController(); setAuditLoading(true);
    onboardingGet<Page<Audit>>("/automation/audit", { page: auditPage, limit: 20 }, controller.signal).then((data) => { if (!controller.signal.aborted) { setAudit(data); setAuditError(""); } }).catch((err) => { if (!controller.signal.aborted) setAuditError(getApiErrorMessage(err)); }).finally(() => { if (!controller.signal.aborted) setAuditLoading(false); });
    return () => controller.abort();
  }, [accountKey, auditPage, auditReload]);
  const save = async () => {
    if (!settings) return;
    setError(""); setSaving(true);
    try {
      if (reason.trim().length < 3) throw new Error("Enter a change reason with at least 3 characters.");
      const values: Record<string, number | boolean> = { enabled: draft.enabled };
      for (const field of numberFields) {
        const value = Number(draft[field.key]);
        if (String(draft[field.key]).trim() === "" || !Number.isSafeInteger(value) || value < field.min || value > field.max) throw new Error(`${field.label}: enter ${field.min}-${field.max}.`);
        values[field.key] = value;
      }
      const body = { revision: settings.revision, settings: values, reason: reason.trim() }, signature = JSON.stringify(body);
      if (attempt.current?.signature !== signature) attempt.current = { signature, requestId: crypto.randomUUID() };
      const response = await onboardingSave<Settings>("/automation/settings", { ...body, requestId: attempt.current.requestId }, "put");
      setSettings(response.data); setDraft(draftOf(response.data)); setReason(""); attempt.current = null;
      setAuditPage(1); setAuditReload((n) => n + 1); toast({ title: "Reminder settings saved", status: "success" });
    } catch (err) { setError(getApiErrorMessage(err)); } finally { setSaving(false); }
  };
  const run = async () => {
    setRunning(true); setJobsError("");
    try {
      runAttempt.current ||= crypto.randomUUID();
      const response = await onboardingSave<Job>("/automation/jobs", { requestId: runAttempt.current });
      runAttempt.current = null; setJobPage(1); setJobReload((n) => n + 1);
      const status = response.data.status;
      toast({ title: status === "failed" ? "Existing reminder check needs retry" : status === "complete" ? "Reminder check already completed" : status === "running" ? "Reminder check is running" : "Reminder check queued", status: status === "failed" ? "warning" : "success" });
    } catch (err) { setJobsError(getApiErrorMessage(err)); } finally { setRunning(false); }
  };
  const retry = async (jobId: string) => {
    setRetrying(jobId); setJobsError("");
    try { await onboardingSave(`/automation/jobs/${jobId}/retry`, {}); setJobReload((n) => n + 1); }
    catch (err) { setJobsError(getApiErrorMessage(err)); } finally { setRetrying(""); }
  };
  return <Stack spacing={3.5} minW={0}>
    <V2SectionCard
      title="Reminders and escalation"
      subtitle="Configure automated pre-deadline reminders and overdue HR escalations."
      action={<Button size="xs" h="32px" borderRadius="full" borderColor={t.borderColor} variant="outline" isDisabled={saving} onClick={() => setReload((n) => n + 1)}>Reload settings</Button>}
    >
      {error && <Alert status="error" borderRadius="14px" mb={4}><AlertIcon />{error}</Alert>}
      {!settings ? !error && <Skeleton h="150px" borderRadius="14px" /> : <Stack spacing={4}>
        <Checkbox colorScheme="blue" isChecked={draft.enabled} isDisabled={saving} onChange={(event) => setDraft((previous) => ({ ...previous, enabled: event.target.checked }))}>Enable reminders and escalation</Checkbox>
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>{numberFields.map((field) => <FormControl key={field.key} isRequired><FormLabel fontSize="xs" fontWeight="700" htmlFor={`onboarding-automation-${field.key}`}>{field.label}</FormLabel><Input id={`onboarding-automation-${field.key}`} type="number" min={field.min} max={field.max} borderRadius="xl" value={draft[field.key] ?? ""} isDisabled={saving} onChange={(event) => setDraft((previous) => ({ ...previous, [field.key]: event.target.value }))} />{"hint" in field && <FormHelperText>{field.hint}</FormHelperText>}</FormControl>)}</SimpleGrid>
        <FormControl isRequired><FormLabel fontSize="xs" fontWeight="700" htmlFor="onboarding-automation-reason">Change reason</FormLabel><Textarea id="onboarding-automation-reason" borderRadius="xl" maxLength={1000} value={reason} isDisabled={saving} onChange={(event) => setReason(event.target.value)} /></FormControl>
        <Button alignSelf="end" size="sm" h="36px" px={5} borderRadius="full" colorScheme="blue" bgGradient={`linear(to-r, ${t.accentHex}, #7C3AED)`} isLoading={saving} onClick={save}>Save settings</Button>
      </Stack>}
    </V2SectionCard>
    <V2SectionCard
      title="Reminder checks"
      subtitle="Recent reminder executions and queue telemetry."
      action={<HStack flexWrap="wrap"><IconButton aria-label="Refresh reminder checks" title="Refresh reminder checks" size="xs" h="32px" w="32px" borderRadius="full" variant="outline" borderColor={t.borderColor} isLoading={jobsLoading} icon={<FiRefreshCw />} onClick={() => setJobReload((n) => n + 1)} /><Button size="xs" h="32px" px={3.5} borderRadius="full" leftIcon={<FiPlay />} colorScheme="blue" isLoading={running} title={dirty ? "Save or reload settings before running" : "Run with saved settings"} isDisabled={!settings?.enabled || saving || dirty} onClick={run}>Run reminder check</Button></HStack>}
    >
      {jobsError && <Alert status="error" borderRadius="14px" mb={3}><AlertIcon />{jobsError}</Alert>}
      <Box display={{ base: "none", lg: "block" }}>
        <TableContainer borderWidth="1px" borderColor={t.borderColor} borderRadius="14px" mb={3}><Table size="sm"><Thead bg={t.tableHeadBg}><Tr><Th>Started</Th><Th>Source</Th><Th>Status</Th><Th isNumeric>Checklists</Th><Th isNumeric>Notifications</Th><Th isNumeric>HR alerts</Th><Th>Details</Th><Th /></Tr></Thead><Tbody>
          {!jobs.data.length && <Tr><Td colSpan={8} py={6} textAlign="center" color={t.mutedColor}>{jobsLoading ? "Loading reminder checks..." : "No reminder checks yet."}</Td></Tr>}
          {jobs.data.map((job) => <Tr key={job._id} _hover={{ bg: t.hoverSurfaceBg }}><Td>{date(job.createdAt)}</Td><Td>{job.source}</Td><Td><Badge borderRadius="full" px={2.5} colorScheme={job.status === "failed" ? "red" : job.status === "complete" ? "green" : "blue"}>{job.status}</Badge></Td><Td isNumeric>{job.metrics.checklists}</Td><Td isNumeric>{job.metrics.notifications}</Td><Td isNumeric>{job.metrics.escalations}</Td><Td whiteSpace="normal" minW="180px" maxW="320px"><Text fontSize="xs">{job.error || `${job.metrics.ownerIssues} owner/reviewer issues | ${job.metrics.skipped} inactive/moved employees skipped`}</Text></Td><Td>{job.active && job.status === "failed" && <Button size="xs" borderRadius="full" variant="outline" isLoading={retrying === job._id} isDisabled={!settings?.enabled} onClick={() => retry(job._id)}>Retry</Button>}</Td></Tr>)}
        </Tbody></Table></TableContainer>
      </Box>
      <Stack display={{ base: "flex", lg: "none" }} spacing={2.5} mb={3}>
        {!jobs.data.length ? (
          <Box py={7} px={4} textAlign="center" borderWidth="1px" borderStyle="dashed" borderColor={t.borderColor} borderRadius="14px" bg={t.subtleSurfaceBg}>
            <Text fontSize="sm" fontWeight="600" color={t.mutedColor}>{jobsLoading ? "Loading reminder checks..." : "No reminder checks yet."}</Text>
          </Box>
        ) : jobs.data.map((job) => (
          <Box key={job._id} p={3.5} borderWidth="1px" borderColor={t.borderColor} borderRadius="14px" bg={t.subtleSurfaceBg}>
            <HStack justify="space-between" align="center" gap={2}>
              <Text fontWeight="700" fontSize="xs" color={t.headingColor}>{job.source}</Text>
              <Badge borderRadius="full" px={2} colorScheme={job.status === "failed" ? "red" : job.status === "complete" ? "green" : "blue"}>{job.status}</Badge>
            </HStack>
            <Text fontSize="11px" color={t.mutedColor} mt={0.5}>{date(job.createdAt)}</Text>
            <SimpleGrid columns={3} spacing={2} mt={2.5} pt={2} borderTopWidth="1px" borderColor={t.subtleBorderColor}>
              <Box><Text fontSize="10px" fontWeight="700" color={t.mutedColor}>LISTS</Text><Text fontSize="xs" fontWeight="700">{job.metrics.checklists}</Text></Box>
              <Box><Text fontSize="10px" fontWeight="700" color={t.mutedColor}>NOTIF.</Text><Text fontSize="xs" fontWeight="700">{job.metrics.notifications}</Text></Box>
              <Box><Text fontSize="10px" fontWeight="700" color={t.mutedColor}>ALERTS</Text><Text fontSize="xs" fontWeight="700">{job.metrics.escalations}</Text></Box>
            </SimpleGrid>
            <Text fontSize="xs" color={t.mutedColor} mt={2}>{job.error || `${job.metrics.ownerIssues} owner/reviewer issues | ${job.metrics.skipped} inactive/moved employees skipped`}</Text>
            {job.active && job.status === "failed" && <Button mt={2} size="xs" borderRadius="full" variant="outline" isLoading={retrying === job._id} isDisabled={!settings?.enabled} onClick={() => retry(job._id)}>Retry</Button>}
          </Box>
        ))}
      </Stack>
      <Pager page={jobPage} pages={jobs.pagination.totalPages} onChange={setJobPage} />
    </V2SectionCard>
    <V2SectionCard title="Settings history" subtitle="Audit trail of reminder configuration changes.">
      {auditError && <Alert status="error" borderRadius="14px" mb={3}><AlertIcon />{auditError}</Alert>}
      <Box display={{ base: "none", lg: "block" }}>
        <TableContainer borderWidth="1px" borderColor={t.borderColor} borderRadius="14px" mb={3}><Table size="sm"><Thead bg={t.tableHeadBg}><Tr><Th>Changed</Th><Th>Changed by</Th><Th>Revision</Th><Th>Reason</Th></Tr></Thead><Tbody>{!audit.data.length && <Tr><Td colSpan={4} py={6} textAlign="center" color={t.mutedColor}>{auditLoading ? "Loading settings history..." : "No settings changes yet."}</Td></Tr>}{audit.data.map((entry) => <Tr key={entry._id} _hover={{ bg: t.hoverSurfaceBg }}><Td>{date(entry.createdAt)}</Td><Td>{entry.actorName}</Td><Td>{entry.after.revision}</Td><Td whiteSpace="normal" maxW="500px">{entry.reason}</Td></Tr>)}</Tbody></Table></TableContainer>
      </Box>
      <Stack display={{ base: "flex", lg: "none" }} spacing={2.5} mb={3}>
        {!audit.data.length ? (
          <Box py={7} px={4} textAlign="center" borderWidth="1px" borderStyle="dashed" borderColor={t.borderColor} borderRadius="14px" bg={t.subtleSurfaceBg}>
            <Text fontSize="sm" fontWeight="600" color={t.mutedColor}>{auditLoading ? "Loading settings history..." : "No settings changes yet."}</Text>
          </Box>
        ) : audit.data.map((entry) => (
          <Box key={entry._id} p={3.5} borderWidth="1px" borderColor={t.borderColor} borderRadius="14px" bg={t.subtleSurfaceBg}>
            <HStack justify="space-between" align="center" gap={2}>
              <Text fontWeight="700" fontSize="xs" color={t.headingColor}>{entry.actorName}</Text>
              <Badge borderRadius="full" px={2} fontSize="10px">v{entry.after.revision}</Badge>
            </HStack>
            <Text fontSize="11px" color={t.mutedColor} mt={0.5}>{date(entry.createdAt)}</Text>
            <Text fontSize="xs" color={t.bodyColor} mt={1} wordBreak="break-word">{entry.reason}</Text>
          </Box>
        ))}
      </Stack>
      <Pager page={auditPage} pages={audit.pagination.totalPages} onChange={setAuditPage} />
    </V2SectionCard>
  </Stack>;
}
