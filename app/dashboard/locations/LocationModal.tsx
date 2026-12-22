"use client";

import CustomInput from "@/app/component/config/component/customInput/CustomInput";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { OfficeLocationItem, locationStore } from "@/app/store/locationStore/locationStore";
import {
  Alert,
  AlertIcon,
  Box,
  Button,
  Checkbox,
  HStack,
  Icon,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  SimpleGrid,
  Stack,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { FiMapPin } from "react-icons/fi";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import LocationImpact, { useLocationImpact } from "./LocationImpact";

type LocationModalProps = {
  isOpen: boolean;
  onClose: () => void;
  initialData?: OfficeLocationItem | null;
  companyId?: string;
  companyName?: string;
  onSaved?: (_mode: "create" | "update") => Promise<void> | void;
};

const initialForm = {
  name: "",
  code: "",
  address: "",
  city: "",
  state: "",
  country: "",
  pinCode: "",
  latitude: "",
  longitude: "",
  is_active: true,
};

const LocationModal = ({
  isOpen,
  onClose,
  initialData,
  companyId,
  companyName,
  onSaved,
}: LocationModalProps) => {
  const t = useWorkspaceV2Tokens();
  const [formData, setFormData] = useState(initialForm);
  const [error, setError] = useState("");
  const isEditMode = Boolean(initialData?._id);
  const deactivating = isOpen && isEditMode && initialData?.is_active !== false && !formData.is_active;
  const impact = useLocationImpact(initialData?._id, deactivating);

  const borderColor = useColorModeValue("gray.200", "whiteAlpha.200");
  const titleColor = useColorModeValue("gray.900", "white");
  const muted = useColorModeValue("gray.500", "gray.400");
  const softBg = useColorModeValue("gray.50", "whiteAlpha.100");
  const warningBg = useColorModeValue("orange.50", "orange.900");
  const warningText = useColorModeValue("orange.700", "orange.200");

  useEffect(() => {
    setError("");
    if (initialData) {
      setFormData({
        name: initialData.name || "",
        code: initialData.code || "",
        address: initialData.address || "",
        city: initialData.city || "",
        state: initialData.state || "",
        country: initialData.country || "",
        pinCode: initialData.pinCode || "",
        latitude: initialData.latitude === null || initialData.latitude === undefined ? "" : String(initialData.latitude),
        longitude: initialData.longitude === null || initialData.longitude === undefined ? "" : String(initialData.longitude),
        is_active: initialData.is_active !== false,
      });
      return;
    }

    setFormData(initialForm);
  }, [initialData, isOpen]);

  const payload = {
    name: formData.name.trim(),
    code: formData.code.trim().toUpperCase(),
    address: formData.address.trim(),
    city: formData.city.trim(),
    state: formData.state.trim(),
    country: formData.country.trim(),
    pinCode: formData.pinCode.trim(),
    latitude: formData.latitude.trim() === "" ? null : Number(formData.latitude),
    longitude: formData.longitude.trim() === "" ? null : Number(formData.longitude),
    is_active: formData.is_active,
  };

  const hasLatitude = payload.latitude !== null;
  const hasLongitude = payload.longitude !== null;
  const coordinatesInvalid =
    hasLatitude !== hasLongitude ||
    (hasLatitude && (!Number.isFinite(payload.latitude) || payload.latitude! < -90 || payload.latitude! > 90)) ||
    (hasLongitude && (!Number.isFinite(payload.longitude) || payload.longitude! < -180 || payload.longitude! > 180));
  const isDisabled = !payload.name || !payload.code || !payload.city || coordinatesInvalid || (!isEditMode && !companyId) || (deactivating && (impact.loading || Boolean(impact.error) || !impact.data?.canDeactivate));

  const handleSave = async () => {
    if (isDisabled) return;

    const mode = isEditMode ? "update" : "create";
    setError("");
    try {
      if (mode === "update" && initialData?._id) {
        await locationStore.updateLocation(initialData._id, payload);
      } else {
        await locationStore.createLocation({
          ...payload,
          companyId,
        });
      }

      await onSaved?.(mode);
      onClose();
    } catch (error: any) {
      setError(getApiErrorMessage(error?.response?.data || error, "Could not save location"));
      if (deactivating) impact.reload();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered motionPreset="slideInBottom" scrollBehavior="inside" size={{ base: "full", md: "xl" }}>
      <ModalOverlay backdropFilter="blur(8px)" bg="blackAlpha.400" />
      <ModalContent className="apk-bottom-sheet" mx={{ base: 0, md: 4 }} maxH="calc(100dvh - 32px)" bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor} borderRadius="18px" overflow="hidden">
        <ModalHeader borderBottomWidth="1px" borderColor={t.borderColor}>
          <HStack spacing={3} pr={8}>
            <Box
              display="flex"
              alignItems="center"
              justifyContent="center"
              w={10}
              h={10}
              borderRadius="12px"
              bg={t.accentHex}
              color="white"
              flexShrink={0}
            >
              <Icon as={FiMapPin} boxSize={5} />
            </Box>
            <Box minW={0}>
              <Text fontSize="lg" fontWeight="800" color={titleColor}>
                {isEditMode ? "Update Location" : "New Location"}
              </Text>
              <Text mt={1} fontSize="sm" color={muted} noOfLines={2}>
                {companyName || "Selected company"}
              </Text>
            </Box>
          </HStack>
        </ModalHeader>
        <ModalCloseButton />

        <ModalBody py={5} overflowY="auto">
          {error ? <Alert status="error" mb={4}><AlertIcon />{error}</Alert> : null}
          <Stack spacing={4}>
            {!isEditMode && !companyId ? (
              <Box p={3} bg={warningBg} borderRadius="xl">
                <Text fontSize="xs" fontWeight="600" color={warningText}>
                  Please select a company before creating a location.
                </Text>
              </Box>
            ) : null}

            <Box p={3} bg={softBg} borderRadius="xl" borderWidth="1px" borderColor={borderColor}>
              <Text fontSize="xs" color={muted} fontWeight="700" textTransform="uppercase">
                Office location is used for employee assignment and filtering. Attendance work-location rules stay separate in company policy.
              </Text>
            </Box>

            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
              <CustomInput
                label="Location Name"
                name="name"
                placeholder="e.g. Delhi Head Office"
                value={formData.name}
                onChange={(event: any) =>
                  setFormData((previous) => ({ ...previous, name: event.target.value }))
                }
              />
              <CustomInput
                label="Location Code"
                name="code"
                placeholder="e.g. DEL-HO"
                value={formData.code}
                onChange={(event: any) =>
                  setFormData((previous) => ({
                    ...previous,
                    code: event.target.value.toUpperCase(),
                  }))
                }
              />
              <CustomInput
                label="City"
                name="city"
                placeholder="e.g. Delhi"
                value={formData.city}
                onChange={(event: any) =>
                  setFormData((previous) => ({ ...previous, city: event.target.value }))
                }
              />
              <CustomInput
                label="State"
                name="state"
                placeholder="e.g. Delhi"
                value={formData.state}
                onChange={(event: any) =>
                  setFormData((previous) => ({ ...previous, state: event.target.value }))
                }
              />
              <CustomInput
                label="Country"
                name="country"
                placeholder="e.g. India"
                value={formData.country}
                onChange={(event: any) =>
                  setFormData((previous) => ({ ...previous, country: event.target.value }))
                }
              />
              <CustomInput
                label="Pin Code"
                name="pinCode"
                placeholder="e.g. 110001"
                value={formData.pinCode}
                onChange={(event: any) =>
                  setFormData((previous) => ({ ...previous, pinCode: event.target.value }))
                }
              />
            </SimpleGrid>

            <CustomInput
              label="Address"
              name="address"
              placeholder="Full office address"
              value={formData.address}
              onChange={(event: any) =>
                setFormData((previous) => ({ ...previous, address: event.target.value }))
              }
            />

            <Box p={3} bg={softBg} borderRadius="xl" borderWidth="1px" borderColor={borderColor}>
              <Text fontSize="sm" fontWeight="700" color={titleColor}>Attendance coordinates</Text>
              <Text mt={1} mb={3} fontSize="xs" color={muted}>
                Optional until an attendance policy enables office geofencing. Enter both values together.
              </Text>
              <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                <CustomInput
                  type="number"
                  label="Latitude"
                  name="latitude"
                  placeholder="e.g. 28.6139"
                  value={formData.latitude}
                  step="any"
                  onChange={(event: any) =>
                    setFormData((previous) => ({ ...previous, latitude: event.target.value }))
                  }
                />
                <CustomInput
                  type="number"
                  label="Longitude"
                  name="longitude"
                  placeholder="e.g. 77.2090"
                  value={formData.longitude}
                  step="any"
                  onChange={(event: any) =>
                    setFormData((previous) => ({ ...previous, longitude: event.target.value }))
                  }
                />
              </SimpleGrid>
              {coordinatesInvalid ? (
                <Text mt={2} fontSize="xs" color="red.500">
                  Enter valid latitude (-90 to 90) and longitude (-180 to 180), or leave both empty.
                </Text>
              ) : null}
            </Box>

            <Checkbox
              id="location-is-active"
              isChecked={formData.is_active}
              onChange={(event) =>
                setFormData((previous) => ({ ...previous, is_active: event.target.checked }))
              }
            >
              Active location
            </Checkbox>
            {deactivating ? <LocationImpact result={impact} action="deactivate" /> : null}
          </Stack>
        </ModalBody>

        <ModalFooter borderTopWidth="1px" borderColor={t.borderColor} gap={3}>
          <Button variant="ghost" borderRadius="full" onClick={onClose}>
            Cancel
          </Button>
          <Button
            borderRadius="full"
            px={6}
            onClick={handleSave}
            isDisabled={isDisabled}
            isLoading={locationStore.isSubmitting}
            bg={t.accentHex}
            color="white"
            _hover={{ opacity: 0.92 }}
          >
            {isEditMode ? "Update Location" : "Create Location"}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default LocationModal;
