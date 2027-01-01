"use client";

import React from "react";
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
  Icon,
  IconButton,
  SimpleGrid,
  Spinner,
  Text,
  VStack,
  useDisclosure,
} from "@chakra-ui/react";
import {
  FiBriefcase,
  FiCalendar,
  FiChevronLeft,
  FiChevronRight,
  FiPlus,
  FiRefreshCw,
  FiSliders,
  FiUsers,
} from "react-icons/fi";
import AppSelect from "@/app/component/common/AppSelect/AppSelect";
import {
  MobileBottomSheetModal,
  MobileCard,
  MobileChip,
  MobileEmptyState,
  MobileFab,
  MobileSearchBar,
  useMobileAppTokens,
} from "@/app/component/superadmin/mobile/MobilePrimitives";
import { HrMobileKpiStrip } from "./HrModuleMobilePrimitives";

interface MobileProjectsScreenProps {
  rows: any[];
  loading: boolean;
  error: string;
  pagination: { page: number; totalPages: number; total: number };
  activeCount: number;
  search: string;
  status: string;
  scope: string;
  scopes: string[];
  canCreate: boolean;
  onSearchChange: (v: string) => void;
  onStatusChange: (v: string) => void;
  onScopeChange: (v: any) => void;
  onPageChange: (p: number) => void;
  onRefresh: () => void;
  onCreate: () => void;
  onOpenProject: (id: string) => void;
}

const STATUS_CHIPS = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All" },
];

const MobileProjectsScreen: React.FC<MobileProjectsScreenProps> = ({
  rows,
  loading,
  error,
  pagination,
  activeCount,
  search,
  status,
  scope,
  scopes,
  canCreate,
  onSearchChange,
  onStatusChange,
  onScopeChange,
  onPageChange,
  onRefresh,
  onCreate,
  onOpenProject,
}) => {
  const t = useMobileAppTokens();
  const filterSheet = useDisclosure();

  return (
    <Box w="full" minW={0}>
      <VStack align="stretch" spacing={3.5} pb={canCreate ? "82px" : "12px"}>
        <HrMobileKpiStrip
          items={[
            { label: "Total", value: pagination.total },
            { label: "Showing", value: rows.length, color: "purple.500" },
            { label: "Active", value: activeCount, color: "green.500" },
            { label: "Page", value: `${pagination.page}/${Math.max(1, pagination.totalPages)}`, color: "orange.500" },
          ]}
        />

        <MobileSearchBar
          value={search}
          onChange={onSearchChange}
          placeholder="Search project name or code..."
          trailing={
            <Flex gap={1.5} flexShrink={0}>
              {scopes.length > 1 && (
                <IconButton
                  aria-label="Project scope filter"
                  icon={<FiSliders size={18} />}
                  onClick={filterSheet.onOpen}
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
              )}
              <IconButton
                aria-label="Refresh projects"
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
              key={chip.value}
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
              Loading projects...
            </Text>
          </Flex>
        ) : rows.length === 0 ? (
          <MobileEmptyState
            icon={FiBriefcase}
            title="No projects found"
            description={
              search || status !== "active"
                ? "Adjust your search or status filter."
                : "Tap + New Project below to create a project."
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
            {rows.map((project) => {
              const active = project.status === "active";
              const managers = (project.managers || []).map((p: any) => p.name || p.code).join(", ") || "Unassigned";
              return (
                <MobileCard key={project._id} p={3.5} onClick={() => onOpenProject(project._id)}>
                  <Flex align="flex-start" justify="space-between" gap={2.5}>
                    <Flex align="center" gap={3} minW={0} flex="1">
                      <Flex
                        w="44px"
                        h="44px"
                        borderRadius="14px"
                        backgroundImage={active ? t.accentGradient : "linear-gradient(135deg, #64748B, #94A3B8)"}
                        color="white"
                        align="center"
                        justify="center"
                        flexShrink={0}
                      >
                        <Icon as={FiBriefcase} boxSize="19px" />
                      </Flex>
                      <Box minW={0} flex="1">
                        <Text fontSize="14.5px" fontWeight="800" color={t.heading} noOfLines={1}>
                          {project.name}
                        </Text>
                        <Flex align="center" gap={1.5} mt={0.5} flexWrap="wrap">
                          <Badge colorScheme={active ? "green" : "gray"} variant="subtle" borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="800" textTransform="uppercase">
                            {project.status}
                          </Badge>
                          {project.code && (
                            <Text fontSize="10px" fontFamily="mono" fontWeight="700" color={t.muted}>
                              #{project.code}
                            </Text>
                          )}
                        </Flex>
                      </Box>
                    </Flex>
                    <Icon as={FiChevronRight} boxSize="18px" color={t.muted} mt={2} flexShrink={0} />
                  </Flex>

                  <Flex mt={2.5} pt={2.5} borderTopWidth="1px" borderColor={t.divider} gap={3} flexWrap="wrap" fontSize="11.5px" color={t.muted}>
                    <Flex align="center" gap={1.5} minW={0}>
                      <Icon as={FiUsers} boxSize="12px" flexShrink={0} />
                      <Text noOfLines={1}>{managers}</Text>
                    </Flex>
                    <Flex align="center" gap={1.5}>
                      <Icon as={FiCalendar} boxSize="12px" flexShrink={0} />
                      <Text>{project.startDate} – {project.endDate || "Ongoing"}</Text>
                    </Flex>
                  </Flex>
                </MobileCard>
              );
            })}
            </SimpleGrid>

            {pagination.totalPages > 1 && (
              <Flex justify="space-between" align="center" pt={3}>
                <Button size="sm" h="38px" borderRadius="full" variant="outline" leftIcon={<FiChevronLeft />} isDisabled={pagination.page <= 1} onClick={() => onPageChange(Math.max(1, pagination.page - 1))}>
                  Prev
                </Button>
                <Text fontSize="12px" fontWeight="700" color={t.muted}>
                  Page {pagination.page} of {pagination.totalPages}
                </Text>
                <Button size="sm" h="38px" borderRadius="full" variant="outline" rightIcon={<FiChevronRight />} isDisabled={pagination.page >= pagination.totalPages} onClick={() => onPageChange(Math.min(pagination.totalPages, pagination.page + 1))}>
                  Next
                </Button>
              </Flex>
            )}
          </Box>
        )}
      </VStack>

      {canCreate && <MobileFab icon={FiPlus} label="New Project" onClick={onCreate} />}

      <MobileBottomSheetModal
        isOpen={filterSheet.isOpen}
        onClose={filterSheet.onClose}
        title="Filter Projects"
        subtitle="Switch project directory scope"
        footer={
          <Button w="full" h="44px" borderRadius="14px" backgroundImage={t.accentGradient} color="white" fontWeight="700" onClick={filterSheet.onClose}>
            Done
          </Button>
        }
      >
        <FormControl>
          <FormLabel fontSize="11px" fontWeight="800" color={t.muted} textTransform="uppercase">View Scope</FormLabel>
          <AppSelect value={scope} onChange={(e) => onScopeChange(e.target.value)}>
            {scopes.map((item) => (
              <option key={item} value={item}>
                {item === "managed" ? "Managed by me" : "Company projects"}
              </option>
            ))}
          </AppSelect>
        </FormControl>
      </MobileBottomSheetModal>
    </Box>
  );
};

export default MobileProjectsScreen;
