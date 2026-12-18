"use client";

import axios from "axios";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  HStack,
  Input,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Stat,
  StatLabel,
  StatNumber,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  useColorModeValue,
  useToast,
} from "@chakra-ui/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FiBriefcase, FiDollarSign, FiDownload, FiMinusCircle, FiRefreshCw, FiUsers } from "react-icons/fi";
import { useWorkspaceV2Tokens, V2StatCard } from "@/app/component/common/WorkspaceV2Primitives";

type Props = { companyId: string };
type ReportType = "register" | "variance" | "cost" | "deductions" | "departments";

const REPORTS: Array<{ value: ReportType; label: string; description: string }> = [
  { value: "register", label: "Payroll register", description: "Employee-level finalized earnings, deductions, reimbursements, and net pay." },
  { value: "variance", label: "Variance", description: "Employee changes against the previous finalized payroll period." },
  { value: "cost", label: "Location cost", description: "Employer cost grouped by frozen office location." },
  { value: "deductions", label: "Deductions", description: "Recurring, one-time, and statutory employee deductions." },
  { value: "departments", label: "Department cost", description: "Payroll totals grouped by frozen department." },
];

function errorMessage(error: any) {
  return error?.response?.data?.message || error?.response?.data?.error || "Request failed";
}

function money(value: unknown, currency: string, minorUnits: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, minimumFractionDigits: minorUnits, maximumFractionDigits: minorUnits })
    .format(Number(value || 0) / 10 ** minorUnits);
}

function reportColumns(type: ReportType) {
  if (type === "register") return ["Employee", "Work assignment", "Paid / unpaid", "Gross", "Deductions", "Reimbursements", "Net pay", "Employer cost"];
  if (type === "variance") return ["Employee", "Previous period", "Gross change", "Deduction change", "Net change", "Cost change"];
  if (type === "deductions") return ["Deduction", "Source", "Employees", "Amount"];
  return [type === "cost" ? "Location" : "Department", "Employees", "Gross", "Deductions", "Net pay", "Employer contributions", "Employer cost"];
}

export default function PayrollReportsWorkspace({ companyId }: Props) {
  const toast = useToast();
  const [runs, setRuns] = useState<any[]>([]);
  const [runId, setRunId] = useState("");
  const [type, setType] = useState<ReportType>("register");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const t = useWorkspaceV2Tokens();
  const surface = t.surfaceBg;
  const border = t.borderColor;
  const muted = t.mutedColor;

  useEffect(() => {
    if (!companyId) return;
    axios.get("/payroll/runs", { params: { companyId, status: "finalized", page: 1, limit: 100 } })
      .then(({ data }) => {
        const items = data.data || [];
        setRuns(items);
        setRunId((current) => current || items[0]?._id || "");
      })
      .catch((error) => toast({ title: "Unable to load finalized payroll runs", description: errorMessage(error), status: "error" }));
  }, [companyId, toast]);

  const load = useCallback(async () => {
    if (!companyId || !runId) return;
    setLoading(true);
    try {
      const { data } = await axios.get(`/payroll/reports/${type}`, {
        params: { companyId, runId, page, limit: 25, search: ["register", "variance"].includes(type) ? search : undefined },
      });
      setReport(data.data);
    } catch (error) {
      setReport(null);
      toast({ title: "Unable to load payroll report", description: errorMessage(error), status: "error" });
    } finally {
      setLoading(false);
    }
  }, [companyId, page, runId, search, toast, type]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 250);
    return () => clearTimeout(timer);
  }, [load]);

  const selectedDefinition = REPORTS.find((item) => item.value === type)!;
  const currency = report?.source?.currency || "INR";
  const minorUnits = Number(report?.source?.currencyMinorUnits ?? 2);
  const rows = report?.items || [];
  const pagination = report?.pagination || { page: 1, totalPages: 1, total: 0 };

  const summaryCards = useMemo(() => [
    { label: "Employees", value: Number(report?.summary?.employeeCount || 0).toLocaleString("en-IN") },
    { label: "Gross earnings", value: money(report?.summary?.grossEarningsMinor, currency, minorUnits) },
    { label: "Total deductions", value: money(report?.summary?.totalDeductionsMinor, currency, minorUnits) },
    { label: "Employer cost", value: money(report?.summary?.employerCostMinor, currency, minorUnits) },
  ], [currency, minorUnits, report]);

  const download = async () => {
    if (!runId) return;
    setExporting(true);
    try {
      const response = await axios.get(`/payroll/reports/${type}/export`, {
        params: { companyId, runId, search: ["register", "variance"].includes(type) ? search : undefined, purpose: "Payroll review" },
        responseType: "blob",
      });
      const disposition = String(response.headers["content-disposition"] || "");
      const matched = disposition.match(/filename="([^"]+)"/);
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = matched?.[1] || `payroll-${type}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast({ title: "Unable to export payroll report", description: errorMessage(error), status: "error" });
    } finally {
      setExporting(false);
    }
  };

  const rowCells = (row: any) => {
    if (type === "register") return <>
      <Td><Text fontWeight="700">{row.employeeName}</Text><Text fontSize="xs" color={muted}>{row.employeeCode} | {row.designation || "No designation"}</Text></Td>
      <Td>{row.department}<Text fontSize="xs" color={muted}>{row.team} | {row.location}</Text></Td>
      <Td>{row.paidDays} / {row.unpaidDays}<Text fontSize="xs" color={muted}>Attendance LOP {row.attendanceLopDays ?? row.unpaidDays} | Timesheet LOP {row.timesheetLopDays || 0}</Text></Td>
      <Td isNumeric>{money(row.grossEarningsMinor, currency, minorUnits)}</Td>
      <Td isNumeric>{money(row.totalDeductionsMinor, currency, minorUnits)}</Td>
      <Td isNumeric>{money(row.totalReimbursementsMinor, currency, minorUnits)}</Td>
      <Td isNumeric fontWeight="700">{money(row.netPayMinor, currency, minorUnits)}</Td>
      <Td isNumeric>{money(row.employerCostMinor, currency, minorUnits)}</Td>
    </>;
    if (type === "variance") return <>
      <Td><Text fontWeight="700">{row.employeeName}</Text><Text fontSize="xs" color={muted}>{row.employeeCode}</Text></Td>
      <Td>{report?.source?.previousPeriodKey || "No prior payroll"}<Text fontSize="xs" color={muted}>{row.comparisonAvailable ? "Matched employee" : "New in this period"}</Text></Td>
      <Td isNumeric color={row.grossVarianceMinor < 0 ? "red.500" : undefined}>{money(row.grossVarianceMinor, currency, minorUnits)}</Td>
      <Td isNumeric>{money(row.deductionVarianceMinor, currency, minorUnits)}</Td>
      <Td isNumeric fontWeight="700" color={row.netVarianceMinor < 0 ? "red.500" : undefined}>{money(row.netVarianceMinor, currency, minorUnits)}</Td>
      <Td isNumeric>{money(row.employerCostVarianceMinor, currency, minorUnits)}</Td>
    </>;
    if (type === "deductions") return <>
      <Td><Text fontWeight="700">{row.name}</Text><Text fontSize="xs" color={muted}>{row.code}</Text></Td>
      <Td><Badge>{row.source}</Badge></Td><Td isNumeric>{row.employeeCount}</Td><Td isNumeric fontWeight="700">{money(row.amountMinor, currency, minorUnits)}</Td>
    </>;
    return <>
      <Td fontWeight="700">{row.label}</Td><Td isNumeric>{row.employeeCount}</Td>
      <Td isNumeric>{money(row.grossEarningsMinor, currency, minorUnits)}</Td><Td isNumeric>{money(row.totalDeductionsMinor, currency, minorUnits)}</Td>
      <Td isNumeric>{money(row.netPayMinor, currency, minorUnits)}</Td><Td isNumeric>{money(row.employerContributionsMinor, currency, minorUnits)}</Td>
      <Td isNumeric fontWeight="700">{money(row.employerCostMinor, currency, minorUnits)}</Td>
    </>;
  };

  return <Stack spacing={{ base: 3, md: 3.5 }}>
    <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" p={{ base: 4, md: 5 }} boxShadow={t.cardShadow}>
      <Flex gap={3} align={{ base: "stretch", lg: "end" }} direction={{ base: "column", lg: "row" }} flexWrap="wrap">
        <FormControl maxW={{ lg: "260px" }}><FormLabel fontSize="xs" fontWeight="700" color={muted} mb={1}>Finalized payroll</FormLabel><Select size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} value={runId} onChange={(event) => { setRunId(event.target.value); setPage(1); }}>{runs.map((run) => <option key={run._id} value={run._id}>{run.periodKey} | version {run.finalizationVersion}</option>)}</Select></FormControl>
        <FormControl maxW={{ lg: "260px" }}><FormLabel fontSize="xs" fontWeight="700" color={muted} mb={1}>Report</FormLabel><Select size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} value={type} onChange={(event) => { setType(event.target.value as ReportType); setPage(1); }}>{REPORTS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</Select></FormControl>
        {["register", "variance"].includes(type) ? <FormControl maxW={{ lg: "280px" }}><FormLabel fontSize="xs" fontWeight="700" color={muted} mb={1}>Employee search</FormLabel><Input size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} value={search} placeholder="Name, code, department..." onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></FormControl> : null}
        <Button size="sm" h="34px" borderRadius="full" borderColor={border} leftIcon={<FiRefreshCw />} variant="outline" isLoading={loading} onClick={() => void load()}>Refresh</Button>
        <Button size="sm" h="34px" borderRadius="full" px={4} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} leftIcon={<FiDownload />} isLoading={exporting} isDisabled={!runId || !report} onClick={() => void download()}>Export CSV</Button>
      </Flex>
      <Text mt={3} fontSize="xs" color={muted}>{selectedDefinition.description} Reports always use the selected immutable finalization version.</Text>
    </Box>

    {!runs.length ? <Alert status="info" borderRadius="14px"><AlertIcon /><AlertDescription>Finalize a payroll run before using payroll reports.</AlertDescription></Alert> : null}
    {loading && !report ? <Skeleton h="320px" borderRadius="18px" /> : null}
    {report ? <>
      <SimpleGrid columns={{ base: 2, xl: 4 }} spacing={{ base: 2.5, md: 3.5 }}>
        <V2StatCard label={summaryCards[0].label} value={summaryCards[0].value} detail="Headcount in report" icon={FiUsers} accent="blue" />
        <V2StatCard label={summaryCards[1].label} value={summaryCards[1].value} detail="Earned total" icon={FiDollarSign} accent="green" />
        <V2StatCard label={summaryCards[2].label} value={summaryCards[2].value} detail="Taxes & deductions" icon={FiMinusCircle} accent="orange" />
        <V2StatCard label={summaryCards[3].label} value={summaryCards[3].value} detail="CTC burden" icon={FiBriefcase} accent="purple" />
      </SimpleGrid>
      <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden">
        <Flex p={{ base: 3.5, md: 4 }} borderBottomWidth="1px" borderColor={border} justify="space-between" align="center"><Box><Text fontWeight="800" color={t.headingColor}>{selectedDefinition.label}</Text><Text fontSize="xs" color={muted}>{pagination.total} row(s) | {report.source.periodKey} | finalization v{report.source.finalizationVersion}</Text></Box></Flex>
        <Box display={{ base: "none", lg: "block" }}>
          <TableContainer overflowX="auto"><Table size="sm"><Thead bg={t.tableHeadBg}><Tr>{reportColumns(type).map((column, index) => <Th key={column} isNumeric={index >= (type === "register" ? 2 : type === "variance" ? 2 : type === "deductions" ? 2 : 1)}>{column}</Th>)}</Tr></Thead><Tbody>
            {rows.map((row: any, index: number) => <Tr key={row.employeeId || row.key || `${row.code}-${index}`} _hover={{ bg: t.hoverSurfaceBg }}>{rowCells(row)}</Tr>)}
            {!rows.length ? <Tr><Td colSpan={reportColumns(type).length}><Text py={8} textAlign="center" color={muted}>No report rows match this scope.</Text></Td></Tr> : null}
          </Tbody></Table></TableContainer>
        </Box>
        <Stack display={{ base: "flex", lg: "none" }} spacing={2.5} p={3.5}>
          {!rows.length ? <Text py={6} textAlign="center" fontSize="sm" color={muted}>No report rows match this scope.</Text> : rows.map((row: any, index: number) => (
            <Box key={row.employeeId || row.key || `${row.code}-${index}`} p={3.5} borderWidth="1px" borderColor={border} borderRadius="14px" bg={t.subtleSurfaceBg}>
              <Flex justify="space-between" align="start" gap={2}>
                <Box minW={0}>
                  <Text fontWeight="800" fontSize="sm" color={t.headingColor}>{row.employeeName || row.name || row.label}</Text>
                  <Text fontSize="xs" color={muted}>{row.employeeCode || row.code || `${row.employeeCount ?? 0} employees`}</Text>
                </Box>
                {row.netPayMinor !== undefined ? <Badge borderRadius="full" px={2.5} colorScheme="green">{money(row.netPayMinor, currency, minorUnits)}</Badge> : null}
              </Flex>
              <SimpleGrid columns={2} spacing={2} mt={2} pt={2} borderTopWidth="1px" borderColor={border}>
                {row.grossEarningsMinor !== undefined ? <Box><Text fontSize="10px" fontWeight="700" color={muted}>GROSS</Text><Text fontSize="xs" fontWeight="700">{money(row.grossEarningsMinor, currency, minorUnits)}</Text></Box> : null}
                {row.employerCostMinor !== undefined ? <Box><Text fontSize="10px" fontWeight="700" color={muted}>EMPLOYER COST</Text><Text fontSize="xs" fontWeight="700">{money(row.employerCostMinor, currency, minorUnits)}</Text></Box> : null}
                {row.netVarianceMinor !== undefined ? <Box><Text fontSize="10px" fontWeight="700" color={muted}>NET VARIANCE</Text><Text fontSize="xs" fontWeight="700">{money(row.netVarianceMinor, currency, minorUnits)}</Text></Box> : null}
                {row.amountMinor !== undefined ? <Box><Text fontSize="10px" fontWeight="700" color={muted}>AMOUNT</Text><Text fontSize="xs" fontWeight="700">{money(row.amountMinor, currency, minorUnits)}</Text></Box> : null}
              </SimpleGrid>
            </Box>
          ))}
        </Stack>
        <Flex px={{ base: 3.5, md: 4 }} py={3} borderTopWidth="1px" borderColor={border} justify="space-between" align="center" gap={2} flexWrap="wrap"><Text fontSize="xs" fontWeight="600" color={muted}>{pagination.total} row(s)</Text><HStack spacing={1.5}><Button size="xs" borderRadius="full" borderColor={border} variant="outline" isDisabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Prev</Button><Badge borderRadius="full" px={2.5} py={0.5} bg={t.subtleSurfaceBg} color={t.headingColor} borderWidth="1px" borderColor={border}>{pagination.page} / {pagination.totalPages}</Badge><Button size="xs" borderRadius="full" borderColor={border} variant="outline" isDisabled={page >= pagination.totalPages || loading} onClick={() => setPage((value) => value + 1)}>Next</Button></HStack></Flex>
      </Box>
    </> : null}
  </Stack>;
}
