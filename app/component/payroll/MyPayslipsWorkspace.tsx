"use client";

import { useWorkspaceV2Tokens, V2PageHeader } from "@/app/component/common/WorkspaceV2Primitives";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { isPayslipPeriod, payslipPeriodLabel as periodLabel } from "@/app/config/utils/payslipPeriod";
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
  FormErrorMessage,
  FormLabel,
  HStack,
  Icon,
  Input,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  useToast,
} from "@chakra-ui/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiCreditCard, FiDownload, FiFileText, FiRefreshCw } from "react-icons/fi";

type Payslip = {
  _id: string;
  payslipNumber: string;
  periodKey: string;
  finalizationVersion: number;
  currency: string;
  currencyMinorUnits: number;
  companySnapshot: { name: string; code: string };
  employeeSnapshot: { name: string; code: string; designation?: string };
  amountsSnapshot: {
    grossEarningsMinor: number;
    totalDeductionsMinor: number;
    totalReimbursementsMinor: number;
    netPayMinor: number;
  };
  contentHash: string;
  issuedAt: string;
  isLatest: boolean;
};

function formatMoney(amountMinor: unknown, currency = "INR", minorUnits = 2) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: minorUnits,
    maximumFractionDigits: minorUnits,
  }).format(Number(amountMinor || 0) / 10 ** minorUnits);
}

function filenameFromDisposition(value: string, fallback: string) {
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(value)?.[1];
  const regular = /filename="?([^";]+)"?/i.exec(value)?.[1];
  return encoded ? decodeURIComponent(encoded) : regular || fallback;
}

export default function MyPayslipsWorkspace() {
  const toast = useToast();
  const [items, setItems] = useState<Payslip[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState("");
  const downloadInFlight = useRef(false);
  const [page, setPage] = useState(1);
  const [periodKey, setPeriodKey] = useState("");
  const loadSequence = useRef(0);
  const invalidPeriod = periodKey !== "" && !isPayslipPeriod(periodKey);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const t = useWorkspaceV2Tokens();
  const surface = t.surfaceBg;
  const border = t.borderColor;
  const muted = t.mutedColor;
  const cardHeader = t.subtleSurfaceBg;

  const load = useCallback(async () => {
    const sequence = ++loadSequence.current;
    if (periodKey && !isPayslipPeriod(periodKey)) {
      setItems([]); setTotal(0); setTotalPages(1); setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await axios.get("/payroll/payslips/me", {
        params: { page, limit: 12, ...(periodKey ? { periodKey } : {}) },
      });
      if (sequence !== loadSequence.current) return;
      setItems(data.data || []);
      setTotal(Number(data.pagination?.total || 0));
      setTotalPages(Number(data.pagination?.totalPages || 1));
    } catch (error) {
      if (sequence !== loadSequence.current) return;
      setItems([]);
      setTotal(0);
      setTotalPages(1);
      toast({ title: "Unable to load payslips", description: getApiErrorMessage(error), status: "error" });
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }, [page, periodKey, toast]);

  useEffect(() => { void load(); return () => { loadSequence.current += 1; }; }, [load]);

  const download = async (item: Payslip) => {
    if (downloadInFlight.current) return;
    downloadInFlight.current = true;
    setDownloadingId(item._id);
    try {
      const response = await axios.get(`/payroll/payslips/me/${item._id}/download`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = filenameFromDisposition(String(response.headers["content-disposition"] || ""), `${item.payslipNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast({ title: "Payslip downloaded", status: "success" });
    } catch (error) {
      toast({ title: "Unable to download payslip", description: getApiErrorMessage(error), status: "error" });
    } finally {
      downloadInFlight.current = false;
      setDownloadingId("");
    }
  };

  return <Box w="full" minW={0}>
    <Stack maxW="1520px" mx="auto" spacing={{ base: 3, md: 3.5 }}>
      <V2PageHeader
        icon={FiCreditCard}
        eyebrow="COMPENSATION"
        titlePrefix="My"
        titleHighlight="Payslips"
        subtitle="Only payslips issued from finalized payroll are available here."
        actions={
          <Button size="sm" h="34px" borderRadius="full" borderColor={border} bg={surface} leftIcon={<FiRefreshCw />} variant="outline" isLoading={loading} onClick={() => void load()}>Refresh</Button>
        }
      />

      <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" p={{ base: 3.5, md: 4 }} boxShadow={t.cardShadow}>
        <Flex align={{ base: "stretch", sm: "end" }} justify="space-between" direction={{ base: "column", sm: "row" }} gap={3}>
          <Box>
            <Text fontWeight="800" fontSize="sm" color={t.headingColor}>Payslip history</Text>
            <Text fontSize="xs" color={muted}>Filter by payroll month or download PDF statements</Text>
          </Box>
          <Flex align="end" direction="row" gap={2} w={{ base: "full", sm: "auto" }} flexWrap="wrap">
            <FormControl isInvalid={invalidPeriod} flex="1" minW="210px" maxW={{ base: "none", sm: "280px" }}>
              <FormLabel mb={1} fontSize="xs" fontWeight="700" color={muted}>Payroll month</FormLabel>
              <HStack spacing={2}>
                <Select
                  size="sm"
                  h="38px"
                  borderRadius="14px"
                  bg={t.subtleSurfaceBg}
                  borderColor={border}
                  aria-label="Payroll month"
                  value={periodKey ? periodKey.split("-")[1] || "" : ""}
                  onChange={(event) => {
                    const nextMonth = event.target.value;
                    if (!nextMonth) {
                      setPeriodKey("");
                    } else {
                      const yearPart = periodKey ? periodKey.split("-")[0] : String(new Date().getFullYear());
                      setPeriodKey(`${yearPart}-${nextMonth}`);
                    }
                    setPage(1);
                  }}
                >
                  <option value="">Month</option>
                  {[
                    ["01", "Jan"], ["02", "Feb"], ["03", "Mar"], ["04", "Apr"],
                    ["05", "May"], ["06", "Jun"], ["07", "Jul"], ["08", "Aug"],
                    ["09", "Sep"], ["10", "Oct"], ["11", "Nov"], ["12", "Dec"],
                  ].map(([val, label]) => (
                    <option key={val} value={val}>{label}</option>
                  ))}
                </Select>
                <Select
                  size="sm"
                  h="38px"
                  w="105px"
                  flexShrink={0}
                  borderRadius="14px"
                  bg={t.subtleSurfaceBg}
                  borderColor={border}
                  aria-label="Payroll year"
                  value={periodKey ? periodKey.split("-")[0] || "" : String(new Date().getFullYear())}
                  onChange={(event) => {
                    const nextYear = event.target.value;
                    if (periodKey) {
                      const monthPart = periodKey.split("-")[1] || "01";
                      setPeriodKey(`${nextYear}-${monthPart}`);
                    }
                    setPage(1);
                  }}
                >
                  {Array.from({ length: 6 }, (_, idx) => String(new Date().getFullYear() - idx)).map((yr) => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </Select>
              </HStack>
              <FormErrorMessage>Choose a valid payroll month (YYYY-MM).</FormErrorMessage>
            </FormControl>
            <Button
              size="sm"
              h="38px"
              px={4}
              borderRadius="14px"
              borderColor={border}
              variant="outline"
              flexShrink={0}
              isDisabled={!periodKey || loading}
              onClick={() => {
                setPeriodKey("");
                setPage(1);
              }}
            >
              All months
            </Button>
          </Flex>
        </Flex>
      </Box>

      {loading ? <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={3.5}>{[1, 2, 3].map((item) => <Skeleton key={item} h="238px" borderRadius="18px" />)}</SimpleGrid> : items.length === 0 ? (
        <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" py={14} px={4} textAlign="center" boxShadow={t.cardShadow}>
          <Icon as={FiFileText} boxSize={9} color={muted} />
          <Text mt={3} fontWeight="800" color={t.headingColor}>{invalidPeriod ? "Choose a valid payroll month" : periodKey ? `No payslip for ${periodLabel(periodKey)}` : "No payslips issued yet"}</Text>
          <Text mt={1} fontSize="sm" color={muted}>{invalidPeriod ? "Correct the month or select All months." : periodKey ? "No issued payslip matches the selected payroll month." : "Your payslip will appear after payroll is finalized and released by HR."}</Text>
        </Box>
      ) : <>
        {items.some((item) => !item.isLatest) ? <Alert status="info" borderRadius="14px"><AlertIcon /><AlertDescription>A corrected payroll may create another payslip version for the same month. The latest version is marked clearly; older versions remain available for history.</AlertDescription></Alert> : null}
        <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={3.5}>{items.map((item) => <Box key={item._id} bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" overflow="hidden" boxShadow={t.cardShadow} transition="all 0.2s ease" _hover={{ boxShadow: t.hoverShadow, transform: "translateY(-1px)" }}>
          <Flex px={4} py={3.5} bg={cardHeader} borderBottomWidth="1px" borderColor={border} justify="space-between" align="start">
            <Box><Text fontWeight="800" fontSize="md" color={t.headingColor}>{periodLabel(item.periodKey)}</Text><Text fontSize="xs" color={muted}>{item.payslipNumber}</Text></Box>
            <Badge borderRadius="full" px={2.5} colorScheme={item.isLatest ? "green" : "gray"}>{item.isLatest ? "Latest" : `Version ${item.finalizationVersion}`}</Badge>
          </Flex>
          <Stack spacing={3} p={4}>
            <Box><Text fontSize="xs" fontWeight="700" color={muted}>NET PAY</Text><Text fontSize="2xl" overflowWrap="anywhere" fontWeight="800" color={t.headingColor} sx={{ fontVariantNumeric: "tabular-nums" }}>{formatMoney(item.amountsSnapshot.netPayMinor, item.currency, item.currencyMinorUnits)}</Text></Box>
            <Stack spacing={2} fontSize="sm" p={2.5} borderRadius="12px" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={border}>
              {[
                ["Gross", item.amountsSnapshot.grossEarningsMinor],
                ["Deductions", item.amountsSnapshot.totalDeductionsMinor],
                ["Reimbursements", item.amountsSnapshot.totalReimbursementsMinor],
              ].map(([label, amount]) => <Flex key={label} justify="space-between" gap={3} wrap="wrap">
                <Text color={muted}>{label}</Text><Text fontWeight="700" overflowWrap="anywhere">{formatMoney(amount, item.currency, item.currencyMinorUnits)}</Text>
              </Flex>)}
            </Stack>
            <Text fontSize="xs" color={muted}>Issued {new Date(item.issuedAt).toLocaleDateString()} · Payroll finalization v{item.finalizationVersion}</Text>
            <Button size="sm" h="36px" borderRadius="full" leftIcon={<FiDownload />} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} isLoading={downloadingId === item._id} isDisabled={Boolean(downloadingId) && downloadingId !== item._id} loadingText="Preparing PDF" onClick={() => void download(item)}>Download PDF</Button>
          </Stack>
        </Box>)}</SimpleGrid>
      </>}

      <Flex justify="space-between" align="center" px={1} py={1} gap={3} wrap="wrap"><Text fontSize="xs" fontWeight="600" color={muted}>{invalidPeriod ? "Select a valid month to view payslips" : `${total} payslip${total === 1 ? "" : "s"}${periodKey ? ` for ${periodLabel(periodKey)}` : ""}`}</Text><HStack spacing={2}><Button size="xs" borderRadius="full" borderColor={border} variant="outline" isDisabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</Button><Text fontSize="xs" fontWeight="700" color={muted}>{page} / {totalPages}</Text><Button size="xs" borderRadius="full" borderColor={border} variant="outline" isDisabled={page >= totalPages || loading} onClick={() => setPage((value) => value + 1)}>Next</Button></HStack></Flex>
    </Stack>
  </Box>;
}
