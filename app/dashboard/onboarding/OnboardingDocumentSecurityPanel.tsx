"use client";
import { Alert, AlertIcon, Badge, Box, Button, Heading, HStack, IconButton, Skeleton, Stack, Table, TableContainer, Tbody, Td, Text, Th, Thead, Tr } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { FiChevronLeft, FiChevronRight, FiRefreshCw, FiShield } from "react-icons/fi";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { V2SectionCard, useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { emptyPage, onboardingGet, onboardingSave, Page } from "./onboardingApi";
import OnboardingRetentionPanel from "./OnboardingRetentionPanel";

type Security = { scanner: { provider: "clamav" | "disabled" | "misconfigured"; enabled: boolean; configured: boolean; failClosed: boolean; configurationOnly: boolean } };
type Event = { _id: string; uploadedBy?: { name?: string; code?: string } | null; purpose: string; provider: string; outcome: "blocked" | "unavailable"; createdAt: string };
const purpose: Record<string, string> = { onboarding: "Onboarding document", employee_document: "Employee document", request_attachment: "Leave / attendance attachment", company_logo: "Company logo", profile_photo: "Profile photo", asset_document: "Asset document" };

export default function OnboardingDocumentSecurityPanel({ accountKey }: { accountKey: string }) {
  const t = useWorkspaceV2Tokens();
  const [data, setData] = useState<Security | null>(null), [error, setError] = useState(""), [reload, setReload] = useState(0);
  const [checking, setChecking] = useState(false), [health, setHealth] = useState<{ reachable: boolean; checkedAt: string } | null>(null), [healthError, setHealthError] = useState("");
  const [events, setEvents] = useState<Page<Event>>({ data: [], pagination: emptyPage }), [page, setPage] = useState(1), [eventReload, setEventReload] = useState(0), [eventsError, setEventsError] = useState(""), [loadingEvents, setLoadingEvents] = useState(true);
  useEffect(() => {
    const controller = new AbortController(); setData(null); setError(""); setHealth(null); setHealthError("");
    onboardingGet<{ data: Security }>("/document-security", undefined, controller.signal).then((response) => { if (!controller.signal.aborted) setData(response.data); }).catch((err) => { if (!controller.signal.aborted) setError(getApiErrorMessage(err)); });
    return () => controller.abort();
  }, [accountKey, reload]);
  useEffect(() => {
    const controller = new AbortController(); setLoadingEvents(true); setEventsError("");
    onboardingGet<Page<Event>>("/document-security/events", { page, limit: 20 }, controller.signal).then((response) => { if (!controller.signal.aborted) setEvents(response); }).catch((err) => { if (!controller.signal.aborted) setEventsError(getApiErrorMessage(err)); }).finally(() => { if (!controller.signal.aborted) setLoadingEvents(false); });
    return () => controller.abort();
  }, [accountKey, page, eventReload]);
  const check = async () => {
    setChecking(true); setHealth(null); setHealthError("");
    try { const response = await onboardingSave<{ reachable: boolean; checkedAt: string }>("/document-security/check-scanner", {}); setHealth(response.data); }
    catch (err) { setHealthError(getApiErrorMessage(err)); } finally { setChecking(false); }
  };
  return <Stack spacing={3.5} minW={0}>
    <V2SectionCard
      title="Malware scanning"
      subtitle="Verify ClamAV scanner health for private HRMS uploads."
      icon={FiShield}
      action={<Button size="xs" h="32px" borderRadius="full" borderColor={t.borderColor} variant="outline" isDisabled={checking} onClick={() => setReload((n) => n + 1)}>Reload configuration</Button>}
    >
      {error && <Alert status="error" borderRadius="14px" mb={3}><AlertIcon />{error}</Alert>}
      {!data ? !error && <Skeleton h="130px" borderRadius="14px" /> : <Stack spacing={3.5}>
        <HStack gap={3} flexWrap="wrap"><Text fontWeight="700" fontSize="sm">Scanner</Text><Badge borderRadius="full" px={3} py={0.5} colorScheme={data.scanner.provider === "disabled" ? "yellow" : data.scanner.configured ? "blue" : "red"}>{data.scanner.provider === "clamav" ? "ClamAV configured" : data.scanner.provider === "disabled" ? "Disabled" : "Misconfigured"}</Badge>{health?.reachable && <Badge borderRadius="full" px={3} py={0.5} colorScheme="green">Connection available</Badge>}</HStack>
        {data.scanner.provider === "disabled" && <Alert status="warning" borderRadius="14px"><AlertIcon />New uploads are not malware-scanned while the scanner is disabled.</Alert>}
        {data.scanner.enabled && !data.scanner.configured && <Alert status="error" borderRadius="14px"><AlertIcon />Scanner configuration needs attention. New private uploads are blocked.</Alert>}
        <Text fontSize="sm" color={t.bodyColor}>Applies to new private HRMS uploads. Existing files are not automatically rescanned.</Text>
        <HStack flexWrap="wrap" gap={3}><Button size="sm" borderRadius="full" leftIcon={<FiShield />} colorScheme="blue" isLoading={checking} isDisabled={!data.scanner.configured || !data.scanner.enabled} onClick={check}>Check scanner connection</Button>{health && <Text fontSize="xs" color={t.mutedColor}>Checked {new Date(health.checkedAt).toLocaleString()}</Text>}</HStack>
        <Text fontSize="xs" color={t.mutedColor}>A connection check does not scan files or verify signature freshness. Scanner settings are managed on the backend.</Text>
        {healthError && <Alert status="error" borderRadius="14px"><AlertIcon />{healthError}</Alert>}
      </Stack>}
    </V2SectionCard>
    <V2SectionCard
      title="Rejected upload history"
      subtitle="Blocked or unscanned upload events across private endpoints."
      action={<IconButton aria-label="Refresh upload security history" title="Refresh upload security history" size="xs" h="32px" w="32px" borderRadius="full" variant="outline" borderColor={t.borderColor} isLoading={loadingEvents} icon={<FiRefreshCw />} onClick={() => setEventReload((n) => n + 1)} />}
    >
      {eventsError && <Alert status="error" borderRadius="14px" mb={3}><AlertIcon />{eventsError}</Alert>}
      <Box display={{ base: "none", lg: "block" }}>
        <TableContainer borderWidth="1px" borderColor={t.borderColor} borderRadius="14px" mb={3}><Table size="sm"><Thead bg={t.tableHeadBg}><Tr><Th>Time</Th><Th>Uploaded by</Th><Th>Upload type</Th><Th>Result</Th></Tr></Thead><Tbody>
          {!events.data.length && <Tr><Td colSpan={4} py={6} textAlign="center" color={t.mutedColor}>{loadingEvents ? "Loading security history..." : "No blocked or failed scans recorded."}</Td></Tr>}
          {events.data.map((event) => <Tr key={event._id} _hover={{ bg: t.hoverSurfaceBg }}><Td>{new Date(event.createdAt).toLocaleString()}</Td><Td whiteSpace="normal" maxW="240px">{event.uploadedBy?.name || event.uploadedBy?.code || "Unknown user"}</Td><Td>{purpose[event.purpose] || event.purpose}</Td><Td><Badge borderRadius="full" px={2.5} colorScheme={event.outcome === "blocked" ? "red" : "orange"}>{event.outcome === "blocked" ? "Blocked" : "Scanner unavailable"}</Badge></Td></Tr>)}
        </Tbody></Table></TableContainer>
      </Box>
      <Stack display={{ base: "flex", lg: "none" }} spacing={2.5} mb={3}>
        {!events.data.length ? (
          <Box py={7} px={4} textAlign="center" borderWidth="1px" borderStyle="dashed" borderColor={t.borderColor} borderRadius="14px" bg={t.subtleSurfaceBg}>
            <Text fontSize="sm" fontWeight="600" color={t.mutedColor}>{loadingEvents ? "Loading security history..." : "No blocked or failed scans recorded."}</Text>
          </Box>
        ) : events.data.map((event) => (
          <Box key={event._id} p={3.5} borderWidth="1px" borderColor={t.borderColor} borderRadius="14px" bg={t.subtleSurfaceBg}>
            <HStack justify="space-between" align="center" gap={2} mb={1}>
              <Text fontWeight="700" fontSize="xs" color={t.headingColor}>{purpose[event.purpose] || event.purpose}</Text>
              <Badge borderRadius="full" px={2} colorScheme={event.outcome === "blocked" ? "red" : "orange"}>{event.outcome === "blocked" ? "Blocked" : "Scanner unavailable"}</Badge>
            </HStack>
            <Text fontSize="xs" color={t.bodyColor}>{event.uploadedBy?.name || event.uploadedBy?.code || "Unknown user"}</Text>
            <Text fontSize="11px" color={t.mutedColor} mt={0.5}>{new Date(event.createdAt).toLocaleString()}</Text>
          </Box>
        ))}
      </Stack>
      <HStack justify="end"><IconButton aria-label="Previous security page" title="Previous security page" size="xs" borderRadius="full" variant="outline" icon={<FiChevronLeft />} isDisabled={page <= 1} onClick={() => setPage((n) => n - 1)} /><Text fontSize="xs" fontWeight="700">{page}/{events.pagination.totalPages}</Text><IconButton aria-label="Next security page" title="Next security page" size="xs" borderRadius="full" variant="outline" icon={<FiChevronRight />} isDisabled={page >= events.pagination.totalPages} onClick={() => setPage((n) => n + 1)} /></HStack>
    </V2SectionCard>
    <OnboardingRetentionPanel key={accountKey} accountKey={accountKey} />
  </Stack>;
}
