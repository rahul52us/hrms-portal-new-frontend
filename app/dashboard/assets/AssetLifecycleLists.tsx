"use client";
import { Alert, AlertIcon, Badge, Box, Button, Flex, HStack, Input, InputGroup, InputLeftElement, Select, Stack, Table, TableContainer, Tbody, Td, Text, Th, Thead, Tr } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { FiLayers, FiList, FiSearch } from "react-icons/fi";
import Pagination from "@/app/component/common/pagination/Pagination";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { AssetDisposal, assetFailure, assetGet, assetMoneyLabel, AssetPurchaseProfile, assetSave, emptyPage, Page, statusLabel } from "./assetApi";
export function AssetDisposalsList({ assetId, reload, onOpen }: { assetId?: string; reload: number; onOpen: (id: string) => void }) {
  const t = useWorkspaceV2Tokens();
  const [viewMode, setViewMode] = useState<"table" | "compact">("table");
  const [data, setData] = useState<Page<AssetDisposal>>({ data: [], pagination: emptyPage }), [page, setPage] = useState(1), [status, setStatus] = useState(assetId ? "all" : "pending"), [search, setSearch] = useState(""), [query, setQuery] = useState(""), [loading, setLoading] = useState(true), [error, setError] = useState("");
  useEffect(() => { const timer = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300); return () => clearTimeout(timer); }, [search]);
  useEffect(() => { const controller = new AbortController(); setLoading(true); setError(""); assetGet<typeof data>("/disposals", { assetId, status, search: query || undefined, page, limit: 20 }, controller.signal).then(value => { if (!controller.signal.aborted) setData(value); }).catch(err => { if (!controller.signal.aborted) setError(assetFailure(err)); }).finally(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort(); }, [assetId, reload, page, status, query]);
  return <Box bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden" minW={0}>
    <Flex p={{ base: 3.5, md: 4 }} borderBottomWidth="1px" borderColor={t.borderColor} justify="space-between" align={{ base: "stretch", md: "center" }} direction={{ base: "column", md: "row" }} gap={3}>
      <HStack gap={2.5} flexWrap="wrap" flex={1}>
        <InputGroup size="sm" maxW={{ base: "100%", md: "360px" }}>
          <InputLeftElement pointerEvents="none" color={t.mutedColor}><FiSearch /></InputLeftElement>
          <Input aria-label="Search disposal requests" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} placeholder="Asset, reference or recipient" value={search} onChange={event => setSearch(event.target.value)} />
        </InputGroup>
        <Select aria-label="Disposal status" size="sm" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} maxW={{ base: "100%", md: "220px" }} value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}><option value="all">All disposals</option>{["pending", "approved", "completed", "rejected", "withdrawn"].map(value => <option key={value} value={value}>{statusLabel(value)}</option>)}</Select>
      </HStack>
      <HStack display={{ base: "none", lg: "flex" }} p={1} bg={t.subtleSurfaceBg} borderRadius="full" borderWidth="1px" borderColor={t.borderColor} spacing={0.5} flexShrink={0}>
        <Button size="xs" borderRadius="full" leftIcon={<FiList />} variant="ghost" fontWeight={viewMode === "table" ? "700" : "600"} bg={viewMode === "table" ? t.pillBg : "transparent"} color={viewMode === "table" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "table" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("table")}>Table</Button>
        <Button size="xs" borderRadius="full" leftIcon={<FiLayers />} variant="ghost" fontWeight={viewMode === "compact" ? "700" : "600"} bg={viewMode === "compact" ? t.pillBg : "transparent"} color={viewMode === "compact" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "compact" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("compact")}>Compact</Button>
      </HStack>
    </Flex>
    {error && <Box p={3.5}><Alert status="error" borderRadius="12px"><AlertIcon />{error}</Alert></Box>}
    {viewMode === "table" && <Box display={{ base: "none", lg: "block" }}>
      <TableContainer overflowX="auto"><Table size="sm"><Thead bg={t.tableHeadBg}><Tr><Th>Asset</Th><Th>Method / recipient</Th><Th>Agreed proceeds</Th><Th>Status</Th><Th textAlign="right">Action</Th></Tr></Thead><Tbody>{!data.data.length && <Tr><Td colSpan={5} py={8} textAlign="center" color={t.mutedColor}>{loading ? "Loading disposals..." : "No disposal requests in this view."}</Td></Tr>}{data.data.map(row => <Tr key={row._id} _hover={{ bg: t.hoverSurfaceBg }}><Td whiteSpace="normal" minW="180px"><Text fontWeight="700" color={t.headingColor}>{row.assetSnapshot.name}</Text><Text fontSize="xs" color={t.mutedColor}>{row.assetSnapshot.tag} | {row.reference}</Text></Td><Td whiteSpace="normal"><Text fontSize="sm">{statusLabel(row.method)}</Text><Text fontSize="xs" color={t.mutedColor} overflowWrap="anywhere">{row.recipient}</Text></Td><Td fontWeight="600">{assetMoneyLabel(row.proceedsMinor, row.currency)}</Td><Td><Badge borderRadius="full" px={2}>{row.status}</Badge></Td><Td textAlign="right"><Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} onClick={() => onOpen(row._id)}>Open</Button></Td></Tr>)}</Tbody></Table></TableContainer>
    </Box>}
    <Box display={{ base: "block", lg: viewMode === "compact" ? "block" : "none" }} p={{ base: 3, md: 3.5 }}>
      {!data.data.length ? <Text fontSize="sm" color={t.mutedColor} textAlign="center" py={6}>{loading ? "Loading disposals..." : "No disposal requests in this view."}</Text> : (
        <Stack spacing={2.5}>{data.data.map(row => (
          <Flex key={row._id} p={3} borderRadius="14px" borderWidth="1px" borderColor={t.borderColor} borderLeftWidth="4px" borderLeftColor={t.accentHex} bg={t.subtleSurfaceBg} justify="space-between" align={{ base: "start", sm: "center" }} direction={{ base: "column", sm: "row" }} gap={2.5}>
            <Box minW={0}>
              <HStack spacing={2} flexWrap="wrap"><Text fontWeight="700" fontSize="sm" color={t.headingColor}>{row.assetSnapshot.name}</Text><Badge borderRadius="full" px={2}>{row.status}</Badge></HStack>
              <Text fontSize="xs" color={t.mutedColor} mt={0.5}>{row.assetSnapshot.tag} · {row.reference} · {statusLabel(row.method)} · {row.recipient}</Text>
              <Text fontSize="xs" fontWeight="600" mt={0.5}>Proceeds: {assetMoneyLabel(row.proceedsMinor, row.currency)}</Text>
            </Box>
            <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} flexShrink={0} onClick={() => onOpen(row._id)}>Open</Button>
          </Flex>
        ))}</Stack>
      )}
    </Box>
    {data.pagination.totalPages > 1 && <Box px={{ base: 3.5, md: 4 }} py={3} borderTopWidth="1px" borderColor={t.borderColor}><Pagination currentPage={page} totalPages={data.pagination.totalPages} onPageChange={setPage} /></Box>}
  </Box>;
}
export function AssetPurchasesList({ reload, canManage, onOpen }: { reload: number; canManage: boolean; onOpen: (id: string) => void }) {
  const t = useWorkspaceV2Tokens();
  const [viewMode, setViewMode] = useState<"table" | "compact">("table");
  type Row = AssetPurchaseProfile & { asset: { _id: string; tag: string; name: string; status: string } };
  const [data, setData] = useState<Page<Row>>({ data: [], pagination: emptyPage }), [page, setPage] = useState(1), [state, setState] = useState("all"), [search, setSearch] = useState(""), [query, setQuery] = useState(""), [loading, setLoading] = useState(true), [error, setError] = useState(""), [checking, setChecking] = useState(false), [notice, setNotice] = useState("");
  useEffect(() => { const timer = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300); return () => clearTimeout(timer); }, [search]);
  useEffect(() => { const controller = new AbortController(); setLoading(true); setError(""); assetGet<typeof data>("/purchases", { state, search: query || undefined, page, limit: 20 }, controller.signal).then(value => { if (!controller.signal.aborted) setData(value); }).catch(err => { if (!controller.signal.aborted) setError(assetFailure(err)); }).finally(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort(); }, [reload, page, state, query]);
  const check = async () => { if (checking) return; setChecking(true); setError(""); setNotice(""); try { const result = await assetSave<{ checked: number; notices: number }>("/warranty-reminders/run", {}); setNotice(`${result.data.checked} profiles checked; ${result.data.notices} warranty alerts prepared.`); } catch (err) { setError(assetFailure(err)); } finally { setChecking(false); } };
  return <Box bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden" minW={0}>
    <Flex p={{ base: 3.5, md: 4 }} borderBottomWidth="1px" borderColor={t.borderColor} justify="space-between" align={{ base: "stretch", lg: "center" }} direction={{ base: "column", lg: "row" }} gap={3}>
      <HStack flexWrap="wrap" gap={2.5} flex={1}>
        <InputGroup size="sm" maxW={{ base: "100%", md: "360px" }}>
          <InputLeftElement pointerEvents="none" color={t.mutedColor}><FiSearch /></InputLeftElement>
          <Input aria-label="Search purchases and warranties" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} placeholder="Asset, vendor or invoice" value={search} onChange={event => setSearch(event.target.value)} />
        </InputGroup>
        <Select aria-label="Warranty status filter" size="sm" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} maxW={{ base: "100%", md: "260px" }} value={state} onChange={event => { setState(event.target.value); setPage(1); }}><option value="all">All saved purchase profiles</option><option value="expiring">Expiring within 30 days</option><option value="expired">Expired warranties</option><option value="not_recorded">Warranty end not recorded</option></Select>
      </HStack>
      <HStack spacing={2} flexShrink={0} flexWrap="wrap">
        <HStack display={{ base: "none", lg: "flex" }} p={1} bg={t.subtleSurfaceBg} borderRadius="full" borderWidth="1px" borderColor={t.borderColor} spacing={0.5}>
          <Button size="xs" borderRadius="full" leftIcon={<FiList />} variant="ghost" fontWeight={viewMode === "table" ? "700" : "600"} bg={viewMode === "table" ? t.pillBg : "transparent"} color={viewMode === "table" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "table" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("table")}>Table</Button>
          <Button size="xs" borderRadius="full" leftIcon={<FiLayers />} variant="ghost" fontWeight={viewMode === "compact" ? "700" : "600"} bg={viewMode === "compact" ? t.pillBg : "transparent"} color={viewMode === "compact" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "compact" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("compact")}>Compact</Button>
        </HStack>
        {canManage && <Button size="sm" variant="outline" borderRadius="full" borderColor={t.borderColor} isLoading={checking} onClick={() => void check()}>Run reminder check</Button>}
      </HStack>
    </Flex>
    {(error || notice) && <Stack p={3.5} spacing={2}>{error && <Alert status="error" borderRadius="12px"><AlertIcon />{error}</Alert>}{notice && <Alert status="info" borderRadius="12px"><AlertIcon />{notice}</Alert>}</Stack>}
    {viewMode === "table" && <Box display={{ base: "none", lg: "block" }}>
      <TableContainer overflowX="auto"><Table size="sm"><Thead bg={t.tableHeadBg}><Tr><Th>Asset</Th><Th>Vendor / purchase date</Th><Th>Purchase cost</Th><Th>Warranty valid through</Th><Th textAlign="right">Action</Th></Tr></Thead><Tbody>{!data.data.length && <Tr><Td colSpan={5} py={8} textAlign="center" color={t.mutedColor}>{loading ? "Loading purchase profiles..." : "No saved profiles in this view. Add details from an asset's Purchase and warranty tab."}</Td></Tr>}{data.data.map(row => <Tr key={row.asset._id} _hover={{ bg: t.hoverSurfaceBg }}><Td whiteSpace="normal" minW="180px"><Text fontWeight="700" color={t.headingColor}>{row.asset.name}</Text><Text fontSize="xs" color={t.mutedColor}>{row.asset.tag} | {statusLabel(row.asset.status)}</Text></Td><Td whiteSpace="normal"><Text fontSize="sm">{row.vendor || "Not recorded"}</Text><Text fontSize="xs" color={t.mutedColor}>{row.purchaseDate || "Not recorded"}</Text></Td><Td fontWeight="600">{assetMoneyLabel(row.costMinor, row.currency)}</Td><Td><Text fontSize="xs" mb={1}>{row.warrantyEnd || "Not recorded"}</Text><Badge borderRadius="full" px={2} colorScheme={row.warranty.status === "expired" ? "red" : row.warranty.status === "expiring" ? "orange" : "gray"}>{statusLabel(row.warranty.status)}</Badge></Td><Td textAlign="right"><Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} onClick={() => onOpen(row.asset._id)}>Open</Button></Td></Tr>)}</Tbody></Table></TableContainer>
    </Box>}
    <Box display={{ base: "block", lg: viewMode === "compact" ? "block" : "none" }} p={{ base: 3, md: 3.5 }}>
      {!data.data.length ? <Text fontSize="sm" color={t.mutedColor} textAlign="center" py={6}>{loading ? "Loading purchase profiles..." : "No saved profiles in this view. Add details from an asset's Purchase and warranty tab."}</Text> : (
        <Stack spacing={2.5}>{data.data.map(row => (
          <Flex key={row.asset._id} p={3} borderRadius="14px" borderWidth="1px" borderColor={t.borderColor} borderLeftWidth="4px" borderLeftColor={row.warranty.status === "expired" ? "red.400" : row.warranty.status === "expiring" ? "orange.400" : t.accentHex} bg={t.subtleSurfaceBg} justify="space-between" align={{ base: "start", sm: "center" }} direction={{ base: "column", sm: "row" }} gap={2.5}>
            <Box minW={0}>
              <HStack spacing={2} flexWrap="wrap"><Text fontWeight="700" fontSize="sm" color={t.headingColor}>{row.asset.name}</Text><Badge borderRadius="full" px={2} colorScheme={row.warranty.status === "expired" ? "red" : row.warranty.status === "expiring" ? "orange" : "gray"}>{statusLabel(row.warranty.status)}</Badge></HStack>
              <Text fontSize="xs" color={t.mutedColor} mt={0.5}>{row.asset.tag} · {row.vendor || "Unknown vendor"} · Purchased {row.purchaseDate || "N/A"}</Text>
              <Text fontSize="xs" fontWeight="600" mt={0.5}>Cost: {assetMoneyLabel(row.costMinor, row.currency)} · Warranty: {row.warrantyEnd || "Not recorded"}</Text>
            </Box>
            <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} flexShrink={0} onClick={() => onOpen(row.asset._id)}>Open</Button>
          </Flex>
        ))}</Stack>
      )}
    </Box>
    {data.pagination.totalPages > 1 && <Box px={{ base: 3.5, md: 4 }} py={3} borderTopWidth="1px" borderColor={t.borderColor}><Pagination currentPage={page} totalPages={data.pagination.totalPages} onPageChange={setPage} /></Box>}
  </Box>;
}
