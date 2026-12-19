"use client";
import { Alert, AlertIcon, Badge, Button, Select, Skeleton, Stack, Table, TableContainer, Tbody, Td, Text, Th, Thead, Tr } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import Pagination from "@/app/component/common/pagination/Pagination";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { assetFailure, assetGet, AssetImportBatch, dateTime, emptyPage, Page, statusLabel } from "./assetApi";

export default function AssetImportHistory({ onOpen, reload }: { onOpen: (id: string) => void; reload: number }) {
  const t = useWorkspaceV2Tokens();
  const [data, setData] = useState<Page<AssetImportBatch>>({ data: [], pagination: emptyPage }), [page, setPage] = useState(1), [status, setStatus] = useState("all"), [loading, setLoading] = useState(true), [error, setError] = useState(""), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError(""); setData({ data: [], pagination: emptyPage });
    assetGet<Page<AssetImportBatch>>("/imports", { page, limit: 20, status }, controller.signal).then((result) => { if (!controller.signal.aborted) setData(result); }).catch((err) => { if (!controller.signal.aborted) setError(assetFailure(err)); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, status, reload, attempt]);
  return <Stack spacing={4}><Select size="sm" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} maxW="220px" aria-label="Import history status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="all">All import statuses</option>{["ready", "invalid", "applied", "cancelled"].map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}</Select>
    {error && <Alert status="error" borderRadius="12px"><AlertIcon /><Stack><Text>{error}</Text><Button size="sm" borderRadius="full" onClick={() => setAttempt((value) => value + 1)}>Reload history</Button></Stack></Alert>}
    {loading ? <Skeleton h="180px" borderRadius="14px" /> : <TableContainer borderWidth="1px" borderColor={t.borderColor} borderRadius="14px" overflowX="auto"><Table size="sm"><Thead bg={t.tableHeadBg}><Tr><Th>File</Th><Th>Prepared by</Th><Th>Rows</Th><Th>Status</Th><Th textAlign="right">Action</Th></Tr></Thead><Tbody>{!data.data.length && <Tr><Td colSpan={5} py={6} textAlign="center" color={t.mutedColor}>No inventory imports yet.</Td></Tr>}{data.data.map((batch) => <Tr key={batch._id} _hover={{ bg: t.hoverSurfaceBg }}><Td maxW="220px" whiteSpace="normal" overflowWrap="anywhere" fontWeight="600">{batch.fileName}</Td><Td whiteSpace="normal"><Text fontSize="sm">{batch.creatorName}</Text><Text fontSize="xs" color={t.mutedColor}>{dateTime(batch.createdAt)}</Text></Td><Td fontWeight="600">{batch.totalRows}</Td><Td><Badge borderRadius="full" px={2} colorScheme={batch.status === "applied" ? "green" : batch.status === "invalid" || batch.isExpired && batch.status === "ready" ? "red" : "gray"}>{batch.status === "ready" && batch.isExpired ? "Expired preview" : statusLabel(batch.status)}</Badge></Td><Td textAlign="right"><Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} onClick={() => onOpen(batch._id)}>Open</Button></Td></Tr>)}</Tbody></Table></TableContainer>}
    {data.pagination.totalPages > 1 && <Pagination currentPage={page} totalPages={data.pagination.totalPages} onPageChange={setPage} />}
  </Stack>;
}
