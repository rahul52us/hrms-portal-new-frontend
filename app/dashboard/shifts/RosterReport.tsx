"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { endOfMonth, format, parseISO } from "date-fns";
import {
  Alert, AlertIcon, Badge, Box, Button, Drawer, DrawerBody, DrawerCloseButton, DrawerContent,
  DrawerHeader, DrawerOverlay, Flex, FormControl, FormLabel, HStack, IconButton, Input,
  Skeleton, Stack, Table, TableContainer, Tbody, Td, Text, Th, Thead, Tooltip, Tr, useToast,
} from "@chakra-ui/react";
import { FiDownload, FiRefreshCw } from "react-icons/fi";
import { formatMinutes } from "../calendar/timesheetUi.utils";
import { Shift, hours } from "./roster";
import RosterHistory from "./RosterHistory";

type ReportDay = {
  date: string;
  dayType: string;
  holiday: string | null;
  shift: Shift | null;
  expectedMinutes: number | null;
  source: "roster" | "default" | "unassigned";
  publishedRevision: number | null;
};

type Row = {
  id: string;
  name: string;
  code: string;
  shifts: number;
  overnight: number;
  weeklyOffs: number;
  holidays: number;
  unassigned: number;
  overrides: number;
  expectedMinutes: number;
  days: ReportDay[];
};

type Report = { employees: Row[]; page: number; pages: number; total: number; canExport: boolean };

const sources = { roster: "Published roster", default: "Default schedule", unassigned: "Unassigned" };

function DailyReport({ row, companyId, onClose }: { row: Row; companyId: string; onClose: () => void }) {
  const [history, setHistory] = useState<ReportDay>();
  return (
    <Drawer isOpen onClose={onClose} size="md">
      <DrawerOverlay />
      <DrawerContent>
        <DrawerCloseButton />
        <DrawerHeader borderBottomWidth="1px" pr={10}>
          {row.name}
          <Text fontSize="sm" fontWeight="normal">{row.code} | {formatMinutes(row.expectedMinutes)} scheduled</Text>
        </DrawerHeader>
        <DrawerBody>
          {row.days.map(day => (
            <Box key={day.date} py={3} borderBottomWidth="1px" fontSize="sm">
              <Flex justify="space-between" gap={2} align="center">
                <Text fontWeight="bold">{format(parseISO(day.date), "EEE, d MMM yyyy")}</Text>
                <Text sx={{ fontVariantNumeric: "tabular-nums" }}>{formatMinutes(day.expectedMinutes)}</Text>
              </Flex>
              {day.shift && <Text>{[day.shift.name, hours(day.shift), day.shift.timezone].filter(Boolean).join(" | ")}</Text>}
              {day.holiday && <Text>{day.holiday} ({day.dayType.replace(/_/g, " ")})</Text>}
              <Flex align="center" justify="space-between" mt={1} gap={2}>
                <Badge colorScheme={day.source === "roster" ? "blue" : day.source === "default" ? "gray" : "orange"}>
                  {sources[day.source]}{day.publishedRevision ? " #" + day.publishedRevision : ""}
                </Badge>
                <Button size="xs" variant="link" colorScheme="blue" onClick={() => setHistory(day)}>History</Button>
              </Flex>
            </Box>
          ))}
        </DrawerBody>
        {history && (
          <RosterHistory companyId={companyId} cell={{ employee: row, day: history }}
            onClose={() => setHistory(undefined)} />
        )}
      </DrawerContent>
    </Drawer>
  );
}

/** The table is paged by employee. Export passes the same month and search, but no page. */
export default function RosterReport({ companyId }: { companyId: string }) {
  const toast = useToast();
  const [month, setMonth] = useState(() => format(new Date(), "yyyy-MM"));
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [selected, setSelected] = useState<Row>();
  const [result, setResult] = useState<{ key: string; report?: Report; error?: string }>();
  const [exporting, setExporting] = useState(false);
  const fromDate = month + "-01";
  const toDate = month ? format(endOfMonth(parseISO(fromDate)), "yyyy-MM-dd") : "";
  const key = JSON.stringify([companyId, month, page, query, refresh]);
  const report = result?.key === key ? result.report : undefined;
  const error = result?.key === key ? result.error : undefined;

  useEffect(() => {
    const timer = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!toDate) return;
    const controller = new AbortController();
    axios.get("/roster/report", {
      params: { companyId, fromDate, toDate, page, search: query }, signal: controller.signal,
    }).then(response => {
      if (controller.signal.aborted) return;
      const report: Report = response.data.data;
      if (page > report.pages) setPage(report.pages);
      else setResult({ key, report });
    }).catch(failure => {
      if (!controller.signal.aborted) setResult({ key, error: failure.response?.data?.message || "Could not load roster report." });
    });
    return () => controller.abort();
  }, [companyId, fromDate, toDate, query, page, key]);

  async function download() {
    if (exporting || !report?.canExport) return;
    setExporting(true);
    try {
      const response = await axios.get("/roster/report/export", {
        params: { companyId, fromDate, toDate, search: query }, responseType: "blob", timeout: 120000,
      });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(response.data);
      link.download = "roster-" + month + ".csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch {
      toast({ status: "error", title: "Could not download the roster report. Please retry." });
    } finally {
      setExporting(false);
    }
  }

  return (
    <Stack spacing={4} minW={0}>
      <Flex align="end" gap={3} wrap="wrap">
        <FormControl maxW="220px">
          <FormLabel fontSize="sm">Report month</FormLabel>
          <Input type="month" size="sm" value={month} onChange={event => { setMonth(event.target.value); setPage(1); }} />
        </FormControl>
        <FormControl flex="1 1 220px" maxW="400px">
          <FormLabel fontSize="sm">Employee name or code</FormLabel>
          <Input size="sm" type="search" maxLength={100} value={search} onChange={event => setSearch(event.target.value)} />
        </FormControl>
        <Tooltip label="Refresh report">
          <IconButton size="sm" aria-label="Refresh report" icon={<FiRefreshCw />} onClick={() => setRefresh(value => value + 1)} />
        </Tooltip>
        {report?.canExport && (
          <Button ml="auto" size="sm" colorScheme="blue" leftIcon={<FiDownload />} onClick={download}
            isLoading={exporting} isDisabled={!report.total || search.trim() !== query}>Export CSV</Button>
        )}
      </Flex>
      {!month ? <Text>Select a report month.</Text> : error ? <Alert status="error"><AlertIcon />{error}</Alert>
        : !report ? <Skeleton height="270px" /> : !report.total ? <Text>No matching employees.</Text> : (
          <Box minW={0} borderWidth="1px" borderRadius="md" overflow="hidden">
            <TableContainer overflowX="auto">
              <Table size="sm">
                <Thead>
                  <Tr>
                    <Th>Employee</Th>
                    {["Shifts", "Overnight", "Weekly offs", "Holidays", "Unassigned", "Roster overrides", "Scheduled hours"]
                      .map(label => <Th key={label} isNumeric>{label}</Th>)}
                    <Th>Details</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {report.employees.map(row => (
                    <Tr key={row.id}>
                      <Td py={3}><Text fontWeight="bold">{row.name}</Text><Text fontSize="xs">{row.code}</Text></Td>
                      {row.days.length ? (
                        <>
                          <Td isNumeric>{row.shifts}</Td>
                          <Td isNumeric>{row.overnight}</Td>
                          <Td isNumeric>{row.weeklyOffs}</Td>
                          <Td isNumeric>{row.holidays}</Td>
                          <Td isNumeric>{row.unassigned ? <Badge colorScheme="orange">{row.unassigned}</Badge> : 0}</Td>
                          <Td isNumeric>{row.overrides}</Td>
                          <Td isNumeric fontWeight="bold">{formatMinutes(row.expectedMinutes)}</Td>
                          <Td><Button size="xs" variant="outline" onClick={() => setSelected(row)}>View days</Button></Td>
                        </>
                      ) : <Td colSpan={8}>No dates in scope for this month.</Td>}
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>
            <Flex p={3} align="center" justify="space-between" wrap="wrap" gap={2} fontSize="sm">
              <Text>{report.total} matching employees</Text>
              <HStack>
                <Button size="sm" variant="outline" isDisabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
                <Text>{page} / {report.pages}</Text>
                <Button size="sm" variant="outline" isDisabled={page >= report.pages} onClick={() => setPage(page + 1)}>Next</Button>
              </HStack>
            </Flex>
          </Box>
        )}
      {selected && <DailyReport row={selected} companyId={companyId} onClose={() => setSelected(undefined)} />}
    </Stack>
  );
}
