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
  FiChevronLeft,
  FiChevronRight,
  FiEdit2,
  FiMapPin,
  FiMoreVertical,
  FiNavigation,
  FiPlus,
  FiRefreshCw,
  FiTrash2,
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

interface MobileLocationsScreenProps {
  locations: any[];
  loading: boolean;
  totalCount: number;
  activeCount: number;
  page: number;
  totalPages: number;
  setPage: (p: number) => void;
  search: string;
  setSearch: (v: string) => void;
  canManage: boolean;
  onRefresh: () => void;
  onAdd: () => void;
  onEdit: (loc: any) => void;
  onDelete: (loc: any) => void;
}

const MobileLocationsScreen: React.FC<MobileLocationsScreenProps> = ({
  locations,
  loading,
  totalCount,
  activeCount,
  page,
  totalPages,
  setPage,
  search,
  setSearch,
  canManage,
  onRefresh,
  onAdd,
  onEdit,
  onDelete,
}) => {
  const t = useMobileAppTokens();
  const actionSheet = useDisclosure();
  const [activeLoc, setActiveLoc] = useState<any>(null);

  const openActions = (loc: any) => {
    setActiveLoc(loc);
    actionSheet.onOpen();
  };

  return (
    <Box w="full" minW={0}>
      <MobileScreen pb={canManage ? "calc(152px + env(safe-area-inset-bottom, 0px))" : undefined}>
        <VStack align="stretch" spacing={3.5}>
          <HrMobileKpiStrip
            items={[
              { label: "Total", value: totalCount },
              { label: "Active", value: activeCount, color: "green.500" },
              { label: "Page", value: `${page}/${Math.max(1, totalPages)}`, color: "orange.500" },
            ]}
          />

          <MobileSearchBar
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search office location..."
            trailing={
              <IconButton
                aria-label="Refresh locations"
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
                Loading locations...
              </Text>
            </Flex>
          ) : locations.length === 0 ? (
            <MobileEmptyState
              icon={FiMapPin}
              title="No locations found"
              description={search ? "Try clearing your search filter." : "Register your office sites and attendance coordinates."}
              actionLabel={search ? "Clear Search" : canManage ? "Add Location" : undefined}
              onAction={() => {
                if (search) setSearch("");
                else if (canManage) onAdd();
              }}
            />
          ) : (
            <VStack align="stretch" spacing={2.5}>
              {locations.map((loc) => {
                const active = loc.is_active !== false;
                const hasCoords = loc.latitude !== null && loc.latitude !== undefined && loc.longitude !== null && loc.longitude !== undefined;
                const cityLine = [loc.city, loc.state, loc.country].filter(Boolean).join(", ");
                return (
                  <MobileCard key={loc._id} p={3.5} onClick={() => (canManage ? onEdit(loc) : undefined)}>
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
                          <Icon as={FiMapPin} boxSize="19px" />
                        </Flex>
                        <Box minW={0} flex="1">
                          <Text fontSize="14.5px" fontWeight="800" color={t.heading} noOfLines={1}>
                            {loc.name}
                          </Text>
                          <Flex align="center" gap={1.5} mt={0.5} flexWrap="wrap">
                            {loc.code && (
                              <Badge bg={t.accentSoftBg} color={t.accentSoftText} borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="800">
                                {loc.code}
                              </Badge>
                            )}
                            <Badge colorScheme={active ? "green" : "red"} variant="subtle" borderRadius="full" px={2} py="1px" fontSize="9.5px" fontWeight="800">
                              {active ? "ACTIVE" : "INACTIVE"}
                            </Badge>
                          </Flex>
                        </Box>
                      </Flex>
                      {canManage && (
                        <IconButton
                          aria-label="Location options"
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
                            openActions(loc);
                          }}
                        />
                      )}
                    </Flex>

                    <Flex mt={2.5} pt={2.5} borderTopWidth="1px" borderColor={t.divider} gap={3} flexWrap="wrap" fontSize="11.5px" color={t.muted}>
                      <Flex align="center" gap={1.5} maxW="100%" minW={0}>
                        <Icon as={FiMapPin} boxSize="12px" flexShrink={0} />
                        <Text noOfLines={1}>{loc.address || cityLine || "No address"}</Text>
                      </Flex>
                      <Flex align="center" gap={1.5}>
                        <Icon as={FiNavigation} boxSize="12px" flexShrink={0} />
                        <Text>{hasCoords ? `${Number(loc.latitude).toFixed(3)}, ${Number(loc.longitude).toFixed(3)}` : "No GPS pin"}</Text>
                      </Flex>
                    </Flex>
                  </MobileCard>
                );
              })}

              {totalPages > 1 && (
                <Flex justify="space-between" align="center" pt={1}>
                  <Button size="sm" h="38px" borderRadius="full" variant="outline" leftIcon={<FiChevronLeft />} isDisabled={page <= 1} onClick={() => setPage(Math.max(1, page - 1))}>
                    Prev
                  </Button>
                  <Text fontSize="12px" fontWeight="700" color={t.muted}>
                    Page {page} of {totalPages}
                  </Text>
                  <Button size="sm" h="38px" borderRadius="full" variant="outline" rightIcon={<FiChevronRight />} isDisabled={page >= totalPages} onClick={() => setPage(Math.min(totalPages, page + 1))}>
                    Next
                  </Button>
                </Flex>
              )}
            </VStack>
          )}
        </VStack>
      </MobileScreen>

      {canManage && <MobileFab icon={FiPlus} label="Add Location" onClick={onAdd} />}

      <MobileBottomSheetModal
        isOpen={actionSheet.isOpen}
        onClose={actionSheet.onClose}
        title={activeLoc?.name || "Location Actions"}
        subtitle={activeLoc?.code || ""}
      >
        {activeLoc && (
          <MobileListGroup>
            <MobileListRow
              icon={FiEdit2}
              title="Edit Location"
              subtitle="Address, site code & GPS coordinates"
              showChevron
              onClick={() => {
                actionSheet.onClose();
                onEdit(activeLoc);
              }}
            />
            <MobileListRow
              icon={FiTrash2}
              title="Delete Location"
              danger
              onClick={() => {
                actionSheet.onClose();
                onDelete(activeLoc);
              }}
            />
          </MobileListGroup>
        )}
      </MobileBottomSheetModal>
    </Box>
  );
};

export default MobileLocationsScreen;
