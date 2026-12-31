"use client";

import { locationStore, OfficeLocationItem } from "@/app/store/locationStore/locationStore";
import stores from "@/app/store/stores";
import { hasPermission, PERMISSION_KEYS } from "@/app/config/utils/permissions";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { useWorkspaceV2Tokens, V2StatCard } from "@/app/component/common/WorkspaceV2Primitives";
import { HrMobileKpiStrip } from "@/app/component/hradmin/mobile/HrModuleMobilePrimitives";
import MobileLocationsScreen from "@/app/component/hradmin/mobile/MobileLocationsScreen";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";
import { AddIcon } from "@chakra-ui/icons";
import {
  Alert,
  AlertIcon,
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  SimpleGrid,
  Spinner,
  Stack,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tooltip,
  Tr,
  VStack,
  useColorModeValue,
  useDisclosure,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { FiAlertCircle, FiCheckCircle, FiEdit2, FiFileText, FiLayers, FiList, FiMapPin, FiPlus, FiSearch, FiTrash2 } from "react-icons/fi";
import LocationModal from "./LocationModal";
import LocationImpact, { useLocationImpact } from "./LocationImpact";

type LocationTableProps = {
  companyId?: string;
  companyName?: string;
};

const LocationTable = ({ companyId, companyName }: LocationTableProps) => {
  const role = String(stores.auth.role || stores.auth.user?.role || "").trim().toLowerCase().replace(/^hr[-\s]?admin$/, "hradmin").replace(/^head[-\s]?hr$/, "hradmin");
  const canManageLocations = ["superadmin", "admin", "hradmin"].includes(role) && hasPermission(stores.auth.user, PERMISSION_KEYS.MANAGE_LOCATIONS);

  const { isOpen, onOpen, onClose } = useDisclosure();
  const {
    isOpen: isDeleteOpen,
    onOpen: onDeleteOpen,
    onClose: onDeleteClose,
  } = useDisclosure();

  const t = useWorkspaceV2Tokens();
  const isHrMobile = useIsHrAdminMobile();
  const [viewMode, setViewMode] = useState<"table" | "compact">("table");
  const [selectedLocation, setSelectedLocation] = useState<OfficeLocationItem | null>(null);
  const [deleteLocation, setDeleteLocation] = useState<OfficeLocationItem | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const deleteImpact = useLocationImpact(deleteLocation?._id, isDeleteOpen);

  const limit = 10;
  const cardBg = useColorModeValue("white", "gray.800");
  const muted = useColorModeValue("gray.500", "gray.400");
  const errorBg = useColorModeValue("red.50", "red.900");
  const errorText = useColorModeValue("red.600", "red.300");

  useEffect(() => {
    if (companyId) {
      locationStore.fetchLocations(companyId, page, limit, search).catch(() => undefined);
      return;
    }

    locationStore.clearLocations();
  }, [companyId, page, search]);

  const totalPages = Math.max(1, locationStore.pagination?.totalPages || 1);

  const openCreate = () => {
    setSelectedLocation(null);
    onOpen();
  };

  const openEdit = (location: OfficeLocationItem) => {
    setSelectedLocation(location);
    onOpen();
  };

  const openDelete = (location: OfficeLocationItem) => {
    setDeleteError("");
    setDeleteLocation(location);
    onDeleteOpen();
  };

  const handleSaved = async (mode: "create" | "update") => {
    if (!companyId) return;

    if (mode === "create" && page !== 1) {
      setPage(1);
      return;
    }

    await locationStore.fetchLocations(companyId, page, limit, search);
  };

  const confirmDelete = async () => {
    if (!deleteLocation || !companyId) return;

    const moveToPreviousPage = page > 1 && locationStore.locations.length === 1;

    setDeleteError("");
    try {
      await locationStore.deleteLocation(deleteLocation._id);
      setDeleteLocation(null);
      onDeleteClose();

      if (moveToPreviousPage) {
        setPage((currentPage) => currentPage - 1);
        return;
      }

      await locationStore.fetchLocations(companyId, page, limit, search);
    } catch (error: any) {
      setDeleteError(getApiErrorMessage(error?.response?.data || error, "Could not delete location"));
      deleteImpact.reload();
    }
  };

  const activeCount = locationStore.locations.filter((loc) => loc.is_active !== false).length;

  return (
    <Box>
      {isHrMobile ? (
        <MobileLocationsScreen
          locations={locationStore.locations}
          loading={Boolean(locationStore.isLoading)}
          totalCount={locationStore.pagination?.total || locationStore.locations.length}
          activeCount={activeCount}
          page={page}
          totalPages={totalPages}
          setPage={setPage}
          search={search}
          setSearch={setSearch}
          canManage={canManageLocations}
          onRefresh={() => {
            if (companyId) locationStore.fetchLocations(companyId, page, limit, search).catch(() => undefined);
          }}
          onAdd={openCreate}
          onEdit={openEdit}
          onDelete={openDelete}
        />
      ) : (
      <>
      {companyId && locationStore.locations.length > 0 && (
        isHrMobile ? (
          <HrMobileKpiStrip
            mb={3}
            items={[
              { label: "Locations", value: locationStore.pagination?.total || locationStore.locations.length },
              { label: "Active", value: activeCount, color: "green.500" },
              { label: "Page", value: `${page}/${totalPages}`, color: "purple.500" },
            ]}
          />
        ) : (
        <SimpleGrid columns={3} spacing={{ base: 2, md: 3.5 }} mb={{ base: 3, md: 3.5 }}>
          <V2StatCard label="Locations" value={locationStore.pagination?.total || locationStore.locations.length} detail="Registered work sites" icon={FiMapPin} accent="blue" />
          <V2StatCard label="Active" value={activeCount} detail={`Out of ${locationStore.locations.length} shown`} icon={FiCheckCircle} accent="green" />
          <V2StatCard label="Page" value={`${page} / ${totalPages}`} detail="Directory navigation" icon={FiFileText} accent="purple" />
        </SimpleGrid>
        )
      )}

      <Box
        bg={t.surfaceBg}
        borderWidth="1px"
        borderColor={t.borderColor}
        borderRadius="18px"
        boxShadow={t.cardShadow}
        overflow="hidden"
      >
        <Box p={{ base: 3.5, md: 4 }} borderBottomWidth="1px" borderColor={t.borderColor}>
          <Flex
            align={{ base: "stretch", lg: "center" }}
            justify="space-between"
            gap={3}
            direction={{ base: "column", lg: "row" }}
          >
            <HStack spacing={3} flexWrap="wrap" flex={1}>
              <Box minW={0}>
                <Heading size="sm" fontWeight="800" color={t.headingColor}>
                  Office Directory
                </Heading>
                <Text fontSize="xs" color={t.mutedColor} noOfLines={1}>
                  {companyName
                    ? `${canManageLocations ? "Manage" : "View"} locations for ${companyName}`
                    : "Select a company to view its locations"}
                </Text>
              </Box>
              <InputGroup size="sm" maxW={{ base: "100%", md: "300px" }}>
                <InputLeftElement pointerEvents="none" color={t.mutedColor}>
                  <FiSearch />
                </InputLeftElement>
                <Input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search location"
                  borderRadius="full"
                  bg={t.subtleSurfaceBg}
                  borderColor={t.borderColor}
                />
              </InputGroup>
            </HStack>

            <HStack spacing={2} flexWrap="wrap" justify={{ base: "stretch", lg: "flex-end" }}>
              <HStack display={{ base: "none", lg: "flex" }} p={1} bg={t.subtleSurfaceBg} borderRadius="full" borderWidth="1px" borderColor={t.borderColor} spacing={0.5}>
                <Button size="xs" borderRadius="full" leftIcon={<FiList />} variant="ghost" fontWeight={viewMode === "table" ? "700" : "600"} bg={viewMode === "table" ? t.pillBg : "transparent"} color={viewMode === "table" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "table" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("table")}>Table</Button>
                <Button size="xs" borderRadius="full" leftIcon={<FiLayers />} variant="ghost" fontWeight={viewMode === "compact" ? "700" : "600"} bg={viewMode === "compact" ? t.pillBg : "transparent"} color={viewMode === "compact" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "compact" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("compact")}>Compact</Button>
              </HStack>
              <Tooltip
                label={
                  !companyId
                    ? "Please select a company first"
                    : !canManageLocations
                      ? "Location management requires an Admin or HR Admin role and Manage Locations permission"
                      : "Add new location"
                }
                hasArrow
              >
                <Button
                  size="sm"
                  leftIcon={<Icon as={FiPlus} />}
                  onClick={openCreate}
                  isDisabled={!companyId || !canManageLocations}
                  borderRadius="full"
                  px={5}
                  bg={t.accentHex}
                  color="white"
                  _hover={{ opacity: 0.92 }}
                  width={{ base: "100%", sm: "auto" }}
                >
                  Add Location
                </Button>
              </Tooltip>
            </HStack>
          </Flex>
        </Box>

        {locationStore.scopeNotice ? <Alert status="info" mb={4}><AlertIcon />{locationStore.scopeNotice}</Alert> : null}
        {locationStore.isLoading ? (
          <Flex justify="center" py={12}>
            <Spinner size="lg" color={t.accentHex} />
          </Flex>
        ) : locationStore.error ? (
          <Box p={{ base: 3.5, md: 4 }}>
            <Box p={4} bg={errorBg} borderRadius="14px">
              <Text color={errorText} textAlign="center" fontSize="sm">
                {locationStore.error}
              </Text>
            </Box>
          </Box>
        ) : locationStore.locations.length === 0 ? (
          <Box p={{ base: 4, md: 6 }}>
            <Box p={{ base: 6, md: 10 }} textAlign="center" bg={t.subtleSurfaceBg} borderRadius="16px" borderWidth="1px" borderColor={t.borderColor} borderStyle="dashed">
              <Icon as={FiMapPin} boxSize={10} color={t.mutedColor} mb={3} />
              <Text fontWeight="800" color={t.headingColor}>No locations found</Text>
              <Text mt={1} color={t.mutedColor} fontSize="sm">
                {locationStore.scopeNotice ? "No office locations are available in your current access scope." : search ? "No locations match this search." : companyName ? `No locations have been created for ${companyName} yet.` : "Select a company to get started."}
              </Text>
              {companyId && canManageLocations ? (
                <Button leftIcon={<AddIcon />} borderRadius="full" px={5} bg={t.accentHex} color="white" size="sm" mt={4} onClick={openCreate}>
                  Create location
                </Button>
              ) : null}
            </Box>
          </Box>
        ) : (
          <>
            {viewMode === "table" && (
              <Box display={{ base: "none", lg: "block" }}>
                <TableContainer overflowX="auto">
                  <Table variant="simple" size="sm">
                    <Thead bg={t.tableHeadBg}>
                      <Tr>
                        <Th>Location</Th>
                        <Th>Address</Th>
                        <Th>City / State</Th>
                        <Th>Status</Th>
                        {canManageLocations ? <Th textAlign="right">Actions</Th> : null}
                      </Tr>
                    </Thead>
                    <Tbody>
                      {locationStore.locations.map((location) => (
                        <Tr key={location._id} _hover={{ bg: t.hoverSurfaceBg }}>
                          <Td>
                            <VStack align="start" spacing={1}>
                              <Text fontWeight="700" fontSize="sm" color={t.headingColor}>{location.name}</Text>
                              <Badge colorScheme="purple" borderRadius="full" px={2} fontSize="xs">
                                {location.code}
                              </Badge>
                            </VStack>
                          </Td>
                          <Td maxW="320px" whiteSpace="normal">
                            <Text fontSize="sm" noOfLines={2} color={location.address ? undefined : t.mutedColor}>{location.address || "Not added"}</Text>
                            <Text fontSize="xs" color={t.mutedColor}>
                              {location.pinCode || ""}
                            </Text>
                          </Td>
                          <Td whiteSpace="normal">
                            <Text fontWeight="600" fontSize="sm" color={location.city ? undefined : t.mutedColor}>{location.city || "Not set"}</Text>
                            <Text fontSize="xs" color={t.mutedColor}>
                              {[location.state, location.country].filter(Boolean).join(", ") || "—"}
                            </Text>
                            <Text fontSize="xs" color={t.mutedColor}>
                              {location.latitude !== null && location.latitude !== undefined && location.longitude !== null && location.longitude !== undefined
                                ? `${location.latitude}, ${location.longitude}`
                                : "Attendance coordinates not set"}
                            </Text>
                          </Td>
                          <Td>
                            <Badge colorScheme={location.is_active === false ? "red" : "green"} borderRadius="full" px={2.5}>
                              {location.is_active === false ? "Inactive" : "Active"}
                            </Badge>
                          </Td>
                          {canManageLocations ? (
                            <Td textAlign="right">
                              <HStack justify="flex-end" spacing={1}>
                                <Tooltip label="Edit location" hasArrow>
                                  <IconButton
                                    aria-label="Edit location"
                                    icon={<Icon as={FiEdit2} />}
                                    size="sm"
                                    variant="ghost"
                                    borderRadius="full"
                                    colorScheme="blue"
                                    onClick={() => openEdit(location)}
                                  />
                                </Tooltip>
                                <Tooltip label="Delete location" hasArrow>
                                  <IconButton
                                    aria-label="Delete location"
                                    icon={<Icon as={FiTrash2} />}
                                    size="sm"
                                    variant="ghost"
                                    borderRadius="full"
                                    colorScheme="red"
                                    onClick={() => openDelete(location)}
                                  />
                                </Tooltip>
                              </HStack>
                            </Td>
                          ) : null}
                        </Tr>
                      ))}
                    </Tbody>
                  </Table>
                </TableContainer>
              </Box>
            )}

            <Box display={{ base: "block", lg: viewMode === "compact" ? "block" : "none" }} p={{ base: 3, md: 3.5 }}>
              <Stack spacing={2.5}>
                {locationStore.locations.map((location) => (
                  <Flex
                    key={location._id}
                    p={3}
                    borderRadius="14px"
                    borderWidth="1px"
                    borderColor={t.borderColor}
                    borderLeftWidth="4px"
                    borderLeftColor={location.is_active === false ? "red.400" : "green.400"}
                    bg={t.subtleSurfaceBg}
                    justify="space-between"
                    align={{ base: "start", sm: "center" }}
                    direction={{ base: "column", sm: "row" }}
                    gap={2.5}
                  >
                    <Box minW={0}>
                      <HStack spacing={2} flexWrap="wrap">
                        <Text fontWeight="700" fontSize="sm" color={t.headingColor}>{location.name}</Text>
                        <Badge colorScheme="purple" borderRadius="full" px={2} fontSize="xs">{location.code}</Badge>
                        <Badge colorScheme={location.is_active === false ? "red" : "green"} borderRadius="full" px={2}>
                          {location.is_active === false ? "Inactive" : "Active"}
                        </Badge>
                      </HStack>
                      <Text fontSize="xs" color={t.mutedColor} mt={0.5}>
                        {location.address || "No street address"}{location.pinCode ? ` · ${location.pinCode}` : ""}
                      </Text>
                      <Text fontSize="xs" color={t.mutedColor} mt={0.5}>
                        {[location.city, location.state, location.country].filter(Boolean).join(", ") || "--"} ·{" "}
                        {location.latitude !== null && location.latitude !== undefined && location.longitude !== null && location.longitude !== undefined
                          ? `${location.latitude}, ${location.longitude}`
                          : "Coordinates not set"}
                      </Text>
                    </Box>
                    {canManageLocations ? (
                      <HStack spacing={1} flexShrink={0}>
                        <Tooltip label="Edit location" hasArrow>
                          <IconButton aria-label="Edit location" icon={<Icon as={FiEdit2} />} size="sm" variant="ghost" borderRadius="full" colorScheme="blue" onClick={() => openEdit(location)} />
                        </Tooltip>
                        <Tooltip label="Delete location" hasArrow>
                          <IconButton aria-label="Delete location" icon={<Icon as={FiTrash2} />} size="sm" variant="ghost" borderRadius="full" colorScheme="red" onClick={() => openDelete(location)} />
                        </Tooltip>
                      </HStack>
                    ) : null}
                  </Flex>
                ))}
              </Stack>
            </Box>

            <Flex justify="space-between" align="center" px={{ base: 3.5, md: 4 }} py={3} borderTopWidth="1px" borderColor={t.borderColor} gap={3}>
              <Text fontSize="xs" fontWeight="600" color={t.mutedColor}>
                Page {page} of {totalPages} · {locationStore.pagination?.total || 0} total
              </Text>
              <HStack spacing={2}>
                <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} onClick={() => setPage((value) => Math.max(1, value - 1))} isDisabled={page <= 1}>
                  Prev
                </Button>
                <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} isDisabled={page >= totalPages}>
                  Next
                </Button>
              </HStack>
            </Flex>
          </>
        )}
      </Box>
      </>
      )}

      <LocationModal
        isOpen={isOpen}
        onClose={() => {
          setSelectedLocation(null);
          onClose();
        }}
        initialData={selectedLocation}
        companyId={companyId}
        companyName={companyName}
        onSaved={handleSaved}
      />

      <Modal isOpen={isDeleteOpen} onClose={onDeleteClose} isCentered motionPreset="slideInBottom" scrollBehavior="inside" size={{ base: "full", md: "md" }}>
        <ModalOverlay backdropFilter="blur(8px)" bg="blackAlpha.400" />
        <ModalContent className="apk-bottom-sheet" mx={{ base: 0, md: 4 }} maxH="calc(100dvh - 32px)" borderRadius="2xl" bg={cardBg}>
          <ModalHeader>
            <HStack>
              <Icon as={FiTrash2} color="red.500" />
              <Text>Delete Location</Text>
            </HStack>
          </ModalHeader>
          <ModalCloseButton top={4} right={4} />
          <ModalBody pb={6} overflowY="auto">
            <VStack align="stretch" spacing={4}>
              {deleteError ? <Alert status="error"><AlertIcon />{deleteError}</Alert> : null}
              <LocationImpact result={deleteImpact} action="delete" />
              <Box>
                <Text fontSize="sm" color={muted}>
                  Location Name
                </Text>
                <Text fontWeight="800">
                  {deleteLocation?.name || "this location"}
                </Text>
              </Box>

              <Box p={3} borderRadius="xl" bg={errorBg} borderWidth="1px" borderColor={useColorModeValue("red.200", "red.800")}>
                <HStack align="start">
                  <Icon as={FiAlertCircle} color={errorText} mt={0.5} />
                  <Text fontSize="sm" color={errorText}>
                    This removes the location from future selections. Historical attendance and assignment records are retained. Resolve every dependency first.
                  </Text>
                </HStack>
              </Box>
            </VStack>
          </ModalBody>
          <ModalFooter gap={3}>
            <Button variant="ghost" borderRadius="full" onClick={onDeleteClose} isDisabled={locationStore.isSubmitting}>
              Cancel
            </Button>
            <Button colorScheme="red" borderRadius="full" px={5} onClick={confirmDelete} isLoading={locationStore.isSubmitting} isDisabled={deleteImpact.loading || Boolean(deleteImpact.error) || !deleteImpact.data?.canDelete} leftIcon={<Icon as={FiTrash2} />}>
              Delete
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
};

export default observer(LocationTable);
