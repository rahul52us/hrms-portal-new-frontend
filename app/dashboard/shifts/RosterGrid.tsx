"use client";

import {
  Badge, Box, Button, Checkbox, Flex, HStack, IconButton, Table, Tbody, Td, Text,
  Th, Thead, Tooltip, Tr,
} from "@chakra-ui/react";
import { format, parseISO } from "date-fns";
import { FiCopy, FiClipboard, FiClock, FiLock } from "react-icons/fi";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { Cell, Employee, canAssign, cellKey, hours, preview } from "./roster";

type Props = {
  dates: string[];
  people: Employee[];
  editable: boolean;
  selection: Set<string>;
  copied: Employee | null;
  onToggle: (cells: Cell[]) => void;
  onHistory: (cell: Cell) => void;
  onCopy: (person: Employee) => void;
  onPaste: (person: Employee) => void;
};

/** Keep the employee column and dates visible while scrolling a full month. */
export default function RosterGrid({
  dates, people, editable, selection, copied, onToggle, onHistory, onCopy, onPaste,
}: Props) {
  const t = useWorkspaceV2Tokens();
  const weekly = dates.length === 7;
  const employeeWidth = { base: "134px", md: "190px" };

  function groupCheckbox(cells: Cell[], label: string) {
    if (!editable) return null;
    const available = cells.filter(cell => canAssign(cell.day));
    const count = available.filter(cell => selection.has(cellKey(cell))).length;

    return (
      <Checkbox
        aria-label={label}
        isChecked={count > 0 && count === available.length}
        isIndeterminate={count > 0 && count < available.length}
        isDisabled={!available.length}
        onChange={() => onToggle(available)}
      />
    );
  }

  function renderDay(cell: Cell) {
    const { employee, day } = cell;
    const available = canAssign(day);
    const selected = available && selection.has(cellKey(cell));
    const shift = preview(day);
    const label = shift?.name || (day.revision === undefined ? "Unavailable" : "Unassigned");
    const details = [label, hours(shift), shift?.timezone, day.blocked].filter(Boolean).join(" | ");
    const status = day.draft ? "Draft" : day.published ? "Published" : null;

    return (
      <Td key={day.date} p={1} borderColor={t.borderColor} position="relative" sx={{ "& > span": { width: "100%" } }}>
        <Tooltip label={details} hasArrow openDelay={350} shouldWrapChildren={!available}>
          <Button
            aria-label={`${employee.name}, ${day.date}, ${details}`}
            aria-pressed={selected}
            isDisabled={!available}
            onClick={available ? () => onToggle([cell]) : undefined}
            variant="unstyled"
            display="flex"
            flexDirection="column"
            gap={1}
            h="82px"
            w="full"
            px={1}
            borderWidth="2px"
            borderColor={selected ? t.accentHex : "transparent"}
            bg={selected ? t.pillBg : shift?.kind === "off" ? t.subtleSurfaceBg : "transparent"}
            _disabled={{ cursor: "not-allowed", color: t.mutedColor }}
            _hover={available ? { bg: t.hoverSurfaceBg, borderColor: t.accentHex } : undefined}
          >
            <Text as="span" maxW="100%" isTruncated fontSize="xs">{label}</Text>
            {hours(shift) && <Text as="span" fontSize="xs" fontWeight="normal">{hours(shift)}</Text>}
            <HStack as="span" spacing={1} color={t.mutedColor}>
              {day.blocked && <FiLock size={12} />}
              {status && <Badge fontSize="10px" colorScheme={day.draft ? "orange" : "green"}>{status}</Badge>}
            </HStack>
          </Button>
        </Tooltip>
        {day.blocked && day.revision !== undefined && (
          <Tooltip label={`${day.blocked} | View history`}>
            <IconButton
              aria-label={`History for ${employee.name}, ${day.date}`}
              icon={<FiClock />} size="xs" variant="ghost"
              position="absolute" bottom={1} right={1}
              onClick={() => onHistory(cell)}
            />
          </Tooltip>
        )}
      </Td>
    );
  }

  return (
    <Box overflow="auto" maxH="62vh" borderY="1px" borderColor={t.borderColor}>
      <Table size="sm" layout="fixed" minW={{ base: 134 + dates.length * 124 + "px", md: 190 + dates.length * 124 + "px" }}>
        <Thead position="sticky" top={0} zIndex={2} bg={t.tableHeadBg}>
          <Tr>
            <Th position="sticky" left={0} bg={t.tableHeadBg} w={employeeWidth} px={3} letterSpacing={0}>
              Employee
            </Th>
            {dates.map((date, index) => (
              <Th key={date} px={1} py={3} letterSpacing={0}>
                <HStack justify="center">
                  {groupCheckbox(people.map(employee => ({ employee, day: employee.days[index] })), `Select ${date}`)}
                  <Text>{format(parseISO(date), "EEE d")}</Text>
                </HStack>
              </Th>
            ))}
          </Tr>
        </Thead>
        <Tbody>
          {people.map(employee => (
            <Tr key={employee.id}>
              <Td position="sticky" left={0} zIndex={1} bg={t.surfaceBg} px={3} borderColor={t.borderColor}>
                <Flex align="center" gap={2}>
                  {groupCheckbox(employee.days.map(day => ({ employee, day })), `Select ${employee.name}`)}
                  <Box minW={0}>
                    <Text fontWeight="bold" fontSize="sm" overflowWrap="anywhere">{employee.name}</Text>
                    <Text fontSize="xs" color={t.mutedColor} overflowWrap="anywhere">{employee.code}</Text>
                    {editable && weekly && (
                      <HStack spacing={1} mt={1}>
                        <Tooltip label="Copy week">
                          <IconButton
                            aria-label={`Copy week for ${employee.name}`}
                            icon={<FiCopy />} size="xs" variant="ghost"
                            onClick={() => onCopy(employee)}
                          />
                        </Tooltip>
                        {copied && (
                          <Tooltip label="Paste copied week">
                            <IconButton
                              aria-label={`Paste week for ${employee.name}`}
                              icon={<FiClipboard />} size="xs" variant="ghost"
                              onClick={() => onPaste(employee)}
                            />
                          </Tooltip>
                        )}
                      </HStack>
                    )}
                  </Box>
                </Flex>
              </Td>
              {employee.days.map(day => renderDay({ employee, day }))}
            </Tr>
          ))}
        </Tbody>
      </Table>
    </Box>
  );
}
