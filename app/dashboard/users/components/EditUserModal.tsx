import React, { useState } from "react";
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  ModalFooter,
  Button,
  VStack,
  HStack,
  Textarea,
  FormLabel,
  Box,
  useToast,
  useColorModeValue,
} from "@chakra-ui/react";
import { userStore } from "../../../store/userStore/userStore";
import CustomInput from "../../../component/config/component/customInput/CustomInput";

interface EditUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  onSuccess: () => void;
}

const EditUserModal = ({ isOpen, onClose, user, onSuccess }: EditUserModalProps) => {
  const [formData, setFormData] = useState({
    name: user.name || "",
    employeeNumber: user.employeeNumber || user.code || "",
    bio: user.bio || "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const toast = useToast();
  const borderColor = useColorModeValue("gray.200", "gray.600");

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await userStore.updateUser({
        _id: user._id,
        name: formData.name,
        employeeNumber: formData.employeeNumber,
        bio: formData.bio,
      });
      toast({
        title: "User updated",
        status: "success",
        duration: 3000,
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      toast({
        title: "Update failed",
        description: err.message || "An error occurred",
        status: "error",
        duration: 3000,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" motionPreset="slideInBottom" scrollBehavior="inside">
      <ModalOverlay backdropFilter="blur(4px)" />
      <ModalContent className="apk-bottom-sheet" rounded="2xl" mx={{ base: 0, md: 4 }}>
        <ModalHeader borderBottomWidth="1px" borderColor={borderColor}>
          Edit User
        </ModalHeader>
        <ModalCloseButton />

        <ModalBody py={6}>
          <VStack spacing={4} align="stretch">
            <HStack gap={4} flexDirection={{ base: "column", sm: "row" }} align="stretch">
              <CustomInput
                label="Full Name *"
                name="edit-name"
                type="text"
                placeholder="John Doe"
                value={formData.name}
                onChange={(e: any) => setFormData({ ...formData, name: e.target.value })}
              />
              <CustomInput
                label="Employee Number"
                name="edit-employee-number"
                type="text"
                placeholder="E01"
                value={formData.employeeNumber}
                onChange={(e: any) =>
                  setFormData({
                    ...formData,
                    employeeNumber: e.target.value.toUpperCase(),
                  })
                }
              />
            </HStack>

            <Box>
              <FormLabel fontSize="sm" fontWeight="500" color="gray.600" mb={1}>
                Bio
              </FormLabel>
              <Textarea
                rows={3}
                placeholder="Brief description..."
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                fontSize="sm"
                borderColor={borderColor}
                rounded="lg"
                _focus={{ borderColor: "brand.400", boxShadow: "0 0 0 1px var(--chakra-colors-brand-400)" }}
              />
            </Box>
          </VStack>
        </ModalBody>

        <ModalFooter borderTopWidth="1px" borderColor={borderColor} gap={3}>
          <Button variant="ghost" onClick={onClose} rounded="full" isDisabled={isSaving}>
            Cancel
          </Button>
          <Button
            colorScheme="brand"
            rounded="full"
            isLoading={isSaving}
            onClick={handleSave}
            shadow="sm"
          >
            Save Changes
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default EditUserModal;
