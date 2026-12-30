"use client";

import axios from "axios";
import {
  Badge,
  Box,
  Button,
  Checkbox,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  HStack,
  Icon,
  IconButton,
  Input,
  NumberInput,
  NumberInputField,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Textarea,
  Th,
  Thead,
  Tr,
  useColorModeValue,
  useDisclosure,
  useToast,
} from "@chakra-ui/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useWorkspaceV2Tokens, V2StatCard } from "@/app/component/common/WorkspaceV2Primitives";
import { MobileSheetHandle, useMobileBottomSheet } from "@/app/component/common/MobileBottomSheet";
import {
  FiArchive,
  FiClock,
  FiEdit2,
  FiLayers,
  FiLink,
  FiPlus,
  FiRefreshCw,
  FiRotateCcw,
  FiSearch,
  FiTag,
} from "react-icons/fi";

type ComponentCategory = "earning" | "deduction" | "employer_contribution" | "reimbursement";
type ComponentStatus = "active" | "archived";
type StatutoryWageBase = "provident_fund" | "employee_state_insurance";

type SalaryComponent = {
  _id: string;
  name: string;
  code: string;
  description?: string;
  category: ComponentCategory;
  taxable: boolean;
  prorateOnUnpaidDays: boolean;
  statutoryWageBases: StatutoryWageBase[];
  status: ComponentStatus;
  displayOrder: number;
  archiveReason?: string;
  createdAt?: string;
  updatedAt?: string;
};

type AuditEntry = {
  _id: string;
  action: string;
  reason?: string;
  actor?: { name?: string; username?: string; employeeCode?: string };
  details?: { before?: Record<string, unknown>; after?: Record<string, unknown> };
  createdAt?: string;
};

const emptyForm = {
  name: "",
  code: "",
  description: "",
  category: "earning" as ComponentCategory,
  taxable: true,
  prorateOnUnpaidDays: true,
  statutoryWageBases: [] as StatutoryWageBase[],
  displayOrder: 0,
};

const categoryLabels: Record<ComponentCategory, string> = {
  earning: "Earning",
  deduction: "Deduction",
  employer_contribution: "Employer contribution",
  reimbursement: "Reimbursement",
};

const categorySchemes: Record<ComponentCategory, string> = {
  earning: "green",
  deduction: "red",
  employer_contribution: "purple",
  reimbursement: "blue",
};

const payImpact: Record<ComponentCategory, string> = {
  earning: "Adds to gross and net pay",
  deduction: "Reduces net pay",
  employer_contribution: "Employer cost only",
  reimbursement: "Adds to net pay, outside gross",
};

function generateComponentCode(name: string) {
  let code = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (!code) return "";
  if (!/^[A-Z]/.test(code)) code = `COMP_${code}`;
  if (code.length < 2) code = `${code}_COMPONENT`;
  return code.slice(0, 30).replace(/_+$/g, "");
}

function errorMessage(error: any, fallback: string) {
  return error?.response?.data?.message || error?.response?.data?.error || fallback;
}

function formatDateTime(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
}

type Props = { companyId: string; canManage: boolean };

export default function SalaryComponentsWorkspace({ companyId, canManage }: Props) {
  const toast = useToast();
  const componentDrawer = useDisclosure();
  const archiveDrawer = useDisclosure();
  const historyDrawer = useDisclosure();
  const { drawerPlacement, drawerContentProps, sheetFooterProps, sheetBodyProps } =
    useMobileBottomSheet();
  const [items, setItems] = useState<SalaryComponent[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"active" | "archived" | "all">("active");
  const [category, setCategory] = useState<ComponentCategory | "">("");
  const [selected, setSelected] = useState<SalaryComponent | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [archiveReason, setArchiveReason] = useState("");
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  const t = useWorkspaceV2Tokens();
  const surface = t.surfaceBg;
  const border = t.borderColor;
  const muted = t.mutedColor;
  const subtle = t.tableHeadBg;
  const effectiveCode = selected ? form.code : generateComponentCode(form.name);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadComponents = useCallback(async () => {
    if (!companyId) {
      setItems([]);
      setTotal(0);
      setTotalPages(0);
      return;
    }

    setLoading(true);
    try {
      const { data } = await axios.get("/payroll/components", {
        params: { companyId, page, limit: 20, search, status, category: category || undefined },
      });
      setItems(data.data || []);
      setTotal(data.pagination?.total || 0);
      setTotalPages(data.pagination?.totalPages || 0);
    } catch (error) {
      toast({ title: "Unable to load salary components", description: errorMessage(error, "Request failed"), status: "error" });
    } finally {
      setLoading(false);
    }
  }, [category, companyId, page, search, status, toast]);

  useEffect(() => {
    void loadComponents();
  }, [loadComponents]);

  const openCreate = () => {
    setSelected(null);
    setForm(emptyForm);
    componentDrawer.onOpen();
  };

  const openEdit = (component: SalaryComponent) => {
    setSelected(component);
    setForm({
      name: component.name,
      code: component.code,
      description: component.description || "",
      category: component.category,
      taxable: component.taxable,
      prorateOnUnpaidDays: component.prorateOnUnpaidDays,
      statutoryWageBases: component.statutoryWageBases || [],
      displayOrder: component.displayOrder || 0,
    });
    componentDrawer.onOpen();
  };

  const saveComponent = async () => {
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        companyId,
        name: form.name.trim(),
        code: effectiveCode,
        description: form.description.trim(),
        taxable: ["earning", "reimbursement"].includes(form.category) ? form.taxable : false,
      };
      if (selected) {
        await axios.patch(`/payroll/components/${selected._id}`, payload);
      } else {
        await axios.post("/payroll/components", payload);
      }
      toast({ title: selected ? "Salary component updated" : "Salary component created", status: "success" });
      componentDrawer.onClose();
      await loadComponents();
    } catch (error) {
      toast({ title: "Unable to save component", description: errorMessage(error, "Request failed"), status: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const openArchive = (component: SalaryComponent) => {
    setSelected(component);
    setArchiveReason("");
    archiveDrawer.onOpen();
  };

  const archiveComponent = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      await axios.post(`/payroll/components/${selected._id}/archive`, { reason: archiveReason.trim() });
      toast({ title: "Salary component archived", status: "success" });
      archiveDrawer.onClose();
      await loadComponents();
    } catch (error) {
      toast({ title: "Unable to archive component", description: errorMessage(error, "Request failed"), status: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const restoreComponent = async (component: SalaryComponent) => {
    setSubmitting(true);
    try {
      await axios.post(`/payroll/components/${component._id}/restore`);
      toast({ title: "Salary component restored", status: "success" });
      await loadComponents();
    } catch (error) {
      toast({ title: "Unable to restore component", description: errorMessage(error, "Request failed"), status: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const openHistory = async (component: SalaryComponent) => {
    setSelected(component);
    setAuditEntries([]);
    historyDrawer.onOpen();
    setAuditLoading(true);
    try {
      const { data } = await axios.get("/payroll/audit", { params: { companyId, entityId: component._id } });
      setAuditEntries(data.data || []);
    } catch (error) {
      toast({ title: "Unable to load component history", description: errorMessage(error, "Request failed"), status: "error" });
    } finally {
      setAuditLoading(false);
    }
  };

  const validForm = useMemo(
    () => form.name.trim().length >= 2 && /^[A-Z][A-Z0-9_]{1,29}$/.test(effectiveCode),
    [effectiveCode, form.name]
  );

  return (
    <Stack spacing={{ base: 3, md: 3.5 }}>
      <Flex
        bg={surface}
        borderWidth="1px"
        borderColor={border}
        borderRadius="18px"
        p={{ base: 3.5, md: 4 }}
        boxShadow={t.cardShadow}
        gap={3}
        direction={{ base: "column", lg: "row" }}
        align={{ base: "stretch", lg: "center" }}
        justify="space-between"
      >
        <Box>
          <Text fontSize="md" fontWeight="800" color={t.headingColor}>Salary components</Text>
          <Text fontSize="xs" color={muted}>Reusable earning and deduction definitions. Calculation rules are added in salary structures.</Text>
        </Box>
        {canManage ? <Button size="sm" h="34px" borderRadius="full" px={4} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} leftIcon={<FiPlus />} onClick={openCreate}>New component</Button> : null}
      </Flex>

      <SimpleGrid columns={{ base: 1, md: 3 }} spacing={{ base: 2.5, md: 3.5 }}>
        <V2StatCard label="Matching Components" value={total} detail="Filtered master entries" icon={FiTag} accent="blue" />
        <V2StatCard label="Configuration Stage" value="Master" detail="Component definitions" icon={FiLayers} accent="purple" />
        <V2StatCard label="Next Dependency" value="Structures" detail="Versioned templates" icon={FiLink} accent="teal" />
      </SimpleGrid>

      <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden">
        <Flex p={{ base: 3.5, md: 4 }} gap={2.5} direction={{ base: "column", md: "row" }} borderBottomWidth="1px" borderColor={border} align={{ md: "center" }}>
          <HStack flex="1" minW={{ md: "260px" }}>
            <Icon as={FiSearch} color={muted} />
            <Input size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search name or code" />
          </HStack>
          <Select size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} value={category} onChange={(event) => { setCategory(event.target.value as ComponentCategory | ""); setPage(1); }} maxW={{ md: "230px" }}>
            <option value="">All categories</option>
            {Object.entries(categoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <Select size="sm" h="34px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={border} value={status} onChange={(event) => { setStatus(event.target.value as typeof status); setPage(1); }} maxW={{ md: "180px" }}>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
            <option value="all">All statuses</option>
          </Select>
          <IconButton aria-label="Refresh components" size="sm" h="34px" w="34px" borderRadius="full" borderColor={border} icon={<FiRefreshCw />} variant="outline" onClick={() => void loadComponents()} isLoading={loading} />
        </Flex>

        {loading ? (
          <Stack p={4} spacing={2.5}>{[1, 2, 3].map((value) => <Skeleton key={value} h="52px" borderRadius="12px" />)}</Stack>
        ) : items.length === 0 ? (
          <Box py={14} px={4} textAlign="center">
            <Text fontWeight="700" color={t.headingColor}>No salary components found</Text>
            <Text mt={1} fontSize="xs" color={muted}>Create the component definitions used by salary structures.</Text>
          </Box>
        ) : (
          <>
            <Box display={{ base: "none", lg: "block" }}>
              <TableContainer overflowX="auto">
                <Table size="sm">
                  <Thead bg={subtle}>
                    <Tr>
                      <Th>Component</Th><Th>Category</Th><Th>Payroll impact</Th><Th>Behavior</Th><Th>Status</Th><Th textAlign="right">Actions</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {items.map((component) => (
                      <Tr key={component._id} _hover={{ bg: t.hoverSurfaceBg }}>
                        <Td>
                          <Text fontWeight="700" color={t.headingColor}>{component.name}</Text>
                          <Text fontSize="xs" color={muted}>{component.code}{component.description ? ` | ${component.description}` : ""}</Text>
                        </Td>
                        <Td><Badge borderRadius="full" px={2.5} colorScheme={categorySchemes[component.category]}>{categoryLabels[component.category]}</Badge></Td>
                        <Td fontSize="sm">{payImpact[component.category]}</Td>
                        <Td>
                          <HStack spacing={1} wrap="wrap">
                            {component.taxable ? <Badge borderRadius="full" px={2} variant="outline">Taxable</Badge> : null}
                            {component.prorateOnUnpaidDays ? <Badge borderRadius="full" px={2} variant="outline">Prorated for LOP</Badge> : <Badge borderRadius="full" px={2} variant="outline">Not prorated</Badge>}
                            {component.statutoryWageBases?.includes("provident_fund") ? <Badge borderRadius="full" px={2} colorScheme="purple" variant="outline">PF wage</Badge> : null}
                            {component.statutoryWageBases?.includes("employee_state_insurance") ? <Badge borderRadius="full" px={2} colorScheme="cyan" variant="outline">ESI wage</Badge> : null}
                          </HStack>
                        </Td>
                        <Td><Badge borderRadius="full" px={2.5} colorScheme={component.status === "active" ? "green" : "gray"}>{component.status}</Badge></Td>
                        <Td>
                          <HStack justify="flex-end" spacing={1}>
                            <IconButton aria-label={`View ${component.name} history`} title="History" icon={<FiClock />} size="xs" borderRadius="full" variant="ghost" onClick={() => void openHistory(component)} />
                            {canManage && component.status === "active" ? (
                              <>
                                <IconButton aria-label={`Edit ${component.name}`} title="Edit" icon={<FiEdit2 />} size="xs" borderRadius="full" variant="ghost" onClick={() => openEdit(component)} />
                                <IconButton aria-label={`Archive ${component.name}`} title="Archive" icon={<FiArchive />} size="xs" borderRadius="full" variant="ghost" colorScheme="red" onClick={() => openArchive(component)} />
                              </>
                            ) : null}
                            {canManage && component.status === "archived" ? <IconButton aria-label={`Restore ${component.name}`} title="Restore" icon={<FiRotateCcw />} size="xs" borderRadius="full" variant="ghost" colorScheme="blue" isDisabled={submitting} onClick={() => void restoreComponent(component)} /> : null}
                          </HStack>
                        </Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              </TableContainer>
            </Box>
            <Stack display={{ base: "flex", lg: "none" }} spacing={2.5} p={3.5}>
              {items.map((component) => (
                <Box key={component._id} p={3.5} borderWidth="1px" borderColor={border} borderLeftWidth="4px" borderLeftColor={component.status === "active" ? "green.400" : "gray.400"} borderRadius="14px" bg={t.subtleSurfaceBg}>
                  <Flex justify="space-between" align="start" gap={2}>
                    <Box minW={0}>
                      <Text fontWeight="800" fontSize="sm" color={t.headingColor}>{component.name}</Text>
                      <Text fontSize="xs" color={muted}>{component.code} · {payImpact[component.category]}</Text>
                    </Box>
                    <Badge borderRadius="full" px={2} fontSize="10px" colorScheme={component.status === "active" ? "green" : "gray"}>{component.status}</Badge>
                  </Flex>
                  <Flex mt={2} gap={1.5} flexWrap="wrap">
                    <Badge borderRadius="full" px={2} fontSize="10px" colorScheme={categorySchemes[component.category]}>{categoryLabels[component.category]}</Badge>
                    {component.taxable ? <Badge borderRadius="full" px={2} fontSize="10px" variant="outline">Taxable</Badge> : null}
                    <Badge borderRadius="full" px={2} fontSize="10px" variant="outline">{component.prorateOnUnpaidDays ? "Prorated" : "Fixed"}</Badge>
                  </Flex>
                  <Flex mt={2.5} pt={2} borderTopWidth="1px" borderColor={border} justify="flex-end" gap={1.5}>
                    <Button size="xs" h="28px" borderRadius="full" variant="outline" borderColor={border} bg={surface} leftIcon={<FiClock />} onClick={() => void openHistory(component)}>History</Button>
                    {canManage && component.status === "active" ? <Button size="xs" h="28px" borderRadius="full" variant="outline" borderColor={border} bg={surface} leftIcon={<FiEdit2 />} onClick={() => openEdit(component)}>Edit</Button> : null}
                    {canManage && component.status === "archived" ? <Button size="xs" h="28px" borderRadius="full" variant="outline" colorScheme="blue" leftIcon={<FiRotateCcw />} isDisabled={submitting} onClick={() => void restoreComponent(component)}>Restore</Button> : null}
                  </Flex>
                </Box>
              ))}
            </Stack>
          </>
        )}

        <Flex px={{ base: 3.5, md: 4 }} py={3} borderTopWidth="1px" borderColor={border} justify="space-between" align="center" gap={2} flexWrap="wrap">
          <Text fontSize="xs" fontWeight="600" color={muted}>{total} matching component{total === 1 ? "" : "s"}</Text>
          <HStack spacing={1.5}>
            <Button size="xs" borderRadius="full" borderColor={border} variant="outline" isDisabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Prev</Button>
            <Badge borderRadius="full" px={2.5} py={0.5} bg={t.subtleSurfaceBg} color={t.headingColor} borderWidth="1px" borderColor={border}>{page} / {Math.max(totalPages, 1)}</Badge>
            <Button size="xs" borderRadius="full" borderColor={border} variant="outline" isDisabled={page >= totalPages || loading} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </HStack>
        </Flex>
      </Box>

      <Drawer isOpen={componentDrawer.isOpen} placement={drawerPlacement} onClose={componentDrawer.onClose} size="md">
        <DrawerOverlay backdropFilter="blur(4px)" bg="blackAlpha.600" />
        <DrawerContent {...drawerContentProps}>
          <MobileSheetHandle />
          <DrawerCloseButton top={{ base: 3.5, md: 3 }} right={{ base: 3.5, md: 3 }} />
          <DrawerHeader borderBottomWidth="1px" pt={{ base: 2, md: 4 }}>{selected ? "Edit salary component" : "New salary component"}</DrawerHeader>
          <DrawerBody py={5} {...sheetBodyProps}>
            <Stack spacing={5}>
              <FormControl isRequired>
                <FormLabel>Component name</FormLabel>
                <Input
                  value={form.name}
                  onChange={(event) => {
                    const name = event.target.value;
                    setForm((value) => ({ ...value, name }));
                  }}
                  placeholder="e.g. Basic Salary"
                />
              </FormControl>
              <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                <FormControl>
                  <FormLabel>System code</FormLabel>
                  <Input value={effectiveCode} isReadOnly bg={subtle} placeholder="Generated from the component name" />
                  <FormHelperText>Generated automatically for imports and payroll rules. You do not need to enter it.</FormHelperText>
                </FormControl>
                <FormControl isRequired>
                  <FormLabel>Category</FormLabel>
                  <Select value={form.category} isDisabled={Boolean(selected)} onChange={(event) => {
                    const nextCategory = event.target.value as ComponentCategory;
                    setForm((value) => ({
                      ...value,
                      category: nextCategory,
                      taxable: ["earning", "reimbursement"].includes(nextCategory) ? value.taxable : false,
                      statutoryWageBases: nextCategory === "earning" ? value.statutoryWageBases : [],
                    }));
                  }}>
                    {Object.entries(categoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </Select>
                  <FormHelperText>{payImpact[form.category]}</FormHelperText>
                </FormControl>
              </SimpleGrid>
              <FormControl>
                <FormLabel>Description</FormLabel>
                <Textarea value={form.description} maxLength={500} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} placeholder="What this component represents" />
              </FormControl>
              <FormControl>
                <FormLabel>Display order</FormLabel>
                <NumberInput min={0} precision={0} value={form.displayOrder} onChange={(_, numberValue) => setForm((value) => ({ ...value, displayOrder: Number.isFinite(numberValue) ? numberValue : 0 }))}>
                  <NumberInputField />
                </NumberInput>
                <FormHelperText>Lower numbers appear first in structures and payslips.</FormHelperText>
              </FormControl>
              <Box borderWidth="1px" borderColor={border} borderRadius="md" p={4}>
                <Stack spacing={4}>
                  <Checkbox isChecked={form.taxable} isDisabled={!["earning", "reimbursement"].includes(form.category)} onChange={(event) => setForm((value) => ({ ...value, taxable: event.target.checked }))}>
                    Include in taxable income
                  </Checkbox>
                  <Checkbox isChecked={form.prorateOnUnpaidDays} onChange={(event) => setForm((value) => ({ ...value, prorateOnUnpaidDays: event.target.checked }))}>
                    Prorate when the employee has loss-of-pay days
                  </Checkbox>
                  <Box borderTopWidth="1px" borderColor={border} pt={4}>
                    <Text fontWeight="700">Statutory wage bases</Text>
                    <Text mt={1} mb={3} fontSize="sm" color={muted}>Select the contributions for which this earning counts as wages. Generated contributions use the payable amount after LOP proration.</Text>
                    <Stack spacing={3}>
                      <Checkbox
                        isChecked={form.statutoryWageBases.includes("provident_fund")}
                        isDisabled={form.category !== "earning"}
                        onChange={(event) => setForm((value) => ({
                          ...value,
                          statutoryWageBases: event.target.checked
                            ? Array.from(new Set([...value.statutoryWageBases, "provident_fund" as StatutoryWageBase]))
                            : value.statutoryWageBases.filter((item) => item !== "provident_fund"),
                        }))}
                      >Include in provident-fund wage</Checkbox>
                      <Checkbox
                        isChecked={form.statutoryWageBases.includes("employee_state_insurance")}
                        isDisabled={form.category !== "earning"}
                        onChange={(event) => setForm((value) => ({
                          ...value,
                          statutoryWageBases: event.target.checked
                            ? Array.from(new Set([...value.statutoryWageBases, "employee_state_insurance" as StatutoryWageBase]))
                            : value.statutoryWageBases.filter((item) => item !== "employee_state_insurance"),
                        }))}
                      >Include in ESI wage</Checkbox>
                    </Stack>
                  </Box>
                </Stack>
              </Box>
            </Stack>
          </DrawerBody>
          <DrawerFooter borderTopWidth="1px" gap={3}>
            <Button variant="ghost" onClick={componentDrawer.onClose}>Cancel</Button>
            <Button colorScheme="blue" isDisabled={!validForm} isLoading={submitting} onClick={() => void saveComponent()}>{selected ? "Save changes" : "Create component"}</Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      <Drawer isOpen={archiveDrawer.isOpen} placement={drawerPlacement} onClose={archiveDrawer.onClose} size="sm">
        <DrawerOverlay backdropFilter="blur(4px)" bg="blackAlpha.600" />
        <DrawerContent {...drawerContentProps}>
          <MobileSheetHandle />
          <DrawerCloseButton top={{ base: 3.5, md: 3 }} right={{ base: 3.5, md: 3 }} />
          <DrawerHeader borderBottomWidth="1px" pt={{ base: 2, md: 4 }}>Archive salary component</DrawerHeader>
          <DrawerBody py={5} {...sheetBodyProps}>
            <Stack spacing={4}>
              <Text>Archive <Text as="span" fontWeight="700">{selected?.name}</Text>? Existing historical references will remain valid.</Text>
              <FormControl isRequired>
                <FormLabel>Reason</FormLabel>
                <Textarea value={archiveReason} maxLength={500} onChange={(event) => setArchiveReason(event.target.value)} placeholder="Why this component is no longer used" />
                <FormHelperText>Minimum 3 characters. Stored in payroll audit history.</FormHelperText>
              </FormControl>
            </Stack>
          </DrawerBody>
          <DrawerFooter borderTopWidth="1px" gap={3} {...sheetFooterProps}>
            <Button variant="ghost" onClick={archiveDrawer.onClose}>Cancel</Button>
            <Button colorScheme="red" isDisabled={archiveReason.trim().length < 3} isLoading={submitting} onClick={() => void archiveComponent()}>Archive</Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      <Drawer isOpen={historyDrawer.isOpen} placement={drawerPlacement} onClose={historyDrawer.onClose} size="md">
        <DrawerOverlay backdropFilter="blur(4px)" bg="blackAlpha.600" />
        <DrawerContent {...drawerContentProps}>
          <MobileSheetHandle />
          <DrawerCloseButton top={{ base: 3.5, md: 3 }} right={{ base: 3.5, md: 3 }} />
          <DrawerHeader borderBottomWidth="1px" pt={{ base: 2, md: 4 }}>{selected?.name} history</DrawerHeader>
          <DrawerBody py={5} {...sheetBodyProps}>
            {auditLoading ? <Stack>{[1, 2, 3].map((value) => <Skeleton key={value} h="88px" />)}</Stack> : auditEntries.length === 0 ? <Text color={muted}>No audit events found.</Text> : (
              <Stack spacing={3}>
                {auditEntries.map((entry) => (
                  <Box key={entry._id} borderWidth="1px" borderColor={border} borderRadius="md" p={4}>
                    <HStack justify="space-between" align="start">
                      <Badge colorScheme={entry.action === "archived" ? "red" : entry.action === "restored" ? "blue" : "green"}>{entry.action}</Badge>
                      <Text fontSize="xs" color={muted}>{formatDateTime(entry.createdAt)}</Text>
                    </HStack>
                    <Text mt={2} fontSize="sm" fontWeight="600">{entry.actor?.name || entry.actor?.username || "Payroll administrator"}</Text>
                    {entry.reason ? <Text mt={1} fontSize="sm" color={muted}>{entry.reason}</Text> : null}
                  </Box>
                ))}
              </Stack>
            )}
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </Stack>
  );
}

