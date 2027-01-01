"use client";

import React, { useState } from "react";
import {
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
import { PrivateAvatar } from "@/app/component/common/PrivateImage";
import {
  FiBriefcase,
  FiCheck,
  FiChevronLeft,
  FiChevronRight,
  FiEdit2,
  FiEye,
  FiFileText,
  FiMail,
  FiMapPin,
  FiMoreVertical,
  FiPlus,
  FiShield,
  FiSliders,
  FiTrash2,
  FiUpload,
  FiUserCheck,
  FiUsers,
} from "react-icons/fi";
import {
  MobileBottomSheetModal,
  MobileCard,
  MobileChip,
  MobileEmptyState,
  MobileFab,
  MobileListGroup,
  MobileListRow,
  MobileScreen,
  MobileSearchBar,
  useMobileAppTokens,
} from "@/app/component/superadmin/mobile/MobilePrimitives";

interface MobileEmployeesScreenProps {
  stats: { total: number; active: number; pending: number; inactive: number; passwordReady: number };
  users: any[];
  loading: boolean;
  pagination: any;
  search: string;
  setSearch: (v: string) => void;
  page: number;
  setPage: (p: number) => void;
  listTabs: any[];
  listTab: string;
  setListTab: (v: string) => void;
  officeLocationOptions: { label: string; value: string; isDisabled?: boolean }[];
  locationFilter: string;
  setLocationFilter: (v: string) => void;
  onResetFilters: () => void;
  formatRoleLabel: (role: string) => string;
  canOpenCreate: boolean;
  canOpenBulk: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canToggleStatus: boolean;
  onOpenCreate: () => void;
  onOpenBulk: () => void;
  onView: (user: any) => void;
  onProfileDetails: (user: any) => void;
  onEdit: (user: any) => void;
  onDelete: (user: any) => void;
  onToggleStatus?: (user: any) => void;
  onChangeManager?: (user: any) => void;
}

const statusMeta = (u: any) => {
  if (u?.status === "INACTIVE" || u?.isEnabled === false || u?.is_enabled === false) {
    return { label: "Inactive", colorScheme: "red" };
  }
  if (u?.status === "ACTIVE") {
    return { label: "Active", colorScheme: "green" };
  }
  return { label: "Pending", colorScheme: "orange" };
};

const MobileEmployeesScreen: React.FC<MobileEmployeesScreenProps> = ({
  stats,
  users,
  loading,
  pagination,
  search,
  setSearch,
  page,
  setPage,
  listTabs,
  listTab,
  setListTab,
  officeLocationOptions,
  locationFilter,
  setLocationFilter,
  onResetFilters,
  formatRoleLabel,
  canOpenCreate,
  canOpenBulk,
  canEdit,
  canDelete,
  canToggleStatus,
  onOpenCreate,
  onOpenBulk,
  onView,
  onProfileDetails,
  onEdit,
  onDelete,
  onToggleStatus,
  onChangeManager,
}) => {
  const t = useMobileAppTokens();
  const filterSheet = useDisclosure();
  const actionSheet = useDisclosure();
  const [activeUser, setActiveUser] = useState<any>(null);

  const totalPages = Math.max(1, Number(pagination?.totalPages || 1));
  const pendingCount = Number(stats.pending || 0) + Number(stats.inactive || 0);

  const openActions = (u: any) => {
    setActiveUser(u);
    actionSheet.onOpen();
  };

  return (
    <Box w="full" minW={0}>
      <MobileScreen pb={canOpenCreate ? "calc(152px + env(safe-area-inset-bottom, 0px))" : undefined}>
        <VStack align="stretch" spacing={3.5}>
          {/* Compact 3-Stat Summary Strip */}
          <MobileCard p={3.5}>
            <SimpleGrid columns={3} spacing={2}>
              <Box textAlign="center" py={1} borderRightWidth="1px" borderColor={t.divider}>
                <Text fontSize="22px" fontWeight="800" color={t.heading} lineHeight="1" sx={{ fontVariantNumeric: "tabular-nums" }}>
                  {stats.total}
                </Text>
                <Text fontSize="10.5px" fontWeight="700" color={t.muted} mt={1}>
                  Total
                </Text>
              </Box>
              <Box textAlign="center" py={1} borderRightWidth="1px" borderColor={t.divider}>
                <Text fontSize="22px" fontWeight="800" color="green.500" lineHeight="1" sx={{ fontVariantNumeric: "tabular-nums" }}>
                  {stats.active}
                </Text>
                <Text fontSize="10.5px" fontWeight="700" color={t.muted} mt={1}>
                  Active
                </Text>
              </Box>
              <Box textAlign="center" py={1}>
                <Text fontSize="22px" fontWeight="800" color="orange.500" lineHeight="1" sx={{ fontVariantNumeric: "tabular-nums" }}>
                  {pendingCount}
                </Text>
                <Text fontSize="10.5px" fontWeight="700" color={t.muted} mt={1}>
                  Pending
                </Text>
              </Box>
            </SimpleGrid>
          </MobileCard>

          {/* Search Bar + Filter & Bulk Upload Triggers */}
          <MobileSearchBar
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search name, email, role..."
            trailing={
              <Flex gap={1.5} flexShrink={0}>
                {canOpenBulk && (
                  <IconButton
                    aria-label="Bulk upload Excel"
                    icon={<FiUpload size={18} />}
                    onClick={onOpenBulk}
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
                <Box position="relative">
                  <IconButton
                    aria-label="Filter by location"
                    icon={<FiSliders size={18} />}
                    onClick={filterSheet.onOpen}
                    w="46px"
                    h="46px"
                    minW="46px"
                    borderRadius="16px"
                    bg={locationFilter ? t.accent : t.cardBg}
                    color={locationFilter ? "white" : t.heading}
                    borderWidth="1px"
                    borderColor={locationFilter ? t.accent : t.border}
                    boxShadow={t.cardShadow}
                    _active={{ transform: "scale(0.93)" }}
                  />
                  {locationFilter && (
                    <Box
                      position="absolute"
                      top="6px"
                      right="6px"
                      w="8px"
                      h="8px"
                      borderRadius="full"
                      bg="orange.400"
                      borderWidth="1.5px"
                      borderColor={t.cardBg}
                    />
                  )}
                </Box>
              </Flex>
            }
          />

          {/* Horizontal Role Filter Chips (Proper Left Gutter Alignment) */}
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
            {listTabs.map((tab) => (
              <MobileChip
                key={tab.value}
                label={tab.label}
                active={listTab === tab.value}
                onClick={() => {
                  setListTab(tab.value || "user");
                  setPage(1);
                }}
              />
            ))}
          </Flex>

          {/* Employee Cards List */}
          {loading ? (
            <Flex py={16} direction="column" align="center" gap={3}>
              <Spinner size="lg" thickness="3px" color={t.accent} />
              <Text fontSize="13px" fontWeight="600" color={t.muted}>
                Loading employees...
              </Text>
            </Flex>
          ) : users.length === 0 ? (
            <MobileEmptyState
              icon={FiUsers}
              title="No employees found"
              description={
                search || locationFilter
                  ? "Try clearing your search or changing the active role/location filter."
                  : "Tap + Add Employee below to add your first team member."
              }
              actionLabel={search || locationFilter ? "Clear Filters" : undefined}
              onAction={
                search || locationFilter
                  ? () => {
                      setSearch("");
                      setLocationFilter("");
                      onResetFilters();
                      setPage(1);
                    }
                  : undefined
              }
            />
          ) : (
            <Box w="full">
              <SimpleGrid columns={{ base: 1, md: 2 }} spacing={2.5} w="full">
              {users.map((emp: any) => {
                const st = statusMeta(emp);
                const dept = typeof emp?.department === "string" ? emp.department : emp?.department?.departmentName;
                const loc = emp?.officeLocationName || emp?.officeLocation?.name || "";
                return (
                  <MobileCard key={emp._id} p={3.5} onClick={() => onView(emp)}>
                    <Flex align="flex-start" justify="space-between" gap={2.5}>
                      <Flex align="center" gap={3} minW={0} flex="1">
                        <PrivateAvatar
                          size="md"
                          w="44px"
                          h="44px"
                          borderRadius="14px"
                          name={emp.name || "Employee"}
                          src={emp?.pic?.url || (typeof emp?.pic === "string" ? emp.pic : undefined)}
                          bgGradient={t.accentGradient}
                          color="white"
                          fontWeight="800"
                          flexShrink={0}
                        />
                        <Box minW={0} flex="1">
                          <Text fontSize="14.5px" fontWeight="800" color={t.heading} noOfLines={1}>
                            {emp.name || "—"}
                          </Text>
                          <Flex align="center" gap={1.5} mt={0.5} flexWrap="wrap">
                            <Badge bg={t.accentSoftBg} color={t.accentSoftText} borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="800">
                              {formatRoleLabel(emp.role)}
                            </Badge>
                            <Badge colorScheme={st.colorScheme} variant="subtle" borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="800">
                              {st.label}
                            </Badge>
                            {emp.code && (
                              <Text fontSize="10px" fontFamily="mono" fontWeight="700" color={t.muted}>
                                #{emp.code}
                              </Text>
                            )}
                          </Flex>
                        </Box>
                      </Flex>
                      <IconButton
                        aria-label="Employee options"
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
                          openActions(emp);
                        }}
                      />
                    </Flex>

                    <Flex mt={2.5} pt={2.5} borderTopWidth="1px" borderColor={t.divider} gap={3} flexWrap="wrap" fontSize="11.5px" color={t.muted}>
                      {emp.username && (
                        <Flex align="center" gap={1.5} maxW="100%" minW={0}>
                          <Icon as={FiMail} boxSize="12px" flexShrink={0} />
                          <Text noOfLines={1}>{emp.username}</Text>
                        </Flex>
                      )}
                      {dept && (
                        <Flex align="center" gap={1.5}>
                          <Icon as={FiBriefcase} boxSize="12px" flexShrink={0} />
                          <Text noOfLines={1}>{dept}</Text>
                        </Flex>
                      )}
                      {loc && (
                        <Flex align="center" gap={1.5}>
                          <Icon as={FiMapPin} boxSize="12px" flexShrink={0} />
                          <Text noOfLines={1}>{loc}</Text>
                        </Flex>
                      )}
                    </Flex>
                  </MobileCard>
                );
              })}
              </SimpleGrid>

              {/* Clean Mobile Pagination Bar */}
              {totalPages > 1 && (
                <Flex justify="space-between" align="center" pt={3}>
                  <Button
                    size="sm"
                    h="38px"
                    borderRadius="full"
                    variant="outline"
                    leftIcon={<FiChevronLeft />}
                    isDisabled={page <= 1}
                    onClick={() => setPage(Math.max(1, page - 1))}
                  >
                    Prev
                  </Button>
                  <Text fontSize="12px" fontWeight="700" color={t.muted}>
                    Page {page} of {totalPages}
                  </Text>
                  <Button
                    size="sm"
                    h="38px"
                    borderRadius="full"
                    variant="outline"
                    rightIcon={<FiChevronRight />}
                    isDisabled={page >= totalPages}
                    onClick={() => setPage(Math.min(totalPages, page + 1))}
                  >
                    Next
                  </Button>
                </Flex>
              )}
            </Box>
          )}
        </VStack>
      </MobileScreen>

      {canOpenCreate && <MobileFab icon={FiPlus} label="Add Employee" onClick={onOpenCreate} />}

      {/* Location Filter Bottom Sheet */}
      <MobileBottomSheetModal
        isOpen={filterSheet.isOpen}
        onClose={filterSheet.onClose}
        title="Filter Employees"
        subtitle="Narrow directory by office site"
        footer={
          <Flex gap={3}>
            <Button
              flex={1}
              h="44px"
              borderRadius="14px"
              variant="outline"
              onClick={() => {
                setLocationFilter("");
                onResetFilters();
                setPage(1);
                filterSheet.onClose();
              }}
            >
              Reset
            </Button>
            <Button
              flex={1.4}
              h="44px"
              borderRadius="14px"
              backgroundImage={t.accentGradient}
              color="white"
              fontWeight="700"
              onClick={filterSheet.onClose}
            >
              Done
            </Button>
          </Flex>
        }
      >
        <MobileListGroup>
          <MobileListRow
            icon={FiMapPin}
            title="All Locations"
            trailing={!locationFilter ? <Icon as={FiCheck} color={t.accent} boxSize="18px" /> : undefined}
            onClick={() => {
              setLocationFilter("");
              setPage(1);
              filterSheet.onClose();
            }}
          />
          {officeLocationOptions.map((loc) => (
            <MobileListRow
              key={loc.value}
              icon={FiMapPin}
              title={loc.label}
              trailing={locationFilter === loc.value ? <Icon as={FiCheck} color={t.accent} boxSize="18px" /> : undefined}
              onClick={() => {
                if (loc.isDisabled) return;
                setLocationFilter(loc.value);
                setPage(1);
                filterSheet.onClose();
              }}
            />
          ))}
        </MobileListGroup>
      </MobileBottomSheetModal>

      {/* Employee Quick Actions Bottom Sheet */}
      <MobileBottomSheetModal
        isOpen={actionSheet.isOpen}
        onClose={actionSheet.onClose}
        title={activeUser?.name || "Employee Actions"}
        subtitle={activeUser?.username || ""}
      >
        {activeUser && (
          <MobileListGroup>
            <MobileListRow
              icon={FiEye}
              title="View Details"
              subtitle="Summary, role & reporting line"
              showChevron
              onClick={() => {
                actionSheet.onClose();
                onView(activeUser);
              }}
            />
            <MobileListRow
              icon={FiFileText}
              title="Extended Profile"
              subtitle="Personal, family, statutory & docs"
              showChevron
              onClick={() => {
                actionSheet.onClose();
                onProfileDetails(activeUser);
              }}
            />
            {canEdit && (
              <MobileListRow
                icon={FiEdit2}
                title="Edit Employee"
                subtitle="Update contact, role & department"
                showChevron
                onClick={() => {
                  actionSheet.onClose();
                  onEdit(activeUser);
                }}
              />
            )}
            {onChangeManager && (
              <MobileListRow
                icon={FiUserCheck}
                title="Change Manager"
                subtitle="Update reporting hierarchy"
                showChevron
                onClick={() => {
                  actionSheet.onClose();
                  onChangeManager(activeUser);
                }}
              />
            )}
            {canToggleStatus && onToggleStatus && (
              <MobileListRow
                icon={FiShield}
                title={statusMeta(activeUser).label === "Inactive" ? "Activate Account" : "Deactivate Account"}
                onClick={() => {
                  actionSheet.onClose();
                  onToggleStatus(activeUser);
                }}
              />
            )}
            {canDelete && (
              <MobileListRow
                icon={FiTrash2}
                title="Delete Employee"
                danger
                onClick={() => {
                  actionSheet.onClose();
                  onDelete(activeUser);
                }}
              />
            )}
          </MobileListGroup>
        )}
      </MobileBottomSheetModal>
    </Box>
  );
};

export default MobileEmployeesScreen;
