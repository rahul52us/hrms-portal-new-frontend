"use client";
import { Alert, AlertIcon, Badge, Box, Button, Flex, HStack, Input, InputGroup, InputLeftElement, Select, Stack, Table, TableContainer, Tbody, Td, Text, Th, Thead, Tr } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { FiLayers, FiList, FiSearch } from "react-icons/fi";
import Pagination from "@/app/component/common/pagination/Pagination";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { assetGet, assetMoneyLabel, emptyPage, Page, statusLabel, WriteOff } from "./assetApi";

export default function AssetWriteOffList({ reload, onOpen }: { reload: number; onOpen: (id: string) => void }) {
  const t = useWorkspaceV2Tokens();
  const [viewMode, setViewMode] = useState<"table" | "compact">("table");
  const [rows, setRows] = useState<Page<WriteOff>>({ data: [], pagination: emptyPage }), [page, setPage] = useState(1), [status, setStatus] = useState("pending"), [search, setSearch] = useState(""), [query, setQuery] = useState(""), [loading, setLoading] = useState(true), [error, setError] = useState("");
  useEffect(() => { const timer = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300); return () => clearTimeout(timer); }, [search]);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError(""); setRows({ data: [], pagination: emptyPage });
    assetGet<Page<WriteOff>>("/write-offs", { status, search: query || undefined, page, limit: 20 }, controller.signal).then((value) => { if (!controller.signal.aborted) setRows(value); }).catch((err) => { if (!controller.signal.aborted) setError(getApiErrorMessage(err)); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [status, page, query, reload]);
  return <Box bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden" minW={0}>
    <Flex p={{ base: 3.5, md: 4 }} borderBottomWidth="1px" borderColor={t.borderColor} justify="space-between" align={{ base: "stretch", md: "center" }} direction={{ base: "column", md: "row" }} gap={3}>
      <Box display="grid" gridTemplateColumns={{ base: "minmax(0, 1fr)", sm: "minmax(0, 2fr) minmax(160px, 1fr)" }} gap={2.5} flex={1}>
        <InputGroup size="sm">
          <InputLeftElement pointerEvents="none" color={t.mutedColor}><FiSearch /></InputLeftElement>
          <Input aria-label="Search asset write-offs" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} value={search} placeholder="Asset, incident, write-off or employee" onChange={(event) => setSearch(event.target.value)} />
        </InputGroup>
        <Select aria-label="Write-off status" size="sm" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>{["pending", "approved", "recovered", "rejected", "withdrawn", "all"].map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}</Select>
      </Box>
      <HStack display={{ base: "none", lg: "flex" }} p={1} bg={t.subtleSurfaceBg} borderRadius="full" borderWidth="1px" borderColor={t.borderColor} spacing={0.5} flexShrink={0}>
        <Button size="xs" borderRadius="full" leftIcon={<FiList />} variant="ghost" fontWeight={viewMode === "table" ? "700" : "600"} bg={viewMode === "table" ? t.pillBg : "transparent"} color={viewMode === "table" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "table" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("table")}>Table</Button>
        <Button size="xs" borderRadius="full" leftIcon={<FiLayers />} variant="ghost" fontWeight={viewMode === "compact" ? "700" : "600"} bg={viewMode === "compact" ? t.pillBg : "transparent"} color={viewMode === "compact" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "compact" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("compact")}>Compact</Button>
      </HStack>
    </Flex>
    {error && <Box p={3.5}><Alert status="error" borderRadius="12px"><AlertIcon />{error}</Alert></Box>}
    {viewMode === "table" && <Box display={{ base: "none", lg: "block" }}>
      <TableContainer overflowX="auto"><Table size="sm"><Thead bg={t.tableHeadBg}><Tr><Th>Asset / request</Th><Th>Last known custody</Th><Th>Recorded loss</Th><Th>Net recovery receipts</Th><Th>Status</Th><Th textAlign="right">Action</Th></Tr></Thead><Tbody>{!rows.data.length && <Tr><Td colSpan={6} py={8} textAlign="center" color={t.mutedColor}>{loading ? "Loading write-offs..." : "No write-offs in this view."}</Td></Tr>}{rows.data.map((row) => <Tr key={row._id} _hover={{ bg: t.hoverSurfaceBg }}><Td whiteSpace="normal" minW="180px"><Text fontWeight="700" color={t.headingColor} overflowWrap="anywhere">{row.assetSnapshot.name}</Text><Text fontSize="xs" color={t.mutedColor}>{row.assetSnapshot.tag} | {row.reference}</Text></Td><Td whiteSpace="normal" fontSize="sm">{row.lastKnownCustody === "employee" ? row.employeeName : row.lastKnownCustody === "service_provider" ? row.providerName || "Service provider" : "Company"}</Td><Td fontWeight="600">{assetMoneyLabel(row.amountMinor, row.currency)}</Td><Td>{assetMoneyLabel(row.recoveredAmountMinor, row.currency)}</Td><Td><Badge borderRadius="full" px={2} colorScheme={row.status === "pending" ? "orange" : row.status === "recovered" ? "green" : "gray"}>{statusLabel(row.status)}</Badge></Td><Td textAlign="right"><Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} onClick={() => onOpen(row._id)}>Open</Button></Td></Tr>)}</Tbody></Table></TableContainer>
    </Box>}
    <Box display={{ base: "block", lg: viewMode === "compact" ? "block" : "none" }} p={{ base: 3, md: 3.5 }}>
      {!rows.data.length ? <Text fontSize="sm" color={t.mutedColor} textAlign="center" py={6}>{loading ? "Loading write-offs..." : "No write-offs in this view."}</Text> : (
        <Stack spacing={2.5}>{rows.data.map((row) => (
          <Flex key={row._id} p={3} borderRadius="14px" borderWidth="1px" borderColor={t.borderColor} borderLeftWidth="4px" borderLeftColor={row.status === "pending" ? "orange.400" : row.status === "recovered" ? "green.400" : "gray.400"} bg={t.subtleSurfaceBg} justify="space-between" align={{ base: "start", sm: "center" }} direction={{ base: "column", sm: "row" }} gap={2.5}>
            <Box minW={0}>
              <HStack spacing={2} flexWrap="wrap"><Text fontWeight="700" fontSize="sm" color={t.headingColor}>{row.assetSnapshot.name}</Text><Badge borderRadius="full" px={2} colorScheme={row.status === "pending" ? "orange" : row.status === "recovered" ? "green" : "gray"}>{statusLabel(row.status)}</Badge></HStack>
              <Text fontSize="xs" color={t.mutedColor} mt={0.5}>{row.assetSnapshot.tag} · {row.reference} · Custody: {row.lastKnownCustody === "employee" ? row.employeeName : row.lastKnownCustody === "service_provider" ? row.providerName || "Service provider" : "Company"}</Text>
              <Text fontSize="xs" fontWeight="600" mt={0.5}>Loss: {assetMoneyLabel(row.amountMinor, row.currency)} · Recovered: {assetMoneyLabel(row.recoveredAmountMinor, row.currency)}</Text>
            </Box>
            <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} flexShrink={0} onClick={() => onOpen(row._id)}>Open</Button>
          </Flex>
        ))}</Stack>
      )}
    </Box>
    {rows.pagination.totalPages > 1 && <Box px={{ base: 3.5, md: 4 }} py={3} borderTopWidth="1px" borderColor={t.borderColor}><Pagination currentPage={page} totalPages={rows.pagination.totalPages} onPageChange={setPage} /></Box>}
  </Box>;
}
