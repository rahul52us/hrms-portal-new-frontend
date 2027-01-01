"use client";

import React from "react";
import {
  Badge,
  Box,
  Button,
  Checkbox,
  Flex,
  FormControl,
  FormLabel,
  Icon,
  IconButton,
  SimpleGrid,
  Spinner,
  Text,
  VStack,
  useDisclosure,
} from "@chakra-ui/react";
import { PrivateAvatar } from "@/app/component/common/PrivateImage";
import {
  FiBriefcase,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiEdit3,
  FiLock,
  FiMoreVertical,
  FiPlay,
  FiRefreshCw,
  FiSliders,
  FiUpload,
  FiUsers,
} from "react-icons/fi";
import AppSelect from "@/app/component/common/AppSelect/AppSelect";
import {
  MobileBottomSheetModal,
  MobileCard,
  MobileChip,
  MobileEmptyState,
  MobileListGroup,
  MobileListRow,
  MobileSearchBar,
  useMobileAppTokens,
} from "@/app/component/superadmin/mobile/MobilePrimitives";
import type {
  AttendanceOverviewOptions,
  AttendanceOverviewRow,
  AttendanceOverviewSummary,
  AttendancePeriodView,
} from "@/app/dashboard/attendance/attendanceAdminApi";

const titleCase = (v: string) =>
  String(v || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());

const formatMinutes = (value: number) => {
  const mins = Math.max(0, Number(value || 0));
  const h = Math.floor(mins / 60);
  const r = mins % 60;
  return h ? `${h}h${r ? ` ${r}m` : ""}` : `${r}m`;
};

const formatTime = (value: string | null | undefined, tz: string) =>
  value
    ? new Intl.DateTimeFormat("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZone: tz || "Asia/Kolkata",
      }).format(new Date(value))
    : "—";

const statusScheme = (s: string) =>
  ({
    present: "green",
    half_day: "orange",
    absent: "red",
    incomplete: "red",
    pending: "blue",
    holiday: "purple",
    weekly_off: "gray",
    leave: "cyan",
    not_marked: "yellow",
  }[s] || "gray");

interface MobileAttendanceScreenProps {
  attendanceDate: string;
  displayDateLabel: string;
  onMoveDate: (offset: number) => void;
  onToday: () => void;
  summary: AttendanceOverviewSummary;
  items: AttendanceOverviewRow[];
  loading: boolean;
  pagination: { page: number; totalPages: number; total: number };
  page: number;
  setPage: (p: number) => void;
  filters: {
    search: string;
    departmentId: string;
    officeLocationId: string;
    status: string;
    workMode: string;
    exception: string;
  };
  setFilter: (key: any, value: string) => void;
  resetFilters: () => void;
  options: AttendanceOverviewOptions;
  hasFilters: boolean;
  periodView: AttendancePeriodView | null;
  periodLocked: boolean;
  canAdjust: boolean;
  canFinalize: boolean;
  canReopen: boolean;
  canProcess: boolean;
  canImport: boolean;
  selectedEmployeeIds: Set<string>;
  toggleEmployee: (id: string) => void;
  onSelectRow: (row: AttendanceOverviewRow) => void;
  onOpenPeriod: () => void;
  onOpenProcessor: () => void;
  onOpenBulk: () => void;
  onOpenImport: () => void;
  onRefresh: () => void;
}

const MobileAttendanceScreen: React.FC<MobileAttendanceScreenProps> = ({
  displayDateLabel,
  onMoveDate,
  onToday,
  summary,
  items,
  loading,
  pagination,
  page,
  setPage,
  filters,
  setFilter,
  resetFilters,
  options,
  hasFilters,
  periodView,
  periodLocked,
  canAdjust,
  canFinalize,
  canReopen,
  canProcess,
  canImport,
  selectedEmployeeIds,
  toggleEmployee,
  onSelectRow,
  onOpenPeriod,
  onOpenProcessor,
  onOpenBulk,
  onOpenImport,
  onRefresh,
}) => {
  const t = useMobileAppTokens();
  const filterSheet = useDisclosure();
  const actionSheet = useDisclosure();

  const statusChips = [
    { key: "all", label: "All", count: summary.employees },
    { key: "present", label: "Present", count: summary.present },
    { key: "not_marked", label: "Unmarked", count: summary.notMarked },
    { key: "absent", label: "Absent", count: summary.absent },
    { key: "half_day", label: "Half day", count: summary.halfDay },
    { key: "leave", label: "Leave", count: summary.onLeave },
    { key: "wfh", label: "WFH", count: summary.wfh },
  ];

  const activeFilterCount = [
    filters.departmentId,
    filters.officeLocationId,
    filters.workMode !== "all" ? filters.workMode : "",
    filters.exception !== "all" ? filters.exception : "",
  ].filter(Boolean).length;

  return (
    <Box w="full" minW={0}>
      <VStack align="stretch" spacing={3.5}>
        {/* Single Crisp 4-Column Summary Card */}
        <MobileCard p={3.5}>
          <SimpleGrid columns={4} spacing={1}>
            {[
              { label: "Total", value: summary.employees, color: t.heading },
              { label: "Present", value: summary.present, color: "green.500" },
              { label: "Unmarked", value: summary.notMarked, color: "orange.500" },
              { label: "Exc.", value: summary.exceptions, color: "purple.500" },
            ].map((stat, idx) => (
              <Box
                key={stat.label}
                textAlign="center"
                py={1}
                borderRightWidth={idx < 3 ? "1px" : "0"}
                borderColor={t.divider}
              >
                <Text fontSize="20px" fontWeight="800" color={stat.color} lineHeight="1" sx={{ fontVariantNumeric: "tabular-nums" }}>
                  {stat.value}
                </Text>
                <Text fontSize="10px" fontWeight="700" color={t.muted} mt={1}>
                  {stat.label}
                </Text>
              </Box>
            ))}
          </SimpleGrid>
        </MobileCard>

        {/* Sleek Date Navigation Pill */}
        <MobileCard p={2}>
          <Flex align="center" justify="space-between" gap={2}>
            <IconButton
              aria-label="Previous day"
              icon={<FiChevronLeft size={19} />}
              w="38px"
              h="38px"
              minW="38px"
              borderRadius="12px"
              bg={t.subtleBg}
              color={t.heading}
              onClick={() => onMoveDate(-1)}
              _active={{ transform: "scale(0.92)" }}
            />
            <Box textAlign="center" flex="1" minW={0}>
              <Text fontSize="13.5px" fontWeight="800" color={t.heading} noOfLines={1}>
                {displayDateLabel}
              </Text>
              <Flex align="center" justify="center" gap={1.5} mt="2px">
                <Box w="6px" h="6px" borderRadius="full" bg={periodLocked ? "red.400" : "green.400"} />
                <Text fontSize="10.5px" fontWeight="700" color={t.muted}>
                  {periodLocked ? "Cycle locked" : periodView ? "Cycle open" : "Daily register"}
                </Text>
              </Flex>
            </Box>
            <Flex gap={1.5} align="center">
              <Button
                size="xs"
                h="36px"
                px={3}
                borderRadius="12px"
                bg={t.accentSoftBg}
                color={t.accentSoftText}
                fontWeight="800"
                onClick={onToday}
              >
                Today
              </Button>
              <IconButton
                aria-label="Next day"
                icon={<FiChevronRight size={19} />}
                w="38px"
                h="38px"
                minW="38px"
                borderRadius="12px"
                bg={t.subtleBg}
                color={t.heading}
                onClick={() => onMoveDate(1)}
                _active={{ transform: "scale(0.92)" }}
              />
            </Flex>
          </Flex>
        </MobileCard>

        {/* Native 46px Search Bar + Filter & Actions Icon Triggers */}
        <MobileSearchBar
          value={filters.search}
          onChange={(val) => setFilter("search", val)}
          placeholder="Search employee name or code..."
          trailing={
            <Flex gap={1.5} flexShrink={0}>
              <Box position="relative">
                <IconButton
                  aria-label="Open filters"
                  icon={<FiSliders size={18} />}
                  onClick={filterSheet.onOpen}
                  w="46px"
                  h="46px"
                  minW="46px"
                  borderRadius="16px"
                  bg={activeFilterCount ? t.accent : t.cardBg}
                  color={activeFilterCount ? "white" : t.heading}
                  borderWidth="1px"
                  borderColor={activeFilterCount ? t.accent : t.border}
                  boxShadow={t.cardShadow}
                  _active={{ transform: "scale(0.93)" }}
                />
                {activeFilterCount > 0 && (
                  <Flex
                    position="absolute"
                    top="-4px"
                    right="-4px"
                    w="18px"
                    h="18px"
                    borderRadius="full"
                    bg="orange.500"
                    color="white"
                    fontSize="10px"
                    fontWeight="800"
                    align="center"
                    justify="center"
                  >
                    {activeFilterCount}
                  </Flex>
                )}
              </Box>
              <IconButton
                aria-label="Attendance actions"
                icon={<FiMoreVertical size={18} />}
                onClick={actionSheet.onOpen}
                w="46px"
                h="46px"
                minW="46px"
                borderRadius="16px"
                bg={t.cardBg}
                color={t.heading}
                borderWidth="1px"
                borderColor={t.border}
                boxShadow={t.cardShadow}
                _active={{ transform: "scale(0.93)" }}
              />
            </Flex>
          }
        />

        {/* Horizontal Status Chips */}
        <Flex
          w="full"
          gap={2}
          overflowX="auto"
          pb={0.5}
          pr={1}
          sx={{
            WebkitOverflowScrolling: "touch",
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": { display: "none" },
          }}
        >
          {statusChips.map((chip) => {
            const active =
              chip.key === "wfh"
                ? filters.workMode === "wfh"
                : filters.status === chip.key && filters.workMode === "all";
            return (
              <MobileChip
                key={chip.key}
                label={chip.label}
                count={chip.count}
                active={active}
                onClick={() => {
                  if (chip.key === "wfh") {
                    setFilter("status", "all");
                    setFilter("workMode", "wfh");
                  } else {
                    setFilter("workMode", "all");
                    setFilter("status", chip.key);
                  }
                }}
              />
            );
          })}
        </Flex>

        {/* Attendance Employee Cards */}
        {loading ? (
          <Flex py={14} direction="column" align="center" gap={3}>
            <Spinner size="lg" thickness="3px" color={t.accent} />
            <Text fontSize="13px" fontWeight="600" color={t.muted}>
              Loading daily register...
            </Text>
          </Flex>
        ) : items.length === 0 ? (
          <MobileEmptyState
            icon={FiUsers}
            title="No attendance records"
            description="No employees match the selected date or filters."
            actionLabel={hasFilters ? "Clear Filters" : undefined}
            onAction={hasFilters ? resetFilters : undefined}
          />
        ) : (
          <Box w="full">
            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={2.5} w="full">
              {items.map((row) => (
              <MobileCard key={row.employee.id} p={3.5} onClick={() => onSelectRow(row)}>
                <Flex align="flex-start" justify="space-between" gap={2.5}>
                  <Flex align="center" gap={3} minW={0} flex="1">
                    {(canAdjust || canFinalize || canReopen) && !periodLocked && (
                      <Box onClick={(e) => e.stopPropagation()} flexShrink={0}>
                        <Checkbox
                          isChecked={selectedEmployeeIds.has(row.employee.id)}
                          onChange={() => toggleEmployee(row.employee.id)}
                          size="lg"
                        />
                      </Box>
                    )}
                    <PrivateAvatar
                      size="sm"
                      w="42px"
                      h="42px"
                      borderRadius="14px"
                      name={row.employee.name}
                      bgGradient={t.accentGradient}
                      color="white"
                      fontWeight="800"
                      flexShrink={0}
                    />
                    <Box minW={0} flex="1">
                      <Text fontSize="14.5px" fontWeight="800" color={t.heading} noOfLines={1}>
                        {row.employee.name}
                      </Text>
                      <Flex align="center" gap={1.5} mt={0.5} flexWrap="wrap">
                        <Badge colorScheme={statusScheme(row.status)} variant="subtle" borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="800">
                          {titleCase(row.status)}
                        </Badge>
                        {row.workMode && row.workMode !== "office" && (
                          <Badge variant="outline" borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="700">
                            {titleCase(row.workMode)}
                          </Badge>
                        )}
                      </Flex>
                    </Box>
                  </Flex>
                  <Icon as={FiChevronRight} boxSize="18px" color={t.muted} mt={1} flexShrink={0} />
                </Flex>

                <SimpleGrid columns={3} spacing={2} mt={3} pt={2.5} borderTopWidth="1px" borderColor={t.divider}>
                  <Box>
                    <Text fontSize="10px" fontWeight="700" color={t.muted} textTransform="uppercase">In</Text>
                    <Text fontSize="12.5px" fontWeight="800" color={t.heading} mt="1px">
                      {formatTime(row.firstIn, row.timezone)}
                    </Text>
                  </Box>
                  <Box>
                    <Text fontSize="10px" fontWeight="700" color={t.muted} textTransform="uppercase">Out</Text>
                    <Text fontSize="12.5px" fontWeight="800" color={t.heading} mt="1px">
                      {formatTime(row.lastOut, row.timezone)}
                    </Text>
                  </Box>
                  <Box textAlign="right">
                    <Text fontSize="10px" fontWeight="700" color={t.muted} textTransform="uppercase">Worked</Text>
                    <Text fontSize="12.5px" fontWeight="800" color={t.accentSoftText} mt="1px">
                      {formatMinutes(row.workedMinutes)}
                    </Text>
                  </Box>
                </SimpleGrid>

                {(row.organization.department || row.schedule.startTime) && (
                  <Flex mt={2} gap={3} flexWrap="wrap" fontSize="11px" color={t.muted}>
                    {row.organization.department && (
                      <Flex align="center" gap={1}>
                        <Icon as={FiBriefcase} boxSize="11px" />
                        <Text noOfLines={1}>{row.organization.department}</Text>
                      </Flex>
                    )}
                    {row.schedule.startTime && row.schedule.endTime && (
                      <Flex align="center" gap={1}>
                        <Icon as={FiClock} boxSize="11px" />
                        <Text>{row.schedule.startTime}–{row.schedule.endTime}</Text>
                      </Flex>
                    )}
                  </Flex>
                )}
              </MobileCard>
            ))}
            </SimpleGrid>

            {pagination.totalPages > 1 && (
              <Flex justify="space-between" align="center" pt={3}>
                <Button size="sm" h="38px" borderRadius="full" variant="outline" leftIcon={<FiChevronLeft />} isDisabled={page <= 1} onClick={() => setPage(page - 1)}>
                  Prev
                </Button>
                <Text fontSize="12px" fontWeight="700" color={t.muted}>
                  Page {page} of {pagination.totalPages}
                </Text>
                <Button size="sm" h="38px" borderRadius="full" variant="outline" rightIcon={<FiChevronRight />} isDisabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)}>
                  Next
                </Button>
              </Flex>
            )}
          </Box>
        )}
      </VStack>

      {/* Filters Bottom Sheet */}
      <MobileBottomSheetModal
        isOpen={filterSheet.isOpen}
        onClose={filterSheet.onClose}
        title="Filter Register"
        subtitle="Narrow employees by site, dept or mode"
        footer={
          <Flex gap={3}>
            <Button flex={1} h="44px" borderRadius="14px" variant="outline" onClick={() => { resetFilters(); filterSheet.onClose(); }}>
              Reset
            </Button>
            <Button flex={1.4} h="44px" borderRadius="14px" backgroundImage={t.accentGradient} color="white" fontWeight="700" onClick={filterSheet.onClose}>
              Apply
            </Button>
          </Flex>
        }
      >
        <VStack align="stretch" spacing={3.5}>
          <FormControl>
            <FormLabel fontSize="11px" fontWeight="800" color={t.muted} textTransform="uppercase">Department</FormLabel>
            <AppSelect value={filters.departmentId} onChange={(e) => setFilter("departmentId", e.target.value)}>
              <option value="">All departments</option>
              {options.departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </AppSelect>
          </FormControl>
          <FormControl>
            <FormLabel fontSize="11px" fontWeight="800" color={t.muted} textTransform="uppercase">Location</FormLabel>
            <AppSelect value={filters.officeLocationId} onChange={(e) => setFilter("officeLocationId", e.target.value)}>
              <option value="">All locations</option>
              {options.locations.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </AppSelect>
          </FormControl>
          <FormControl>
            <FormLabel fontSize="11px" fontWeight="800" color={t.muted} textTransform="uppercase">Work Mode</FormLabel>
            <AppSelect value={filters.workMode} onChange={(e) => setFilter("workMode", e.target.value)}>
              <option value="all">All modes</option>
              <option value="office">Office</option>
              <option value="wfh">WFH</option>
              <option value="field">Field</option>
            </AppSelect>
          </FormControl>
          <FormControl>
            <FormLabel fontSize="11px" fontWeight="800" color={t.muted} textTransform="uppercase">Exception</FormLabel>
            <AppSelect value={filters.exception} onChange={(e) => setFilter("exception", e.target.value)}>
              <option value="all">All employees</option>
              <option value="late">Late</option>
              <option value="incomplete">Incomplete</option>
              <option value="early_exit">Early exit</option>
              <option value="missing_punch">Missing punch</option>
            </AppSelect>
          </FormControl>
        </VStack>
      </MobileBottomSheetModal>

      {/* Actions Bottom Sheet */}
      <MobileBottomSheetModal
        isOpen={actionSheet.isOpen}
        onClose={actionSheet.onClose}
        title="Register Actions"
        subtitle={displayDateLabel}
      >
        <MobileListGroup>
          <MobileListRow
            icon={FiLock}
            title={periodLocked ? "Cycle Locked (View)" : "Cycle Status"}
            subtitle="Inspect or lock the attendance payroll cycle"
            showChevron
            onClick={() => { actionSheet.onClose(); onOpenPeriod(); }}
          />
          {canProcess && (
            <MobileListRow
              icon={FiPlay}
              title="Process Day"
              subtitle="Recompute attendance exceptions & status"
              showChevron
              onClick={() => { actionSheet.onClose(); onOpenProcessor(); }}
            />
          )}
          {(canAdjust || canFinalize || canReopen) && !periodLocked && (
            <MobileListRow
              icon={FiEdit3}
              title={`Bulk Action (${selectedEmployeeIds.size} selected)`}
              subtitle="Adjust or finalize selected employees"
              showChevron
              onClick={() => {
                actionSheet.onClose();
                if (selectedEmployeeIds.size > 0) onOpenBulk();
              }}
            />
          )}
          {canImport && (
            <MobileListRow
              icon={FiUpload}
              title="Import Attendance"
              subtitle="Upload attendance sheet via CSV/Excel"
              showChevron
              onClick={() => { actionSheet.onClose(); onOpenImport(); }}
            />
          )}
          <MobileListRow
            icon={FiRefreshCw}
            title="Refresh Register"
            subtitle="Fetch latest attendance logs"
            onClick={() => { actionSheet.onClose(); onRefresh(); }}
          />
        </MobileListGroup>
      </MobileBottomSheetModal>
    </Box>
  );
};

export default MobileAttendanceScreen;
