"use client";

import axios from "axios";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { hasMissingHrDepartmentScope } from "@/app/config/utils/roleAccess";
import HrScopeNotice from "@/app/component/common/HrScopeNotice";
import { MobileSheetHandle, useMobileBottomSheet } from "@/app/component/common/MobileBottomSheet";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import stores from "@/app/store/stores";
import {
  EligibleLeaveItem,
  adjustLeaveBalance,
  fetchEligibleLeave,
  fetchLeaveTransactions,
  rebuildLeaveBalance,
} from "@/app/component/leave/leaveApi";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  FormControl,
  FormLabel,
  HStack,
  Input,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Textarea,
  useDisclosure,
  useToast,
} from "@chakra-ui/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiEdit2, FiRefreshCw, FiSearch } from "react-icons/fi";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";

const today = () => new Date().toISOString().slice(0, 10);

export default function LeaveBalancesPanel({ companyId, borderColor, muted }: { companyId: string; borderColor: string; muted: string }) {
  const t = useWorkspaceV2Tokens();
  const toast = useToast();
  const { drawerPlacement, drawerContentProps, sheetFooterProps, sheetBodyProps } =
    useMobileBottomSheet();
  const adjustment = useDisclosure();
  const canManage = hasPermission(stores.auth.user, PERMISSION_KEYS.MANAGE_LEAVE_BALANCES);
  const missingScope = hasMissingHrDepartmentScope(stores.auth.user, stores.auth.role);
  const [search, setSearch] = useState("");
  const [employees, setEmployees] = useState<any[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [employeeSearchError, setEmployeeSearchError] = useState("");
  const [lookupRevision, setLookupRevision] = useState(0);
  const loadSequence = useRef(0);
  const [eligible, setEligible] = useState<EligibleLeaveItem[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedType, setSelectedType] = useState<EligibleLeaveItem | null>(null);
  const [form, setForm] = useState({ transactionType: "manual_adjustment", units: "", effectiveDate: today(), reason: "" });

  useEffect(() => {
    if (!companyId || missingScope) { setEmployees([]); setEmployeeSearchError(""); setEmployeesLoading(false); return; }
    const controller = new AbortController();
    setEmployeesLoading(true);
    setEmployeeSearchError("");
    const timer = window.setTimeout(() => {
      axios.get("/admin/users", { params: { companyId, page: 1, limit: 25, search: search.trim() || undefined }, signal: controller.signal })
        .then((response) => { if (!controller.signal.aborted) setEmployees(response.data?.data?.users || []); })
        .catch((error) => { if (!controller.signal.aborted) { setEmployees([]); setEmployeeSearchError(getApiErrorMessage(error?.response?.data || error, "Could not load employees")); } })
        .finally(() => { if (!controller.signal.aborted) setEmployeesLoading(false); });
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [companyId, missingScope, search, lookupRevision]);

  const loadEmployee = useCallback(async () => {
    const sequence = ++loadSequence.current;
    if (!companyId || !employeeId || missingScope) { setEligible([]); setTransactions([]); setLoading(false); return; }
    setLoading(true);
    try {
      const [eligibleData, transactionData] = await Promise.all([
        fetchEligibleLeave({ companyId, employeeId, at: today() }),
        fetchLeaveTransactions({ companyId, employeeId, page: 1, limit: 30 }),
      ]);
      if (sequence !== loadSequence.current) return;
      setEligible(eligibleData.items || []);
      setTransactions(transactionData.items || []);
    } catch (error: any) {
      if (sequence !== loadSequence.current) return;
      setEligible([]); setTransactions([]);
      toast({ title: getApiErrorMessage(error?.response?.data || error, "Could not load employee balances"), status: "error" });
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }, [companyId, employeeId, missingScope, toast]);

  useEffect(() => { void loadEmployee(); return () => { loadSequence.current += 1; }; }, [loadEmployee]);

  const openAdjustment = (item: EligibleLeaveItem) => {
    setSelectedType(item);
    setForm({ transactionType: "manual_adjustment", units: "", effectiveDate: today(), reason: "" });
    adjustment.onOpen();
  };

  const submit = async () => {
    if (!selectedType) return;
    setSubmitting(true);
    try {
      await adjustLeaveBalance({
        companyId,
        employeeId,
        leaveTypeId: selectedType.leaveType._id,
        transactionType: form.transactionType,
        units: Number(form.units),
        effectiveDate: form.effectiveDate,
        reason: form.reason.trim(),
        idempotencyKey: `ui:${typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`}`,
      });
      toast({ title: "Leave balance adjusted", status: "success" });
      adjustment.onClose();
      await loadEmployee();
    } catch (error: any) {
      toast({ title: getApiErrorMessage(error?.response?.data || error), status: "error", duration: 5000 });
    } finally {
      setSubmitting(false);
    }
  };

  const rebuild = async (item: EligibleLeaveItem) => {
    try {
      await rebuildLeaveBalance({ companyId, employeeId, leaveTypeId: item.leaveType._id, effectiveDate: today() });
      toast({ title: `${item.leaveType.name} balance rebuilt from ledger`, status: "success" });
      await loadEmployee();
    } catch (error: any) {
      toast({ title: getApiErrorMessage(error?.response?.data || error), status: "error" });
    }
  };

  if (missingScope) return <HrScopeNotice />;

  return (
    <Stack spacing={5}>
      <Box><Text fontWeight="800" color={t.headingColor}>Employee balances</Text><Text fontSize="xs" color={muted}>Search and select one employee. Adjustments create immutable ledger entries.</Text></Box>
      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3} maxW="900px">
        <FormControl><FormLabel fontSize="xs" fontWeight="700" color={muted} mb={1}>Search employees</FormLabel><HStack><FiSearch /><Input size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={borderColor} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, employee code or email" /></HStack></FormControl>
        <FormControl><FormLabel fontSize="xs" fontWeight="700" color={muted} mb={1}>Employee</FormLabel><Select size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={borderColor} value={employeeId} isDisabled={employeesLoading || !employees.length} onChange={(event) => setEmployeeId(event.target.value)}><option value="">{employeesLoading ? "Loading employees..." : employees.length ? "Select employee" : "No employees available"}</option>{employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name} ({employee.code || employee.username})</option>)}</Select></FormControl>
      </SimpleGrid>
      {employeeSearchError ? <Alert status="error"><AlertIcon /><AlertDescription>{employeeSearchError}</AlertDescription><Button size="sm" ml="auto" onClick={() => setLookupRevision(value => value + 1)}>Retry employee search</Button></Alert> : !employeesLoading && !employees.length ? <Alert status="info"><AlertIcon /><AlertDescription>{search.trim() ? "No employees match this search in your access scope." : "No employees are visible in your access scope. Ask an HR Admin to review your coverage."}</AlertDescription></Alert> : null}
      {!employeeId ? <Box py={12} textAlign="center" borderWidth="1px" borderStyle="dashed" borderColor={borderColor} borderRadius="16px" bg={t.subtleSurfaceBg}><Text fontWeight="600" color={muted}>Select an employee to view balances.</Text></Box> : loading ? <SimpleGrid columns={{ base: 1, md: 3 }} spacing={3}><Skeleton h="130px" borderRadius="14px" /><Skeleton h="130px" borderRadius="14px" /><Skeleton h="130px" borderRadius="14px" /></SimpleGrid> : eligible.length === 0 ? <Box py={12} textAlign="center" borderWidth="1px" borderStyle="dashed" borderColor={borderColor} borderRadius="16px" bg={t.subtleSurfaceBg}><Text fontWeight="600" color={muted}>No effective leave policy for this employee.</Text></Box> : <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={3}>{eligible.map((item) => <Box key={item.leaveType._id} bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={borderColor} borderLeftWidth="4px" borderLeftColor={item.leaveType.color || t.accentHex} borderRadius="14px" p={4}><Flex justify="space-between" align="center"><HStack><Box boxSize="10px" borderRadius="full" bg={item.leaveType.color || t.accentHex} /><Text fontWeight="800" fontSize="sm" color={t.headingColor}>{item.leaveType.name}</Text></HStack><HStack><Badge borderRadius="full" px={2}>{item.leaveType.code}</Badge>{item.rule?.entitlementMode === "earned" ? <Badge borderRadius="full" px={2} colorScheme="teal">Earned</Badge> : null}</HStack></Flex><Text mt={3.5} fontSize="2xl" fontWeight="800" color={t.headingColor}>{item.balance.availableUnits || 0}</Text><Text fontSize="xs" color={muted}>Available {item.leaveType.unit}</Text><HStack mt={3} pt={2} borderTopWidth="1px" borderColor={borderColor} fontSize="xs" color={muted} justify="space-between"><Text>{item.balance.balanceUnits || 0} posted</Text><Text>{item.balance.pendingUnits || 0} pending</Text></HStack>{item.rule?.entitlementMode === "earned" ? <Text mt={2.5} fontSize="xs" color={muted}>Credits are managed through approved comp-off claims.</Text> : null}{canManage ? <HStack mt={3} spacing={2}>{item.rule?.entitlementMode !== "earned" ? <Button size="xs" borderRadius="full" px={3} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} leftIcon={<FiEdit2 />} onClick={() => openAdjustment(item)}>Adjust</Button> : null}<Button size="xs" borderRadius="full" variant="outline" borderColor={borderColor} bg={t.surfaceBg} leftIcon={<FiRefreshCw />} onClick={() => rebuild(item)}>Rebuild</Button></HStack> : null}</Box>)}</SimpleGrid>}
      {employeeId ? <Box><Text fontWeight="800" fontSize="sm" color={t.headingColor} mb={3}>Posted transaction history</Text><Stack spacing={2}>{transactions.length === 0 ? <Box py={8} textAlign="center" borderWidth="1px" borderStyle="dashed" borderColor={borderColor} borderRadius="14px" bg={t.subtleSurfaceBg}><Text fontSize="sm" color={muted}>No transactions.</Text></Box> : transactions.map((entry) => <Flex key={entry._id} p={3} borderWidth="1px" borderColor={borderColor} borderRadius="12px" bg={t.subtleSurfaceBg} justify="space-between" align="center"><Box><Text fontWeight="700" fontSize="sm" color={t.headingColor}>{entry.leaveType?.name || "Leave"}</Text><Text fontSize="xs" color={muted}>{entry.reason} · {entry.effectiveDate}</Text></Box><Badge borderRadius="full" px={2.5} colorScheme={entry.units > 0 ? "green" : "red"} fontWeight="800">{entry.units > 0 ? "+" : ""}{entry.units}</Badge></Flex>)}</Stack></Box> : null}

      <Drawer isOpen={adjustment.isOpen} onClose={adjustment.onClose} placement={drawerPlacement} size="md"><DrawerOverlay backdropFilter="blur(4px)" bg="blackAlpha.600" /><DrawerContent {...drawerContentProps}><MobileSheetHandle /><DrawerCloseButton top={{ base: 3.5, md: 3 }} right={{ base: 3.5, md: 3 }} /><DrawerHeader borderBottomWidth="1px" pt={{ base: 2, md: 4 }}>Adjust {selectedType?.leaveType.name || "leave"} balance</DrawerHeader><DrawerBody py={5} {...sheetBodyProps}><Stack spacing={4}><FormControl isRequired><FormLabel>Adjustment type</FormLabel><Select value={form.transactionType} onChange={(event) => setForm((p) => ({ ...p, transactionType: event.target.value }))}><option value="manual_adjustment">Manual adjustment</option><option value="opening_balance">Opening balance</option></Select></FormControl><FormControl isRequired><FormLabel>Units</FormLabel><Input type="number" step="0.25" value={form.units} placeholder="Use a negative value to deduct" onChange={(event) => setForm((p) => ({ ...p, units: event.target.value }))} /><Text mt={1} fontSize="xs" color={muted}>Positive values add balance. Negative values deduct balance.</Text></FormControl><FormControl isRequired><FormLabel>Effective date</FormLabel><Input type="date" value={form.effectiveDate} onChange={(event) => setForm((p) => ({ ...p, effectiveDate: event.target.value }))} /></FormControl><FormControl isRequired><FormLabel>Audit reason</FormLabel><Textarea value={form.reason} placeholder="Explain why this adjustment is required" onChange={(event) => setForm((p) => ({ ...p, reason: event.target.value }))} /></FormControl></Stack></DrawerBody><DrawerFooter borderTopWidth="1px" gap={3} {...sheetFooterProps}><Button variant="outline" onClick={adjustment.onClose}>Cancel</Button><Button colorScheme="blue" onClick={submit} isLoading={submitting} isDisabled={!form.units || form.reason.trim().length < 3}>Post adjustment</Button></DrawerFooter></DrawerContent></Drawer>
    </Stack>
  );
}
