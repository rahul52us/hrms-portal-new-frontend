"use client";

import { PageBanner } from "@/app/component/common/PageBanner/PageBanner";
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
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  useColorModeValue,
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
  const surface = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");
  const muted = useColorModeValue("gray.600", "gray.400");
  const pageBg = useColorModeValue("gray.50", "gray.900");
  const cardHeader = useColorModeValue("blue.50", "whiteAlpha.100");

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

  return <Box minH="100dvh" bg={pageBg}>
    <PageBanner
      titlePrefix="MY"
      titleHighlight="PAYSLIPS"
      subtitle="FINALIZED PAYROLL DOCUMENTS"
      icon={FiCreditCard}
      showBackButton
      colorScheme="blue"
    />
    <Stack spacing={5} py={5}>
      <Flex justify="space-between" align={{ base: "stretch", md: "center" }} direction={{ base: "column", md: "row" }} gap={3}>
        <Box><Text fontWeight="800" fontSize="lg">Payslip history</Text><Text fontSize="sm" color={muted}>Only payslips issued from finalized payroll are available here.</Text></Box>
        <Button alignSelf={{ base: "flex-start", md: "center" }} leftIcon={<FiRefreshCw />} variant="outline" isLoading={loading} onClick={() => void load()}>Refresh</Button>
      </Flex>

      <Flex align={{ base: "stretch", sm: "end" }} direction={{ base: "column", sm: "row" }} gap={3}>
        <FormControl maxW={{ base: "100%", sm: "260px" }} isInvalid={invalidPeriod}>
          <FormLabel mb={1} fontSize="sm" fontWeight="700">Payroll month</FormLabel>
          <Input
            type="month"
            value={periodKey}
            max="9999-12"
            bg={surface}
            onChange={(event) => {
              setPeriodKey(event.target.value);
              setPage(1);
            }}
          />
          <FormErrorMessage>Choose a valid payroll month (YYYY-MM).</FormErrorMessage>
        </FormControl>
        <Button
          variant="outline"
          isDisabled={!periodKey || loading}
          onClick={() => {
            setPeriodKey("");
            setPage(1);
          }}
        >
          All months
        </Button>
      </Flex>

      {loading ? <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={4}>{[1, 2, 3].map((item) => <Skeleton key={item} h="238px" borderRadius="md" />)}</SimpleGrid> : items.length === 0 ? (
        <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="md" py={16} textAlign="center">
          <Icon as={FiFileText} boxSize={9} color="gray.400" />
          <Text mt={3} fontWeight="800">{invalidPeriod ? "Choose a valid payroll month" : periodKey ? `No payslip for ${periodLabel(periodKey)}` : "No payslips issued yet"}</Text>
          <Text mt={1} fontSize="sm" color={muted}>{invalidPeriod ? "Correct the month or select All months." : periodKey ? "No issued payslip matches the selected payroll month." : "Your payslip will appear after payroll is finalized and released by HR."}</Text>
        </Box>
      ) : <>
        {items.some((item) => !item.isLatest) ? <Alert status="info" borderRadius="md"><AlertIcon /><AlertDescription>A corrected payroll may create another payslip version for the same month. The latest version is marked clearly; older versions remain available for history.</AlertDescription></Alert> : null}
        <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={4}>{items.map((item) => <Box key={item._id} bg={surface} borderWidth="1px" borderColor={border} borderRadius="md" overflow="hidden">
          <Flex px={5} py={4} bg={cardHeader} justify="space-between" align="start">
            <Box><Text fontWeight="800" fontSize="lg">{periodLabel(item.periodKey)}</Text><Text fontSize="xs" color={muted}>{item.payslipNumber}</Text></Box>
            <Badge colorScheme={item.isLatest ? "green" : "gray"}>{item.isLatest ? "Latest" : `Version ${item.finalizationVersion}`}</Badge>
          </Flex>
          <Stack spacing={3} p={5}>
            <Box><Text fontSize="xs" color={muted}>NET PAY</Text><Text fontSize="2xl" fontWeight="800" overflowWrap="anywhere">{formatMoney(item.amountsSnapshot.netPayMinor, item.currency, item.currencyMinorUnits)}</Text></Box>
            <Stack spacing={2} fontSize="sm">
              {[
                ["Gross", item.amountsSnapshot.grossEarningsMinor],
                ["Deductions", item.amountsSnapshot.totalDeductionsMinor],
                ["Reimbursements", item.amountsSnapshot.totalReimbursementsMinor],
              ].map(([label, amount]) => <Flex key={label} justify="space-between" gap={3} wrap="wrap">
                <Text color={muted}>{label}</Text><Text fontWeight="700" overflowWrap="anywhere">{formatMoney(amount, item.currency, item.currencyMinorUnits)}</Text>
              </Flex>)}
            </Stack>
            <Text fontSize="xs" color={muted}>Issued {new Date(item.issuedAt).toLocaleDateString()} | Payroll finalization v{item.finalizationVersion}</Text>
            <Button leftIcon={<FiDownload />} colorScheme="blue" isLoading={downloadingId === item._id} isDisabled={Boolean(downloadingId) && downloadingId !== item._id} loadingText="Preparing PDF" onClick={() => void download(item)}>Download PDF</Button>
          </Stack>
        </Box>)}</SimpleGrid>
      </>}

      <Flex justify="space-between" align="center" gap={3} wrap="wrap"><Text fontSize="sm" color={muted}>{invalidPeriod ? "Select a valid month to view payslips" : `${total} payslip${total === 1 ? "" : "s"}${periodKey ? ` for ${periodLabel(periodKey)}` : ""}`}</Text><HStack><Button size="sm" variant="outline" isDisabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</Button><Text fontSize="sm">{page} / {totalPages}</Text><Button size="sm" variant="outline" isDisabled={page >= totalPages || loading} onClick={() => setPage((value) => value + 1)}>Next</Button></HStack></Flex>
    </Stack>
  </Box>;
}
