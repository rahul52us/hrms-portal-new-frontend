"use client";
import { Alert, AlertIcon, Badge, Box, Button, Divider, Flex, FormControl, FormLabel, Heading, HStack, Icon, IconButton, Input, InputGroup, InputLeftElement, Skeleton, Stack, Table, TableContainer, Tbody, Td, Text, Textarea, Th, Thead, Tooltip, Tr, VStack } from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import { FiArrowRight, FiList, FiPlus, FiRefreshCw, FiSave, FiSearch, FiTable } from "react-icons/fi";
import DashboardDrawer from "@/app/component/common/Drawer/DashboardDrawer";
import ConfirmationModal from "@/app/component/common/ConfirmationModal/ConfirmationModal";
import Pagination from "@/app/component/common/pagination/Pagination";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { emptyPage, onboardingGet, onboardingSave, Page } from "./onboardingApi";

type Content = { name: string; description: string; body: string; acknowledgementText: string };
type Policy = Content & { _id: string; status: string; revision: number; publishedVersion: number; hasDraft: boolean };
type Version = { _id: string; version: number; content: Content; reason: string; createdAt: string };
type VersionSummary = Omit<Version, "content"> & { content: Pick<Content, "name"> };
type Activity = { _id: string; actorName: string; action: string; reason: string; createdAt: string };
const blank = (): Content => ({ name: "", description: "", body: "", acknowledgementText: "I confirm that I have read and understood this policy." });
const actions: Record<string, string> = { publish: "Publish version", "discard-draft": "Discard draft", archive: "Archive policy", restore: "Restore policy" };

function PolicyDrawer({ id, canManage, onClose, onChanged }: { id?: string; canManage: boolean; onClose: () => void; onChanged: () => void }) {
  const t = useWorkspaceV2Tokens();
  const [policy, setPolicy] = useState<Policy | null>(null), [content, setContent] = useState<Content>(blank), [editing, setEditing] = useState(!id), [dirty, setDirty] = useState(false), [closeConfirm, setCloseConfirm] = useState(false);
  const [loading, setLoading] = useState(Boolean(id)), [busy, setBusy] = useState(false), [error, setError] = useState(""), [reload, setReload] = useState(0), [reason, setReason] = useState(""), [action, setAction] = useState("");
  const [versions, setVersions] = useState<Page<VersionSummary>>({ data: [], pagination: emptyPage }), [versionPage, setVersionPage] = useState(1), [audit, setAudit] = useState<Page<Activity>>({ data: [], pagination: emptyPage }), [auditPage, setAuditPage] = useState(1);
  const [published, setPublished] = useState<Version | null>(null), [reading, setReading] = useState(false), [historyLoading, setHistoryLoading] = useState(false);
  const intent = useRef<{ signature: string; requestId: string } | null>(null);
  const target = id || policy?._id;
  useEffect(() => {
    if (!target) return;
    const controller = new AbortController(); setLoading(true); setError("");
    onboardingGet<{ data: Policy }>(`/policies/${target}`, undefined, controller.signal).then(({ data }) => { if (!controller.signal.aborted) setPolicy(data); }).catch((err) => { if (!controller.signal.aborted) setError(getApiErrorMessage(err)); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [target, reload]);
  useEffect(() => {
    if (!target || editing) return;
    const controller = new AbortController(); setHistoryLoading(true);
    const load = async () => {
      try {
        const history = await onboardingGet<Page<VersionSummary>>(`/policies/${target}/versions`, { page: versionPage, limit: 10 }, controller.signal);
        const events = await onboardingGet<Page<Activity>>(`/policies/${target}/audit`, { page: auditPage, limit: 10 }, controller.signal);
        if (!controller.signal.aborted) { setVersions(history); setAudit(events); }
      } catch (err) { if (!controller.signal.aborted) setError(getApiErrorMessage(err)); }
      finally { if (!controller.signal.aborted) setHistoryLoading(false); }
    };
    void load(); return () => controller.abort();
  }, [target, policy?.revision, editing, versionPage, auditPage]);
  const change = (key: keyof Content, value: string) => { setContent((current) => ({ ...current, [key]: value })); setDirty(true); };
  const edit = () => { if (!policy) return; setContent({ name: policy.name, description: policy.description, body: policy.body, acknowledgementText: policy.acknowledgementText }); setEditing(true); setReason(""); setAction(""); setError(""); };
  const close = () => { if (busy || reading) return; if (dirty) setCloseConfirm(true); else onClose(); };
  const save = async (command = "") => {
    if (busy || !canManage) return;
    const path = command ? `/policies/${target}/${command}` : target ? `/policies/${target}` : "/policies";
    const payload = { ...(!command ? content : {}), ...(policy ? { revision: policy.revision, reason: reason.trim() } : {}) };
    const signature = JSON.stringify({ path, payload });
    if (intent.current?.signature !== signature) intent.current = { signature, requestId: crypto.randomUUID() };
    setBusy(true); setError("");
    try {
      const response = await onboardingSave<Policy>(path, { ...payload, requestId: intent.current.requestId }, !command && target ? "put" : "post");
      setPolicy(response.data); setEditing(false); setDirty(false); setAction(""); setReason(""); setPublished(null); intent.current = null; onChanged();
    } catch (err) { setError(getApiErrorMessage(err)); }
    finally { setBusy(false); }
  };
  const readVersion = async (version: VersionSummary) => {
    setReading(true); setError("");
    try { setPublished((await onboardingGet<{ data: Version }>(`/policies/${target}/versions/${version._id}`)).data); }
    catch (err) { setError(getApiErrorMessage(err)); }
    finally { setReading(false); }
  };
  const valid = content.name.trim().length >= 2 && content.body.trim().length >= 20 && content.acknowledgementText.trim().length >= 10 && (!policy || reason.trim().length >= 3);
  return <><DashboardDrawer isOpen onClose={close} titlePrefix={editing ? policy ? "Edit policy draft" : "New onboarding policy" : "Onboarding policy"} maxW={{ base: "100%", lg: "850px" }} footerContent={editing ? <HStack w="100%" justify="end" spacing={2}><Button variant="ghost" borderRadius="full" isDisabled={busy} onClick={close}>Close</Button><Button borderRadius="full" px={6} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} leftIcon={<FiSave />} isLoading={busy} isDisabled={!valid} onClick={() => void save()}>Save draft</Button></HStack> : undefined}>
    <Stack spacing={4} minW={0}>
      {error && <Alert status="error" borderRadius="12px"><AlertIcon />{error}</Alert>}
      {loading ? <Skeleton h="200px" borderRadius="14px" /> : editing ? <Box p={{ base: 3.5, md: 4 }} borderRadius="16px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.borderColor}><Stack spacing={4}>
        <FormControl isRequired><FormLabel htmlFor="onboarding-policy-name" fontSize="xs" fontWeight="700" color={t.mutedColor}>Policy name</FormLabel><Input id="onboarding-policy-name" borderRadius="12px" bg={t.subtleSurfaceBg} borderColor={t.borderColor} value={content.name} maxLength={150} isDisabled={busy} onChange={(event) => change("name", event.target.value)} /></FormControl>
        <FormControl><FormLabel htmlFor="onboarding-policy-description" fontSize="xs" fontWeight="700" color={t.mutedColor}>Summary</FormLabel><Textarea id="onboarding-policy-description" borderRadius="12px" bg={t.subtleSurfaceBg} borderColor={t.borderColor} value={content.description} maxLength={2000} isDisabled={busy} onChange={(event) => change("description", event.target.value)} /></FormControl>
        <FormControl isRequired><FormLabel htmlFor="onboarding-policy-body" fontSize="xs" fontWeight="700" color={t.mutedColor}>Policy text</FormLabel><Textarea id="onboarding-policy-body" borderRadius="12px" bg={t.subtleSurfaceBg} borderColor={t.borderColor} value={content.body} rows={14} maxLength={40000} isDisabled={busy} onChange={(event) => change("body", event.target.value)} /></FormControl>
        <FormControl isRequired><FormLabel htmlFor="onboarding-policy-statement" fontSize="xs" fontWeight="700" color={t.mutedColor}>Employee acknowledgement statement</FormLabel><Textarea id="onboarding-policy-statement" borderRadius="12px" bg={t.subtleSurfaceBg} borderColor={t.borderColor} value={content.acknowledgementText} maxLength={1000} isDisabled={busy} onChange={(event) => change("acknowledgementText", event.target.value)} /></FormControl>
        {policy && <FormControl isRequired><FormLabel htmlFor="onboarding-policy-save-reason" fontSize="xs" fontWeight="700" color={t.mutedColor}>Change reason</FormLabel><Textarea id="onboarding-policy-save-reason" borderRadius="12px" bg={t.subtleSurfaceBg} borderColor={t.borderColor} value={reason} maxLength={1000} isDisabled={busy} onChange={(event) => { setReason(event.target.value); setDirty(true); }} /></FormControl>}
      </Stack></Box> : policy ? <>
        <Box p={{ base: 3.5, md: 4 }} borderRadius="16px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.borderColor}>
          <Heading size="md" overflowWrap="anywhere" color={t.headingColor}>{policy.name}</Heading>
          <HStack flexWrap="wrap" mt={2} spacing={2}><Badge borderRadius="full" px={2.5} colorScheme={policy.status === "published" ? "green" : "gray"}>{policy.status}</Badge>{policy.publishedVersion > 0 && <Badge borderRadius="full" px={2.5}>Published v{policy.publishedVersion}</Badge>}{policy.hasDraft && <Badge borderRadius="full" px={2.5} colorScheme="yellow">Unpublished draft</Badge>}</HStack>
          <HStack flexWrap="wrap" gap={2} mt={3.5}>{canManage && <>{policy.status === "archived" ? <Button size="sm" borderRadius="full" onClick={() => { setAction("restore"); setReason(""); }}>Restore</Button> : <><Button size="sm" variant="outline" borderRadius="full" borderColor={t.borderColor} isDisabled={busy || reading} onClick={edit}>{policy.hasDraft ? "Edit draft" : "Create new version"}</Button>{policy.hasDraft && <Button size="sm" borderRadius="full" bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} onClick={() => { setAction("publish"); setReason(""); }}>Publish version</Button>}{policy.hasDraft && policy.publishedVersion > 0 && <Button size="sm" variant="outline" borderRadius="full" borderColor={t.borderColor} onClick={() => { setAction("discard-draft"); setReason(""); }}>Discard draft</Button>}<Button size="sm" variant="outline" borderRadius="full" borderColor={t.borderColor} onClick={() => { setAction("archive"); setReason(""); }}>Archive</Button></>}</>}<Button size="sm" variant="ghost" borderRadius="full" isDisabled={busy || reading} onClick={() => { setPublished(null); setAction(""); setReload((value) => value + 1); }}>Reload</Button></HStack>
        </Box>
        {action && <Box p={{ base: 3.5, md: 4 }} borderRadius="16px" bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor}><Stack spacing={3}><Text fontWeight="700" color={t.headingColor}>{actions[action]}</Text>{action === "publish" && <Alert status="info" borderRadius="12px"><AlertIcon />Existing checklist tasks keep their pinned version. Update and publish the checklist separately to use the new policy.</Alert>}<FormControl isRequired><FormLabel htmlFor="onboarding-policy-action-reason" fontSize="xs" fontWeight="700" color={t.mutedColor}>Reason</FormLabel><Textarea id="onboarding-policy-action-reason" borderRadius="12px" bg={t.subtleSurfaceBg} borderColor={t.borderColor} value={reason} isDisabled={busy} maxLength={1000} onChange={(event) => setReason(event.target.value)} /></FormControl><HStack spacing={2}><Button size="sm" variant="ghost" borderRadius="full" isDisabled={busy} onClick={() => setAction("")}>Cancel</Button><Button size="sm" borderRadius="full" bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} isLoading={busy} isDisabled={reason.trim().length < 3} onClick={() => void save(action)}>{actions[action]}</Button></HStack></Stack></Box>}
        <Box p={{ base: 3.5, md: 4 }} borderRadius="16px" bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor}><Heading size="sm" mb={2.5} color={t.headingColor}>{policy.hasDraft ? "Saved draft" : "Current policy text"}</Heading><Text fontSize="sm" whiteSpace="pre-wrap" overflowWrap="anywhere" color={t.mutedColor}>{policy.description}</Text><Text mt={3} fontSize="sm" whiteSpace="pre-wrap" overflowWrap="anywhere" color={t.headingColor}>{policy.body}</Text><Text fontWeight="700" fontSize="xs" textTransform="uppercase" letterSpacing="0.06em" color={t.mutedColor} mt={4}>Acknowledgement statement</Text><Text mt={1} fontSize="sm" whiteSpace="pre-wrap" overflowWrap="anywhere" color={t.headingColor}>{policy.acknowledgementText}</Text></Box>
        <Box p={{ base: 3.5, md: 4 }} borderRadius="16px" bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor}><Heading size="sm" mb={3} color={t.headingColor}>Published versions</Heading>{historyLoading ? <Skeleton h="70px" borderRadius="12px" /> : !versions.data.length ? <Text fontSize="sm" color={t.mutedColor}>No published versions.</Text> : <Stack spacing={3}>{versions.data.map((version) => <HStack key={version._id} justify="space-between" flexWrap="wrap" p={3} borderRadius="12px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.borderColor}><Box><Text fontWeight="600" fontSize="sm" color={t.headingColor}>{version.content.name} | v{version.version}</Text><Text fontSize="xs" color={t.mutedColor}>{new Date(version.createdAt).toLocaleString()}</Text><Text fontSize="sm" overflowWrap="anywhere" mt={1}>{version.reason}</Text></Box><Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} isLoading={reading} isDisabled={busy} onClick={() => void readVersion(version)}>Read version</Button></HStack>)}</Stack>}{versions.pagination.totalPages > 1 && <Pagination currentPage={versionPage} totalPages={versions.pagination.totalPages} onPageChange={setVersionPage} />}</Box>
        {published && <Box p={{ base: 3.5, md: 4 }} borderRadius="16px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.borderColor}><HStack justify="space-between"><Heading size="sm" color={t.headingColor}>{published.content.name} | v{published.version}</Heading><Button size="xs" variant="ghost" borderRadius="full" onClick={() => setPublished(null)}>Hide</Button></HStack><Text mt={3} fontSize="sm" whiteSpace="pre-wrap" overflowWrap="anywhere">{published.content.description}</Text><Text mt={3} fontSize="sm" whiteSpace="pre-wrap" overflowWrap="anywhere">{published.content.body}</Text><Text mt={4} fontSize="sm" whiteSpace="pre-wrap" overflowWrap="anywhere">{published.content.acknowledgementText}</Text></Box>}
        <Box p={{ base: 3.5, md: 4 }} borderRadius="16px" bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor}><Heading size="sm" mb={3} color={t.headingColor}>Activity</Heading>{historyLoading ? <Skeleton h="70px" borderRadius="12px" /> : <Stack spacing={2.5}>{audit.data.map((event) => <Box key={event._id} p={3} borderRadius="12px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.borderColor}><Text fontSize="sm" fontWeight="600" color={t.headingColor}>{event.action}</Text><Text fontSize="xs" color={t.mutedColor}>{event.actorName} | {new Date(event.createdAt).toLocaleString()}</Text><Text fontSize="sm" whiteSpace="pre-wrap" overflowWrap="anywhere" mt={1}>{event.reason}</Text></Box>)}</Stack>}{audit.pagination.totalPages > 1 && <Pagination currentPage={auditPage} totalPages={audit.pagination.totalPages} onPageChange={setAuditPage} />}</Box>
      </> : <Button borderRadius="full" onClick={() => setReload((value) => value + 1)}>Reload policy</Button>}
    </Stack>
  </DashboardDrawer><ConfirmationModal isOpen={closeConfirm} onClose={() => setCloseConfirm(false)} onConfirm={onClose} title="Discard unsaved policy changes?" description="Your unsaved policy text will be lost." confirmText="Discard changes" tone="warning" /></>;
}

export default function OnboardingPoliciesWorkspace() {
  const t = useWorkspaceV2Tokens();
  const [rows, setRows] = useState<Page<Policy>>({ data: [], pagination: emptyPage });
  const [canManage, setCanManage] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [viewMode, setViewMode] = useState<"table" | "compact">("table");
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [opened, setOpened] = useState<{ id?: string } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    onboardingGet<Page<Policy> & { canManage: boolean }>(
      "/policies",
      { page, limit: 20, status, search: query || undefined },
      controller.signal
    )
      .then((response) => {
        if (!controller.signal.aborted) {
          setRows(response);
          setCanManage(response.canManage);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, status, query, reload]);

  return (
    <Stack spacing={3.5} minW={0}>
      {error && (
        <Alert status="error" borderRadius="16px" boxShadow={t.cardShadow}>
          <AlertIcon />
          {error}
        </Alert>
      )}

      <Box
        bg={t.surfaceBg}
        borderWidth="1px"
        borderColor={t.borderColor}
        borderRadius="18px"
        overflow="hidden"
        boxShadow={t.cardShadow}
        minW={0}
      >
        <Box px={{ base: 3.5, md: 5 }} py={3.5} borderBottomWidth="1px" borderColor={t.borderColor}>
          <Flex
            justify="space-between"
            align={{ base: "stretch", xl: "center" }}
            gap={3}
            direction={{ base: "column", xl: "row" }}
          >
            <Flex gap={2.5} direction={{ base: "column", sm: "row" }} align={{ base: "stretch", sm: "center" }} flex="1" minW={0} wrap="wrap">
              <InputGroup size="sm" maxW={{ base: "100%", sm: "260px" }}>
                <InputLeftElement pointerEvents="none" h="36px">
                  <Icon as={FiSearch} color={t.mutedColor} />
                </InputLeftElement>
                <Input
                  aria-label="Search onboarding policies"
                  h="36px"
                  placeholder="Search policies..."
                  value={search}
                  borderRadius="full"
                  bg={t.subtleSurfaceBg}
                  borderColor={t.borderColor}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </InputGroup>

              <HStack
                spacing={1}
                bg={t.subtleSurfaceBg}
                p={1}
                borderRadius="full"
                borderWidth="1px"
                borderColor={t.borderColor}
                w="max-content"
              >
                {(["all", "draft", "published", "archived"] as const).map((st) => (
                  <Button
                    key={st}
                    size="xs"
                    h="26px"
                    borderRadius="full"
                    px={3}
                    textTransform="capitalize"
                    variant={status === st ? "solid" : "ghost"}
                    colorScheme={status === st ? "blue" : "gray"}
                    onClick={() => {
                      setStatus(st);
                      setPage(1);
                    }}
                  >
                    {st === "all" ? "All" : st}
                  </Button>
                ))}
              </HStack>
            </Flex>

            <HStack spacing={2.5} justify={{ base: "space-between", xl: "flex-end" }} flexShrink={0} wrap="wrap">
              <Text fontSize="xs" color={t.mutedColor} fontWeight="700">
                {rows.pagination.total} {rows.pagination.total === 1 ? "policy" : "policies"}
              </Text>

              <HStack
                display={{ base: "none", lg: "flex" }}
                spacing={1}
                bg={t.subtleSurfaceBg}
                p={1}
                borderRadius="full"
                borderWidth="1px"
                borderColor={t.borderColor}
              >
                <Button
                  size="xs"
                  h="26px"
                  borderRadius="full"
                  px={3}
                  leftIcon={<FiTable />}
                  variant={viewMode === "table" ? "solid" : "ghost"}
                  colorScheme={viewMode === "table" ? "blue" : "gray"}
                  onClick={() => setViewMode("table")}
                >
                  Table
                </Button>
                <Button
                  size="xs"
                  h="26px"
                  borderRadius="full"
                  px={3}
                  leftIcon={<FiList />}
                  variant={viewMode === "compact" ? "solid" : "ghost"}
                  colorScheme={viewMode === "compact" ? "blue" : "gray"}
                  onClick={() => setViewMode("compact")}
                >
                  Compact
                </Button>
              </HStack>

              <Tooltip label="Reload policies">
                <IconButton
                  aria-label="Reload policies"
                  size="sm"
                  h="34px"
                  w="34px"
                  borderRadius="full"
                  borderColor={t.borderColor}
                  variant="outline"
                  isLoading={loading}
                  icon={<FiRefreshCw />}
                  onClick={() => setReload((value) => value + 1)}
                />
              </Tooltip>

              {canManage && (
                <Button
                  size="sm"
                  h="34px"
                  borderRadius="full"
                  px={4}
                  colorScheme="blue"
                  bgGradient={`linear(to-r, ${t.accentHex}, #7C3AED)`}
                  leftIcon={<FiPlus />}
                  onClick={() => setOpened({})}
                >
                  New policy
                </Button>
              )}
            </HStack>
          </Flex>
        </Box>

        {!rows.data.length ? (
          <Text p={10} textAlign="center" color={t.mutedColor} fontWeight="600">
            {loading ? "Loading policies..." : "No policies found."}
          </Text>
        ) : (
          <>
            {viewMode === "table" && (
              <Box display={{ base: "none", lg: "block" }}>
                <TableContainer>
                  <Table size="md">
                    <Thead bg={t.tableHeadBg}>
                      <Tr>
                        <Th fontSize="11px" color={t.mutedColor} py={3.5}>Policy</Th>
                        <Th fontSize="11px" color={t.mutedColor} py={3.5}>Status</Th>
                        <Th fontSize="11px" color={t.mutedColor} py={3.5}>Published version</Th>
                        <Th fontSize="11px" color={t.mutedColor} py={3.5} textAlign="right">Action</Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {rows.data.map((policy) => (
                        <Tr
                          key={policy._id}
                          _hover={{ bg: t.hoverSurfaceBg }}
                          cursor="pointer"
                          onClick={() => setOpened({ id: policy._id })}
                        >
                          <Td py={3.5} borderColor={t.subtleBorderColor} whiteSpace="normal" minW="180px">
                            <Text fontWeight="700" fontSize="sm" color={t.headingColor}>
                              {policy.name}
                            </Text>
                            {policy.description && (
                              <Text fontSize="xs" color={t.mutedColor} overflowWrap="anywhere" mt={0.5} noOfLines={2}>
                                {policy.description}
                              </Text>
                            )}
                          </Td>
                          <Td py={3.5} borderColor={t.subtleBorderColor}>
                            <HStack spacing={1.5}>
                              <Badge colorScheme={policy.status === "published" ? "green" : "gray"} variant="subtle" borderRadius="full" px={2.5} textTransform="capitalize">
                                {policy.status}
                              </Badge>
                              {policy.hasDraft && (
                                <Badge colorScheme="yellow" variant="subtle" borderRadius="full" px={2} fontSize="10px">
                                  Draft
                                </Badge>
                              )}
                            </HStack>
                          </Td>
                          <Td py={3.5} borderColor={t.subtleBorderColor} fontSize="xs" color={t.bodyColor}>
                            {policy.publishedVersion ? `v${policy.publishedVersion}` : "Not published"}
                          </Td>
                          <Td py={3.5} borderColor={t.subtleBorderColor} textAlign="right">
                            <Button
                              size="xs"
                              h="28px"
                              borderRadius="full"
                              px={3}
                              variant="outline"
                              borderColor={t.borderColor}
                              rightIcon={<FiArrowRight />}
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpened({ id: policy._id });
                              }}
                            >
                              Open
                            </Button>
                          </Td>
                        </Tr>
                      ))}
                    </Tbody>
                  </Table>
                </TableContainer>
              </Box>
            )}

            <VStack
              display={viewMode === "compact" ? "flex" : { base: "flex", lg: "none" }}
              spacing={0}
              align="stretch"
              divider={<Divider borderColor={t.subtleBorderColor} />}
            >
              {rows.data.map((policy) => (
                <Flex
                  key={policy._id}
                  px={{ base: 3.5, md: 5 }}
                  py={3.5}
                  align={{ base: "flex-start", sm: "center" }}
                  justify="space-between"
                  direction={{ base: "column", sm: "row" }}
                  gap={3}
                  borderLeftWidth="4px"
                  borderLeftColor={t.accentHex}
                  _hover={{ bg: t.hoverSurfaceBg }}
                  cursor="pointer"
                  onClick={() => setOpened({ id: policy._id })}
                >
                  <Box minW={0} flex="1">
                    <HStack spacing={2} wrap="wrap">
                      <Text fontWeight="800" fontSize="sm" color={t.headingColor}>
                        {policy.name}
                      </Text>
                      <Badge colorScheme={policy.status === "published" ? "green" : "gray"} variant="subtle" borderRadius="full" px={2.5} fontSize="10px" textTransform="capitalize">
                        {policy.status}
                      </Badge>
                      {policy.hasDraft && (
                        <Badge colorScheme="yellow" borderRadius="full" px={2} fontSize="10px">
                          Draft
                        </Badge>
                      )}
                    </HStack>
                    {policy.description && (
                      <Text fontSize="xs" color={t.mutedColor} mt={1} noOfLines={2}>
                        {policy.description}
                      </Text>
                    )}
                    <Text fontSize="xs" color={t.mutedColor} mt={1}>
                      {policy.publishedVersion ? `Published v${policy.publishedVersion}` : "Not published"}
                    </Text>
                  </Box>
                  <Button
                    size="xs"
                    h="28px"
                    borderRadius="full"
                    px={3}
                    variant="outline"
                    borderColor={t.borderColor}
                    rightIcon={<FiArrowRight />}
                    flexShrink={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpened({ id: policy._id });
                    }}
                  >
                    Open
                  </Button>
                </Flex>
              ))}
            </VStack>

            {rows.pagination.totalPages > 1 && (
              <Flex px={{ base: 4, md: 5 }} py={3} borderTopWidth="1px" borderColor={t.subtleBorderColor} justify="flex-end">
                <Pagination currentPage={page} totalPages={rows.pagination.totalPages} onPageChange={setPage} />
              </Flex>
            )}
          </>
        )}
      </Box>

      {opened && (
        <PolicyDrawer
          key={opened.id || "new"}
          id={opened.id}
          canManage={canManage}
          onClose={() => setOpened(null)}
          onChanged={() => setReload((value) => value + 1)}
        />
      )}
    </Stack>
  );
}
