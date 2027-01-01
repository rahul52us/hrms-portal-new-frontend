"use client";

import React, { useState } from "react";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Flex,
  Icon,
  IconButton,
  SimpleGrid,
  Spinner,
  Text,
  VStack,
  useDisclosure,
} from "@chakra-ui/react";
import {
  FiCalendar,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiEdit2,
  FiGitBranch,
  FiLink,
  FiMoreVertical,
  FiPlus,
  FiRefreshCw,
} from "react-icons/fi";
import {
  MobileBottomSheetModal,
  MobileCard,
  MobileChip,
  MobileEmptyState,
  MobileFab,
  MobileListGroup,
  MobileListRow,
  MobileSearchBar,
  useMobileAppTokens,
} from "@/app/component/superadmin/mobile/MobilePrimitives";
import { HrMobileKpiStrip } from "./HrModuleMobilePrimitives";
import { displayedShiftVersion, shiftHours, shiftTiming } from "@/app/dashboard/shifts/shiftTemplate.utils";
import type { WorkforcePolicyItem, WorkScheduleRules } from "@/app/store/workforcePolicyStore/workforcePolicyStore";

interface MobileShiftsScreenProps {
  items: WorkforcePolicyItem[];
  loading: boolean;
  error: string;
  total: number;
  publishedCount: number;
  page: number;
  totalPages: number;
  search: string;
  status: string;
  canManage: boolean;
  onSearchChange: (v: string) => void;
  onStatusChange: (s: string) => void;
  onPageChange: (p: number) => void;
  onRefresh: () => void;
  onCreate: () => void;
  onEdit: (item: WorkforcePolicyItem) => void;
  onHistory: (item: WorkforcePolicyItem) => void;
}

const STATUS_CHIPS = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
  { value: "", label: "All" },
];

const MobileShiftsScreen: React.FC<MobileShiftsScreenProps> = ({
  items,
  loading,
  error,
  total,
  publishedCount,
  page,
  totalPages,
  search,
  status,
  canManage,
  onSearchChange,
  onStatusChange,
  onPageChange,
  onRefresh,
  onCreate,
  onEdit,
  onHistory,
}) => {
  const t = useMobileAppTokens();
  const actionSheet = useDisclosure();
  const [activeItem, setActiveItem] = useState<WorkforcePolicyItem | null>(null);

  const openActions = (item: WorkforcePolicyItem) => {
    setActiveItem(item);
    actionSheet.onOpen();
  };

  return (
    <Box w="full" minW={0}>
      <VStack align="stretch" spacing={3.5} pb={canManage ? "82px" : "12px"}>
        <HrMobileKpiStrip
          items={[
            { label: "Templates", value: loading ? "..." : total },
            { label: "Published", value: loading ? "..." : publishedCount, color: "green.500" },
            { label: "Page", value: `${page}/${Math.max(1, totalPages)}`, color: "orange.500" },
          ]}
        />

        <MobileSearchBar
          value={search}
          onChange={onSearchChange}
          placeholder="Search shift name or code..."
          trailing={
            <Flex gap={1.5} flexShrink={0}>
              <IconButton
                as="a"
                href="/dashboard/workforce-policies?tab=assignments"
                aria-label="Shift assignments"
                icon={<FiLink size={18} />}
                w="46px"
                h="46px"
                minW="46px"
                borderRadius="16px"
                bg={t.cardBg}
                borderWidth="1px"
                borderColor={t.border}
                boxShadow={t.cardShadow}
                color={t.heading}
                _active={{ transform: "scale(0.93)" }}
              />
              <IconButton
                aria-label="Refresh shifts"
                icon={<FiRefreshCw size={18} />}
                onClick={onRefresh}
                isLoading={loading}
                w="46px"
                h="46px"
                minW="46px"
                borderRadius="16px"
                bg={t.cardBg}
                borderWidth="1px"
                borderColor={t.border}
                boxShadow={t.cardShadow}
                color={t.heading}
                _active={{ transform: "scale(0.93)" }}
              />
            </Flex>
          }
        />

        <Flex
          w="full"
          gap={2}
          overflowX="auto"
          pb={0.5}
          sx={{
            WebkitOverflowScrolling: "touch",
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": { display: "none" },
          }}
        >
          {STATUS_CHIPS.map((chip) => (
            <MobileChip
              key={chip.label}
              label={chip.label}
              active={status === chip.value}
              onClick={() => onStatusChange(chip.value)}
            />
          ))}
        </Flex>

        {error && (
          <Alert status="error" borderRadius="18px">
            <AlertIcon />
            <AlertDescription fontSize="12.5px">{error}</AlertDescription>
          </Alert>
        )}

        {loading ? (
          <Flex py={16} direction="column" align="center" gap={3}>
            <Spinner size="lg" thickness="3px" color={t.accent} />
            <Text fontSize="13px" fontWeight="600" color={t.muted}>
              Loading shift templates...
            </Text>
          </Flex>
        ) : items.length === 0 ? (
          <MobileEmptyState
            icon={FiClock}
            title="No shift templates"
            description={
              search || status !== "active"
                ? "Try clearing your filters."
                : "Tap + New Shift below to create your first schedule template."
            }
            actionLabel={search || status !== "active" ? "Reset Filters" : undefined}
            onAction={
              search || status !== "active"
                ? () => {
                    onSearchChange("");
                    onStatusChange("active");
                  }
                : undefined
            }
          />
        ) : (
          <Box w="full">
            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={2.5} w="full">
            {items.map((item) => {
              const rules = displayedShiftVersion(item)?.rules as WorkScheduleRules | undefined;
              const timing = shiftTiming(rules);
              const published = Boolean(item.latestPublishedVersion);
              const workDays = rules?.workingDays?.map((d) => d.slice(0, 3)).join(", ") || "No weekdays";
              return (
                <MobileCard key={item._id} p={3.5} onClick={() => openActions(item)}>
                  <Flex align="flex-start" justify="space-between" gap={2.5}>
                    <Flex align="center" gap={3} minW={0} flex="1">
                      <Flex
                        w="44px"
                        h="44px"
                        borderRadius="14px"
                        backgroundImage={published ? t.accentGradient : "linear-gradient(135deg, #F59E0B, #EA580C)"}
                        color="white"
                        align="center"
                        justify="center"
                        flexShrink={0}
                      >
                        <Icon as={FiClock} boxSize="19px" />
                      </Flex>
                      <Box minW={0} flex="1">
                        <Text fontSize="14.5px" fontWeight="800" color={t.heading} noOfLines={1}>
                          {item.name}
                        </Text>
                        <Flex align="center" gap={1.5} mt={0.5} flexWrap="wrap">
                          <Badge bg={t.accentSoftBg} color={t.accentSoftText} borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="800">
                            {published ? `V${item.latestPublishedVersion!.versionNumber}` : "DRAFT"}
                          </Badge>
                          <Badge colorScheme={item.status === "archived" ? "gray" : published ? "green" : "orange"} variant="subtle" borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="800">
                            {item.status === "archived" ? "ARCHIVED" : published ? "PUBLISHED" : "DRAFT"}
                          </Badge>
                          {item.code && (
                            <Text fontSize="10px" fontFamily="mono" fontWeight="700" color={t.muted}>
                              #{item.code}
                            </Text>
                          )}
                        </Flex>
                      </Box>
                    </Flex>
                    <IconButton
                      aria-label="Shift options"
                      icon={<FiMoreVertical size={18} />}
                      size="sm"
                      w="40px"
                      h="40px"
                      minW="40px"
                      borderRadius="full"
                      variant="ghost"
                      color={t.muted}
                      flexShrink={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        openActions(item);
                      }}
                    />
                  </Flex>

                  <Flex mt={2.5} pt={2.5} borderTopWidth="1px" borderColor={t.divider} gap={3} flexWrap="wrap" fontSize="11.5px" color={t.muted}>
                    <Flex align="center" gap={1.5}>
                      <Icon as={FiClock} boxSize="12px" flexShrink={0} />
                      <Text>{timing ? `${rules?.startTime}–${rules?.endTime} (${shiftHours(timing.workMinutes)})` : "Not set"}</Text>
                    </Flex>
                    <Flex align="center" gap={1.5} minW={0}>
                      <Icon as={FiCalendar} boxSize="12px" flexShrink={0} />
                      <Text noOfLines={1}>{workDays}</Text>
                    </Flex>
                  </Flex>
                </MobileCard>
              );
            })}
            </SimpleGrid>

            {totalPages > 1 && (
              <Flex justify="space-between" align="center" pt={3}>
                <Button size="sm" h="38px" borderRadius="full" variant="outline" leftIcon={<FiChevronLeft />} isDisabled={page <= 1} onClick={() => onPageChange(Math.max(1, page - 1))}>
                  Prev
                </Button>
                <Text fontSize="12px" fontWeight="700" color={t.muted}>
                  Page {page} of {totalPages}
                </Text>
                <Button size="sm" h="38px" borderRadius="full" variant="outline" rightIcon={<FiChevronRight />} isDisabled={page >= totalPages} onClick={() => onPageChange(Math.min(totalPages, page + 1))}>
                  Next
                </Button>
              </Flex>
            )}
          </Box>
        )}
      </VStack>

      {canManage && <MobileFab icon={FiPlus} label="New Shift" onClick={onCreate} />}

      <MobileBottomSheetModal
        isOpen={actionSheet.isOpen}
        onClose={actionSheet.onClose}
        title={activeItem?.name || "Shift Actions"}
        subtitle={activeItem?.code ? `#${activeItem.code}` : ""}
      >
        {activeItem && (
          <MobileListGroup>
            <MobileListRow
              icon={FiGitBranch}
              title="Version History"
              subtitle="Inspect published & draft revisions"
              showChevron
              onClick={() => {
                actionSheet.onClose();
                onHistory(activeItem);
              }}
            />
            {canManage && activeItem.status === "active" && (
              <MobileListRow
                icon={activeItem.draftVersion ? FiEdit2 : FiPlus}
                title={activeItem.draftVersion ? "Edit Draft Version" : "Create New Version"}
                subtitle="Modify hours, breaks & working days"
                showChevron
                onClick={() => {
                  actionSheet.onClose();
                  onEdit(activeItem);
                }}
              />
            )}
          </MobileListGroup>
        )}
      </MobileBottomSheetModal>
    </Box>
  );
};

export default MobileShiftsScreen;
