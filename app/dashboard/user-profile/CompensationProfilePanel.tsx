"use client";

import {
  Accordion,
  AccordionButton,
  AccordionIcon,
  AccordionItem,
  AccordionPanel,
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Flex,
  HStack,
  SimpleGrid,
  Stack,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  Skeleton,
} from "@chakra-ui/react";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";

type CompensationComponent = {
  code: string;
  name: string;
  category: string;
  monthlyAmountMinor: number;
  annualAmountMinor: number;
  overridden: boolean;
};

type CompensationAssignment = {
  structureName: string;
  structureCode: string;
  versionNumber: number;
  currency: string;
  currencyMinorUnits: number;
  payFrequency: "monthly";
  effectiveFrom: string;
  effectiveTo: string | null;
  components: CompensationComponent[];
  totals: Record<string, number>;
};

export type CompensationProfileData = {
  visibility: "hidden" | "current" | "history";
  asOf: string;
  currentAssignment: CompensationAssignment | null;
  history: CompensationAssignment[];
};

type Props = {
  data: CompensationProfileData | null;
  loading?: boolean;
  error?: string;
};

function formatMoney(value: number | undefined, assignment: CompensationAssignment) {
  const divisor = 10 ** assignment.currencyMinorUnits;
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: assignment.currency,
    minimumFractionDigits: assignment.currencyMinorUnits,
    maximumFractionDigits: assignment.currencyMinorUnits,
  }).format(Number(value || 0) / divisor);
}

function formatDate(value: string | null) {
  if (!value) return "Present";
  return new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${value}T00:00:00.000Z`));
}

function ComponentsTable({ assignment }: { assignment: CompensationAssignment }) {
  const t = useWorkspaceV2Tokens();
  const headingBg = t.tableHeadBg;
  const borderColor = t.borderColor;
  const cardBg = t.subtleSurfaceBg;
  const muted = t.mutedColor;

  return (
    <>
      <Box display={{ base: "none", sm: "block" }}>
        <TableContainer>
          <Table size="sm">
            <Thead bg={headingBg}>
              <Tr><Th>Component</Th><Th>Category</Th><Th isNumeric>Monthly</Th><Th isNumeric>Annual</Th></Tr>
            </Thead>
            <Tbody>
              {assignment.components.map((component) => (
                <Tr key={`${assignment.effectiveFrom}-${component.code}`}>
                  <Td>
                    <Text fontWeight="700" textTransform="capitalize">{component.name}</Text>
                    <HStack spacing={2} mt={1}>
                      <Text fontSize="xs" color="gray.500">{component.code}</Text>
                      {component.overridden ? <Badge colorScheme="blue">Employee value</Badge> : null}
                    </HStack>
                  </Td>
                  <Td textTransform="capitalize">{component.category.replace(/_/g, " ")}</Td>
                  <Td isNumeric>{formatMoney(component.monthlyAmountMinor, assignment)}</Td>
                  <Td isNumeric>{formatMoney(component.annualAmountMinor, assignment)}</Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </TableContainer>
      </Box>

      <Stack spacing={2.5} display={{ base: "flex", sm: "none" }}>
        {assignment.components.map((component) => (
          <Box
            key={`${assignment.effectiveFrom}-${component.code}-card`}
            bg={cardBg}
            borderWidth="1px"
            borderColor={borderColor}
            borderRadius="xl"
            p={3}
          >
            <Flex justify="space-between" align="flex-start" gap={2} mb={2}>
              <Box minW={0}>
                <Text fontWeight="700" fontSize="sm" textTransform="capitalize">{component.name}</Text>
                <Text fontSize="xs" color={muted} textTransform="capitalize">
                  {component.code} • {component.category.replace(/_/g, " ")}
                </Text>
              </Box>
              {component.overridden ? <Badge colorScheme="blue" flexShrink={0}>Employee value</Badge> : null}
            </Flex>
            <SimpleGrid columns={2} spacing={2}>
              <Box>
                <Text fontSize="10px" textTransform="uppercase" color={muted}>Monthly</Text>
                <Text fontSize="sm" fontWeight="700">{formatMoney(component.monthlyAmountMinor, assignment)}</Text>
              </Box>
              <Box>
                <Text fontSize="10px" textTransform="uppercase" color={muted}>Annual</Text>
                <Text fontSize="sm" fontWeight="700">{formatMoney(component.annualAmountMinor, assignment)}</Text>
              </Box>
            </SimpleGrid>
          </Box>
        ))}
      </Stack>
    </>
  );
}

export default function CompensationProfilePanel({ data, loading = false, error = "" }: Props) {
  const t = useWorkspaceV2Tokens();
  const surface = t.surfaceBg;
  const border = t.borderColor;
  const muted = t.mutedColor;

  if (loading) {
    return <Stack spacing={3.5}><Skeleton h="110px" borderRadius="18px" /><Skeleton h="260px" borderRadius="18px" /></Stack>;
  }

  if (error) {
    return (
      <Alert status="error" borderRadius="16px" alignItems="flex-start">
        <AlertIcon mt={1} />
        <Box>
          <Text fontWeight="800">Unable to load compensation</Text>
          <AlertDescription>{error}</AlertDescription>
        </Box>
      </Alert>
    );
  }

  if (!data || data.visibility === "hidden") {
    return (
      <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" p={5} boxShadow={t.cardShadow}>
        <Text fontWeight="800" color={t.headingColor}>Compensation details are hidden</Text>
        <Text mt={1} fontSize="sm" color={muted}>Your company has not enabled compensation visibility for employee profiles.</Text>
      </Box>
    );
  }

  const current = data.currentAssignment;

  if (!current) {
    return (
      <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" p={5} boxShadow={t.cardShadow}>
        <Text fontWeight="800" color={t.headingColor}>No current compensation assignment</Text>
        <Text mt={1} fontSize="sm" color={muted}>A published compensation package has not been assigned for the current date.</Text>
      </Box>
    );
  }

  return (
    <Stack spacing={3.5}>
      <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" p={{ base: 4, md: 5 }} boxShadow={t.cardShadow}>
        <Stack spacing={4}>
          <Box>
            <Text fontSize="md" fontWeight="800" color={t.headingColor}>Current compensation</Text>
            <Text mt={0.5} fontSize="xs" color={muted}>
              {current.structureName} ({current.structureCode}) | Version {current.versionNumber} | Effective {formatDate(current.effectiveFrom)}
            </Text>
          </Box>
          <SimpleGrid columns={{ base: 2, lg: 4 }} spacing={3}>
            {[
              { label: "Monthly gross", val: formatMoney(current.totals.monthlyGrossMinor, current) },
              { label: "Monthly deductions", val: formatMoney(current.totals.monthlyDeductionsMinor, current) },
              { label: "Monthly net", val: formatMoney(current.totals.monthlyNetMinor, current) },
              { label: "Annual gross", val: formatMoney(current.totals.annualGrossMinor, current) },
            ].map((item) => (
              <Box
                key={item.label}
                p={3.5}
                borderRadius="14px"
                bg={t.subtleSurfaceBg}
                borderWidth="1px"
                borderColor={t.subtleBorderColor}
              >
                <Text fontSize="10px" fontWeight="800" textTransform="uppercase" letterSpacing="0.06em" color={muted}>
                  {item.label}
                </Text>
                <Text mt={1} fontSize={{ base: "sm", md: "md" }} fontWeight="800" color={t.headingColor} sx={{ fontVariantNumeric: "tabular-nums" }}>
                  {item.val}
                </Text>
              </Box>
            ))}
          </SimpleGrid>
          <ComponentsTable assignment={current} />
        </Stack>
      </Box>

      {data.visibility === "history" ? (
        <Box bg={surface} borderWidth="1px" borderColor={border} borderRadius="18px" p={{ base: 4, md: 5 }} boxShadow={t.cardShadow}>
          <Text fontSize="md" fontWeight="800" color={t.headingColor}>Compensation history</Text>
          <Text mt={0.5} mb={3} fontSize="xs" color={muted}>Previous effective packages only. Future and cancelled assignments are excluded.</Text>
          {data.history.length ? (
            <Accordion allowMultiple>
              {data.history.map((assignment) => (
                <AccordionItem key={`${assignment.structureCode}-${assignment.versionNumber}-${assignment.effectiveFrom}`} borderColor={border}>
                  <AccordionButton px={0} py={4}>
                    <Box flex="1" textAlign="left">
                      <Text fontWeight="700">{assignment.structureName} | Version {assignment.versionNumber}</Text>
                      <Text fontSize="sm" color={muted}>{formatDate(assignment.effectiveFrom)} to {formatDate(assignment.effectiveTo)} | {formatMoney(assignment.totals.monthlyGrossMinor, assignment)} monthly gross</Text>
                    </Box>
                    <AccordionIcon />
                  </AccordionButton>
                  <AccordionPanel px={0} pb={5}>
                    <ComponentsTable assignment={assignment} />
                  </AccordionPanel>
                </AccordionItem>
              ))}
            </Accordion>
          ) : <Text fontSize="sm" color={muted}>No previous compensation packages.</Text>}
        </Box>
      ) : null}
    </Stack>
  );
}
