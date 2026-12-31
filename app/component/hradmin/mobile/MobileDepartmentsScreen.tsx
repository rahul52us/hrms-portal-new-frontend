"use client";

import React, { useState } from "react";
import {
  Badge,
  Box,
  Button,
  Flex,
  Icon,
  IconButton,
  Spinner,
  Text,
  VStack,
  useDisclosure,
} from "@chakra-ui/react";
import {
  FiArchive,
  FiBriefcase,
  FiChevronLeft,
  FiChevronRight,
  FiEdit2,
  FiLayers,
  FiMoreVertical,
  FiPlus,
  FiRefreshCw,
  FiTrash2,
  FiUserCheck,
  FiUsers,
} from "react-icons/fi";
import {
  MobileBottomSheetModal,
  MobileCard,
  MobileEmptyState,
  MobileFab,
  MobileListGroup,
  MobileListRow,
  MobileScreen,
  MobileSearchBar,
  useMobileAppTokens,
} from "@/app/component/superadmin/mobile/MobilePrimitives";
import { HrMobileKpiStrip } from "./HrModuleMobilePrimitives";

interface MobileDepartmentsScreenProps {
  departments: any[];
  loading: boolean;
  stats: { total: number; currentPage: number; totalPages: number };
  page: number;
  setPage: (p: number) => void;
  search: string;
  setSearch: (v: string) => void;
  canManage: boolean;
  getHeadName: (dept: any) => string;
  getTeamCount: (dept: any) => number;
  onRefresh: () => void;
  onAdd: () => void;
  onEdit: (dept: any) => void;
  onManageHead: (dept: any) => void;
  onManageTeams: (dept: any) => void;
  onViewEmployees: (dept: any) => void;
  onDelete: (dept: any) => void;
  onArchive?: (dept: any) => void;
}

const MobileDepartmentsScreen: React.FC<MobileDepartmentsScreenProps> = ({
  departments,
  loading,
  stats,
  page,
  setPage,
  search,
  setSearch,
  canManage,
  getHeadName,
  getTeamCount,
  onRefresh,
  onAdd,
  onEdit,
  onManageHead,
  onManageTeams,
  onViewEmployees,
  onDelete,
  onArchive,
}) => {
  const t = useMobileAppTokens();
  const actionSheet = useDisclosure();
  const [activeDept, setActiveDept] = useState<any>(null);

  const openActions = (dept: any) => {
    setActiveDept(dept);
    actionSheet.onOpen();
  };

  return (
    <Box w="full" minW={0}>
      <MobileScreen pb={canManage ? "calc(152px + env(safe-area-inset-bottom, 0px))" : undefined}>
        <VStack align="stretch" spacing={3.5}>
          <HrMobileKpiStrip
            items={[
              { label: "Total", value: stats.total },
              { label: "Showing", value: stats.currentPage, color: "green.500" },
              { label: "Page", value: `${page}/${Math.max(1, stats.totalPages)}`, color: "orange.500" },
            ]}
          />

          <MobileSearchBar
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search department or code..."
            trailing={
              <IconButton
                aria-label="Refresh departments"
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
                flexShrink={0}
                _active={{ transform: "scale(0.93)" }}
              />
            }
          />

          {loading ? (
            <Flex py={16} direction="column" align="center" gap={3}>
              <Spinner size="lg" thickness="3px" color={t.accent} />
              <Text fontSize="13px" fontWeight="600" color={t.muted}>
                Loading departments...
              </Text>
            </Flex>
          ) : departments.length === 0 ? (
            <MobileEmptyState
              icon={FiBriefcase}
              title="No departments found"
              description={search ? "Try clearing your search filter." : "Create your first department to organize teams."}
              actionLabel={search ? "Clear Search" : canManage ? "Add Department" : undefined}
              onAction={() => {
                if (search) setSearch("");
                else if (canManage) onAdd();
              }}
            />
          ) : (
            <VStack align="stretch" spacing={2.5}>
              {departments.map((dept) => {
                const initial = String(dept.departmentName || "D").trim().charAt(0).toUpperCase();
                const teams = getTeamCount(dept);
                return (
                  <MobileCard key={dept._id} p={3.5} onClick={() => onViewEmployees(dept)}>
                    <Flex align="flex-start" justify="space-between" gap={2.5}>
                      <Flex align="center" gap={3} minW={0} flex="1">
                        <Flex
                          w="44px"
                          h="44px"
                          borderRadius="14px"
                          backgroundImage={t.accentGradient}
                          color="white"
                          fontSize="16px"
                          fontWeight="800"
                          align="center"
                          justify="center"
                          flexShrink={0}
                        >
                          {initial}
                        </Flex>
                        <Box minW={0} flex="1">
                          <Text fontSize="14.5px" fontWeight="800" color={t.heading} noOfLines={1}>
                            {dept.departmentName}
                          </Text>
                          <Flex align="center" gap={1.5} mt={0.5} flexWrap="wrap">
                            <Badge bg={t.accentSoftBg} color={t.accentSoftText} borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="800">
                              {teams} {teams === 1 ? "TEAM" : "TEAMS"}
                            </Badge>
                            <Badge colorScheme="green" variant="subtle" borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="800">
                              ACTIVE
                            </Badge>
                            {dept.code && (
                              <Text fontSize="10px" fontFamily="mono" fontWeight="700" color={t.muted}>
                                #{dept.code}
                              </Text>
                            )}
                          </Flex>
                        </Box>
                      </Flex>
                      <IconButton
                        aria-label="Department options"
                        icon={<FiMoreVertical size={18} />}
                        size="sm"
                        w="34px"
                        h="34px"
                        minW="34px"
                        borderRadius="full"
                        variant="ghost"
                        color={t.muted}
                        flexShrink={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          openActions(dept);
                        }}
                      />
                    </Flex>

                    <Flex mt={2.5} pt={2.5} borderTopWidth="1px" borderColor={t.divider} gap={3} flexWrap="wrap" fontSize="11.5px" color={t.muted}>
                      <Flex align="center" gap={1.5} minW={0}>
                        <Icon as={FiUserCheck} boxSize="12px" flexShrink={0} />
                        <Text noOfLines={1}>{getHeadName(dept)}</Text>
                      </Flex>
                      <Flex align="center" gap={1.5}>
                        <Icon as={FiUsers} boxSize="12px" flexShrink={0} />
                        <Text>{dept.activeEmployeeCount || 0}/{dept.employeeCount || 0} active</Text>
                      </Flex>
                      <Flex align="center" gap={1.5}>
                        <Icon as={FiBriefcase} boxSize="12px" flexShrink={0} />
                        <Text>{dept.managerCount || 0} mgrs</Text>
                      </Flex>
                    </Flex>
                  </MobileCard>
                );
              })}

              {stats.totalPages > 1 && (
                <Flex justify="space-between" align="center" pt={1}>
                  <Button size="sm" h="38px" borderRadius="full" variant="outline" leftIcon={<FiChevronLeft />} isDisabled={page <= 1} onClick={() => setPage(Math.max(1, page - 1))}>
                    Prev
                  </Button>
                  <Text fontSize="12px" fontWeight="700" color={t.muted}>
                    Page {page} of {stats.totalPages}
                  </Text>
                  <Button size="sm" h="38px" borderRadius="full" variant="outline" rightIcon={<FiChevronRight />} isDisabled={page >= stats.totalPages} onClick={() => setPage(Math.min(stats.totalPages, page + 1))}>
                    Next
                  </Button>
                </Flex>
              )}
            </VStack>
          )}
        </VStack>
      </MobileScreen>

      {canManage && <MobileFab icon={FiPlus} label="Add Department" onClick={onAdd} />}

      <MobileBottomSheetModal
        isOpen={actionSheet.isOpen}
        onClose={actionSheet.onClose}
        title={activeDept?.departmentName || "Department Actions"}
        subtitle={activeDept?.code ? `#${activeDept.code}` : ""}
      >
        {activeDept && (
          <MobileListGroup>
            <MobileListRow
              icon={FiUsers}
              title="View Employees"
              subtitle="Browse people assigned to this unit"
              showChevron
              onClick={() => {
                actionSheet.onClose();
                onViewEmployees(activeDept);
              }}
            />
            <MobileListRow
              icon={FiLayers}
              title="Manage Teams"
              subtitle="Configure sub-teams inside department"
              showChevron
              onClick={() => {
                actionSheet.onClose();
                onManageTeams(activeDept);
              }}
            />
            {canManage && (
              <MobileListRow
                icon={FiUserCheck}
                title="Assign Head"
                subtitle={`Current: ${getHeadName(activeDept)}`}
                showChevron
                onClick={() => {
                  actionSheet.onClose();
                  onManageHead(activeDept);
                }}
              />
            )}
            {canManage && (
              <MobileListRow
                icon={FiEdit2}
                title="Edit Department"
                subtitle="Update name, code & description"
                showChevron
                onClick={() => {
                  actionSheet.onClose();
                  onEdit(activeDept);
                }}
              />
            )}
            {canManage && onArchive && (
              <MobileListRow
                icon={FiArchive}
                title="Archive / Close"
                subtitle="Safe closure & reassignment flow"
                showChevron
                onClick={() => {
                  actionSheet.onClose();
                  onArchive(activeDept);
                }}
              />
            )}
            {canManage && (
              <MobileListRow
                icon={FiTrash2}
                title="Delete Department"
                danger
                onClick={() => {
                  actionSheet.onClose();
                  onDelete(activeDept);
                }}
              />
            )}
          </MobileListGroup>
        )}
      </MobileBottomSheetModal>
    </Box>
  );
};

export default MobileDepartmentsScreen;
