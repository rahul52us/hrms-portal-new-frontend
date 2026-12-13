"use client";
import { Alert, AlertIcon, Badge, Box, Button, Flex, HStack, Input, InputGroup, InputLeftElement, Select, Stack, Table, TableContainer, Tbody, Td, Text, Th, Thead, Tr } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { FiLayers, FiList, FiPlus, FiSearch } from "react-icons/fi";
import Pagination from "@/app/component/common/pagination/Pagination";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { assetGet, AssetClearance, dateTime, emptyPage, Page, statusLabel } from "./assetApi";

export default function AssetClearanceList({ scope, canManage, reload, onOpen, onCreate }: { scope: "company" | "mine"; canManage: boolean; reload: number; onOpen: (id: string) => void; onCreate: () => void }) {
  const t = useWorkspaceV2Tokens();
  const [viewMode, setViewMode] = useState<"table" | "compact">("table");
  const [rows, setRows] = useState<Page<AssetClearance>>({ data: [], pagination: emptyPage }), [search, setSearch] = useState(""), [query, setQuery] = useState(""), [status, setStatus] = useState("all"), [page, setPage] = useState(1), [loading, setLoading] = useState(true), [error, setError] = useState("");
  useEffect(() => { const timer = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300); return () => clearTimeout(timer); }, [search]);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError(""); setRows({ data: [], pagination: emptyPage });
    assetGet<Page<AssetClearance>>("/clearances", { scope, status, page, limit: 20, search: query || undefined }, controller.signal).then((result) => { if (!controller.signal.aborted) setRows(result); }).catch((err) => { if (!controller.signal.aborted) setError(getApiErrorMessage(err)); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [scope, status, page, query, reload]);
  return <Box bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden" minW={0}>
    <Box p={{ base: 3.5, md: 4 }} borderBottomWidth="1px" borderColor={t.borderColor}>
      <Flex justify="space-between" gap={3} flexWrap="wrap" align="center" mb={3}>
        <Text fontSize="sm" fontWeight="700" color={t.headingColor}>{rows.pagination.total} matching clearances</Text>
        <HStack spacing={2}>
          <HStack display={{ base: "none", lg: "flex" }} p={1} bg={t.subtleSurfaceBg} borderRadius="full" borderWidth="1px" borderColor={t.borderColor} spacing={0.5}>
            <Button size="xs" borderRadius="full" leftIcon={<FiList />} variant="ghost" fontWeight={viewMode === "table" ? "700" : "600"} bg={viewMode === "table" ? t.pillBg : "transparent"} color={viewMode === "table" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "table" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("table")}>Table</Button>
            <Button size="xs" borderRadius="full" leftIcon={<FiLayers />} variant="ghost" fontWeight={viewMode === "compact" ? "700" : "600"} bg={viewMode === "compact" ? t.pillBg : "transparent"} color={viewMode === "compact" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "compact" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("compact")}>Compact</Button>
          </HStack>
          {canManage && <Button size="sm" borderRadius="full" px={4} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} leftIcon={<FiPlus />} onClick={onCreate}>Open clearance</Button>}
        </HStack>
      </Flex>
      <HStack flexWrap="wrap" gap={2.5}>
        <InputGroup size="sm" maxW={{ base: "100%", md: "360px" }}>
          <InputLeftElement pointerEvents="none" color={t.mutedColor}><FiSearch /></InputLeftElement>
          <Input borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} aria-label="Search clearances" placeholder="Employee name, code or clearance reference" value={search} onChange={(event) => setSearch(event.target.value)} />
        </InputGroup>
        <Select size="sm" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} maxW={{ base: "100%", md: "220px" }} aria-label="Clearance status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="all">All statuses</option>{["open", "cleared", "cancelled"].map((state) => <option key={state} value={state}>{statusLabel(state)}</option>)}</Select>
      </HStack>
    </Box>
    {error && <Box p={3.5}><Alert status="error" borderRadius="12px"><AlertIcon />{error}</Alert></Box>}
    {viewMode === "table" && <Box display={{ base: "none", lg: "block" }}>
      <TableContainer overflowX="auto"><Table size="sm"><Thead bg={t.tableHeadBg}><Tr><Th>Employee / case</Th><Th>Expected last working date</Th><Th>Opened</Th><Th>Status</Th><Th textAlign="right">Action</Th></Tr></Thead><Tbody>{!rows.data.length && <Tr><Td colSpan={5} py={8} textAlign="center" color={t.mutedColor}>{loading ? "Loading clearances..." : "No asset clearances found."}</Td></Tr>}{rows.data.map((row) => <Tr key={row._id} _hover={{ bg: t.hoverSurfaceBg }}><Td whiteSpace="normal"><Text fontWeight="700" color={t.headingColor}>{row.employeeName}</Text><Text fontSize="xs" color={t.mutedColor}>{row.employeeCode} | {row.reference}</Text></Td><Td fontSize="sm">{row.lastWorkingDate}</Td><Td fontSize="xs" color={t.mutedColor}>{dateTime(row.openedAt)}</Td><Td><Badge borderRadius="full" px={2} colorScheme={row.status === "cleared" ? "green" : row.status === "open" ? "orange" : "gray"}>{statusLabel(row.status)}</Badge></Td><Td textAlign="right"><Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} onClick={() => onOpen(row._id)}>Open</Button></Td></Tr>)}</Tbody></Table></TableContainer>
    </Box>}
    <Box display={{ base: "block", lg: viewMode === "compact" ? "block" : "none" }} p={{ base: 3, md: 3.5 }}>
      {!rows.data.length ? <Text fontSize="sm" color={t.mutedColor} textAlign="center" py={6}>{loading ? "Loading clearances..." : "No asset clearances found."}</Text> : (
        <Stack spacing={2.5}>{rows.data.map((row) => (
          <Flex key={row._id} p={3} borderRadius="14px" borderWidth="1px" borderColor={t.borderColor} borderLeftWidth="4px" borderLeftColor={row.status === "cleared" ? "green.400" : row.status === "open" ? "orange.400" : "gray.400"} bg={t.subtleSurfaceBg} justify="space-between" align={{ base: "start", sm: "center" }} direction={{ base: "column", sm: "row" }} gap={2.5}>
            <Box minW={0}>
              <HStack spacing={2} flexWrap="wrap"><Text fontWeight="700" fontSize="sm" color={t.headingColor}>{row.employeeName}</Text><Badge borderRadius="full" px={2} colorScheme={row.status === "cleared" ? "green" : row.status === "open" ? "orange" : "gray"}>{statusLabel(row.status)}</Badge></HStack>
              <Text fontSize="xs" color={t.mutedColor} mt={0.5}>{row.employeeCode} · {row.reference} · LWD: {row.lastWorkingDate} · Opened {dateTime(row.openedAt)}</Text>
            </Box>
            <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} flexShrink={0} onClick={() => onOpen(row._id)}>Open</Button>
          </Flex>
        ))}</Stack>
      )}
    </Box>
    {rows.pagination.totalPages > 1 && <Box px={{ base: 3.5, md: 4 }} py={3} borderTopWidth="1px" borderColor={t.borderColor}><Pagination currentPage={page} totalPages={rows.pagination.totalPages} onPageChange={setPage} /></Box>}
  </Box>;
}
